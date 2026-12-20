import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:1100,height:900}});
  const writes = [];
  page.on('request', r => {
    if (r.method() === 'POST' && /\/(incidents|donations)\b/.test(r.url())) writes.push(r.method());
  });
  await page.goto('http://127.0.0.1:3000/citizen/report');
  const click = name => page.getByRole('button',{name,exact:true}).click();
  await click('Talk to Saathi');
  await click('Use text instead');
  const send = async text => {
    await page.getByLabel('Conversation message').fill(text);
    await click('Send reply');
  };
  const read = page.waitForResponse(r => new URL(r.url()).pathname === '/shelters' && r.ok());
  await send('find shelters');
  await read;
  await send('नहीं, खाना कैसे मिलेगा?');
  await page.getByText(/खाने की रिपोर्ट/).first().waitFor();
  await page.screenshot({path:'docs/voice-screens/food-after-shelter.png'});
  await send('मैं सामान donate कैसे कर सकता हूँ?');
  await page.getByText(/सत्यापन अलग/).first().waitFor();
  await send('हाँ');
  await page.getByText(/क्या सामान दान/).first().waitFor();
  await page.screenshot({path:'docs/voice-screens/donation-question.png'});
  assert.deepEqual(writes,[]);
  console.log('PASS: text panel, local shelter API, Hindi topic change and donation invitation; no submissions');
} finally {
  await browser.close();
}
