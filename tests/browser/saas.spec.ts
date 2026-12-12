import {test,expect,type Page} from '@playwright/test';
async function login(page:Page,email:string,password='password123'){
 await page.goto('/');
 await page.locator('input[name=email]').first().fill(email);
 await page.locator('input[name=password]').first().fill(password);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
}
test('owner workspace, billing quote, privacy and logout',async({page})=>{
 const signup=await page.request.post('/api/v1/saas/register',{data:{tenantName:'Browser Test School',slug:'browser-test-owner',name:'Browser Owner',email:'browser-owner@example.org',password:'browser-test-password',school:{name:'Browser School',npsn:'88110001',level:'SD'}}});
 expect(signup.status()).toBe(201);
 await login(page,'browser-owner@example.org','browser-test-password');
 await expect(page.getByRole('heading',{name:'Workspace & Langganan'})).toBeVisible();
 await page.getByRole('button',{name:'Sekolah & onboarding',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Kesiapan onboarding'})).toBeVisible();
 await page.getByRole('button',{name:'Paket & billing',exact:true}).click();
 await page.getByText(/Matriks akses BASIC/).click();
 await expect(page.getByText(/M01/).first()).toBeVisible();
 await page.getByRole('button',{name:'Tagihan bulanan'}).first().click();
 await expect(page.getByText('Estimasi dibayar:',{exact:false})).toBeVisible();
 await page.getByRole('button',{name:'Batal',exact:true}).click();
 await page.getByRole('button',{name:'Keamanan & privasi',exact:true}).click();
 const privacy=page.locator('section').filter({has:page.getByRole('heading',{name:'Hak data pribadi'})});
 await privacy.locator('textarea').fill('Browser E2E test request for my own account');
 await privacy.locator('form').first().getByRole('button').click();
 await expect(privacy.getByText('Browser E2E test request for my own account')).toBeVisible();
 await page.getByRole('button',{name:'Keluar',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Masuk ke workspace'})).toBeVisible();
});
test('school admin opens events and creates activity',async({page})=>{
 await login(page,'kepala.sd@yayasannusantara.org');
 await page.getByRole('button',{name:/Kegiatan & Ekstrakurikuler/}).first().click();
 await expect(page.getByRole('main').getByRole('heading',{name:'Kegiatan & Ekstrakurikuler',exact:true})).toBeVisible();
 await page.locator('input[name=title]').fill('Browser science activity');
 await page.locator('textarea[name=description]').fill('Test event');
 await page.locator('input[name=capacity]').fill('15');
 const start=new Date(Date.now()+2*86400000).toISOString().slice(0,16);
 const end=new Date(Date.now()+3*86400000).toISOString().slice(0,16);
 await page.locator('input[name=startAt]').first().fill(start);await page.locator('input[name=endAt]').first().fill(end);
 await page.getByRole('button',{name:'Buat kegiatan'}).click();
 await expect(page.getByText('Browser science activity',{exact:false})).toBeVisible();
});
test('mobile platform login and operations panel',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'superadmin@edumora.com');
 await expect(page.getByRole('heading',{name:'Platform Control Center'})).toBeVisible();
 await expect(page.getByText('queuedEmail',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Keluar',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Masuk ke workspace'})).toBeVisible();
});
test('school analytics and encrypted offline archive controls',async({page})=>{
 await login(page,'kepala.sd@yayasannusantara.org');
 await expect(page.getByRole('heading',{name:'Analitik sekolah · catatan aktual'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Unduh CSV presensi agregat'})).toBeVisible();
 await page.getByRole('button',{name:/Presensi/}).first().click();
 await expect(page.getByText('Arsip presensi offline terenkripsi',{exact:true})).toBeVisible();
 await page.locator('input[name=phrase]').fill('browser synthetic archive passphrase');
 await page.getByRole('button',{name:'Aktifkan / pulihkan arsip'}).click();
 await expect(page.getByText('Arsip aktif; antrean disimpan terenkripsi di perangkat ini.')).toBeVisible();
});

test('mobile student uses real portal, ordered nav and protected deep link',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'kenji@siswa.yayasannusantara.org');
 await expect(page.getByRole('heading',{name:'Beranda siswa',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Kenji Pratama',exact:true})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'Navigasi utama'});
 await expect(nav.getByRole('button',{name:'Beranda',exact:true})).toBeVisible();
 await expect(nav.getByRole('button',{name:'Belajar',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Portal Orang Tua & Wali'})).toHaveCount(0);
 await nav.getByRole('button',{name:'Jadwal',exact:true}).click();
 await expect(page).toHaveURL(/#\/school\/timetables$/);
 await page.goBack();
 await expect(page.getByRole('heading',{name:'Beranda siswa',exact:true})).toBeVisible();
 await page.evaluate(()=>location.hash='#/school/audit');
 await expect(page).toHaveURL(/#\/school\/portals$/);
 await expect(page.getByText('Pemeriksaan Invarian Otomatis')).toHaveCount(0);
});

test('parent has no publishing or invoice-creation controls; portal shows real child',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'ortu.sarah@gmail.com');
 await expect(page.getByRole('heading',{name:'Beranda orang tua',exact:true})).toBeVisible();
 await expect(page.getByText('Hadir di Sekolah (07:12 WIB)')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Portal Mandiri Siswa'})).toHaveCount(0);
 const nav=page.getByRole('navigation',{name:'Navigasi utama'});
 await nav.getByRole('button',{name:'Tagihan',exact:true}).click();
 await expect(page.getByRole('button',{name:'Terbitkan Tagihan Baru'})).toHaveCount(0);
 await nav.getByRole('button',{name:'Nilai',exact:true}).click();
 await expect(page.getByRole('button',{name:'Terbitkan ke Wali'})).toHaveCount(0);
});

test('teacher sees teacher workspace and favorite menu, no admin dashboard or audit',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'guru.budi@yayasannusantara.org');
 await expect(page.getByRole('heading',{name:'Aktivitas mengajar'})).toBeVisible();
 await expect(page.getByText('Penerimaan SPP Kas')).toHaveCount(0);
 const nav=page.getByRole('navigation',{name:'Navigasi utama'});
 await nav.getByRole('button',{name:'Menu',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Menu workspace'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Audit & Keamanan',exact:true})).toHaveCount(0);
 await dialog.getByRole('button',{name:'Tambah favorit Presensi Digital'}).click();
 await expect(dialog.getByRole('heading',{name:'Favorit',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveCount(0);
 await nav.getByRole('button',{name:'Presensi',exact:true}).click();
 await expect(page.getByRole('combobox',{name:'Sesi presensi'})).toBeVisible();
});

test('mobile layout has no document overflow in key school pages',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'kepala.sd@yayasannusantara.org');
 await expect(page.getByRole('heading',{name:'Analitik sekolah · catatan aktual'})).toBeVisible();
 for(const tab of ['students','timetables','attendance','grading','finance','facilities','portals']){
  await page.evaluate(t=>location.hash='#/school/'+t,tab);
  await expect(page).toHaveURL(new RegExp('#/school/'+tab+'$'));
  await expect(page.locator('main')).toBeVisible();
  await expect(page.getByText('Memuat data operasional...')).toHaveCount(0);
  await expect(page.getByText('Memuat halaman…')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),{message:tab}).toBeLessThanOrEqual(2);
 }
});

test('weekly calendar, gradebook and scoped student record',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'kepala.sd@yayasannusantara.org');
 await page.evaluate(()=>location.hash='#/school/timetables');
 await expect(page.getByRole('heading',{name:'Kalender jadwal mingguan'})).toBeVisible();
 await page.getByRole('button',{name:'Minggu ini'}).click();
 await page.evaluate(()=>location.hash='#/school/grading');
 await expect(page.getByRole('heading',{name:'Matriks nilai kelas'})).toBeVisible();
 await page.evaluate(()=>location.hash='#/school/students');
 await page.getByRole('button',{name:'Kenji Pratama',exact:true}).filter({visible:true}).click();
 const dialog=page.getByRole('dialog',{name:'Detail siswa'});
 await expect(dialog.getByText(/Presensi \(/)).toBeVisible();
 await dialog.getByRole('button',{name:'Tutup detail siswa'}).click();
});

test('student library and private inbox',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await login(page,'kenji@siswa.yayasannusantara.org');
 await page.evaluate(()=>location.hash='#/school/library');
 await expect(page.getByRole('heading',{name:'Perpustakaan',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Riwayat peminjaman'})).toBeVisible();
 await expect(page.getByText('Catat peminjaman')).toHaveCount(0);
 await page.getByRole('navigation',{name:'Navigasi utama'}).getByRole('button',{name:'Menu',exact:true}).click();
 await expect(page.getByRole('heading',{name:/Inbox sekolah/})).toBeVisible();
 await expect(page.getByRole('checkbox',{name:'PUSH',exact:true})).toBeVisible();
});
