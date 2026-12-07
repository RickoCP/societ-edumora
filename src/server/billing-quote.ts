import type {Plan,SaaSInvoice,Subscription} from './saas-model.ts';
const day=86400000;
// Walk backwards over contiguous, settled entitlement periods. Never guess a
// period boundary; legacy invoices without an exact trace still require review.
export function billingQuote(plan:Plan,cycle:'MONTHLY'|'ANNUAL',sub:Subscription,invoices:SaaSInvoice[],now=Date.now()){
 if(['SUSPENDED','CANCELLED'].includes(sub.status))throw Error('MANUAL_PLAN_CHANGE');
 const durationDays=cycle==='ANNUAL'?365:30,baseAmount=cycle==='ANNUAL'?(plan.annualPrice||plan.price*12):plan.price;
 let creditAmount=0;const end=Date.parse(sub.periodEnd);
 const changing=plan.code!==sub.plan&&sub.status==='ACTIVE'&&end>now;
 if(changing){
  const paid=invoices.filter(i=>i.tenantId===sub.tenantId&&!i.addonKind&&i.status==='PAID'&&i.plan===sub.plan&&i.paidAt);
  let boundary=end,segments=0;const seen=new Set<string>();
  while(boundary>now){
   const candidates=paid.filter(i=>{
    const e=i.appliedPeriodEnd?Date.parse(i.appliedPeriodEnd):Date.parse(i.paidAt!)+(i.durationDays||30)*day;
    return !seen.has(i.id)&&Math.abs(e-boundary)<=5000;
   });
   if(candidates.length!==1||++segments>36)throw Error('MANUAL_PLAN_CHANGE');
   const p=candidates[0],days=p.durationDays||30,value=p.baseAmount??p.amount;
   const start=p.appliedPeriodStart?Date.parse(p.appliedPeriodStart):Date.parse(p.paidAt!);
   if(!Number.isFinite(start)||start>=boundary||Math.abs(start+days*day-boundary)>5000||!Number.isSafeInteger(value)||value<=0)throw Error('MANUAL_PLAN_CHANGE');
   if(baseAmount/durationDays<=value/days)throw Error('DOWNGRADE_AT_EXPIRY');
   creditAmount+=Math.floor(value*Math.min(1,(boundary-Math.max(now,start))/(days*day)));
   seen.add(p.id);boundary=start;
  }
  if(baseAmount-creditAmount<1)throw Error('MANUAL_PLAN_CHANGE');
 }
 return {amount:baseAmount-creditAmount,baseAmount,creditAmount,durationDays,expectedPeriodEnd:sub.periodEnd,expectedPlan:sub.plan};
}
