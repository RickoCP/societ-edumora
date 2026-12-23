import type {PoolClient} from 'pg';
import {schema} from './schema.ts';
import {createHash} from 'node:crypto';
import {isPlatformRole} from '../platform-roles.ts';
export type Snapshot=Record<string,any[]>;
const ident=(value:string)=>'"'+value.replaceAll('"','""')+'"';
const table=(name:string)=>'edumora.'+ident(name);
const columns=(name:string)=>Object.keys(schema[name].fields);
const role='edumora_tenant_runtime';
const controlRole='edumora_control_runtime';
export async function enterControlScope(client:PoolClient){
 await client.query('SET LOCAL ROLE '+controlRole);
}
async function inboxTriggers(client:PoolClient){
 await client.query("CREATE OR REPLACE FUNCTION edumora.signal_inbox() RETURNS trigger LANGUAGE plpgsql AS $$ DECLARE tid text; BEGIN tid := COALESCE(CASE WHEN TG_OP='DELETE' THEN OLD.\"tenantId\" ELSE NEW.\"tenantId\" END, ''); PERFORM pg_notify('edumora_inbox', tid); RETURN NULL; END; $$");
 for(const name of ['announcements','broadcastOutbox','workspacePreferences']){
  await client.query('DROP TRIGGER IF EXISTS signal_inbox ON '+table(name));
  await client.query('CREATE TRIGGER signal_inbox AFTER INSERT OR UPDATE OR DELETE ON '+table(name)+' FOR EACH ROW EXECUTE FUNCTION edumora.signal_inbox()');
 }
}
async function configureControlRole(client:PoolClient){
 await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='edumora_control_runtime') THEN CREATE ROLE edumora_control_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$");
 const r=await client.query('SELECT rolsuper,rolbypassrls,rolcreaterole,rolcreatedb,rolcanlogin FROM pg_roles WHERE rolname=$1',[controlRole]);
 if(!r.rowCount||Object.values(r.rows[0]).some(Boolean))throw Error('Unsafe control role');
 await client.query('GRANT '+controlRole+' TO CURRENT_USER');
 await client.query('GRANT USAGE ON SCHEMA edumora TO '+controlRole);
 await client.query('GRANT SELECT ON edumora.schema_version TO '+controlRole);
 for(const name of Object.keys(schema)){
  await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON '+table(name)+' TO '+controlRole);
  if(scoped(name)&&!privateTables.has(name)){
   await client.query('DROP POLICY IF EXISTS control_plane ON '+table(name));
   await client.query('CREATE POLICY control_plane ON '+table(name)+' TO '+controlRole+' USING (true) WITH CHECK (true)');
  }
 }
 const login=process.env.EDUMORA_RUNTIME_DB_ROLE;
 if(login){
  const check=await client.query('SELECT rolsuper,rolbypassrls,rolcreaterole,rolcreatedb,rolinherit,rolcanlogin FROM pg_roles WHERE rolname=$1',[login]);
  const row=check.rows[0];
  if(!row||!row.rolcanlogin||row.rolsuper||row.rolbypassrls||row.rolcreaterole||row.rolcreatedb||row.rolinherit)throw Error('Runtime login must be pre-provisioned and unprivileged');
  const owned=await client.query("SELECT 1 FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid JOIN pg_roles r ON c.relowner=r.oid WHERE n.nspname='edumora' AND r.rolname=$1 UNION ALL SELECT 1 FROM pg_namespace n JOIN pg_roles r ON n.nspowner=r.oid WHERE n.nspname='edumora' AND r.rolname=$1",[login]);
  if(owned.rowCount)throw Error('Runtime login cannot own Edumora objects');
  await client.query('GRANT '+role+', '+controlRole+' TO '+ident(login));
 }
}
export async function assertRuntimeLogin(client:PoolClient){
 if(!process.env.EDUMORA_RUNTIME_DB_ROLE)return;
 const r=await client.query('SELECT current_user AS login');
 if(r.rows[0].login!==process.env.EDUMORA_RUNTIME_DB_ROLE)throw Error('Wrong runtime database login');
 await client.query('BEGIN');
 try{await enterControlScope(client);await client.query('SELECT version FROM edumora.schema_version');await client.query('SET LOCAL ROLE '+role);}
 finally{await client.query('ROLLBACK');}
}
const privateTables=new Set(['identityChallenges','mfaProfiles','emailJobs']);
const scoped=(name:string)=>'tenantId' in schema[name].fields||['tenants','studentGuardians','users'].includes(name);
const key=(name:string,row:any)=>JSON.stringify(schema[name].key.map(k=>row[k]));
async function createMoveIndexes(client:PoolClient){
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS move_fare_route_uq ON edumora."moveFares" ("tenantId","schoolId","routeId")');
 await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS move_payment_pending_uq ON edumora."movePayments" ("tenantId","schoolId","studentId",period) WHERE status='PENDING'`);
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS move_receipt_uq ON edumora."moveOfflineReceipts" ("tenantId","schoolId","userId","clientId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS move_eta_uq ON edumora."moveTrafficEstimates" ("tripId","studentId")');
 await client.query('CREATE INDEX IF NOT EXISTS move_event_at ON edumora."moveDeviceEvents" ("tenantId","schoolId",at)');
}
async function addEventConstraints(client:PoolClient){
 await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='school_events_scope_uq') THEN ALTER TABLE edumora."schoolEvents" ADD CONSTRAINT school_events_scope_uq UNIQUE ("tenantId","schoolId",id); END IF; END $$`);
 await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='event_reg_event_fk') THEN ALTER TABLE edumora."eventRegistrations" ADD CONSTRAINT event_reg_event_fk FOREIGN KEY ("tenantId","schoolId","eventId") REFERENCES edumora."schoolEvents"("tenantId","schoolId",id) DEFERRABLE INITIALLY DEFERRED; END IF; END $$`);
 await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='event_reg_student_fk') THEN ALTER TABLE edumora."eventRegistrations" ADD CONSTRAINT event_reg_student_fk FOREIGN KEY ("tenantId","schoolId","studentId") REFERENCES edumora.students("tenantId","schoolId",id) DEFERRABLE INITIALLY DEFERRED; END IF; END $$`);
 await client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='event_reg_guardian_fk') THEN ALTER TABLE edumora."eventRegistrations" ADD CONSTRAINT event_reg_guardian_fk FOREIGN KEY ("tenantId","guardianId") REFERENCES edumora.guardians("tenantId",id) DEFERRABLE INITIALLY DEFERRED; END IF; END $$`);
 await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS event_reg_active_unique ON edumora."eventRegistrations" ("eventId","studentId") WHERE status<>'CANCELLED'`);
}
async function applySchemaV11Hardening(client:PoolClient){
 await client.query('ALTER TABLE edumora.employees ADD COLUMN IF NOT EXISTS "fullName" text, ADD COLUMN IF NOT EXISTS email text');
 // Hot-path operational & RLS indexes
 await client.query('CREATE INDEX IF NOT EXISTS memberships_tenant_user ON edumora.memberships ("tenantId","userId")');
 await client.query('CREATE INDEX IF NOT EXISTS memberships_user_tenant ON edumora.memberships ("userId","tenantId")');
 await client.query('CREATE INDEX IF NOT EXISTS students_tenant_school_class ON edumora.students ("tenantId","schoolId","classroomId")');
 await client.query('CREATE INDEX IF NOT EXISTS invoices_tenant_school_student_status ON edumora.invoices ("tenantId","schoolId","studentId",status)');
 await client.query('CREATE INDEX IF NOT EXISTS exam_attempts_finalized ON edumora."examAttempts" ("isFinalized")');
 await client.query('CREATE INDEX IF NOT EXISTS email_jobs_queue ON edumora."emailJobs" (status,"nextAttemptAt")');
 await client.query('CREATE INDEX IF NOT EXISTS broadcast_outbox_queue ON edumora."broadcastOutbox" ("deliveryMode",status,"nextAttemptAt")');
 await client.query('CREATE INDEX IF NOT EXISTS ai_usage_tenant_month ON edumora."aiUsageEntries" ("tenantId",month)');
 await client.query('CREATE INDEX IF NOT EXISTS audit_logs_tenant_created ON edumora."auditLogs" ("tenantId","createdAt")');
 await client.query('CREATE INDEX IF NOT EXISTS wallet_tx_scope_wallet ON edumora."walletTransactions" ("tenantId","schoolId","walletId")');
 // Domain uniqueness invariants
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS attendance_session_student_uq ON edumora."attendanceRecords" ("sessionId","studentId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS invoices_school_number_uq ON edumora.invoices ("schoolId","invoiceNumber")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS grades_assessment_student_uq ON edumora."gradeEntries" ("assessmentId","studentId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS exam_attempts_paper_student_uq ON edumora."examAttempts" ("examPaperId","studentId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS wallets_school_student_uq ON edumora."walletAccounts" ("schoolId","studentId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS books_school_isbn_uq ON edumora.books ("schoolId",isbn)');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS employees_school_nip_uq ON edumora.employees ("schoolId",nip)');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS media_assets_active_sha_uq ON edumora."mediaAssets" ("tenantId","schoolId",sha256) WHERE "deletedAt" IS NULL');
 // Composite parent unique constraints required for tenant+school-scoped FKs
 const addUq=async(conname:string,tbl:string)=>client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='${conname}') THEN ALTER TABLE ${table(tbl)} ADD CONSTRAINT ${conname} UNIQUE ("tenantId","schoolId",id); END IF; END $$`);
 await addUq('attendance_sessions_scope_uq','attendanceSessions');
 await addUq('assessments_scope_uq','assessments');
 await addUq('exam_papers_scope_uq','examPapers');
 await addUq('wallet_accounts_scope_uq','walletAccounts');
 await addUq('books_scope_uq','books');
 await addUq('knowledge_docs_scope_uq','knowledgeDocuments');
 // Guarded domain foreign keys (DEFERRABLE INITIALLY DEFERRED for snapshot/upsert compatibility)
 const addFk=async(conname:string,from:string,cols:string[],to:string,target:string[])=>client.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='${conname}') THEN ALTER TABLE ${table(from)} ADD CONSTRAINT ${conname} FOREIGN KEY (${cols.map(ident).join(',')}) REFERENCES ${table(to)} (${target.map(ident).join(',')}) DEFERRABLE INITIALLY DEFERRED; END IF; END $$`);
 await addFk('invoices_student_fk','invoices',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('wallets_student_fk','walletAccounts',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('wallet_tx_wallet_fk','walletTransactions',['tenantId','schoolId','walletId'],'walletAccounts',['tenantId','schoolId','id']);
 await addFk('canteen_pay_student_fk','canteenPayments',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('att_rec_session_fk','attendanceRecords',['tenantId','schoolId','sessionId'],'attendanceSessions',['tenantId','schoolId','id']);
 await addFk('att_rec_student_fk','attendanceRecords',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('grade_assessment_fk','gradeEntries',['tenantId','schoolId','assessmentId'],'assessments',['tenantId','schoolId','id']);
 await addFk('grade_student_fk','gradeEntries',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('attempt_paper_fk','examAttempts',['tenantId','schoolId','examPaperId'],'examPapers',['tenantId','schoolId','id']);
 await addFk('attempt_student_fk','examAttempts',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('loan_book_fk','bookLoans',['tenantId','schoolId','bookId'],'books',['tenantId','schoolId','id']);
 await addFk('loan_student_fk','bookLoans',['tenantId','schoolId','studentId'],'students',['tenantId','schoolId','id']);
 await addFk('chunk_doc_fk','knowledgeChunks',['tenantId','schoolId','documentId'],'knowledgeDocuments',['tenantId','schoolId','id']);
}
const condition=(name:string)=>name==='tenants'?'"id" = current_setting(\'edumora.tenant_id\',true)':name==='studentGuardians'?'"studentId" IN (SELECT id FROM edumora.students WHERE "tenantId" = current_setting(\'edumora.tenant_id\',true)) AND "guardianId" IN (SELECT id FROM edumora.guardians WHERE "tenantId" = current_setting(\'edumora.tenant_id\',true))':name==='users'?'"id" IN (SELECT "userId" FROM edumora.memberships WHERE "tenantId" = current_setting(\'edumora.tenant_id\',true))':'"tenantId" = current_setting(\'edumora.tenant_id\',true)';
async function createListIndexes(client:PoolClient){
 for(const [name,spec] of Object.entries(schema))if(spec.fields.tenantId&&spec.fields.schoolId)await client.query('CREATE INDEX IF NOT EXISTS '+ident('list_'+name.toLowerCase())+' ON '+table(name)+' ("tenantId","schoolId","_position",'+spec.key.map(ident).join(',')+')');
}
async function applySchemaV14ControlCenter(client:PoolClient){
 await client.query('ALTER TABLE edumora.tenants ADD COLUMN IF NOT EXISTS notes text, ADD COLUMN IF NOT EXISTS "customLimits" jsonb, ADD COLUMN IF NOT EXISTS "archivedAt" text, ADD COLUMN IF NOT EXISTS "retentionPurgeAfter" text, ADD COLUMN IF NOT EXISTS "aiThrottled" boolean');
 await client.query('ALTER TABLE edumora."saasInvoices" ADD COLUMN IF NOT EXISTS "settlementMethod" text, ADD COLUMN IF NOT EXISTS "manualReference" text, ADD COLUMN IF NOT EXISTS "settledBy" text, ADD COLUMN IF NOT EXISTS "resolvedNote" text, ADD COLUMN IF NOT EXISTS "couponCode" text, ADD COLUMN IF NOT EXISTS "discountAmount" double precision, ADD COLUMN IF NOT EXISTS "taxAmount" double precision, ADD COLUMN IF NOT EXISTS "invoiceNumber" text');
 await client.query('ALTER TABLE edumora."supportTickets" ADD COLUMN IF NOT EXISTS priority text, ADD COLUMN IF NOT EXISTS category text, ADD COLUMN IF NOT EXISTS "assigneeId" text, ADD COLUMN IF NOT EXISTS "slaDueAt" text, ADD COLUMN IF NOT EXISTS "firstResponseAt" text, ADD COLUMN IF NOT EXISTS "resolvedAt" text, ADD COLUMN IF NOT EXISTS replies jsonb');
 await client.query('ALTER TABLE edumora."persistedSessions" ADD COLUMN IF NOT EXISTS "impersonatedBy" text, ADD COLUMN IF NOT EXISTS "impersonationReason" text, ADD COLUMN IF NOT EXISTS "impersonationReadOnly" boolean, ADD COLUMN IF NOT EXISTS "createdAt" text');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS platform_feature_flag_key_uq ON edumora."platformFeatureFlags" (key)');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS platform_coupon_code_uq ON edumora."platformCoupons" (upper(code))');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS tenant_sso_config_uq ON edumora."tenantSsoConfigs" ("tenantId",issuer)');
 await client.query('REVOKE INSERT, UPDATE, DELETE ON edumora."tenantSsoConfigs" FROM '+role);
}
export async function createRelationalSchema(client:PoolClient){
 await client.query('CREATE SCHEMA IF NOT EXISTS edumora');
 await client.query("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='edumora_tenant_runtime') THEN CREATE ROLE edumora_tenant_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$");
 const roleInfo=await client.query('SELECT rolsuper,rolbypassrls,rolcreaterole,rolcanlogin FROM pg_roles WHERE rolname=$1',[role]);
 if(!roleInfo.rowCount||Object.values(roleInfo.rows[0]).some(Boolean))throw Error('Unsafe tenant role');
 await client.query('GRANT edumora_tenant_runtime TO CURRENT_USER');
 await client.query('GRANT USAGE ON SCHEMA edumora TO edumora_tenant_runtime');
 await client.query('CREATE TABLE IF NOT EXISTS edumora.schema_version (id integer PRIMARY KEY CHECK(id=1),version integer NOT NULL)');
 const version=await client.query('SELECT version FROM edumora.schema_version WHERE id=1');
 if(version.rowCount){
  let v=version.rows[0].version;
  if(v<1||v>14)throw Error('Unsupported relational schema version');
  const add=async(name:string)=>{
   const spec=schema[name];const defs=Object.entries(spec.fields).map(([column,[type,nullable]])=>ident(column)+' '+type+(nullable?'':' NOT NULL'));
   const constraints=['PRIMARY KEY (id)','FOREIGN KEY ("tenantId") REFERENCES edumora.tenants(id) DEFERRABLE INITIALLY DEFERRED'];
   if('schoolId' in spec.fields)constraints.push('FOREIGN KEY ("tenantId","schoolId") REFERENCES edumora.schools("tenantId",id) DEFERRABLE INITIALLY DEFERRED');
   await client.query('CREATE TABLE IF NOT EXISTS '+table(name)+' ('+[...defs,'"_position" integer NOT NULL',...constraints].join(',')+')');
   await client.query('CREATE INDEX IF NOT EXISTS '+ident('idx_'+name.toLowerCase()+'_tenant')+' ON '+table(name)+' ("tenantId")');
   if('schoolId' in spec.fields)await client.query('CREATE INDEX IF NOT EXISTS '+ident('idx_'+name.toLowerCase()+'_tenant_school')+' ON '+table(name)+' ("tenantId","schoolId")');
   await client.query('ALTER TABLE '+table(name)+' ENABLE ROW LEVEL SECURITY');
   await client.query('DROP POLICY IF EXISTS tenant_isolation ON '+table(name));
   await client.query('CREATE POLICY tenant_isolation ON '+table(name)+' TO '+role+' USING ('+condition(name)+') WITH CHECK ('+condition(name)+')');
   await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON '+table(name)+' TO '+role);
  };
  const addGlobal=async(name:string)=>{
   const spec=schema[name];const defs=Object.entries(spec.fields).map(([column,[type,nullable]])=>ident(column)+' '+type+(nullable?'':' NOT NULL'));
   const pk='PRIMARY KEY ('+spec.key.map(ident).join(',')+')';
   await client.query('CREATE TABLE IF NOT EXISTS '+table(name)+' ('+[...defs,'"_position" integer NOT NULL',pk].join(',')+')');
   await client.query('GRANT SELECT ON '+table(name)+' TO '+role);
  };
  if(v===1){await add('mediaAssets');v=2;}
  if(v===2){await add('privacyRequests');await add('domainClaims');await client.query('CREATE UNIQUE INDEX IF NOT EXISTS domain_claims_domain_uq ON edumora."domainClaims"(domain)');v=3;}
  if(v===3){await add('schoolEvents');await add('eventRegistrations');await addEventConstraints(client);v=4;}
  if(v===4){await client.query('ALTER TABLE edumora."saasInvoices" ADD COLUMN IF NOT EXISTS "baseAmount" double precision, ADD COLUMN IF NOT EXISTS "creditAmount" double precision, ADD COLUMN IF NOT EXISTS "expectedPeriodEnd" text, ADD COLUMN IF NOT EXISTS "expectedPlan" text');v=5;}
  if(v===5){
   await add('tenantAddons');await add('aiUsageEntries');
   await client.query('ALTER TABLE edumora."saasInvoices" ADD COLUMN IF NOT EXISTS "appliedPeriodStart" text, ADD COLUMN IF NOT EXISTS "appliedPeriodEnd" text');
   await client.query('ALTER TABLE edumora."mediaAssets" ADD COLUMN IF NOT EXISTS "deletedAt" text, ADD COLUMN IF NOT EXISTS "purgeAfter" text');
   v=6;
  }
  if(v===6){
   await client.query('ALTER TABLE edumora."saasInvoices" ADD COLUMN IF NOT EXISTS "addonKind" text, ADD COLUMN IF NOT EXISTS "addonQuantity" double precision, ADD COLUMN IF NOT EXISTS "addonDays" double precision');
   await add('knowledgeChunks');await add('ssoBindings');
   await client.query('ALTER TABLE edumora."persistedSessions" ADD COLUMN IF NOT EXISTS "ssoTenantId" text');
   await client.query('ALTER TABLE edumora."broadcastOutbox" ADD COLUMN IF NOT EXISTS "deliveryMode" text, ADD COLUMN IF NOT EXISTS attempts double precision, ADD COLUMN IF NOT EXISTS "nextAttemptAt" double precision');
   v=7;
  }
  if(v===7){await client.query('ALTER TABLE edumora."schoolEvents" ADD COLUMN IF NOT EXISTS "ticketPrice" double precision');v=8;}
  if(v===8){await add('workspacePreferences');v=9;}
  if(v===9){await add('canteenPayments');await add('calendarExceptions');v=10;}
  if(v===10){await applySchemaV11Hardening(client);v=11;}
  if(v===11){for(const name of ['moveSettings','pickupZones','pickupSlots','pickupRequests','shuttleTrips'])await add(name);await client.query('ALTER TABLE edumora."busPassengers" ADD COLUMN IF NOT EXISTS "stopLocation" jsonb');v=12;}
  if(v===12){for(const name of ['moveDevices','moveDeviceEvents','moveFares','movePayments','moveOfflineReceipts','moveTrafficEstimates'])await add(name);await client.query('ALTER TABLE edumora."moveSettings" ADD COLUMN IF NOT EXISTS "trafficEnabled" boolean');await client.query('ALTER TABLE edumora."pickupRequests" ADD COLUMN IF NOT EXISTS "calledAt" text');v=13;}
  if(v===13){
   for(const name of ['platformFeatureFlags','platformAnnouncements','platformCoupons','platformSettings'])await addGlobal(name);
   await add('tenantSsoConfigs');
   await applySchemaV14ControlCenter(client);
   v=14;
  }
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS sso_binding_subject ON edumora."ssoBindings" ("tenantId",issuer,subject)');
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS sso_binding_user ON edumora."ssoBindings" ("tenantId","userId")');
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS workspace_pref_unique ON edumora."workspacePreferences" ("tenantId","schoolId","userId")');
  await client.query('CREATE INDEX IF NOT EXISTS calendar_exceptions_date ON edumora."calendarExceptions" ("tenantId","schoolId",date)');
  await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS canteen_pending_unique ON edumora."canteenPayments" ("tenantId","schoolId","studentId") WHERE status='PENDING'`);
  await createMoveIndexes(client);await createListIndexes(client);
  await client.query('REVOKE INSERT, UPDATE, DELETE ON edumora."tenantAddons" FROM '+role);
  await client.query('UPDATE edumora.schema_version SET version=$1 WHERE id=1',[v]);await configureControlRole(client);await inboxTriggers(client);return;
 }
 for(const [name,spec] of Object.entries(schema)){
  const defs=Object.entries(spec.fields).map(([column,[type,nullable]])=>ident(column)+' '+type+(nullable?'':' NOT NULL'));
  await client.query('CREATE TABLE '+table(name)+' ('+ [...defs,'"_position" integer NOT NULL','PRIMARY KEY ('+spec.key.map(ident).join(',')+')'].join(',')+')');
  if('tenantId' in spec.fields)await client.query('CREATE INDEX ON '+table(name)+' ("tenantId")');
  if('schoolId' in spec.fields)await client.query('CREATE INDEX ON '+table(name)+' ("tenantId","schoolId")');
 }
 const fk=async(from:string,cols:string[],to:string,target:string[])=>client.query('ALTER TABLE '+table(from)+' ADD FOREIGN KEY ('+cols.map(ident).join(',')+') REFERENCES '+table(to)+' ('+target.map(ident).join(',')+') DEFERRABLE INITIALLY DEFERRED');
 await client.query('ALTER TABLE edumora.schools ADD UNIQUE ("tenantId",id), ADD UNIQUE ("tenantId",npsn)');
 await client.query('CREATE UNIQUE INDEX ON edumora.users (lower(email))');
 await client.query('ALTER TABLE edumora.tenants ADD UNIQUE (slug)');
 await client.query('ALTER TABLE edumora.students ADD UNIQUE ("tenantId","schoolId",id), ADD UNIQUE ("schoolId",nis)');
 await client.query('ALTER TABLE edumora.classrooms ADD UNIQUE ("tenantId","schoolId",id)');
 await client.query('ALTER TABLE edumora."academicYears" ADD UNIQUE ("tenantId","schoolId",id)');
 await client.query('ALTER TABLE edumora.guardians ADD UNIQUE ("tenantId",id)');
 for(const [name,spec] of Object.entries(schema)){
  if('tenantId' in spec.fields)await fk(name,['tenantId'],'tenants',['id']);
  if('schoolId' in spec.fields)await fk(name,['tenantId','schoolId'],'schools',['tenantId','id']);
 }
 await fk('memberships',['userId'],'users',['id']);await fk('persistedSessions',['userId'],'users',['id']);
 await fk('guardians',['userId'],'users',['id']);await fk('students',['userId'],'users',['id']);
 await fk('classrooms',['tenantId','schoolId','academicYearId'],'academicYears',['tenantId','schoolId','id']);
 await fk('students',['tenantId','schoolId','classroomId'],'classrooms',['tenantId','schoolId','id']);
 await fk('studentGuardians',['studentId'],'students',['id']);await fk('studentGuardians',['guardianId'],'guardians',['id']);
 await client.query('ALTER TABLE edumora."studentGuardians" ADD UNIQUE ("studentId","guardianId")');
 // Independent guard on guardian link scope, also applies to control-plane writes.
 await client.query(`CREATE FUNCTION edumora.validate_guardian_link() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM edumora.students s JOIN edumora.guardians g ON g."tenantId"=s."tenantId" WHERE s.id=NEW."studentId" AND g.id=NEW."guardianId") THEN RAISE EXCEPTION 'Guardian tenant mismatch' USING ERRCODE='23503'; END IF; RETURN NEW; END $$`);
 await client.query('CREATE CONSTRAINT TRIGGER guardian_scope AFTER INSERT OR UPDATE ON edumora."studentGuardians" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION edumora.validate_guardian_link()');
 for(const name of Object.keys(schema)){
  if(privateTables.has(name))continue;
  if(scoped(name)){
   await client.query('ALTER TABLE '+table(name)+' ENABLE ROW LEVEL SECURITY');
   await client.query('CREATE POLICY tenant_isolation ON '+table(name)+' TO '+role+' USING ('+condition(name)+') WITH CHECK ('+condition(name)+')');
   await client.query('GRANT SELECT'+(name==='users'?'':',INSERT,UPDATE,DELETE')+' ON '+table(name)+' TO '+role);
  }else await client.query('GRANT SELECT ON '+table(name)+' TO '+role);
 }
 await client.query('CREATE UNIQUE INDEX ON edumora."domainClaims"(domain)');
 await addEventConstraints(client);
 await applySchemaV11Hardening(client);
 await applySchemaV14ControlCenter(client);
 await client.query('INSERT INTO edumora.schema_version VALUES (1,14)');
 await client.query('REVOKE INSERT, UPDATE, DELETE ON edumora."tenantAddons" FROM '+role);
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS sso_binding_subject ON edumora."ssoBindings" ("tenantId",issuer,subject)');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS sso_binding_user ON edumora."ssoBindings" ("tenantId","userId")');
 await client.query('CREATE UNIQUE INDEX IF NOT EXISTS workspace_pref_unique ON edumora."workspacePreferences" ("tenantId","schoolId","userId")');
 await client.query('CREATE INDEX IF NOT EXISTS calendar_exceptions_date ON edumora."calendarExceptions" ("tenantId","schoolId",date)');
 await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS canteen_pending_unique ON edumora."canteenPayments" ("tenantId","schoolId","studentId") WHERE status='PENDING'`);
 await createMoveIndexes(client);await createListIndexes(client);await configureControlRole(client);await inboxTriggers(client);
}
export async function lookupMoveDeviceScope(client:PoolClient,path:string,authorization:string|undefined):Promise<string|null>{
 const device=path.match(/^\/move-devices\/([A-Za-z0-9_-]{1,120})\/telemetry$/)?.[1],token=authorization?.match(/^Bearer (move_[a-f0-9]{64})$/)?.[1];
 if(!device||!token)return null;
 const hash=createHash('sha256').update(token).digest('hex');
 const result=await client.query('SELECT "tenantId" FROM edumora."moveDevices" WHERE id=$1 AND "keyHash"=$2 AND active=true',[device,hash]);
 return result.rows[0]?.tenantId||null;
}
export async function lookupTenantScope(client:PoolClient,authorization:string|undefined):Promise<string|null>{
 if(!authorization?.startsWith('Bearer '))return null;
 const hash=createHash('sha256').update(authorization.slice(7)).digest('hex');
 const result=await client.query('SELECT "tenantId",role FROM edumora."persistedSessions" WHERE "tokenHash"=$1 AND "expiresAt">$2',[hash,Date.now()]);
 const session=result.rows[0];
 if(!session||isPlatformRole(session.role))return null;
 return session.tenantId;
}
export async function enterTenantScope(client:PoolClient,tenantId:string){
 await client.query("SELECT set_config('edumora.tenant_id',$1,true)",[tenantId]);
 await client.query('SET LOCAL ROLE '+role);
}
const snapshotPositions=new WeakMap<Snapshot,Record<string,Map<string,number>>>();
export async function readRelational(client:PoolClient,tenantScope=false,collections?:ReadonlySet<string>):Promise<Snapshot>{
 // Read each entity table; database policy limits its rows when tenant role is active.
 const entries:Array<[string,any[]]>=[];
 const posTables:Record<string,Map<string,number>>={};
 for(const name of Object.keys(schema)){
  if(collections&&!collections.has(name)||tenantScope&&privateTables.has(name)){entries.push([name,[]]);continue;}
  const result=await client.query('SELECT '+columns(name).map(ident).join(',')+',"_position" AS "__edumora_pos" FROM '+table(name)+' ORDER BY "_position",'+schema[name].key.map(ident).join(','));
  const posMap=new Map<string,number>();
  const rows=result.rows.map((r:any)=>{
   const pos=Number(r.__edumora_pos);
   delete r.__edumora_pos;
   posMap.set(key(name,r),pos);
   return r;
  });
  posTables[name]=posMap;
  entries.push([name,rows]);
 }
 const snap=Object.fromEntries(entries);
 snapshotPositions.set(snap,posTables);
 return snap;
}
function assignPositions(name:string,next:any[],prior:Map<string,{row:any;pos:number}>):number[]{
 // Preserve existing _position values for surviving rows when their relative order is unchanged,
 // turning .unshift() and .push() into O(1) SQL writes instead of O(N) full-table rewrites.
 const surviving:Array<{idx:number;pos:number}>=[];
 for(let i=0;i<next.length;i++){
  const prev=prior.get(key(name,next[i]));
  if(prev)surviving.push({idx:i,pos:prev.pos});
 }
 if(surviving.length===0)return next.map((_,i)=>i);
 let monotonic=true;
 for(let s=1;s<surviving.length;s++){
  if(surviving[s].pos<=surviving[s-1].pos){monotonic=false;break;}
 }
 if(!monotonic)return next.map((_,i)=>i);
 const out=new Array<number>(next.length);
 for(const s of surviving)out[s.idx]=s.pos;
 // Fill newly prepended rows before the first surviving row
 const first=surviving[0];
 for(let i=0;i<first.idx;i++)out[i]=first.pos-(first.idx-i);
 // Fill newly inserted rows between surviving rows if integer gap permits
 for(let s=1;s<surviving.length;s++){
  const a=surviving[s-1],b=surviving[s];
  const gapCount=b.idx-a.idx-1;
  if(gapCount>0){
   if(b.pos-a.pos<=gapCount)return next.map((_,i)=>i);
   for(let j=1;j<=gapCount;j++)out[a.idx+j]=a.pos+j;
  }
 }
 // Fill newly appended rows after the last surviving row
 const last=surviving[surviving.length-1];
 for(let i=last.idx+1;i<next.length;i++)out[i]=last.pos+(i-last.idx);
 return out;
}
export async function writeRelational(client:PoolClient,before:Snapshot,after:Snapshot,collections?:ReadonlySet<string>){
 const posTables=snapshotPositions.get(before);
 for(const [name,spec] of Object.entries(schema)){
  if(collections&&!collections.has(name))continue;
  const old=before[name]||[],next=after[name]||[];
  const posMap=posTables?.[name];
  const prior=new Map(old.map((row,i)=>{const k=key(name,row);return [k,{row,pos:posMap?.get(k)??i}];}));
  const targetPos=assignPositions(name,next,prior);
  const keys=new Set<string>();
  for(const [idx,row] of next.entries()){
   const k=key(name,row);if(keys.has(k))throw Error('Duplicate key in '+name);keys.add(k);
   const position=targetPos[idx];
   const previous=prior.get(k);
   if(previous&&JSON.stringify(previous.row)===JSON.stringify(row)&&previous.pos===position)continue;
   const cols=columns(name);
   if(Object.keys(row).some(c=>!cols.includes(c)))throw Error('Unknown persisted field: '+name);
   const values=cols.map(c=>spec.fields[c][0]==='jsonb'&&row[c]!=null?JSON.stringify(row[c]):row[c]??null);
   const all=[...cols,'_position'];
   await client.query('INSERT INTO '+table(name)+' ('+all.map(ident).join(',')+') VALUES ('+all.map((_,i)=>'$'+(i+1)).join(',')+') ON CONFLICT ('+spec.key.map(ident).join(',')+') DO UPDATE SET '+all.filter(c=>!spec.key.includes(c)).map(c=>ident(c)+'=EXCLUDED.'+ident(c)).join(','),[...values,position]);
  }
  for(const row of old)if(!keys.has(key(name,row)))await client.query('DELETE FROM '+table(name)+' WHERE '+spec.key.map((k,i)=>ident(k)+'=$'+(i+1)).join(' AND '),spec.key.map(k=>row[k]));
 }
}
export async function hasRelational(client:PoolClient){return !!(await client.query("SELECT to_regclass('edumora.schema_version') AS name")).rows[0].name;}
