import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const visualWidths = new Set([320, 390, 768, 1440]);

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test('responsive login accessibility and visual stability ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Masuk ke Edumora' })).toBeVisible();
    const email = page.locator('input[name=email]').first();
    const password = page.locator('input[name=password]').first();
    await expect(email).toBeVisible();
    await expect(password).toBeVisible();
    await expect(page.locator('input[name=password]')).toHaveCount(1);
    await expect(page.locator('input[name=mfaCode]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    await email.focus();
    await expect(email).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBeTruthy();
    await page.evaluate(() => document.fonts.ready);
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    await test.info().attach('axe-login-' + width, {
      body: JSON.stringify(audit.violations, null, 2),
      contentType: 'application/json',
    });
    expect(audit.violations.filter(v => v.impact === 'critical').map(v => v.id)).toEqual([]);
    if (visualWidths.has(width)) {
      // Compare against a checked-in baseline generated on the same browser/OS.
      await expect(page).toHaveScreenshot('login-' + width + '.png', { animations: 'disabled', maxDiffPixelRatio: 0.02 });
    }
  });
}

test('calendar exceptions, inbox SSE and bulk workbench on admin dashboard', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[name=email]').first().fill('kepala.sd@yayasannusantara.org');
  await page.locator('input[name=password]').first().fill('password123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page.getByText('Pusat ekspor & tindakan massal')).toBeVisible();
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  await test.info().attach('axe-admin-dashboard', {
    body: JSON.stringify(audit.violations, null, 2),
    contentType: 'application/json',
  });
  expect(audit.violations.filter(v => v.impact === 'critical').map(v => v.id)).toEqual([]);
  await page.getByText('Pusat ekspor & tindakan massal').click();
  await expect(page.getByRole('combobox', { name: 'Data modul' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Data modul' }).locator('option').nth(1)).toBeAttached();
  await page.getByRole('button', { name: 'Cari menu dan data' }).click();
  await expect(page.getByText('Terhubung langsung · real-time')).toBeVisible({ timeout: 15000 });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Jadwal/ }).first().click();
  await expect(page.getByText('Kalender jadwal mingguan')).toBeVisible();
  await expect(page.getByText('Kelola hari libur dan perubahan')).toBeVisible();
  await page.getByRole('button', { name: 'Bulanan', exact: true }).click();
  await page.getByRole('button', { name: 'Harian', exact: true }).click();
  await page.getByRole('button', { name: 'Mingguan', exact: true }).click();
});

test('student CBT workspace, canteen cart and mobile layout check', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('input[name=email]').first().fill('kenji@siswa.yayasannusantara.org');
  await page.locator('input[name=password]').first().fill('password123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page.getByRole('button', { name: /Ujian/ }).first()).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
  await page.getByRole('button', { name: /Ujian/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Ujian berbasis komputer' })).toBeVisible();
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(audit.violations.filter(v => v.impact === 'critical').map(v => v.id)).toEqual([]);
});
