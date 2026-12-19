import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
const base = process.env.TEST_WEB_URL || 'http://127.0.0.1:3000';
const apiUrl = process.env.TEST_API_URL || 'http://127.0.0.1:4000';
try {
  const errors = [];
  const queueConnections = new WeakSet();
  const page = async (role, path) => {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (response) => {
      if (response.url() === apiUrl + '/local-queue-updates' && response.status() === 200 &&
          response.request().method() === 'GET') queueConnections.add(p);
    });
    p.setDefaultTimeout(60000);
    await p.goto(base + path);
    if (role === 'CITIZEN') await p.getByRole('button', { name: 'Demo sign in' }).click();
    else if (role !== 'PUBLIC') await p.getByLabel('Demo role').selectOption(role);
    return p;
  };
  const button = (p, name) => p.getByRole('button', { name, exact: true }).click();
  const see = (p, text) => p.getByText(text).first().waitFor();
  const fit = async (p) =>
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.url());
  const fitAcrossWidths = async (p) => {
    for (const width of [320, 768, 1440, 390]) {
      await p.setViewportSize({ width, height: 844 });
      await fit(p);
    }
  };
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
  await citizen.locator('input[type=file]').setInputFiles('docs/screenshots/mobile.png');
  await button(citizen, 'Review report');
  await citizen.getByAltText('Selected attachment').waitFor();
  await button(citizen, 'Confirm and submit');
  await see(citizen, 'Report submitted');
  const [id, token] = await citizen.locator('code.receipt').allTextContents();
  assert(id && token);
  await fit(citizen);
  const admin = await page('ADMIN', '/admin/incidents/' + id);
  const photoLink = admin.getByRole('link', { name: 'View private photo' });
  await photoLink.waitFor();
  const image = await admin.request.get(await photoLink.getAttribute('href'));
  assert.equal(image.headers()['content-type'], 'image/png');
  const publicReport = await admin.request.get(`${apiUrl}/incidents/${id}`, { headers: { 'x-tracking-token': token } });
  assert(publicReport.ok());
  assert(!('photoUrl' in await publicReport.json()));
  await button(admin, 'Verify report');
  const dispatch = await page('ADMIN', '/admin/volunteers');
  const availability = dispatch.locator('section').filter({
    has: dispatch.getByRole('heading', { name: 'Volunteer availability' }),
  });
  const volunteerRow = availability.locator('.row').filter({ hasText: 'Aarav' });
  const title = 'Blanket run ' + id;
  await admin.getByLabel('Task title').fill(title);
  await admin.getByLabel('Instructions').fill('Coordinate a blanket delivery with the desk.');
  await button(admin, 'Publish task');
  await see(admin, 'Task published');
  const vol = await page('PUBLIC', '/volunteer/tasks');
  await see(vol, 'Volunteer access required');
  await vol.getByLabel('Demo role').selectOption('VOLUNTEER');
  await vol.getByRole('button', { name: /^Go (on|off) duty$/ }).waitFor();
  if (await vol.getByRole('button', { name: 'Go on duty' }).count()) await button(vol, 'Go on duty');
  await button(vol, 'Go off duty');
  await see(vol, 'Off duty · existing assignments stay with you');
  await volunteerRow.getByText('Off duty', { exact: true }).waitFor({ timeout: 10000 });
  await button(vol, 'Go on duty');
  await see(vol, 'Available for dispatch');
  await volunteerRow.getByText('On duty', { exact: true }).waitFor({ timeout: 10000 });
  if (process.env.TEST_REQUIRE_STREAM) {
    assert(queueConnections.has(vol), 'Volunteer has a push connection');
    assert(queueConnections.has(dispatch), 'Dispatch has a push connection');
    assert(queueConnections.has(admin), 'Incident review has a push connection');
  }
  const claim = async (text) => {
    await vol.waitForURL('**/volunteer/tasks');
    await vol.getByLabel('Search tasks').fill(text);
    await vol.getByRole('heading', { name: new RegExp(text) }).waitFor();
    await button(vol, 'Accept task');
    await see(vol, `Can you safely carry out`);
    await button(vol, 'Confirm acceptance');
    await vol.getByRole('button', { name: /Active assignments/, pressed: true }).waitFor();
    await vol.getByLabel('Search tasks').fill(text);
    await vol.getByRole('heading', { name: new RegExp(text) }).waitFor();
    await button(vol, 'Start task');
    await fit(vol);
  };
  async function track(ref, secret, status) {
    await citizen.getByRole('link', { name: 'Home', exact: true }).click();
    await citizen.getByRole('link', { name: 'Track status', exact: true }).click();
    await citizen.getByLabel('Reference').fill(ref);
    await citizen.getByLabel('Private tracking token').fill(secret);
    await button(citizen, 'Check status');
    await see(citizen, status);
    assert(!citizen.url().includes(secret));
    await fit(citizen);
  }
  await claim(title);
  await volunteerRow.getByText('1 active', { exact: true }).waitFor({ timeout: 10000 });
  await button(vol, 'Blocked or unsafe?');
  await vol.getByLabel('What blocked the handoff?').selectOption('PARTIAL_DELIVERY');
  assert(await vol.getByRole('button', { name: 'Report blocked handoff' }).isDisabled());
  await vol.getByLabel(/Items and quantities delivered/).fill('One blanket delivered. One still needed.');
  await fitAcrossWidths(vol);
  const blockedAt = performance.now();
  await button(vol, 'Report blocked handoff');
  await see(vol, 'Blocked handoff reported');
  const blockedQueue = dispatch.locator('section').filter({
    has: dispatch.getByRole('heading', { name: 'Blocked handoffs' }),
  });
  const blockedCard = blockedQueue.locator('.task').filter({ hasText: title });
  await blockedCard.getByText('Only some supplies were delivered').waitFor({ timeout: 10000 });
  console.log(`Blocked handoff appeared in Dispatch in ${Math.round(performance.now() - blockedAt)} ms`);
  await fit(vol);
  await track(id, token, 'Coordinator following up');
  assert.equal(await citizen.getByText('One blanket delivered', { exact: false }).count(), 0);
  await fit(dispatch);
  await blockedCard.getByRole('link', { name: /Review blocked task/ }).click();
  await see(dispatch, 'One blanket delivered. One still needed.');
  dispatch.once('dialog', (dialog) => dialog.accept());
  await button(dispatch, 'Return to dispatch');
  await see(dispatch, 'Report reopened for dispatch');
  const previousAttempt = dispatch.locator('section').filter({
    has: dispatch.getByRole('heading', { name: 'Previous blocked handoff' }),
  });
  await previousAttempt.getByText('One blanket delivered. One still needed.').waitFor();
  const retryTitle = 'Remaining blanket ' + id;
  await dispatch.getByLabel('Task title').fill(retryTitle);
  await dispatch.getByLabel('Instructions').fill('Deliver the remaining blanket.');
  await button(dispatch, 'Publish task');
  await see(dispatch, 'Task published');
  await vol.getByRole('button', { name: /Available tasks/ }).click();
  await claim(retryTitle);

  await vol.getByLabel('Blankets handed over').fill('1');
  await vol.locator('[name=photo]').setInputFiles('docs/screenshots/mobile.png');
  await vol.getByAltText('Handoff photo preview').waitFor();
  await button(vol, 'Remove photo');
  await button(vol, 'Open camera');
  await vol.getByLabel('Camera preview').waitFor();
  await fitAcrossWidths(vol);
  await button(vol, 'Take photo');
  await vol.getByAltText('Handoff photo preview').waitFor();
  await vol.getByLabel('Camera preview').waitFor({ state: 'detached' });
  await vol.getByLabel(/I completed the assigned handoff/).check();
  await fitAcrossWidths(vol);
  const submittedAt = performance.now();
  await button(vol, 'Submit handoff for review');
  await see(vol, 'Handoff submitted');
  await admin.getByText('Volunteer reported a completed handoff').waitFor({ timeout: 10000 });
  await see(admin, 'Blankets · 1 piece');
  const handoffEvidence = await admin.getByRole('link', { name: /Review private evidence/ }).getAttribute('href');
  assert(handoffEvidence);
  const handoffPhoto = await admin.request.get(handoffEvidence);
  assert.equal(handoffPhoto.headers()['content-type'], 'image/jpeg');
  const preview = admin.getByAltText('Submitted handoff photo');
  await preview.waitFor();
  await admin.waitForFunction(() => {
    const image = document.querySelector('img[alt="Submitted handoff photo"]');
    return image?.complete && image.naturalWidth > 0;
  }, undefined, { timeout: 10000 });
  console.log(`Handoff photo appeared in Admin review in ${Math.round(performance.now() - submittedAt)} ms`);
  const previewUrl = await preview.getAttribute('src');
  const nearby = await page('VOLUNTEER', '/volunteer/tasks');
  if (process.env.TEST_REQUIRE_STREAM) {
    await nearby.getByText('Live updates connected').waitFor();
  }
  await dispatch.getByRole('link', { name: /Track dispatch/ }).click();
  await dispatch.getByText('Publish a standalone task', { exact: true }).click();
  const standaloneTitle = 'Standalone supplies ' + id;
  await dispatch.getByLabel('Title', { exact: true }).fill(standaloneTitle);
  await dispatch.getByLabel('Instructions', { exact: true }).fill('Help the coordinator prepare winter supplies.');
  await dispatch.getByRole('combobox', { name: 'Task priority', exact: true }).selectOption('HIGH');
  const publishedAt = performance.now();
  await button(dispatch, 'Publish task');
  await nearby.getByLabel('Search tasks').fill(standaloneTitle);
  await nearby.getByRole('heading', { name: standaloneTitle, exact: true }).waitFor({ timeout: 10000 });
  console.log(`Standalone task appeared in Volunteer in ${Math.round(performance.now() - publishedAt)} ms`);
  await admin.waitForFunction((previousUrl) => {
    const evidenceLink = Array.from(document.querySelectorAll('a'))
      .find((link) => link.textContent.includes('Review private evidence'));
    return evidenceLink && evidenceLink.getAttribute('href') !== previousUrl;
  }, handoffEvidence, { timeout: 10000 });
  assert.equal(await preview.getAttribute('src'), previewUrl, 'The reviewed photo stays stable during a refresh');
  await track(id, token, 'coordinator reviewing');
  const reviewQueue = dispatch.locator('section').filter({
    has: dispatch.getByRole('heading', { name: 'Handoffs awaiting review' }),
  });
  await reviewQueue.locator('.task').filter({ hasText: retryTitle })
    .getByRole('link', { name: /Review handoff/ }).waitFor();
  await fit(dispatch);
  await fit(admin);
  for (const p of [admin, dispatch, citizen]) await fitAcrossWidths(p);
  await admin.getByLabel(/I reviewed/).check();
  const approvedAt = performance.now();
  await button(admin, 'Verify resolution');
  await see(admin, 'Assistance verified');
  await vol.getByRole('heading', { name: retryTitle, exact: true }).waitFor({ state: 'hidden', timeout: 10000 });
  await reviewQueue.locator('.task').filter({ hasText: retryTitle }).waitFor({ state: 'hidden', timeout: 10000 });
  console.log(`Approval appeared in Volunteer and Dispatch in ${Math.round(performance.now() - approvedAt)} ms`);
  await volunteerRow.getByText('0 active', { exact: true }).waitFor({ timeout: 10000 });
  await track(id, token, 'Coordinator verified the assistance');
  console.log('OK posting, duty status, active count, blocked handoff, redispatch, delivery review and private tracking');
  await citizen.getByRole('link', { name: 'Home', exact: true }).click();
  await citizen.getByRole('link', { name: 'Donate supplies' }).click();
  await citizen.getByRole('combobox', { name: 'Supply' }).selectOption('BLANKETS');
  assert.equal(await citizen.getByRole('link', { name: 'Report a need' }).count(), 0);
  await citizen.getByLabel('Quantity').fill('2');
  await citizen.getByLabel('Handover').selectOption('PICKUP');
  const zone = 'Sector ' + Date.now();
  await citizen.getByLabel('Collection zone').fill(zone);
  await citizen.locator('input[type=file]').setInputFiles('docs/screenshots/mobile.png');
  await button(citizen, 'Review donation');
  await button(citizen, 'Confirm donation');
  await see(citizen, 'Donation registered');
  const [donation, key] = await citizen.locator('code.receipt').allTextContents();
  await admin.getByRole('navigation').getByText('Donations').click();
  const panel = admin.locator('section').filter({ hasText: zone });
  await panel.getByRole('link', { name: 'View private photo' }).waitFor();
  await panel.getByText('Publish pickup').click();
  await see(admin, 'Pickup published');
  await vol.getByRole('button', { name: /Available tasks/ }).click();
  await button(vol, 'Refresh data');
  await claim(zone);
  await vol.getByLabel('Items and quantities received').fill('2 blankets');
  await vol.getByLabel('Received at the collection point').check();
  await button(vol, 'Record handover');
  await see(vol, 'Handover recorded');
  await button(vol, 'Blocked or unsafe?');
  await vol
    .getByLabel('Explain what happened')
    .fill('Route blocked, requesting coordinator help.');
  await button(vol, 'Request reassignment');
  await see(vol, 'Stay safe and contact your coordinator.');
  await button(admin, 'Refresh data');
  await panel.locator('[name=quantity0]').fill('2');
  await panel.locator('[type=checkbox]').check();
  await panel.getByText('Submit verification').click();
  await see(admin, 'Review recorded');
  await track(donation, key, 'Rewarded');
  await citizen.getByRole('link', { name: 'Home', exact: true }).click();
  await citizen.getByRole('link', { name: 'SardiPoints' }).click();
  await see(citizen, donation);
  await fit(citizen);
  await vol.getByRole('link', { name: 'Shift preferences', exact: true }).click();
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
  await citizen.getByRole('link', { name: 'Home', exact: true }).click();
  await citizen.getByRole('link', { name: 'Find shelter' }).click();
  await see(citizen, 'Civil Lines Community Hall');
  await fit(citizen);
  assert.deepEqual(errors, []);
  console.log('OK donation pickup, handover, verified points, shelters and mobile widths');
} finally {
  await browser.close();
}
