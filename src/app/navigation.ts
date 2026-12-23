export const schoolGroups = [
  { id: 'home', label: 'Beranda', tabs: ['overview'] },
  { id: 'students', label: 'Kesiswaan', tabs: ['students', 'ppdb'] },
  { id: 'academics', label: 'Akademik', tabs: ['timetables', 'attendance', 'grading'] },
  { id: 'learning', label: 'Pembelajaran', tabs: ['lms', 'cbt'] },
  { id: 'finance', label: 'Keuangan', tabs: ['finance', 'budget'] },
  { id: 'people', label: 'SDM', tabs: ['hr_payroll'] },
  { id: 'operations', label: 'Operasional', tabs: ['canteen_wallet', 'library', 'facilities', 'transport_move'] },
  { id: 'wellbeing', label: 'Kesejahteraan', tabs: ['counseling_safety'] },
  { id: 'communication', label: 'Kegiatan & komunikasi', tabs: ['events', 'announcements'] },
  { id: 'website', label: 'Website sekolah', tabs: ['website', 'media'] },
  { id: 'ai', label: 'Portal & AI', tabs: ['portals', 'knowledge'] },
  { id: 'governance', label: 'Tata kelola', tabs: ['analytics', 'accreditation', 'audit', 'modules'] },
] as const;
export type TabId = typeof schoolGroups[number]['tabs'][number];
export const tabModules: Partial<Record<TabId,string[]>> = {
  overview:['M04'], portals:['M21','M22','M29'], students:['M05'], timetables:['M06'],
  attendance:['M07'], lms:['M09'], cbt:['M10'], grading:['M08'], canteen_wallet:['M12','M13','M14'],
  finance:['M11'], hr_payroll:['M16'], library:['M17','M18'], counseling_safety:['M19','M27','M35','M36','M37'],
  transport_move:['M26'], facilities:['M26','M42','M45'], budget:['M44'], accreditation:['M43'], ppdb:['M15'], website:['M24'],
  audit:['M46'], events:['M25'], announcements:['M20'], analytics:['M28'], knowledge:['M47'], media:['M45'],
};
export const admins = ['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'];
export const teachers = ['TEACHER','HOMEROOM_TEACHER'];
export const consumers = ['STUDENT','PARENT_GUARDIAN'];
export const platformRoles = ['PLATFORM_SUPER_ADMIN','PLATFORM_FINANCE','PLATFORM_SUPPORT','PLATFORM_OPS','PLATFORM_SECURITY'] as const;
export const isPlatformRole = (role?: string | null): boolean => !!role && (platformRoles as readonly string[]).includes(role);
export const roleLabels:Record<string,string> = {
  PLATFORM_SUPER_ADMIN:'Super Admin Platform',
  PLATFORM_FINANCE:'Keuangan & Billing',
  PLATFORM_SUPPORT:'Dukungan Tenant',
  PLATFORM_OPS:'Operasional & SRE',
  PLATFORM_SECURITY:'Keamanan & Kepatuhan',
  YAYASAN_ADMIN:'Admin Yayasan',
  SCHOOL_PRINCIPAL:'Kepala Sekolah',
  SCHOOL_ADMIN:'Admin Sekolah',
  HOMEROOM_TEACHER:'Wali Kelas',
  TEACHER:'Guru',
  STUDENT:'Siswa',
  PARENT_GUARDIAN:'Orang Tua',
  LIBRARIAN:'Petugas Perpustakaan',
  CANTEEN_OPERATOR:'Petugas Kantin',
  FINANCE_OFFICER:'Bendahara',
  PICKUP_OFFICER:'Petugas Penjemputan',
  SHUTTLE_DRIVER:'Pengemudi Shuttle',
  SHUTTLE_ASSISTANT:'Pendamping Shuttle'
};
export const shortLabels:Partial<Record<TabId,string>> = {overview:'Beranda',portals:'Beranda',timetables:'Jadwal',attendance:'Presensi',grading:'Nilai',lms:'Belajar',cbt:'Ujian',finance:'Tagihan',students:'Siswa',canteen_wallet:'Kantin',events:'Kegiatan',analytics:'Laporan',announcements:'Info',transport_move:'Jemputan'};
export function canAccess(tab:TabId, role:string, modules:string[]|null, demo=false, school=true):boolean {
  if(!school && tab!=='modules')return false;
  if(isPlatformRole(role)&&!(role==='PLATFORM_SUPER_ADMIN'&&demo))return false;
  const admin=admins.includes(role)||(demo&&role==='PLATFORM_SUPER_ADMIN');
  const teacher=teachers.includes(role);
  const student=role==='STUDENT', parent=role==='PARENT_GUARDIAN';
  const allowed=admin||teacher&&['overview','students','timetables','attendance','lms','cbt','grading','portals','announcements','transport_move'].includes(tab)
    ||student&&['portals','timetables','lms','cbt','events','announcements','library','canteen_wallet'].includes(tab)
    ||role==='LIBRARIAN'&&tab==='library'||role==='CANTEEN_OPERATOR'&&tab==='canteen_wallet'||role==='FINANCE_OFFICER'&&(tab==='finance'||tab==='hr_payroll')
    ||(['PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(role)&&tab==='transport_move')
    ||parent&&['portals','finance','grading','events','announcements','transport_move'].includes(tab);
  if(!allowed)return false;
  if(tab==='modules')return admin;
  if(tab==='library'&&(student||role==='LIBRARIAN'))return !!modules?.includes('M17');
  if(tab==='canteen_wallet'&&(student||role==='CANTEEN_OPERATOR'))return !!modules?.includes('M13');
  if(tab==='portals')return !!modules?.includes(student?'M22':parent?'M21':'M29')||(demo&&role==='PLATFORM_SUPER_ADMIN');
  return (demo&&role==='PLATFORM_SUPER_ADMIN')||!!modules?.some(m=>tabModules[tab]?.includes(m));
}
const primary:Record<string,TabId[]> = {
  STUDENT:['portals','timetables','lms','cbt','events'],
  PARENT_GUARDIAN:['portals','transport_move','grading','finance','events'],
  TEACHER:['overview','attendance','lms','grading','timetables'],
  HOMEROOM_TEACHER:['overview','attendance','lms','grading','timetables'],
  SCHOOL_PRINCIPAL:['overview','students','finance','analytics','attendance'],
  SCHOOL_ADMIN:['overview','students','attendance','finance'],
  YAYASAN_ADMIN:['overview','finance','analytics','students'],
  PLATFORM_SUPER_ADMIN:['overview','modules','audit','analytics']
};
export function mobileTabs(role:string, allowed:TabId[]):TabId[] {
  return [...new Set([...(primary[role]||[]),...allowed])].filter(t=>allowed.includes(t)&&t!=='announcements').slice(0,4);
}
export function defaultTab(role:string):TabId {return ['PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(role)?'transport_move':role==='FINANCE_OFFICER'?'finance':role==='LIBRARIAN'?'library':role==='CANTEEN_OPERATOR'?'canteen_wallet':consumers.includes(role)?'portals':'overview';}
export function groupFor(tab:TabId) {return schoolGroups.find(g=>(g.tabs as readonly string[]).includes(tab));}
export function parseTab(hash:string):TabId|null {
  const match=hash.match(/^#\/school\/([a-z_]+)(?:\?record=[A-Za-z0-9_-]+)?$/);
  return match&&schoolGroups.some(g=>(g.tabs as readonly string[]).includes(match[1]))?match[1] as TabId:null;
}
const segments:Record<TabId,string[]> = {
  overview:['overview','classrooms','lms','cbt','admissions','website','announcements'],
  students:['students','classrooms'], timetables:['timetables','subjects','classrooms'], attendance:['attendance','students','classrooms'],
  lms:['lms','classrooms','subjects'], cbt:['cbt','students','classrooms'], grading:['assessments','grades','report-cards','students','subjects','classrooms'],
  finance:['invoices','students'], canteen_wallet:['wallets','canteen','smart-cards'], hr_payroll:['hr'], library:['library','assets'],
  counseling_safety:['counseling','health','emergency','wellbeing','inclusive'], facilities:['facilities','transport','documents'],
  transport_move:[], budget:['budget'], accreditation:['accreditation'], website:['website'], ppdb:['admissions','classrooms'], portals:['announcements','classrooms','subjects'], modules:[], audit:['audit-logs'], events:[], announcements:['announcements'], analytics:[], knowledge:[], media:[]
};
const segmentModules:Record<string,string>={overview:'M04',classrooms:'M04',subjects:'M04',students:'M05',timetables:'M06',attendance:'M07',assessments:'M08',grades:'M08','report-cards':'M08',lms:'M09',cbt:'M10',invoices:'M11',wallets:'M12',canteen:'M13','smart-cards':'M14',admissions:'M15',hr:'M16',library:'M17',assets:'M18',counseling:'M19',announcements:'M20',website:'M24',transport:'M26',health:'M27',emergency:'M35',wellbeing:'M36',inclusive:'M37',facilities:'M42',accreditation:'M43',budget:'M44',documents:'M45','audit-logs':'M46'};
export function shouldRead(tab:TabId, segment:string, role:string, modules:string[]|null,demo=false){
  if(!segments[tab].includes(segment)||!modules?.includes(segmentModules[segment]))return false;
  if(admins.includes(role)||demo&&role==='PLATFORM_SUPER_ADMIN')return true;
  if(teachers.includes(role))return ['overview','subjects','classrooms','timetables','announcements','lms','students','attendance','assessments','grades','report-cards','cbt'].includes(segment);
  if(role==='FINANCE_OFFICER')return ['invoices','students','hr'].includes(segment);
  if(role==='STUDENT')return ['students','invoices','report-cards','lms','timetables','cbt','announcements'].includes(segment);
  return role==='PARENT_GUARDIAN'&&['students','invoices','report-cards','announcements'].includes(segment);
}
