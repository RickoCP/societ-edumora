import {createHash,createPublicKey,randomBytes,randomUUID,verify} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import {db} from './db.ts';
import {sessionStore,type AuthContext} from './auth.ts';
import {checkMfa} from './identity.ts';
import {deny,tenantActive} from './scope.ts';
import {isPlatformRole} from './platform-roles.ts';

export interface SsoBinding {id:string;tenantId:string;userId:string;issuer:string;subject:string;createdAt:string}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
function parseRsaKey(pem:string){
 const key=createPublicKey(pem.replaceAll('\\n','\n'));
 if(key.asymmetricKeyType!=='rsa'||(key.asymmetricKeyDetails?.modulusLength||0)<2048)return null;
 return key;
}
export function ssoConfig(tenantId?:string){
 if(tenantId){
  const tc=db.tenantSsoConfigs.find(c=>c.tenantId===tenantId&&c.isEnabled);
  if(tc&&tc.issuer.startsWith('https://')&&tc.clientId&&tc.publicKeyPem){
   try{const key=parseRsaKey(tc.publicKeyPem);if(key)return {issuer:tc.issuer,clientId:tc.clientId,key,tenantConfig:tc};}catch{return null;}
  }
 }
 const issuer=process.env.EDUMORA_SSO_ISSUER,clientId=process.env.EDUMORA_SSO_CLIENT_ID,publicKey=process.env.EDUMORA_SSO_PUBLIC_KEY;
 if(!issuer||!issuer.startsWith('https://')||!clientId||!publicKey)return null;
 try{const key=parseRsaKey(publicKey);if(!key)return null;return {issuer,clientId,key};}catch{return null;}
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
const browserInput=z.object({slug:z.string().regex(/^[a-z0-9][a-z0-9-]{2,49}$/),state:nonceInput,codeChallenge:z.string().regex(/^[A-Za-z0-9_-]{43}$/),mode:z.enum(['login','link'])});
const browserFinish=z.object({tenantId:z.string().max(150),nonce:nonceInput,state:nonceInput,verifier:z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),code:z.string().min(1).max(2048),password:z.string().max(256).optional(),mfaCode:z.string().max(64).optional()});
const pkce=(v:string)=>createHash('sha256').update(v).digest('base64url');
export function browserSsoConfig(tenantId?:string){
 const config=ssoConfig(tenantId);if(!config)return null;
 const tc=(config as {tenantConfig?:typeof db.tenantSsoConfigs[number]}).tenantConfig;
 const authUrlRaw=tc?.authorizationUrl||process.env.EDUMORA_SSO_AUTHORIZATION_URL||'';
 const tokenUrlRaw=tc?.tokenUrl||process.env.EDUMORA_SSO_TOKEN_URL||'';
 const redirectRaw=tc?.redirectUri||process.env.EDUMORA_SSO_REDIRECT_URI||'';
 try{const authorization=new URL(authUrlUrlOrEmpty(authUrlRaw)),token=new URL(authUrlUrlOrEmpty(tokenUrlRaw)),redirect=new URL(authUrlUrlOrEmpty(redirectRaw));
  if([authorization,token,redirect].some(u=>u.username||u.password||u.hash||u.protocol!=='https:')||redirect.search||redirect.pathname!=='/'||authorization.search||token.search)return null;
  return {...config,authorization,token,redirect};
 }catch{return null;}
}
const authUrlUrlOrEmpty=(v:string)=>v;
function ssoSession(user:typeof db.users[number],tenantId:string){
 const memberships=db.memberships.filter(m=>m.userId===user.id&&m.tenantId===tenantId&&m.status==='ACTIVE'&&!isPlatformRole(m.role));
 const m=memberships[0];if(!m)return null;
 const token=sessionStore.createSession(user.id,m.tenantId,m.schoolId,m.role,m.tenantId);
 const tenant=db.tenants.find(t=>t.id===m.tenantId),school=db.schools.find(s=>s.id===m.schoolId);
 db.addAuditLog({tenantId:m.tenantId,schoolId:m.schoolId,userId:user.id,userName:user.name,action:'SSO_LOGIN',resource:'auth',resourceId:user.id,details:{}});
 return {token,user:{id:user.id,name:user.name,email:user.email},activeContext:{tenantId:m.tenantId,tenantName:tenant?.name,schoolId:m.schoolId,schoolName:school?.name||null,role:m.role},availableMemberships:memberships.map(x=>({id:x.id,tenantId:x.tenantId,tenantName:tenant?.name,schoolId:x.schoolId,schoolName:db.schools.find(s=>s.id===x.schoolId)?.name||null,role:x.role}))};
}
export function attachEnterpriseSso(router:Router,auth:RequestHandler){
 router.get('/auth/sso/config',(req,res)=>{
  const slug=typeof req.query.slug==='string'?req.query.slug:undefined;
  const tenant=slug?db.tenants.find(t=>t.slug===slug):undefined;
  return res.json({data:{browserEnabled:!!browserSsoConfig(tenant?.id),perTenantConfigured:!!(tenant&&db.tenantSsoConfigs.some(c=>c.tenantId===tenant.id&&c.isEnabled))}});
 });
 router.post('/auth/sso/authorize',(req,res)=>{
  const p=browserInput.safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_SSO','Permintaan tidak valid.');
  const tenant=db.tenants.find(t=>t.slug===p.data.slug&&eligible(t.id));if(!tenant)return deny(res,404,'SSO_UNAVAILABLE','SSO tidak tersedia.');
  const config=browserSsoConfig(tenant.id);
  if(!config)return deny(res,503,'SSO_NOT_CONFIGURED','OIDC browser belum dikonfigurasi.');
  const now=Date.now();db.identityChallenges=db.identityChallenges.filter(c=>c.expiresAt>now&&!c.usedAt);
  if(db.identityChallenges.filter(c=>c.kind==='SSO'&&c.tenantId===tenant.id).length>=100)return deny(res,429,'CHALLENGE_LIMIT','Terlalu banyak permintaan SSO.');
  const nonce=randomBytes(32).toString('hex');db.identityChallenges.push({id:randomUUID(),kind:'SSO',tenantId:tenant.id,email:hash(p.data.state+':'+p.data.codeChallenge),role:'OIDC_'+p.data.mode,tokenHash:hash(nonce),expiresAt:now+300000});
  const url=new URL(config.authorization);url.search=new URLSearchParams({response_type:'code',client_id:config.clientId,redirect_uri:config.redirect.href,scope:'openid email profile',state:p.data.state,nonce,code_challenge:p.data.codeChallenge,code_challenge_method:'S256'}).toString();
  return res.json({data:{url:url.href,tenantId:tenant.id,nonce,expiresIn:300}});
 });
 router.post('/auth/sso/exchange',async(req,res)=>{
  const p=browserFinish.safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_SSO','Permintaan tidak valid.');
  const v=p.data;if(!eligible(v.tenantId))return deny(res,403,'SSO_UNAVAILABLE','SSO tidak tersedia.');
  const config=browserSsoConfig(v.tenantId);if(!config)return deny(res,400,'INVALID_SSO','Permintaan tidak valid.');
  const challenge=db.identityChallenges.find(c=>c.kind==='SSO'&&c.tenantId===v.tenantId&&c.tokenHash===hash(v.nonce)&&['OIDC_login','OIDC_link'].includes(c.role||'')&&c.email===hash(v.state+':'+pkce(v.verifier))&&!c.usedAt&&c.expiresAt>Date.now());
  if(!challenge)return deny(res,401,'SSO_INVALID','State atau PKCE tidak valid.');
  challenge.usedAt=Date.now();
  let claims:ReturnType<typeof verifySsoToken>;
  try{const body=new URLSearchParams({grant_type:'authorization_code',code:v.code,client_id:config.clientId,redirect_uri:config.redirect.href,code_verifier:v.verifier});if(process.env.EDUMORA_SSO_CLIENT_SECRET)body.set('client_secret',process.env.EDUMORA_SSO_CLIENT_SECRET);
   const response=await fetch(config.token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error();const payload=await response.json();claims=typeof payload.id_token==='string'?verifySsoToken(payload.id_token,v.nonce,config):null;
  }catch{return deny(res,502,'SSO_PROVIDER_ERROR','Pertukaran kode gagal; mulai ulang proses SSO.');}
  if(!claims)return deny(res,401,'SSO_INVALID','Identitas tidak valid.');
  const binding=db.ssoBindings.find(b=>b.tenantId===v.tenantId&&b.issuer===config.issuer&&b.subject===claims!.subject);
  const user=db.users.find(u=>u.isActive&&u.emailVerifiedAt&&u.email.toLowerCase()===claims!.email&&(challenge.role==='OIDC_link'||u.id===binding?.userId));
  if(!user||!db.memberships.some(m=>m.userId===user.id&&m.tenantId===v.tenantId&&m.status==='ACTIVE'&&!isPlatformRole(m.role))||challenge.role==='OIDC_link'&&(!v.password||!db.verifyPassword(v.password,user.passwordHash))||!checkMfa(user.id,v.mfaCode))return deny(res,401,'SSO_INVALID','Akun, password atau MFA tidak valid.');
  if(challenge.role==='OIDC_link'){
   if(db.ssoBindings.some(b=>b.tenantId===v.tenantId&&(b.userId===user.id||b.issuer===config.issuer&&b.subject===claims!.subject)))return deny(res,409,'SSO_ALREADY_LINKED','Identitas sudah terhubung.');
   db.ssoBindings.push({id:randomUUID(),tenantId:v.tenantId,userId:user.id,issuer:config.issuer,subject:claims.subject,createdAt:new Date().toISOString()});
  }
  const session=ssoSession(user,v.tenantId);return session?res.json({data:session}):deny(res,403,'NO_MEMBERSHIP','Keanggotaan tidak tersedia.');
 });
 router.post('/auth/sso/unlink',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const p=z.object({password:z.string().min(1).max(256),mfaCode:z.string().max(64).optional()}).safeParse(req.body);
  if(!p.success||!db.verifyPassword(p.data.password,a.user.passwordHash)||!checkMfa(a.user.id,p.data.mfaCode))return deny(res,401,'INVALID_CREDENTIALS','Verifikasi akun diperlukan.');
  db.ssoBindings=db.ssoBindings.filter(b=>b.tenantId!==a.tenantId||b.userId!==a.user.id);
  db.persistedSessions=db.persistedSessions.filter(s=>s.userId!==a.user.id||s.ssoTenantId!==a.tenantId);
  return res.json({data:{unlinked:true}});
 });
 router.post('/auth/sso/challenge',(req,res)=>{
  const tenantId=req.body?.tenantId;
  if(typeof tenantId!=='string'||!eligible(tenantId))return deny(res,404,'SSO_UNAVAILABLE','SSO tidak tersedia.');
  const config=ssoConfig(tenantId);
  if(!config)return deny(res,503,'SSO_NOT_CONFIGURED','SSO belum dikonfigurasi.');
  const t=Date.now();db.identityChallenges=db.identityChallenges.filter(c=>c.expiresAt>t&&!c.usedAt);
  if(db.identityChallenges.filter(c=>c.kind==='SSO'&&c.tenantId===tenantId).length>=100)return deny(res,429,'CHALLENGE_LIMIT','Terlalu banyak permintaan SSO.');
  const nonce=randomBytes(32).toString('hex');db.identityChallenges.push({id:randomUUID(),kind:'SSO',tenantId,email:'',tokenHash:hash(nonce),expiresAt:t+300000});
  return res.json({data:{nonce,issuer:config.issuer,clientId:config.clientId,expiresIn:300}});
 });
 const consume=(v:z.infer<typeof tokenInput>)=>{
  const config=ssoConfig(v.tenantId);if(!config||!eligible(v.tenantId))return null;
  const challenge=db.identityChallenges.find(c=>c.kind==='SSO'&&!c.role&&c.tenantId===v.tenantId&&c.tokenHash===hash(v.nonce)&&!c.usedAt&&c.expiresAt>Date.now());
  if(!challenge)return null;
  const claims=verifySsoToken(v.idToken,v.nonce,config);if(!claims)return null;
  challenge.usedAt=Date.now();return {...claims,issuer:config.issuer};
 };
 router.post('/auth/sso/link',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,p=tokenInput.extend({password:z.string().min(1).max(256)}).safeParse(req.body);
  if(!p.success||a.tenantId!==p.data.tenantId||isPlatformRole(a.role)||!db.verifyPassword(p.data.password,a.user.passwordHash)||!checkMfa(a.user.id,p.data.mfaCode))return deny(res,401,'INVALID_CREDENTIALS','Verifikasi akun diperlukan.');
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
  const session=ssoSession(user,p.data.tenantId);return session?res.json({data:session}):deny(res,403,'NO_MEMBERSHIP','Keanggotaan tidak tersedia.');
 });
}
