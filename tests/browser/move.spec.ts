import {test,expect,type Page} from '@playwright/test';

async function login(page:Page,email:string){
 await page.goto('/');
 await page.locator('input[name=email]').first().fill(email);
 await page.locator('input[name=password]').first().fill('password123');
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Masuk ke workspace'})).not.toBeVisible();
}
test('Edumora Move admin setup and mobile guardian check-in workflow',async({browser})=>{
 const admin=await browser.newPage({baseURL:'http://127.0.0.1:31699',viewport:{width:1440,height:900}});
 const guardian=await browser.newPage({baseURL:'http://127.0.0.1:31699',viewport:{width:390,height:844}});
 try{
  await login(admin,'kepala.sd@yayasannusantara.org');
  await admin.goto('/#/school/transport_move');
  await expect(admin.getByRole('heading',{name:'Edumora Move',exact:true})).toBeVisible();
  await admin.getByRole('button',{name:'Pengaturan',exact:true}).click();
  await admin.getByLabel('Nama zona').fill('Gerbang A');
  await admin.getByLabel('Kapasitas mobil').fill('2');
  await admin.getByRole('button',{name:'Tambah zona',exact:true}).click();
  await expect(admin.getByText('Gerbang A · 2 mobil')).toBeVisible();
  await login(guardian,'ortu.sarah@gmail.com');
  await guardian.goto('/#/school/transport_move');
  await expect(guardian.getByRole('heading',{name:'Buat penjemputan'})).toBeVisible();
  await guardian.locator('fieldset input[type=checkbox]').first().check();
  await guardian.getByLabel('Nama penjemput sesuai identitas').fill('Wali Kenji');
  await guardian.getByLabel('Nomor polisi').fill('T 1234 TEST');
  await guardian.getByRole('button',{name:'Daftarkan penjemputan'}).click();
  await expect(guardian.getByText('Penjemput: Wali Kenji · T 1234 TEST')).toBeVisible();
  const guardianCard=guardian.locator('article').filter({hasText:'T 1234 TEST'}).first();
  await guardianCard.getByRole('button',{name:'Saya sudah tiba'}).click();
  await expect(guardianCard.getByText('Wali telah mengirim permintaan check-in; menunggu konfirmasi petugas.')).toBeVisible();
  expect(await guardian.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await admin.getByRole('button',{name:'Jemput anak',exact:true}).click();
  await admin.getByRole('button',{name:'Muat ulang'}).click();
  await expect(admin.getByText('Penjemput: Wali Kenji · T 1234 TEST')).toBeVisible();
  const adminCard=admin.locator('article').filter({hasText:'T 1234 TEST'}).first();
  await adminCard.getByRole('button',{name:'Konfirmasi mobil tiba'}).click();
  await adminCard.getByRole('button',{name:'Tandai siap'}).click();
  await adminCard.getByLabel('Zona tersedia').selectOption({label:'Gerbang A'});
  await adminCard.getByRole('button',{name:'Panggil ke zona'}).click();
  await expect(adminCard.getByText('Menuju zona',{exact:true})).toBeVisible();
  await guardian.getByRole('button',{name:'Muat ulang'}).click();
  await expect(guardianCard.getByText('Menuju zona',{exact:true})).toBeVisible();
  const code=await guardianCard.locator('.font-mono').filter({hasText:/^[A-F0-9]{12}$/}).textContent();
  expect(code).toBeTruthy();
  await adminCard.getByLabel('Kode dari penjemput').fill(code!);
  await adminCard.getByLabel('Identitas, kendaraan berhenti dan serah terima telah diverifikasi fisik.').check();
  await adminCard.getByRole('button',{name:'Selesaikan serah terima'}).click();
  await expect(adminCard.getByText('Selesai',{exact:true})).toBeVisible();
 }finally{await admin.close();await guardian.close();}
});
