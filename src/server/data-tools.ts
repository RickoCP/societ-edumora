import {db} from './db.ts';
import {deny,planFor} from './scope.ts';
import type {AuthContext} from './auth.ts';
import type {Router,RequestHandler} from 'express';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
// Explicit export projections: no credentials, private narrative, health details,
// exam answers, documents, contact data, payment URLs or raw integration payloads.
const registry:Record<string,[string,string]> = {
 academicYears:['M04','id name startDate endDate isActive'],classrooms:['M04','id name gradeLevel'],subjects:['M04','id name code'],students:['M05','id fullName nis status classroomId'],
 timetableSlots:['M06','id classroomId subjectId dayOfWeek startTime endTime roomName'],calendarExceptions:['M06','id date kind title slotId startTime endTime roomName'],teachingJournals:['M06','id classroomId date'],
 attendanceSessions:['M07','id classroomId date sessionType isClosed'],attendanceRecords:['M07','id sessionId studentId status method checkInTime'],
 assessments:['M08','id title classroomId maxScore'],gradeEntries:['M08','id assessmentId studentId score gradedAt'],reportCards:['M08','id studentId classroomId finalAverage predicate status'],
 courseModules:['M09','id title classroomId subjectId'],assignments:['M09','id title classroomId dueDate'],assignmentSubmissions:['M09','id assignmentId studentId status submittedAt'],
 examPapers:['M10','id title classroomId durationMinutes isActive'],examAttempts:['M10','id examPaperId studentId autoScore isFinalized submittedAt'],
 invoices:['M11','id studentId title amountDue amountPaid status dueDate'],walletAccounts:['M12','id studentId balance dailySpendingLimit isFrozen'],walletTransactions:['M12','id studentId type amount createdAt'],
 canteenItems:['M13','id name price stock isAvailable'],canteenOrders:['M13','id studentId totalAmount paymentStatus createdAt'],canteenPayments:['M13','id studentId amount status createdAt paidAt'],smartCards:['M14','id studentId status'],
 admissionPeriods:['M15','id title isOpen startDate endDate quota'],admissionApplications:['M15','id periodId status submittedAt'],employees:['M16','id position employmentType joinedDate'],staffAttendances:['M16','id employeeId date status'],leaveRequests:['M16','id employeeId status startDate endDate'],payrollSlips:['M16','id employeeId periodMonth status paidAt'],
 books:['M17','id title author isbn totalCopies availableCopies'],bookLoans:['M17','id bookId studentId status dueDate returnDate overdueFine'],assetItems:['M18','id name category condition'],assetMaintenances:['M18','id assetId status'],
 counselingCases:['M19','id status'],behaviorRecords:['M19','id date'],announcements:['M20','id title targetRole publishedAt isPinned'],broadcastOutbox:['M20','id channel status sentAt'],
 schoolWebsites:['M24','id isPublished updatedAt'],schoolEvents:['M25','id title kind startAt endAt capacity ticketPrice status'],eventRegistrations:['M25','id eventId status createdAt'],transportRoutes:['M26','id routeName capacity activePassengers'],busPassengers:['M26','id routeId status'],healthProfiles:['M27','id'],clinicVisits:['M27','id visitedAt'],
 schoolKpiSnapshots:['M28','id snapshotDate studentCount teacherCount attendanceRate feeCollectionRate averageGpa'],workflowRules:['M30','id eventTrigger action isActive'],adaptiveSkills:['M31','id subjectId'],portfolioArtifacts:['M32','id category verificationStatus date'],pblProjects:['M33','id title classroomId progressPercent finalScore'],teacherTrainings:['M34','id title cpdHours completionDate'],emergencyDrills:['M35','id drillType totalPresent totalAccounted status initiatedAt'],bullyingReports:['M36','id status reportedAt'],inclusiveIepPlans:['M37','id reviewDate'],parentConferences:['M38','id scheduledTime status'],alumniMembers:['M39','id graduationYear'],
 scholarshipPrograms:['M40','id name'],scholarshipApplications:['M40','id programId status'],storeItems:['M41','id name price stock'],storeOrders:['M41','id totalAmount paymentMethod createdAt'],facilityRooms:['M42','id name capacity isAvailable'],facilityReservations:['M42','id facilityId status date'],accreditationStandards:['M43','id standardCode title selfScore maxScore evidenceCount status'],budgetPlans:['M44','id fiscalYear programName category plannedAmount spentAmount'],documentWorkflows:['M45','id category status createdAt'],mediaAssets:['M45','id contentType size createdAt deletedAt'],auditLogs:['M46','id action resource createdAt'],knowledgeDocuments:['M47','id title category accessRole updatedAt'],earlyWarningSignals:['M48','id status riskLevel detectedAt'],offlineQueueItems:['M49','id syncStatus queuedAt'],integrationConnectors:['M50','id provider status lastSyncAt']
};
const actions:Record<string,string[]>={announcements:['PIN','UNPIN'],canteenItems:['HIDE','SHOW'],bookLoans:['RETURN'],attendanceSessions:['CLOSE'],admissionPeriods:['CLOSE'],smartCards:['BLOCK'],workflowRules:['PAUSE'],facilityRooms:['HIDE','SHOW']};
const roleAllowed=(a:AuthContext,key:string)=>['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(a.role)||a.role==='LIBRARIAN'&&['books','bookLoans'].includes(key)||a.role==='CANTEEN_OPERATOR'&&['canteenItems','canteenOrders','canteenPayments'].includes(key)||a.role==='FINANCE_OFFICER'&&key==='invoices';
const allowed=(a:AuthContext,key:string)=>Object.hasOwn(registry,key)&&roleAllowed(a,key)&&planFor(a.tenantId).modules.includes(registry[key][0]);
const rows=(a:AuthContext,schoolId:string,key:string)=>((db as any)[key] as Record<string,any>[]).filter(r=>r.tenantId===a.tenantId&&r.schoolId===schoolId);
const importable=new Set(['books','canteenItems']);
const bookImportRow=z.object({title:z.string().trim().min(1).max(160),author:z.string().trim().min(1).max(120),isbn:z.string().trim().min(3).max(40),category:z.string().trim().min(1).max(60).default('Umum'),publisher:z.string().trim().max(120).default('Sekolah'),shelfLocation:z.string().trim().max(60).default('Rak Umum'),totalCopies:z.coerce.number().int().min(1).max(500)});
const canteenImportRow=z.object({name:z.string().trim().min(1).max(120),category:z.string().trim().min(1).max(60).default('Makanan'),price:z.coerce.number().int().min(500).max(1000000),stock:z.coerce.number().int().min(0).max(5000)});
export function attachDataTools(router:Router,auth:RequestHandler){
 router.get('/schools/:schoolId/data-tools/catalog',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  if(!Object.keys(registry).some(k=>roleAllowed(a,k)))return deny(res,403,'FORBIDDEN','Akses pusat ekspor ditolak.');
  return res.json({data:Object.entries(registry).filter(([k])=>allowed(a,k)).map(([key,[module,fields]])=>({key,module,fields:fields.split(' '),actions:actions[key]||[],importable:importable.has(key),count:rows(a,req.params.schoolId,key).length}))});
 });
 router.get('/schools/:schoolId/data-tools/export/:key',auth,(req,res)=>{const a=(req as any).auth as AuthContext;const {schoolId,key}=req.params;if(!allowed(a,key))return deny(res,403,'FORBIDDEN','Ekspor tidak tersedia.');
 const p=z.coerce.number().int().min(0).max(1000000).default(0).safeParse(req.query.offset);if(!p.success)return deny(res,400,'INVALID_OFFSET','Offset tidak valid.');
 const all=rows(a,schoolId,key),fields=registry[key][1].split(' ');const data=all.slice(p.data,p.data+500).map(row=>fields.map(f=>typeof row[f]==='string'||typeof row[f]==='number'||typeof row[f]==='boolean'?String(row[f]):''));
 db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'WORKSPACE_EXPORT',resource:key,resourceId:schoolId,details:{count:data.length,offset:p.data}});return res.json({data:{fields,rows:data,next:p.data+data.length<all.length?p.data+data.length:null}});});
 router.post('/schools/:schoolId/data-tools/bulk/:key',auth,(req,res)=>{const a=(req as any).auth as AuthContext;const {schoolId,key}=req.params;
 const p=z.object({ids:z.array(z.string()).min(1).max(200),action:z.string(),confirm:z.boolean().default(false)}).safeParse(req.body);
 if(!allowed(a,key)||!p.success||!actions[key]?.includes(p.data.action))return deny(res,403,'INVALID_ACTION','Tindakan tidak tersedia.');
 const {ids,action}=p.data;const chosen=rows(a,schoolId,key).filter(r=>ids.includes(r.id));
 if(chosen.length!==ids.length||new Set(ids).size!==ids.length||action==='RETURN'&&chosen.some(r=>r.status==='RETURNED'||!db.books.some(b=>b.id===r.bookId&&b.tenantId===a.tenantId&&b.schoolId===schoolId)))return deny(res,409,'INVALID_SELECTION','Pilihan tidak valid atau sudah diproses.');
 if(!p.data.confirm)return res.json({data:{count:chosen.length,action,preview:true}});
 for(const row of chosen){if(action==='PIN'||action==='UNPIN')row.isPinned=action==='PIN';else if(action==='HIDE'||action==='SHOW')row.isAvailable=action==='SHOW';else if(action==='RETURN')db.returnBook(row.id);else if(key==='attendanceSessions'&&action==='CLOSE')row.isClosed=true;else if(key==='admissionPeriods'&&action==='CLOSE')row.isOpen=false;else if(action==='BLOCK')row.status='BLOCKED';else if(action==='PAUSE')row.isActive=false;}
 db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'WORKSPACE_BULK_'+action,resource:key,resourceId:schoolId,details:{ids}});
 return res.json({data:{count:chosen.length,action,preview:false}});
 });
 router.post('/schools/:schoolId/data-tools/import/:key',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const {schoolId,key}=req.params;
  if(!importable.has(key)||!allowed(a,key))return deny(res,403,'FORBIDDEN','Impor tidak tersedia untuk data ini.');
  const payload=z.object({rows:z.array(z.record(z.string(),z.unknown())).min(1).max(200),confirm:z.boolean().default(false)}).safeParse(req.body);
  if(!payload.success)return deny(res,400,'INVALID_IMPORT','Format baris impor tidak valid (1–200 baris).');
  const validRows:any[]=[];const errors:{row:number;message:string}[]=[];const seenKeys=new Set<string>();
  const existingBooks=new Set(db.books.filter(b=>b.tenantId===a.tenantId&&b.schoolId===schoolId).map(b=>b.isbn.toLowerCase()));
  const existingItems=new Set(db.canteenItems.filter(i=>i.tenantId===a.tenantId&&i.schoolId===schoolId).map(i=>i.name.toLowerCase()));
  payload.data.rows.forEach((raw,idx)=>{
   if(key==='books'){
    const parsed=bookImportRow.safeParse(raw);
    if(!parsed.success){errors.push({row:idx+1,message:'Kolom buku tidak valid (title, author, isbn, totalCopies).'});return;}
    const dupKey=parsed.data.isbn.toLowerCase();
    if(existingBooks.has(dupKey)||seenKeys.has(dupKey)){errors.push({row:idx+1,message:'ISBN duplikat: '+parsed.data.isbn});return;}
    seenKeys.add(dupKey);validRows.push(parsed.data);
   }else{
    const parsed=canteenImportRow.safeParse(raw);
    if(!parsed.success){errors.push({row:idx+1,message:'Kolom produk kantin tidak valid (name, price 500–1000000, stock).'});return;}
    const dupKey=parsed.data.name.toLowerCase();
    if(existingItems.has(dupKey)||seenKeys.has(dupKey)){errors.push({row:idx+1,message:'Nama produk sudah terdaftar: '+parsed.data.name});return;}
    seenKeys.add(dupKey);validRows.push(parsed.data);
   }
  });
  if(!payload.data.confirm)return res.json({data:{preview:true,validCount:validRows.length,errorCount:errors.length,errors,sample:validRows.slice(0,10)}});
  if(errors.length||!validRows.length)return deny(res,409,'IMPORT_VALIDATION_FAILED','Perbaiki baris yang bermasalah sebelum menyimpan impor.');
  for(const item of validRows){
   if(key==='books'){
    db.books.push({id:'book_'+randomUUID(),tenantId:a.tenantId,schoolId,title:item.title,author:item.author,isbn:item.isbn,category:item.category,publisher:item.publisher,shelfLocation:item.shelfLocation,totalCopies:item.totalCopies,availableCopies:item.totalCopies});
   }else{
    db.canteenItems.push({id:'item_'+randomUUID(),tenantId:a.tenantId,schoolId,name:item.name,category:item.category,price:item.price,stock:item.stock,isAvailable:true});
   }
  }
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'WORKSPACE_IMPORT',resource:key,resourceId:schoolId,details:{importedCount:validRows.length}});
  return res.status(201).json({data:{preview:false,importedCount:validRows.length}});
 });
}

