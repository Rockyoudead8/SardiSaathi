// Only submit synthetic records to a new, disposable in-memory dev server.
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const assert = require('node:assert/strict');
const port = '4197';
process.env.NEXT_PUBLIC_API_BASE_URL = `http://127.0.0.1:${port}`;
const { Dialogue, parseHint } = require('../apps/web/src/lib/voice/dialogue');
const session = { role:'CITIZEN', apiMode:'api', userId:'citizen-demo-1', isAuthenticated:true,
  isDemoAuthMode:true, areaId:'delhi-north-demo' };
async function run() {
  const child = spawn(process.execPath, ['--import','tsx','src/dev-server.ts'], {
    cwd:'services/backend', env:{ ...process.env, TSX_TSCONFIG_PATH:'tsconfig.json', PORT:port }, stdio:['ignore','pipe','inherit'],
  });
  const lines = createInterface({input:child.stdout});
  const timeout = setTimeout(() => child.kill(), 30000);
  try {
    let ready = false;
    for await (const line of lines) {
      if (line.includes(`backend listening on http://localhost:${port} `)) { ready = true; break; }
    }
    assert(ready && child.exitCode === null, 'Isolated backend failed to start');
    child.stdout.resume();
    const d = new Dialogue(session, false, 'en');
    assert((await d.turn('find shelters')).shelters.length);
    await d.turn('No, not the shelter. Can I ask for food?');
    await d.turn('yes');
    await d.turn('Civil Lines');
    assert((await d.turn('two')).pending);
    const [report, duplicate] = await Promise.all([d.turn('yes'),d.turn('yes')]);
    assert(report.receipt?.incidentId && !duplicate.completed, report.say);
    assert.equal((await d.turn('track my report')).status.reference,report.receipt.incidentId);
    await d.turn('How can I donate goods?');
    await d.turn('yes');
    const review = await d.turn('two new blankets for pickup near Civil Lines');
    assert(review.pending, review.say);
    const donation = await d.confirm();
    assert(donation.receipt?.donationId, donation.say);
    assert.equal((await d.turn('track my donation')).status.reference,donation.receipt.donationId);
    const other = new Dialogue({...session,userId:'different-demo-citizen'},false,'en');
    assert(!(await other.turn(`track donation ${donation.receipt.donationId}`)).status);
    const v = new Dialogue({...session,userId:'vol-demo-1',role:'VOLUNTEER'},true,'en');
    const shift = await v.turn('Am I on duty?');
    assert.match(shift.say, /You are (on|off) duty/);
    const command = shift.say.includes('on duty') ? 'go off duty' : 'go on duty';
    assert((await v.turn(command)).pending);
    assert((await v.confirm()).completed);
    assert.notEqual((await v.turn('Am I on duty?')).say,shift.say);
    await v.turn('English');
    const speak = (text, kind, available) => v.turn(text, parseHint({
      acts: [{kind, capability:'duty', text, ...(available === undefined ? {} : {available})}],
    }), crypto.randomUUID(), v.context().version, 'voice');
    for (const [text, available] of [['Meri shift ab band kar do', false], ['Meri shift phir chalu kar do', true]]) {
      // Start from the opposite state so every proposed change needs review.
      const target = available ? 'on duty' : 'off duty';
      const other = available ? 'off duty' : 'on duty';
      if (!(await v.turn('Am I on duty?')).say.includes(other)) {
        assert((await v.turn(`go ${other}`)).pending);
        assert((await v.confirm()).completed);
      }
      const review = await speak(text, 'request', available);
      assert(review.pending, review.say);
      assert.match(review.review, new RegExp(target));
      const status = await speak('Am I on duty?', 'request', available);
      assert(status.say.includes(other));
      assert(status.pending, 'a status check preserves the reviewed change');
      assert((await v.confirm()).say.includes(target));
      assert((await v.turn('Am I on duty?')).say.includes(target));
    }
    const conflict = await speak('Switch my duty off', 'request', true);
    assert(!conflict.pending, 'contradictory direction must not open a review');
    assert.match((await v.turn('Am I on duty?')).say,/on duty/);
    console.log('PASS: isolated local HTTP shelter, food report, concurrent confirms, donation, tracking, session isolation, volunteer duty');
  } finally {
    clearTimeout(timeout);
    child.kill();
  }
}
run().catch(error => {console.error(error); process.exitCode=1;});
