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
 await expect(page.getByRole('heading',{name:'Kesiapan onboarding'})).toBeVisible();
 await page.getByText(/Matriks akses BASIC/).click();
 await expect(page.getByText(/M01/).first()).toBeVisible();
 await page.getByRole('button',{name:'Tagihan bulanan'}).first().click();
 await expect(page.getByText('Estimasi dibayar:',{exact:false})).toBeVisible();
 await page.getByRole('button',{name:'Batal',exact:true}).click();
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
 await page.locator('input[name=startAt]').fill(start);await page.locator('input[name=endAt]').fill(end);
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
