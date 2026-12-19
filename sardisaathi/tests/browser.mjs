import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const webUrl = process.env.TEST_WEB_URL || 'http://127.0.0.1:3000';
const apiUrl = process.env.TEST_API_URL || 'http://127.0.0.1:4000';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
  const errors = [];
  page.on('pageerror', (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on('response', (r) => {
    if (r.url().includes('127.0.0.1') && r.status() >= 400) console.error(r.status(), r.url());
  });
  page.setDefaultTimeout(18000);
  const role = (r) => page.getByLabel('Demo role').selectOption(r);
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const nav = async (name) => {
    await click('Open admin navigation');
    await page.getByRole('dialog', { name: 'Admin navigation' })
      .getByRole('link', { name, exact: true }).click();
  };
  const see = async (label) => {
    await page.getByText(label, { exact: false }).first().waitFor();
    console.log('OK', label);
  };
  const fits = async () => {
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Horizontal overflow at ' + page.url(),
    );
  };
  const shot = async (file) => {
    await page.waitForTimeout(800);
    await fits();
    if (process.env.CAPTURE)
      await page.screenshot({ path: process.env.CAPTURE + '/' + file + '.png', fullPage: true });
  };
  try {
    await page.goto(webUrl + '/');
    await see('Local shelters');
    await shot('public');
    await role('ADMIN');
    await see('Priority incidents');
    await page.locator('.leaflet-container').waitFor();
    await shot('overview');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('mobile');
    await page.setViewportSize({ width: 1360, height: 900 });
    await nav('Incidents');
    await see('Incident queue');
    const api = await page.context().request;
    const citizen = { 'x-dev-role': 'CITIZEN', 'x-dev-user-id': 'citizen-demo-1' };
    const coordinator = { 'x-dev-role': 'ADMIN', 'x-dev-user-id': 'admin-demo-1' };
    const areaId = 'delhi-north-demo';
    const location = 'Browser test report ' + Date.now();
    const report = await api.post(apiUrl + '/incidents', {
      headers: citizen,
      data: {
        areaId,
        approximateLocation: location,
        description: 'Browser test request for a blanket',
        sourceChannel: 'WEB_FORM',
        needTypes: ['BLANKET'],
      },
    });
    assert(report.ok());
    const { incidentId } = await report.json();
    await page.locator('.incident').filter({ hasText: location }).click({ timeout: 10000 });
    await see('Review & dispatch');
    await click('Verify report');
    await see('Task title');
    await page.getByLabel('Instructions').fill('Coordinate with the local relief team.');
    await click('Publish task');
    await see('Track dispatch');
    const headers = { 'x-dev-role': 'VOLUNTEER', 'x-dev-user-id': 'vol-demo-1' };
    const url = apiUrl + '/tasks/';
    const response = await api.get(url + 'nearby?areaId=delhi-north-demo', { headers });
    const task = (await response.json()).items.find((t) => t.incidentId === incidentId);
    assert(task);
    const endpoint = url + task.taskId;
    assert(
      (
        await api.post(endpoint + '/accept', { headers, data: { explicitConfirmation: true } })
      ).ok(),
    );
    assert(
      (await api.patch(endpoint + '/status', { headers, data: { status: 'IN_PROGRESS' } })).ok(),
    );
    assert(
      (
        await api.post(endpoint + '/complete', {
          headers,
          data: { evidenceObjectKey: 'evidence/example.jpg' },
        })
      ).ok(),
    );
    await click('Refresh data');
    await see('Demo evidence reference');
    await page.locator('input[type=checkbox]').check();
    await click('Verify resolution');
    await see('Assistance verified');
    await nav('Dispatch');
    await see('Coordinate with the local relief team.');
    await nav('Donations');
    await page.waitForURL('**/admin/donations');
    const collectionZone = 'Browser test collection ' + Date.now();
    const gift = await api.post(apiUrl + '/donations', {
      headers: citizen,
      data: {
        areaId,
        collectionZone,
        handoverMethod: 'DROP_OFF',
        items: [{ category: 'BLANKETS', quantity: 4, condition: 'NEW', unit: 'pieces' }],
      },
    });
    assert(gift.ok());
    const { donationId } = await gift.json();
    const donation = page.locator('section').filter({
      has: page.getByRole('heading', { name: collectionZone, exact: true }),
    });
    await donation.getByRole('button', { name: 'Confirm physical receipt' }).waitFor({ timeout: 10000 });
    assert((await api.post(apiUrl + '/donations/' + donationId + '/handover', {
      headers: coordinator,
      data: { receivedAtCollectionPoint: true },
    })).ok());
    await donation.locator('[name=quantity0]').fill('2', { timeout: 10000 });
    await donation.locator('input[type=checkbox]').check();
    await donation.getByRole('button', { name: 'Submit verification' }).click();
    await see('120 prototype SardiPoints');
    await nav('Shelters');
    await see('Inventory');
    await page.locator('[name=delta]').first().fill('3');
    await page.locator('[name=reason]').first().fill('Test receipt');
    await click('Adjust stock');
    await see('Stock updated');
    await nav('Analytics');
    await see('Reports over seven days');
    await page.setViewportSize({ width: 360, height: 760 });
    await fits();
    await role('CITIZEN');
    await see('Coordinator access required');
    await page.getByText('Return home').click();
    await click('Open citizen services');
    const citizenDrawer = page.getByRole('dialog', { name: 'Citizen services' });
    await citizenDrawer.getByRole('link', { name: 'SardiPoints' }).waitFor();
    await click('Close citizen services');
    await citizenDrawer.waitFor({ state: 'hidden' });
    await fits();
    await role('VOLUNTEER');
    await see('Your shift');
    assert.equal(await page.getByLabel('Demo role').locator('option[value="SHELTER_OPERATOR"]').count(), 0);
    await role('ADMIN');
    await see('Priority incidents');
    await page.getByLabel('Area', { exact: true }).selectOption('delhi-east-demo');
    await see('No reports match this view');
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(page.url(), (await page.locator('body').innerText()).slice(0, 900));
    throw e;
  }
} finally {
  await browser.close();
}
