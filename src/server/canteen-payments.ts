import {db,type CanteenPayment} from './db.ts';
import {deny,demoMode,ownsStudent,planFor} from './scope.ts';
import type {AuthContext} from './auth.ts';
import type {Router,RequestHandler,Request} from 'express';
import {createHash,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {resolveEnvProfile} from './env.ts';

export function canteenPaymentConfigured(){
 return !demoMode()&&process.env.EDUMORA_CANTEEN_PAYMENT_ENABLED==='true'&&!!process.env.MIDTRANS_SERVER_KEY&&
  (resolveEnvProfile()==='production'?process.env.MIDTRANS_ENV==='production':process.env.MIDTRANS_ENV==='sandbox');
}
function provider(){const key=process.env.MIDTRANS_SERVER_KEY;if(!key)throw Error('MIDTRANS_NOT_CONFIGURED');const live=process.env.MIDTRANS_ENV==='production';return {app:'https://app'+(live?'':'.sandbox')+'.midtrans.com',api:'https://api'+(live?'':'.sandbox')+'.midtrans.com',headers:{Authorization:'Basic '+Buffer.from(key+':').toString('base64'),'Content-Type':'application/json',Accept:'application/json'}};}
export function applyCanteenStatus(order:CanteenPayment,data:Record<string,unknown>){
 if(data.order_id!==order.id||Number(data.gross_amount)!==order.amount||(data.currency!==undefined&&data.currency!=='IDR'))throw Error('PROVIDER_MISMATCH');
 const prev=order.status;
 const state=String(data.transaction_status||'');order.providerStatus=state;order.checkedAt=new Date().toISOString();
 const recordTransition=(action:string)=>{
  db.addAuditLog({tenantId:order.tenantId,schoolId:order.schoolId,userId:'SYSTEM_PAYMENT',userName:'Midtrans Reconciler',action,resource:'canteenPayment',resourceId:order.id,details:{previousStatus:prev,nextStatus:order.status,providerStatus:state,amount:order.amount}});
 };
 if(['refund','partial_refund','chargeback','partial_chargeback'].includes(state)){order.status='REVIEW';if(prev!=='REVIEW')recordTransition('CANTEEN_PAYMENT_REVIEW');return;}
 if(state==='settlement'||state==='capture'&&data.fraud_status==='accept'){
  if(order.status==='PENDING'){order.status='PAID';order.paidAt=new Date().toISOString();recordTransition('CANTEEN_PAYMENT_PAID');}
  else if(order.status!=='PAID'){order.status='REVIEW';if(prev!=='REVIEW')recordTransition('CANTEEN_PAYMENT_REVIEW');} // late settlement after release requires manual reconciliation
 }else if(['expire','cancel','deny','failure'].includes(state)&&order.status==='PENDING'){
  for(const line of order.items){const item=db.canteenItems.find(i=>i.id===line.itemId&&i.tenantId===order.tenantId&&i.schoolId===order.schoolId);if(item)item.stock+=line.qty;}
  order.status='CANCELLED';order.releasedAt=new Date().toISOString();recordTransition('CANTEEN_PAYMENT_CANCELLED');
 }else if(state==='capture'&&data.fraud_status==='deny'&&order.status==='PENDING'){order.status='REVIEW';recordTransition('CANTEEN_PAYMENT_REVIEW');}
}
export async function reconcileCanteen(order:CanteenPayment,send=fetch){
 const p=provider();const response=await send(p.api+'/v2/'+encodeURIComponent(order.id)+'/status',{headers:p.headers,redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('PROVIDER_STATUS_FAILED');
 applyCanteenStatus(order,await response.json() as Record<string,unknown>);
}
// The reservation is committed before this worker calls the provider. Never create
// an external order inside the HTTP transaction that creates its local identity.
export async function createCanteenCheckout(order:CanteenPayment,send=fetch){
 if(order.status!=='PENDING'||order.checkoutState!=='CREATING')return false;
  try{
   const p=provider();const response=await send(p.app+'/snap/v1/transactions',{method:'POST',headers:p.headers,redirect:'error',body:JSON.stringify({transaction_details:{order_id:order.id,gross_amount:order.amount},item_details:order.items.map(l=>({id:l.itemId,price:l.price,quantity:l.qty,name:l.name.slice(0,50)})),expiry:{duration:15,unit:'minutes'}}),signal:AbortSignal.timeout(10000)});
   const data=await response.json() as {redirect_url?:string};
   if(!response.ok||!data.redirect_url||new URL(data.redirect_url).origin!==p.app)throw Error('CHECKOUT_FAILED');
   order.paymentUrl=data.redirect_url;order.checkoutState='READY';return true;
  }catch{order.checkoutState='UNKNOWN';return false;}
}
export function attachCanteenPaymentRoutes(router:Router,auth:RequestHandler){
 const visible=(req:Request,o:CanteenPayment)=>{const a=(req as any).auth as AuthContext;return o.tenantId===a.tenantId&&o.schoolId===req.params.schoolId&&(a.role==='STUDENT'?ownsStudent(a,o.studentId):['CANTEEN_OPERATOR','SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role));};
 router.get('/schools/:schoolId/canteen/payment-config',auth,(req,res)=>res.json({data:{enabled:canteenPaymentConfigured(),mode:canteenPaymentConfigured()?(process.env.MIDTRANS_ENV==='production'?'PRODUCTION':'SANDBOX'):demoMode()?'DEMO_WALLET':'NOT_CONFIGURED'}}));
 router.get('/schools/:schoolId/canteen/buyers',auth,(req,res)=>{const a=(req as any).auth as AuthContext;if(!['CANTEEN_OPERATOR','SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role))return deny(res,403,'FORBIDDEN','Akses ditolak.');return res.json({data:db.students.filter(s=>s.tenantId===a.tenantId&&s.schoolId===req.params.schoolId&&s.status==='ACTIVE').map(s=>({studentId:s.id,studentName:s.fullName}))});});
 router.get('/schools/:schoolId/canteen/payments',auth,(req,res)=>res.json({data:db.canteenPayments.filter(o=>visible(req,o)).map(({items,...o})=>({...o,items}))}));
 router.get('/schools/:schoolId/canteen/report',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  if(!['CANTEEN_OPERATOR','SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role))return deny(res,403,'FORBIDDEN','Akses laporan kantin ditolak.');
  const payments=db.canteenPayments.filter(o=>o.tenantId===a.tenantId&&o.schoolId===schoolId);
  const walletOrders=db.canteenOrders.filter(o=>o.tenantId===a.tenantId&&o.schoolId===schoolId);
  const byStatus={PAID:{count:0,amount:0},PENDING:{count:0,amount:0},CANCELLED:{count:0,amount:0},REVIEW:{count:0,amount:0}};
  const itemCounts=new Map<string,{itemId:string;name:string;qty:number;revenue:number}>();
  for(const p of payments){
   const bucket=byStatus[p.status];if(bucket){bucket.count++;bucket.amount+=p.amount;}
   if(p.status==='PAID'){for(const l of p.items){const cur=itemCounts.get(l.itemId)||{itemId:l.itemId,name:l.name,qty:0,revenue:0};cur.qty+=l.qty;cur.revenue+=l.price*l.qty;itemCounts.set(l.itemId,cur);}}
  }
  const walletTotal=walletOrders.reduce((s,o)=>s+o.totalAmount,0);
  for(const o of walletOrders){
   for(const l of o.items){const item=db.canteenItems.find(i=>i.id===l.itemId&&i.tenantId===a.tenantId&&i.schoolId===schoolId);const cur=itemCounts.get(l.itemId)||{itemId:l.itemId,name:item?.name||l.itemId,qty:0,revenue:0};cur.qty+=l.qty;cur.revenue+=l.price*l.qty;itemCounts.set(l.itemId,cur);}
  }
  const topItems=[...itemCounts.values()].sort((x,y)=>y.revenue-x.revenue).slice(0,10);
  return res.json({data:{gateway:byStatus,wallet:{count:walletOrders.length,amount:walletTotal},totalSettledAmount:byStatus.PAID.amount+walletTotal,topItems,gatewayEnabled:canteenPaymentConfigured()}});
 });
 router.post('/schools/:schoolId/canteen/checkout',auth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  if(!canteenPaymentConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Checkout kantin belum diaktifkan.');
  const input=z.object({studentId:z.string(),idempotencyKey:z.string().regex(/^[A-Za-z0-9_-]{16,80}$/),items:z.array(z.object({itemId:z.string(),qty:z.number().int().min(1).max(100)})).min(1).max(30)}).safeParse(req.body);
  if(!input.success)return deny(res,400,'INVALID_ORDER','Pesanan tidak valid.');
  const {studentId,items,idempotencyKey}=input.data;
  if(!db.students.some(s=>s.id===studentId&&s.tenantId===a.tenantId&&s.schoolId===schoolId&&s.status==='ACTIVE')||a.role==='STUDENT'&&!ownsStudent(a,studentId))return deny(res,403,'FORBIDDEN','Siswa tidak tersedia.');
  if(new Set(items.map(x=>x.itemId)).size!==items.length)return deny(res,400,'DUPLICATE_ITEM','Item duplikat.');
  const id='canpay-'+createHash('sha256').update(JSON.stringify([a.tenantId,schoolId,studentId,idempotencyKey])).digest('hex').slice(0,36);
  const old=db.canteenPayments.find(o=>o.id===id);
  if(old){if(JSON.stringify(old.items.map(({itemId,qty})=>({itemId,qty})))!==JSON.stringify(items))return deny(res,409,'IDEMPOTENCY_CONFLICT','Kunci pesanan berbeda.');return res.json({data:old});}
  if(db.canteenPayments.some(o=>o.tenantId===a.tenantId&&o.schoolId===schoolId&&o.studentId===studentId&&o.status==='PENDING'))return deny(res,409,'PAYMENT_PENDING','Selesaikan pesanan sebelumnya.');
  const trusted=items.map(line=>{const item=db.canteenItems.find(i=>i.id===line.itemId&&i.tenantId===a.tenantId&&i.schoolId===schoolId&&i.isAvailable&&i.stock>=line.qty);return item?{itemId:item.id,name:item.name,price:item.price,qty:line.qty}:null;});
  if(trusted.some(x=>!x))return deny(res,409,'OUT_OF_STOCK','Produk tidak tersedia.');
  const lines=trusted.filter(x=>x!==null);const amount=lines.reduce((n,l)=>n+l.price*l.qty,0);
  if(!Number.isSafeInteger(amount)||amount<500||amount>10000000)return deny(res,400,'INVALID_TOTAL','Total transaksi tidak valid.');
  const order:CanteenPayment={id,tenantId:a.tenantId,schoolId,studentId,items:lines,amount,status:'PENDING',createdAt:new Date().toISOString(),checkoutState:'CREATING'};
  for(const l of lines)db.canteenItems.find(i=>i.id===l.itemId&&i.tenantId===a.tenantId&&i.schoolId===schoolId)!.stock-=l.qty;
  db.canteenPayments.push(order);
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'CANTEEN_PAYMENT_RESERVED',resource:'canteenPayment',resourceId:order.id,details:{amount}});
  return res.status(202).json({data:order,message:'Pesanan dicatat; worker menyiapkan checkout.'});
 });
 router.post('/schools/:schoolId/canteen/payments/:paymentId/reconcile',auth,async(req,res)=>{
  const o=db.canteenPayments.find(x=>x.id===req.params.paymentId&&visible(req,x));
  if(!o)return deny(res,404,'NOT_FOUND','Pesanan tidak tersedia.');
  if(!canteenPaymentConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Gateway tidak aktif.');
  if(o.checkoutState==='CREATING')return res.json({data:o});
  try{await reconcileCanteen(o);return res.json({data:o});}catch{return deny(res,502,'PROVIDER_ERROR','Status gateway belum tersedia.');}
 });
 // Midtrans webhook must verify payload signature AND independently fetch provider status.
 router.post('/payments/canteen/midtrans',async(req,res)=>{
  if(!canteenPaymentConfigured())return deny(res,503,'PAYMENT_NOT_CONFIGURED','Gateway tidak aktif.');
  const {order_id,status_code,gross_amount,signature_key}=req.body||{};
  if(typeof order_id!=='string'||typeof status_code!=='string'||typeof gross_amount!=='string'||typeof signature_key!=='string'||!/^[a-f0-9]{128}$/i.test(signature_key))return deny(res,400,'INVALID_SIGNATURE','Notifikasi tidak valid.');
  const expected=createHash('sha512').update(order_id+status_code+gross_amount+process.env.MIDTRANS_SERVER_KEY).digest();
  if(!timingSafeEqual(expected,Buffer.from(signature_key,'hex')))return deny(res,403,'INVALID_SIGNATURE','Notifikasi tidak valid.');
  const o=db.canteenPayments.find(x=>x.id===order_id);if(!o)return deny(res,404,'NOT_FOUND','Pesanan tidak ditemukan.');
  try{await reconcileCanteen(o);return res.json({ok:true});}catch{return deny(res,502,'PROVIDER_ERROR','Ulangi notifikasi.');}
 });
}
