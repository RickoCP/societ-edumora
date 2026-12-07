import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {createHmac} from 'node:crypto';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body:unknown,token?:string){
 const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(j));return j.data;
}
try{
 const signup=await req('/saas/register',201,{tenantName:'Identity Test',slug:'identity-test',name:'Owner Test',email:'identity@example.org',password:'test-password-123',school:{name:'Test School',npsn:'123456',level:'SD'}});
 const auth=await req('/auth/login',200,{email:'identity@example.org',password:'test-password-123'});
 const verify=await req('/auth/request-verification',202,{email:'identity@example.org'});await req('/auth/verify-email',200,{token:verify.demoToken});await req('/auth/verify-email',400,{token:verify.demoToken});
 const invite=await req('/saas/invitations',202,{schoolId:signup.schoolId,role:'TEACHER',email:'teacher-new@example.org'},auth.token);
 await req('/auth/accept-invite',200,{token:invite.demoToken,name:'Teacher New',password:'teacher-password-123'});
 await req('/auth/accept-invite',400,{token:invite.demoToken,name:'Teacher New',password:'teacher-password-123'});
 const t=await req('/auth/login',200,{email:'teacher-new@example.org',password:'teacher-password-123'});
 const reset=await req('/auth/request-reset',202,{email:'teacher-new@example.org'});
 await req('/auth/reset-password',200,{token:reset.demoToken,password:'teacher-new-password'});
 await req('/auth/logout',401,{},t.token);
 await req('/auth/login',401,{email:'teacher-new@example.org',password:'teacher-password-123'});
 const setup=await req('/auth/mfa/setup',200,{password:'test-password-123'},auth.token);
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let v=0,bits=0;const bytes:number[]=[];for(const c of setup.secret){v=(v<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;bytes.push((v>>>bits)&255);}}
 const buf=Buffer.alloc(8);buf.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1',Buffer.from(bytes)).update(buf).digest();const code=String((h.readUInt32BE(h[h.length-1]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const enabled=await req('/auth/mfa/enable',200,{code},auth.token);assert.equal(enabled.recoveryCodes.length,8);
 await req('/auth/login',401,{email:'identity@example.org',password:'test-password-123'});
 await req('/auth/login',401,{email:'identity@example.org',password:'test-password-123',mfaCode:code});
 await req('/auth/login',200,{email:'identity@example.org',password:'test-password-123',mfaCode:enabled.recoveryCodes[0]});
 await req('/auth/login',401,{email:'identity@example.org',password:'test-password-123',mfaCode:enabled.recoveryCodes[0]});
 assert(db.emailJobs.every(j=>!j.encryptedPayload.includes(verify.demoToken)));
 console.log('Identity verification, invitation, reset, MFA replay and recovery checks passed.');
}finally{server.close();await once(server,'close');}
