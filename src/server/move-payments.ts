import {randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler,Request} from 'express';
import type {AuthContext} from './auth.ts';
import type {MovePayment} from './move-advanced-model.ts';
import {db} from './db.ts';
import {demoMode,deny,ownsStudent,tenantActive,planFor} from './scope.ts';
import {resolveEnvProfile,normalizeEnvValue} from './env.ts';
import {schoolDay} from './move-model.ts';
const root='/schools/:schoolId/transport/move';
const isAdmin=(a:AuthContext)=>['YAYASAN_ADMIN','SCHOOL_ADMIN','SCHOOL_PRINCIPAL'].includes(a.role);
const periodSchema=z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export function movePaymentsConfigured(){return !demoMode()&&process.env.EDUMORA_MOVE_PAYMENT_ENABLED==='true'&&!!normalizeEnvValue(process.env.MIDTRANS_SERVER_KEY)&&(resolveEnvProfile()==='production'?process.env.MIDTRANS_ENV==='production':process.env.MIDTRANS_ENV==='sandbox');}
function provider(){const key=process.env.MIDTRANS_SERVER_KEY;if(!key)throw Error('MIDTRANS_NOT_CONFIGURED');const suffix=process.env.MIDTRANS_ENV==='production'?'':'.sandbox';return {app:'https://app'+suffix+'.midtrans.com',api:'https://api'+suffix+'.midtrans.com',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),'Content-Type':'application/json',Accept:'application/json'}};}
export function applyMovePaymentStatus(p:MovePayment,data:Record<string,unknown>){
 if(data.order_id!==p.id||Number(data.gross_amount)!==p.amount||(data.currency!==undefined&&data.currency!=='IDR'))throw Error('PROVIDER_MISMATCH');
 const before=p.status,state=String(data.transaction_status||'');p.providerStatus=state;p.checkedAt=new Date().toISOString();
 if(['refund','partial_refund','chargeback','partial_chargeback'].includes(state))p.status='REVIEW';
 else if(state==='settlement'||state==='capture'&&data.fraud_status==='accept'){
  if(p.status==='PENDING'){const conflicting=db.movePayments.some(o=>o.id!==p.id&&o.tenantId===p.tenantId&&o.schoolId===p.schoolId&&o.studentId===p.studentId&&o.period===p.period&&['PAID','REVIEW'].includes(o.status));p.status=conflicting?'REVIEW':'PAID';p.paidAt=new Date().toISOString();}
  else if(p.status!=='PAID')p.status='REVIEW';
 }else if(['expire','cancel','deny','failure'].includes(state)&&p.status==='PENDING')p.status='CANCELLED';
 else if(state==='capture'&&data.fraud_status==='deny'&&p.status==='PENDING')p.status='REVIEW';
 if(before!==p.status)db.addAuditLog({tenantId:p.tenantId,schoolId:p.schoolId,userId:'SYSTEM_PAYMENT',userName:'Midtrans Reconciler',action:'SHUTTLE_PAYMENT_'+p.status,resource:'movePayment',resourceId:p.id,details:{before,amount:p.amount,period:p.period,providerStatus:state}});
}
export async function createMoveCheckout(p:MovePayment,send=fetch){
 if(p.checkoutState!=='CREATING'||p.status!=='PENDING')return false;
 try{const cfg=provider(),r=await send(cfg.app+'/snap/v1/transactions',{method:'POST',headers:cfg.headers,redirect:'error',body:JSON.stringify({transaction_details:{order_id:p.id,gross_amount:p.amount},item_details:[{id:p.routeId,price:p.amount,quantity:1,name:'School shuttle '+p.period}],expiry:{duration:24,unit:'hours'}}),signal:AbortSignal.timeout(8000)});
 const data=await r.json() as {redirect_url?:string};if(!r.ok||!data.redirect_url||new URL(data.redirect_url).origin!==cfg.app)throw Error('CHECKOUT_FAILED');
 p.paymentUrl=data.redirect_url;p.checkoutState='READY';return true;
 }catch{p.checkoutState='UNKNOWN';return false;}
}
export async function reconcileMovePayment(p:MovePayment,send=fetch){
 const cfg=provider(),r=await send(cfg.api+'/v2/'+encodeURIComponent(p.id)+'/status',{headers:cfg.headers,redirect:'error',signal:AbortSignal.timeout(8000)});
 // Snap may return 404 before a payment method is chosen. Never infer expired/paid.
 if(!r.ok)throw Error('PROVIDER_STATUS_FAILED');applyMovePaymentStatus(p,await r.json() as Record<string,unknown>);
}
export async function workMovePayments(now=Date.now()){
 if(!movePaymentsConfigured())return false;
 const p=db.movePayments.filter(p=>p.status==='PENDING'||p.status==='PAID'&&now-Date.parse(p.paidAt||p.createdAt)<30*86400000).filter(p=>!p.checkedAt||now-Date.parse(p.checkedAt)>60000).sort((a,b)=>(a.checkedAt||'').localeCompare(b.checkedAt||''))[0];if(!p)return false;
 try{if(p.checkoutState==='CREATING')await createMoveCheckout(p);else await reconcileMovePayment(p);}catch{}p.checkedAt=new Date(now).toISOString();return true;
}
export function attachMovePaymentRoutes(router:Router,auth:RequestHandler){
 const ctx=(req:Request)=>({a:(req as any).auth as AuthContext,schoolId:req.params.schoolId});
 const scoped=(a:AuthContext,schoolId:string)=>(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
 const visible=(a:AuthContext,p:MovePayment)=>isAdmin(a)||a.role==='PARENT_GUARDIAN'&&ownsStudent(a,p.studentId);
 router.get(root+'/billing',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),scope=scoped(a,schoolId);
  if(!isAdmin(a)&&a.role!=='PARENT_GUARDIAN')return deny(res,403,'FORBIDDEN','Akses pembayaran ditolak.');
  const enrollments=db.busPassengers.filter(p=>scope(p)&&(isAdmin(a)||ownsStudent(a,p.studentId)));
  const fares=db.moveFares.filter(f=>scope(f)&&(isAdmin(a)||f.active&&enrollments.some(p=>p.routeId===f.routeId))).map(f=>({...f,routeName:db.transportRoutes.find(r=>scope(r)&&r.id===f.routeId)?.routeName}));
  const payments=db.movePayments.filter(p=>scope(p)&&visible(a,p)).map(p=>({...p,guardianUserId:undefined,paymentUrl:p.guardianUserId===a.user.id&&p.status==='PENDING'?p.paymentUrl:undefined,studentName:db.students.find(s=>scope(s)&&s.id===p.studentId)?.fullName}));
  return res.json({data:{enabled:movePaymentsConfigured(),period:schoolDay().slice(0,7),fares,enrollments:enrollments.map(p=>({studentId:p.studentId,routeId:p.routeId,studentName:db.students.find(s=>scope(s)&&s.id===p.studentId)?.fullName})),payments}});
 });
 router.post(root+'/billing/fares',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),scope=scoped(a,schoolId);if(!isAdmin(a))return deny(res,403,'FORBIDDEN','Khusus administrator.');
  const p=z.object({routeId:z.string().min(1).max(120),monthlyAmount:z.number().int().min(500).max(10000000),active:z.boolean().default(true)}).safeParse(req.body);if(!p.success||!db.transportRoutes.some(r=>scope(r)&&r.id===p.data.routeId))return deny(res,400,'INVALID_FARE','Tarif tidak valid.');
  let fare=db.moveFares.find(f=>scope(f)&&f.routeId===p.data.routeId);if(fare)Object.assign(fare,p.data,{updatedAt:new Date().toISOString()});else{fare={id:randomUUID(),tenantId:a.tenantId,schoolId,...p.data,updatedAt:new Date().toISOString()};db.moveFares.push(fare);}
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'SHUTTLE_FARE_UPDATE',resource:'moveFare',resourceId:fare.id,details:{amount:fare.monthlyAmount}});res.json({data:fare});
 });
 router.post(root+'/billing/checkout',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),scope=scoped(a,schoolId);if(a.role!=='PARENT_GUARDIAN')return deny(res,403,'FORBIDDEN','Khusus wali siswa.');
  if(!movePaymentsConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Pembayaran shuttle belum diaktifkan.');
  const p=z.object({studentId:z.string().min(1).max(120),period:periodSchema,idempotencyKey:z.string().regex(/^[A-Za-z0-9_-]{16,80}$/)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_ORDER','Tagihan tidak valid.');
  const v=p.data,periodNow=schoolDay().slice(0,7),next=new Date(periodNow+'-01T00:00:00Z');next.setUTCMonth(next.getUTCMonth()+1);
  if(v.period!==periodNow&&v.period!==next.toISOString().slice(0,7))return deny(res,400,'INVALID_PERIOD','Pilih bulan berjalan atau berikutnya.');
  if(!ownsStudent(a,v.studentId)||!db.students.some(s=>scope(s)&&s.id===v.studentId&&s.status==='ACTIVE'))return deny(res,403,'FORBIDDEN','Siswa tidak tersedia.');
  const orderId='shuttle-'+createHash('sha256').update(JSON.stringify([a.tenantId,schoolId,v.studentId,v.period,a.user.id,v.idempotencyKey])).digest('hex').slice(0,36);
  const sameOrder=db.movePayments.find(p=>scope(p)&&p.id===orderId);if(sameOrder)return res.json({data:sameOrder});
  if(db.movePayments.some(o=>scope(o)&&o.studentId===v.studentId&&o.period===v.period&&['PENDING','PAID','REVIEW'].includes(o.status)))return deny(res,409,'PAYMENT_EXISTS','Tagihan bulan ini sudah ada atau sedang direkonsiliasi.');
  const enrollment=db.busPassengers.find(p=>scope(p)&&p.studentId===v.studentId),fare=enrollment&&db.moveFares.find(f=>scope(f)&&f.routeId===enrollment.routeId&&f.active);
  if(!enrollment||!fare)return deny(res,409,'FARE_UNAVAILABLE','Siswa belum memiliki tarif shuttle aktif.');
  const order:MovePayment={id:orderId,tenantId:a.tenantId,schoolId,studentId:v.studentId,guardianUserId:a.user.id,routeId:enrollment.routeId,period:v.period,amount:fare.monthlyAmount,status:'PENDING',checkoutState:'CREATING',createdAt:new Date().toISOString()};
  db.movePayments.push(order);db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'SHUTTLE_PAYMENT_RESERVED',resource:'movePayment',resourceId:order.id,details:{period:v.period,amount:order.amount}});res.status(202).json({data:order});
 });
 router.post(root+'/billing/payments/:id/reconcile',auth,async(req,res)=>{
  const {a,schoolId}=ctx(req),scope=scoped(a,schoolId),p=db.movePayments.find(p=>scope(p)&&p.id===req.params.id&&visible(a,p));if(!p)return deny(res,404,'NOT_FOUND','Tagihan tidak tersedia.');
  if(!movePaymentsConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Gateway belum aktif.');
  if(p.checkoutState==='CREATING')return res.json({data:{status:p.status,checkoutState:p.checkoutState}});
  if(p.checkedAt&&Date.now()-Date.parse(p.checkedAt)<15000)return deny(res,429,'RETRY_LATER','Coba lagi setelah 15 detik.');
  try{await reconcileMovePayment(p);res.json({data:{status:p.status,checkoutState:p.checkoutState}});}catch{p.checkedAt=new Date().toISOString();return deny(res,502,'PROVIDER_ERROR','Status gateway belum tersedia.');}
 });
 router.post('/payments/shuttle/midtrans',async(req,res)=>{
  if(!movePaymentsConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Gateway belum aktif.');
  const v=z.object({order_id:z.string().max(80),status_code:z.string().max(10),gross_amount:z.string().max(30),signature_key:z.string().regex(/^[a-f0-9]{128}$/i)}).safeParse(req.body);
  if(!v.success)return deny(res,400,'INVALID_SIGNATURE','Notifikasi tidak valid.');
  const {order_id,status_code,gross_amount,signature_key}=v.data,expected=createHash('sha512').update(order_id+status_code+gross_amount+process.env.MIDTRANS_SERVER_KEY).digest();
  if(!timingSafeEqual(expected,Buffer.from(signature_key,'hex')))return deny(res,403,'INVALID_SIGNATURE','Notifikasi tidak valid.');
  const p=db.movePayments.find(p=>p.id===order_id);if(!p)return deny(res,404,'NOT_FOUND','Tagihan tidak ditemukan.');
  try{await reconcileMovePayment(p);res.json({ok:true});}catch{return deny(res,502,'PROVIDER_ERROR','Ulangi notifikasi.');}
 });
}
