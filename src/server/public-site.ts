import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import type {Router,RequestHandler,Request} from 'express';
import {db} from './db.ts';
import {deny,planFor,tenantActive} from './scope.ts';
import type {AuthContext} from './auth.ts';
const escape=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const schoolScope=(req:Request)=>{
 const tenant=db.tenants.find(t=>t.slug===req.params.slug&&tenantActive(t.id));
 const school=tenant&&db.schools.find(s=>s.id===req.params.schoolId&&s.tenantId===tenant.id);
 const site=school&&db.schoolWebsites.find(s=>s.schoolId===school.id&&s.tenantId===tenant!.id&&s.isPublished);
 return tenant&&school&&site&&planFor(tenant.id).modules.includes('M24')?{tenant,school,site}:null;
};
const openPeriod=(p:{isOpen:boolean;startDate:string;endDate:string})=>{const date=new Date().toISOString().slice(0,10);return p.isOpen&&p.startDate<=date&&p.endDate>=date;};
const application=z.object({periodId:z.string().max(100),candidateName:z.string().trim().min(2).max(100),candidateNisn:z.string().regex(/^\d{0,10}$/).default(''),guardianName:z.string().trim().min(2).max(100),guardianPhone:z.string().regex(/^[+\d ()-]{8,24}$/),chosenLevel:z.string().trim().min(1).max(20),consent:z.union([z.literal(true),z.literal('true')])});
export function attachPublicSite(router:Router,requireAuth:RequestHandler){
 router.get('/public/domain/:domain',(req,res)=>{
  const domain=req.params.domain.toLowerCase();
  const claim=db.domainClaims.find(d=>d.domain===domain&&d.status==='VERIFIED');
  const tenant=claim&&db.tenants.find(t=>t.id===claim.tenantId&&tenantActive(t.id));
  const site=claim&&tenant&&db.schoolWebsites.find(s=>s.schoolId===claim.schoolId&&s.tenantId===tenant.id&&s.isPublished);
  if(!claim||!tenant||!site||!planFor(tenant.id).modules.includes('M24'))return deny(res,404,'NOT_FOUND','Domain tidak tersedia.');
  return res.redirect(302,'/api/v1/public/sites/'+encodeURIComponent(tenant.slug)+'/'+encodeURIComponent(claim.schoolId));
 });
 router.get('/public/sites/:slug/:schoolId',(req,res)=>{
  const scoped=schoolScope(req);if(!scoped)return deny(res,404,'NOT_FOUND','Website belum diterbitkan.');
  const {tenant,school,site}=scoped;const branding=db.saasSettings.find(s=>s.tenantId===tenant.id);
  const periods=planFor(tenant.id).modules.includes('M15')?db.admissionPeriods.filter(p=>p.schoolId===school.id&&p.tenantId===tenant.id&&openPeriod(p)):[];
  const color=/^#[a-fA-F0-9]{6}$/.test(branding?.primaryColor||'')?branding!.primaryColor:'#312e81';
  const href='/api/v1/public/sites/'+encodeURIComponent(tenant.slug)+'/'+encodeURIComponent(school.id)+'/admissions';
  const ppdb=periods.length?`<section><h2>Pendaftaran siswa baru</h2><p>Data yang dimasukkan akan diproses sekolah untuk seleksi penerimaan siswa. Hubungi sekolah untuk informasi hak dan retensi data.</p><form action="${href}" method="post"><label>Periode<select name="periodId" required>${periods.map(p=>`<option value="${escape(p.id)}">${escape(p.title)}</option>`).join('')}</select></label><label>Nama calon siswa<input name="candidateName" required maxlength="100"></label><label>NISN (opsional)<input name="candidateNisn" inputmode="numeric" maxlength="10"></label><label>Nama wali<input name="guardianName" required maxlength="100"></label><label>Nomor telepon wali<input name="guardianPhone" type="tel" required maxlength="24"></label><label>Jenjang<input name="chosenLevel" required value="${escape(school.level)}"></label><label><input type="checkbox" name="consent" value="true" required> Saya wali yang berwenang dan menyetujui pengolahan data untuk pendaftaran.</label><button>Daftar</button></form></section>`:'';
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.type('html').send(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(site.siteTitle)}</title><style>body{margin:0;font:16px/1.6 system-ui,sans-serif;color:#172033;background:#f6f7fa}header{background:${color};color:white;padding:2rem max(5vw,16px)}main{max-width:850px;margin:auto;padding:16px}section{background:white;border-radius:12px;padding:24px;margin:16px 0}form{display:grid;gap:10px}label{display:grid;gap:4px}input,select,button{font:inherit;padding:10px;border:1px solid #ccd0d8;border-radius:6px}input[type=checkbox]{width:20px}button{background:${color};color:white;border:0}h1,p{overflow-wrap:anywhere}</style></head><body><header><p>${escape(branding?.displayName||school.name)}</p><h1>${escape(site.heroTitle)}</h1><p>${escape(site.heroSubtitle)}</p></header><main><section><h2>Tentang sekolah</h2><p>${escape(site.aboutText)}</p><p>${escape(school.address)}</p></section>${ppdb}<section><h2>Kontak</h2><p>${escape(site.contactPhone)} · ${escape(site.contactEmail)}</p></section></main></body></html>`);
 });
 router.post('/public/sites/:slug/:schoolId/admissions',(req,res)=>{
  const scoped=schoolScope(req);if(!scoped||!planFor(scoped.tenant.id).modules.includes('M15'))return deny(res,404,'NOT_FOUND','Pendaftaran tidak tersedia.');
  const p=application.safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_INPUT','Data pendaftaran atau persetujuan tidak valid.');
  const period=db.admissionPeriods.find(x=>x.id===p.data.periodId&&x.tenantId===scoped.tenant.id&&x.schoolId===scoped.school.id&&openPeriod(x));if(!period)return deny(res,409,'PERIOD_CLOSED','Periode pendaftaran ditutup.');
  const rows=db.admissionApplications.filter(a=>a.periodId===period.id&&a.tenantId===scoped.tenant.id&&a.status!=='REJECTED');
  if(rows.length>=period.quota)return deny(res,409,'PERIOD_FULL','Kuota pendaftaran penuh.');
  if(p.data.candidateNisn&&rows.some(r=>r.candidateNisn===p.data.candidateNisn))return deny(res,409,'DUPLICATE_APPLICATION','Pendaftaran sudah tercatat.');
  const {consent,...fields}=p.data;const registrationNumber='PPDB-'+randomUUID().slice(0,16).toUpperCase();
  db.admissionApplications.push({id:randomUUID(),tenantId:scoped.tenant.id,schoolId:scoped.school.id,registrationNumber,...fields,status:'SUBMITTED',submittedAt:new Date().toISOString()});
  return res.status(201).json({data:{registrationNumber,status:'SUBMITTED'}});
 });
 router.post('/schools/:schoolId/admissions/periods',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  const p=z.object({title:z.string().trim().min(3).max(100),academicYear:z.string().regex(/^\d{4}\/\d{4}$/),startDate:z.iso.date(),endDate:z.iso.date(),quota:z.number().int().positive().max(10000),isOpen:z.boolean().default(false)}).safeParse(req.body);
  if(!p.success||p.data.startDate>p.data.endDate)return deny(res,400,'INVALID_INPUT','Periode tidak valid.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId,...p.data};db.admissionPeriods.push(row);return res.status(201).json({data:row});
 });
}
