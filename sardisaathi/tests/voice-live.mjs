// Opt-in live provider test. The only microphone source is a synthetic WAV.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const wav = execFileSync('powershell.exe',['-NoProfile','-Command',`
  $ErrorActionPreference = 'Stop'
  Add-Type -AssemblyName System.Speech
  $stream = New-Object System.IO.MemoryStream
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.SetOutputToWaveStream($stream)
  $s.Speak('How can I donate blankets?')
  $s.Dispose()
  [Convert]::ToBase64String($stream.ToArray())
`], {encoding:'utf8'}).trim();
const browser = await chromium.launch({channel:'chrome', args:[
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
]});
try {
  const page = await browser.newPage({viewport:{width:1100,height:900}});
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      window.sayFixture = async base64 => {
        await ctx.resume();
        const source = ctx.createBufferSource();
        source.buffer = await ctx.decodeAudioData(Uint8Array.from(atob(base64), c => c.charCodeAt(0)).buffer);
        source.connect(dest);
        source.start();
      };
      return dest.stream;
    };
  });
  await page.route(/\/(incidents|donations)(\/|$)/, route =>
    route.request().method() === 'POST' ? route.abort() : route.continue());
  const click = name => page.getByRole('button',{name,exact:true}).click();
  await page.goto('http://127.0.0.1:3000/citizen/report');
  await click('Talk to Saathi');
  await page.getByLabel('Conversation language').selectOption('en');
  await click('Start voice call');
  try {
    await page.waitForFunction(() => window.sayFixture && document.querySelector('.agent-orb.listening')
      && [...document.querySelectorAll('audio')].some(a => !a.paused && a.readyState >= 3));
    await page.evaluate(data => window.sayFixture(data),wav);
    await page.locator('.agent-user').first().waitFor({timeout:20000});
    const text = await page.locator('.agent-user').first().innerText();
    console.log('Synthetic ASR:',text);
    assert.match(text,/donat/i);
    await page.getByText(/Would you like to start a donation/).first().waitFor({timeout:10000});
    await page.locator('.agent-orb.speaking').waitFor({timeout:12000});
    await page.locator('.agent-transcript').evaluate(el => el.scrollIntoView({block:'center'}));
    await page.screenshot({path:'docs/voice-screens/live-donation-question.png'});
    console.log('PASS: LiveKit synthetic speech, donation process, speaking state and active audio element');
  } catch (error) {
    console.log('Panel:', await page.locator('.agent-orb, .agent-partial, .agent-transcript, .notice').allInnerTexts());
    throw error;
  } finally {
    const end = page.getByRole('button',{name:'End session',exact:true});
    if (await end.isVisible()) await end.click();
  }
} finally { await browser.close(); }
