import type {Plan,SaaSInvoice,Subscription} from './saas-model.ts';
const day=86400000;
// Conservative rule: credit only when the entitlement period can be traced to
// one settled invoice, rather than guessing across stacked or legacy periods.
export function billingQuote(plan:Plan,cycle:'MONTHLY'|'ANNUAL',sub:Subscription,invoices:SaaSInvoice[],now=Date.now()){
 if(['SUSPENDED','CANCELLED'].includes(sub.status))throw Error('MANUAL_PLAN_CHANGE');
 const durationDays=cycle==='ANNUAL'?365:30,baseAmount=cycle==='ANNUAL'?(plan.annualPrice||plan.price*12):plan.price;
 let creditAmount=0;const end=Date.parse(sub.periodEnd);
 const changing=plan.code!==sub.plan&&sub.status==='ACTIVE'&&end>now;
 if(changing){
  const previous=invoices.filter(i=>i.tenantId===sub.tenantId&&i.status==='PAID'&&i.plan===sub.plan&&i.paidAt).sort((a,b)=>Date.parse(b.paidAt!)-Date.parse(a.paidAt!))[0];
  const previousDays=previous?.durationDays||30;
  if(!previous||Math.abs(Date.parse(previous.paidAt!)+previousDays*day-end)>5000)throw Error('MANUAL_PLAN_CHANGE');
  const previousValue=previous.baseAmount??previous.amount;
  if(baseAmount/durationDays<=previousValue/previousDays)throw Error('DOWNGRADE_AT_EXPIRY');
  creditAmount=Math.floor(previousValue*Math.min(1,(end-now)/(previousDays*day)));
  if(baseAmount-creditAmount<1)throw Error('MANUAL_PLAN_CHANGE');
 }
 return {amount:baseAmount-creditAmount,baseAmount,creditAmount,durationDays,expectedPeriodEnd:sub.periodEnd,expectedPlan:sub.plan};
}
