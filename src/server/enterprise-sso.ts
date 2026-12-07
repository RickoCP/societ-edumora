import {createHash,createPublicKey,randomBytes,randomUUID,verify} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import {db} from './db.ts';
import {sessionStore,type AuthContext} from './auth.ts';
import {checkMfa} from './identity.ts';
import {deny,tenantActive} from './scope.ts';

export interface SsoBinding {id:string;tenantId:string;userId:string;issuer:string;subject:string;createdAt:string}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function ssoConfig(){
 const issuer=process.env.EDUMORA_SSO_ISSUER,clientId=process.env.EDUMORA_SSO_CLIENT_ID,publicKey=process.env.EDUMORA_SSO_PUBLIC_KEY;
 if(!issuer||!issuer.startsWith('https://')||!clientId||!publicKey)return null;
 try{const key=createPublicKey(publicKey.replaceAll('\\n','\n'));if(key.asymmetricKeyType!=='rsa'||(key.asymmetricKeyDetails?.modulusLength||0)<2048)return null;return {issuer,clientId,key};}catch{return null;}
}
export function verifySsoToken(token:string,nonce:string,config:NonNullable<ReturnType<typeof ssoConfig>>,now=Date.now()){
 if(token.length>16000)return null;
 try{
  const parts=token.split('.');if(parts.length!==3||parts.some(p=>!p||!/^[A-Za-z0-9_-]+$/.test(p)))return null;
  const header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8')),claims=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));
  if(header.alg!=='RS256'||header.crit||!verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),config.key,Buffer.from(parts[2],'base64url')))return null;
  const timestamp=Math.floor(now/1000),aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(claims.iss!==config.issuer||!aud.includes(config.clientId)||(aud.length>1||claims.azp!==undefined)&&claims.azp!==config.clientId||claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>255||typeof claims.email!=='string'||claims.email.length>254||claims.email_verified!==true||!Number.isInteger(claims.exp)||claims.exp<=timestamp||!Number.isInteger(claims.iat)||claims.iat>timestamp+30||claims.iat<timestamp-600||claims.nbf!==undefined&&(!Number.isInteger(claims.nbf)||claims.nbf>timestamp+30))return null;
  return {subject:claims.sub as string,email:(claims.email as string).toLowerCase()};
 }catch{return null;}
}
const eligible=(tenantId:string)=>db.tenants.some(t=>t.id===tenantId&&t.tier==='ENTERPRISE')&&tenantActive(tenantId);
const nonceInput=z.string().regex(/^[a-f0-9]{64}$/);
const tokenInput=z.object({tenantId:z.string().max(150),nonce:nonceInput,idToken:z.string().min(1).max(16000),mfaCode:z.string().max(64).optional()});
export function attachEnterpriseSso(router:Router,auth:RequestHandler){
 router.post('/auth/sso/challenge',(req,res)=>{
  const config=ssoConfig(),tenantId=req.body?.tenantId;
  if(!config)return deny(res,503,'SSO_NOT_CONFIGURED','SSO belum dikonfigurasi.');
  if(typeof tenantId!=='string'||!eligible(tenantId))return deny(res,404,'SSO_UNAVAILABLE','SSO tidak tersedia.');
  const t=Date.now();db.identityChallenges=db.identityChallenges.filter(c=>c.expiresAt>t&&!c.usedAt);
  if(db.identityChallenges.filter(c=>c.kind==='SSO'&&c.tenantId===tenantId).length>=100)return deny(res,429,'CHALLENGE_LIMIT','Terlalu banyak permintaan SSO.');
  const nonce=randomBytes(32).toString('hex');db.identityChallenges.push({id:randomUUID(),kind:'SSO',tenantId,email:'',tokenHash:hash(nonce),expiresAt:t+300000});
  return res.json({data:{nonce,issuer:config.issuer,clientId:config.clientId,expiresIn:300}});
 });
 const consume=(v:z.infer<typeof tokenInput>)=>{
  const config=ssoConfig();if(!config||!eligible(v.tenantId))return null;
  const challenge=db.identityChallenges.find(c=>c.kind==='SSO'&&c.tenantId===v.tenantId&&c.tokenHash===hash(v.nonce)&&!c.usedAt&&c.expiresAt>Date.now());
  if(!challenge)return null;
  const claims=verifySsoToken(v.idToken,v.nonce,config);if(!claims)return null;
  challenge.usedAt=Date.now();return {...claims,issuer:config.issuer};
 };
 router.post('/auth/sso/link',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,p=tokenInput.extend({password:z.string().min(1).max(256)}).safeParse(req.body);
  if(!p.success||a.tenantId!==p.data.tenantId||a.role==='PLATFORM_SUPER_ADMIN'||!db.verifyPassword(p.data.password,a.user.passwordHash)||!checkMfa(a.user.id,p.data.mfaCode))return deny(res,401,'INVALID_CREDENTIALS','Verifikasi akun diperlukan.');
  const claims=consume(p.data);if(!claims||claims.email!==a.user.email.toLowerCase()||!a.user.emailVerifiedAt)return deny(res,401,'SSO_INVALID','Identitas SSO tidak cocok.');
  if(db.ssoBindings.some(b=>b.tenantId===a.tenantId&&(b.userId===a.user.id||b.issuer===claims.issuer&&b.subject===claims.subject)))return deny(res,409,'SSO_ALREADY_LINKED','Identitas sudah terhubung.');
  db.ssoBindings.push({id:randomUUID(),tenantId:a.tenantId,userId:a.user.id,issuer:claims.issuer,subject:claims.subject,createdAt:new Date().toISOString()});return res.status(201).json({data:{linked:true}});
 });
 router.post('/auth/sso/login',(req,res)=>{
  const p=tokenInput.safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_SSO','Permintaan tidak valid.');
  const claims=consume(p.data);if(!claims)return deny(res,401,'SSO_INVALID','Identitas SSO tidak valid.');
  const binding=db.ssoBindings.find(b=>b.tenantId===p.data.tenantId&&b.issuer===claims.issuer&&b.subject===claims.subject);
  const user=binding&&db.users.find(u=>u.id===binding.userId&&u.isActive&&u.emailVerifiedAt&&u.email.toLowerCase()===claims.email);
  if(!user||!checkMfa(user.id,p.data.mfaCode))return deny(res,401,'SSO_INVALID','Identitas atau MFA tidak valid.');
  const memberships=db.memberships.filter(m=>m.userId===user.id&&m.tenantId===p.data.tenantId&&m.status==='ACTIVE'&&m.role!=='PLATFORM_SUPER_ADMIN');
  const m=memberships[0];if(!m)return deny(res,403,'NO_MEMBERSHIP','Keanggotaan tidak tersedia.');
  const token=sessionStore.createSession(user.id,m.tenantId,m.schoolId,m.role,m.tenantId);
  const tenant=db.tenants.find(t=>t.id===m.tenantId),school=db.schools.find(s=>s.id===m.schoolId);
  db.addAuditLog({tenantId:m.tenantId,schoolId:m.schoolId,userId:user.id,userName:user.name,action:'SSO_LOGIN',resource:'auth',resourceId:user.id,details:{}});
  return res.json({data:{token,user:{id:user.id,name:user.name,email:user.email},activeContext:{tenantId:m.tenantId,tenantName:tenant?.name,schoolId:m.schoolId,schoolName:school?.name||null,role:m.role},availableMemberships:memberships.map(x=>({id:x.id,tenantId:x.tenantId,tenantName:tenant?.name,schoolId:x.schoolId,schoolName:db.schools.find(s=>s.id===x.schoolId)?.name||null,role:x.role}))}});
 });
}
