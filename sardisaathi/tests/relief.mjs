import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
const base = 'http://127.0.0.1:3000';
try {
  const errors = [];
  const page = async (role, path) => {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(60000);
    await p.goto(base + path);
    await p.getByLabel('Demo role').selectOption(role);
    return p;
  };
  const button = (p, name) => p.getByRole('button', { name, exact: true }).click();
  const see = (p, text) => p.getByText(text).first().waitFor();
  const fit = async (p) =>
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.url());
  const citizen = await page('CITIZEN', '/citizen/report');
  await button(citizen, 'Talk to Saathi');
  await citizen.getByRole('button', { name: 'Start voice call' }).waitFor();
  assert.equal(await citizen.getByRole('button', { name: 'Start voice call' }).count(), 1);
  assert.equal(await citizen.getByRole('button', { name: 'Speak', exact: true }).count(), 0);
  await citizen.locator('textarea').first().fill('An elderly person needs a blanket');
  await button(citizen, 'Suggest needs from description');
  await citizen.getByLabel('Approximate location').fill('Civil Lines station');
  await citizen.getByLabel('People affected').fill('1');
  assert(await citizen.getByLabel('Older adult').isChecked());
  assert(await citizen.getByLabel('Blanket', { exact: true }).isChecked());
  await fit(citizen);
  await button(citizen, 'Review report');
  await button(citizen, 'Confirm and submit');
  await see(citizen, 'Report submitted');
  const [id, token] = await citizen.locator('code.receipt').allTextContents();
  assert(id && token);
  await fit(citizen);
  const admin = await page('ADMIN', '/admin/incidents/' + id);
  await button(admin, 'Verify report');
  const title = 'Blanket run ' + id;
  await admin.getByLabel('Task title').fill(title);
  await admin.getByLabel('Instructions').fill('Coordinate a blanket delivery with the desk.');
  await button(admin, 'Publish task');
  await see(admin, 'Task published');
  const vol = await page('PUBLIC', '/volunteer/tasks');
  await see(vol, 'Volunteer access required');
  await vol.getByLabel('Demo role').selectOption('VOLUNTEER');
  const claim = async (text) => {
    await vol.waitForURL('**/volunteer/tasks');
    await vol.getByLabel('Search tasks').fill(text);
    await vol.getByRole('heading', { name: new RegExp(text) }).waitFor();
    await button(vol, 'Accept task');
    await see(vol, `Can you safely carry out`);
    await button(vol, 'Confirm acceptance');
    await vol.getByText('Accepted · Open assignments').click();
    await vol.waitForURL('**/volunteer/assignments');
    await vol.getByLabel('Search tasks').fill(text);
    await vol.getByRole('heading', { name: new RegExp(text) }).waitFor();
    await button(vol, 'Start task');
    await fit(vol);
  };
  await claim(title);
  await vol.getByText('Record supplies used').click();
  await vol.getByLabel('Blankets', { exact: true }).fill('1');
  await vol.locator('[name=photo]').setInputFiles('docs/screenshots/mobile.png');
  await button(vol, 'Submit evidence for review');
  await see(vol, 'awaiting human verification');
  await button(admin, 'Refresh data');
  await admin.getByLabel(/I reviewed/).check();
  await button(admin, 'Verify resolution');
  await see(admin, 'Assistance verified');
  async function track(ref, secret, status) {
    await citizen.getByText('Track status', { exact: true }).first().click();
    await citizen.getByLabel('Reference').fill(ref);
    await citizen.getByLabel('Private tracking token').fill(secret);
    await button(citizen, 'Check status');
    await see(citizen, status);
    assert(!citizen.url().includes(secret));
  }
  await track(id, token, 'Resolved');
  console.log('OK report, role gate, dispatch, acceptance, evidence, review and tracking');
  await citizen.getByRole('link', { name: 'Donate supplies' }).click();
  await citizen.getByRole('combobox', { name: 'Supply' }).selectOption('BLANKETS');
  await citizen.getByLabel('Quantity').fill('2');
  await citizen.getByLabel('Handover').selectOption('PICKUP');
  const zone = 'Sector ' + Date.now();
  await citizen.getByLabel('Collection zone').fill(zone);
  await button(citizen, 'Review donation');
  await button(citizen, 'Confirm donation');
  await see(citizen, 'Donation registered');
  const [donation, key] = await citizen.locator('code.receipt').allTextContents();
  await admin.getByRole('navigation').getByText('Donations').click();
  const panel = admin.locator('section').filter({ hasText: zone });
  await panel.getByText('Publish pickup').click();
  await see(admin, 'Pickup published');
  await vol.getByRole('link', { name: 'Nearby tasks', exact: true }).click();
  await claim(zone);
  await vol.getByLabel('Items and quantities received').fill('2 blankets');
  await vol.getByLabel('Received at the collection point').check();
  await button(vol, 'Record handover');
  await see(vol, 'Handover recorded');
  await button(vol, 'Blocked or unsafe?');
  await vol
    .getByLabel('Reason for reassignment')
    .fill('Route blocked, requesting coordinator help.');
  await button(vol, 'Request reassignment');
  await see(vol, 'Reassignment requested. Stay safe');
  await button(admin, 'Refresh data');
  await panel.locator('[name=quantity0]').fill('2');
  await panel.locator('[type=checkbox]').check();
  await panel.getByText('Submit verification').click();
  await see(admin, 'Review recorded');
  await track(donation, key, 'Rewarded');
  await citizen.getByRole('link', { name: 'SardiPoints' }).click();
  await see(citizen, donation);
  await fit(citizen);
  await vol.getByRole('link', { name: 'Availability', exact: true }).click();
  await vol.getByRole('combobox', { name: 'Availability' }).selectOption('yes');
  await vol.getByLabel('Travel radius').fill('6');
  await button(vol, 'Save availability');
  await see(vol, 'Available · North Delhi');
  await button(vol, 'Talk to Seva');
  await button(vol, 'Use text instead');
  await vol.getByLabel('Conversation message').fill('my assignments');
  await button(vol, 'Send reply');
  await vol.locator('.agent-transcript .agent-user').getByText('my assignments').waitFor();
  await vol
    .locator('.agent-transcript')
    .getByText('No matching tasks', { exact: false })
    .or(vol.locator('.agent-tasks'))
    .first()
    .waitFor();
  await citizen.getByRole('link', { name: 'Find shelter' }).click();
  await see(citizen, 'Civil Lines Community Hall');
  await fit(citizen);
  assert.deepEqual(errors, []);
  console.log('OK donation pickup, handover, verified points, shelters and mobile widths');
} finally {
  await browser.close();
}
