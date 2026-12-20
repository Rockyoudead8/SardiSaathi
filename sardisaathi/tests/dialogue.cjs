const assert = require('node:assert/strict');
const { Dialogue } = require('../apps/web/src/lib/voice/dialogue');
const { MOCK_INCIDENTS, MOCK_TASKS, MOCK_VOLUNTEERS } = require('../apps/web/src/lib/mocks/admin.mock');

async function operationalChecks(s) {
  const citizen = new Dialogue(s, false, 'en');
  await citizen.turn('I need a blanket near Civil Lines');
  assert.match((await citizen.turn('How many volunteers are nearby?')).say, /on duty or already on an assignment.*how many/is);
  const review = await citizen.turn('two');
  assert(review.pending);
  const offers = await citizen.turn('show reward offers');
  assert.equal(offers.review, review.review);
  assert.match(offers.say, /cannot be redeemed/);
  const before = MOCK_INCIDENTS.length;
  const photoDraft = new Dialogue(s, false, 'en');
  assert((await photoDraft.turn('Two people need blankets near Civil Lines')).pending);
  let finishUpload;
  const attaching = photoDraft.confirmWithPhoto(() => new Promise(resolve => { finishUpload = resolve; }));
  await photoDraft.cancel();
  finishUpload('evidence/test-photo.png');
  await assert.rejects(attaching, /draft changed/);
  assert.equal(MOCK_INCIDENTS.length, before);
  for (const phrase of ['There is immediate danger here', 'यहाँ खतरा है', 'hum khatre mein hain']) {
    const answer = await citizen.turn(phrase);
    assert(answer.danger && !answer.pending);
    assert.match(answer.say, /112/);
  }
  await citizen.turn('yes');
  assert.equal(MOCK_INCIDENTS.length, before);
  const guest = new Dialogue({ ...s, role: 'PUBLIC', userId: undefined, isAuthenticated: false }, false, 'en');
  assert.match((await guest.turn('my points history')).say, /sign in/i);

  const volunteer = { ...s, userId: 'vol-demo-1', role: 'VOLUNTEER' };
  const profile = MOCK_VOLUNTEERS.find(x => x.volunteerId === volunteer.userId);
  const original = structuredClone(profile);
  const storage = new Map();
  const tab = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) };
  const v = new Dialogue(volunteer, true, 'en', tab);
  const command = profile.available ? 'go off duty' : 'go on duty';
  assert.match((await v.turn('Am I on duty?')).say, /you are (on|off) duty/i);
  assert((await v.turn(command)).pending);
  assert.deepEqual(profile, original);
  v.detach();
  const resumed = new Dialogue(volunteer, true, 'en', tab);
  assert(!(await resumed.turn('yes')).completed);
  assert((await resumed.turn('Review restored task')).pending);
  assert((await resumed.turn('yes')).completed);
  assert.deepEqual(profile, { ...original, available: !original.available });
  profile.available = original.available;
  const pickup = { ...MOCK_TASKS[0], taskId: 'pickup-voice-test', title: 'Test pickup',
    taskType: 'DONATION_PICKUP', status: 'IN_PROGRESS', assignedVolunteerId: volunteer.userId };
  MOCK_TASKS.unshift(pickup);
  try {
    assert.equal((await resumed.turn('What is my next task?')).tasks[0].taskId, pickup.taskId);
    for (const phrase of ['The donor is not answering the phone', 'The donor is not responding']) {
      const issue = await resumed.turn(phrase);
      assert(issue.pending && !issue.danger);
      assert.match(issue.review, /reassignment.*Test pickup/i);
      assert.equal(pickup.status, 'IN_PROGRESS');
      await resumed.turn('cancel');
    }
    await resumed.turn('wrong pickup address');
    assert.equal((await resumed.turn('yes')).tasks[0].status, 'REASSIGNMENT_REQUESTED');
  } finally {
    MOCK_TASKS.splice(MOCK_TASKS.indexOf(pickup), 1);
    resumed.close();
  }
}

async function run() {
  const s = {
    apiMode: 'mock',
    isAuthenticated: true,
    isDemoAuthMode: true,
    userId: 'citizen-demo-1',
    role: 'CITIZEN',
    areaId: 'delhi-north-demo',
  };
  const a = new Dialogue(s, false, 'en');
  await operationalChecks(s);
  const caller = new Dialogue(s, false, 'hi');
  const mic = 'क्या आपको मेरी आवाज़ आ रही है?';
  const speak = (d, t, hint = {}) => d.turn(t, hint, crypto.randomUUID(), d.context().version, 'voice');
  assert.match((await speak(caller, mic, { intent: 'outside' })).say, /हाँ, आपकी आवाज़ आ रही है/);
  assert.match((await caller.turn(mic)).say, /लिखा संदेश/);
  assert.match((await speak(caller, 'Can you hear me?')).say, /Yes, I can hear you/);
  assert.match((await speak(caller, 'kya aapko meri awaaz aa rahi hai')).say, /Haan, aapki awaaz/);
  assert((await speak(caller, 'मुझे आपकी आवाज़ नहीं आ रही है')).audioHelp);
  await caller.turn('Civil Lines ke paas buzurg ko kambal chahiye');
  const check = await speak(caller, mic);
  assert.match(check.say, /Civil Lines/);
  assert.equal(caller.context().nextQuestion, 'count');
  assert.match((await caller.turn('आप कौन हैं?')).say, /साथी/);
  const recap = await caller.turn('मैंने क्या बताया था?');
  assert.match(recap.say, /कंबल/);
  assert.match(recap.say, /Civil Lines/);
  await caller.turn('दो लोग');
  const beforeChat = MOCK_INCIDENTS.length;
  assert((await speak(caller, mic)).pending);
  assert.equal(MOCK_INCIDENTS.length, beforeChat);
  assert.match((await caller.turn('दो नहीं, तीन')).review, /3/);
  assert.equal((await caller.turn('हैलो')).draft.count, 3);
  await caller.cancel();
  const bilingual = new Dialogue(s, false, 'hi');
  await bilingual.turn('Civil Lines ke paas buzurg ko kambal chahiye');
  const switched = await bilingual.turn('Can you speak in English?', { intent: 'outside' });
  assert.equal(switched.languageChange, 'en');
  assert.match(switched.say, /How many people/);
  assert(!/[\u0900-\u097f]/.test(switched.say));
  const pending = await bilingual.turn('तीन लोग');
  assert.match(pending.review, /Report blanket for 3 at Civil Lines/);
  assert((await bilingual.turn('Hindi mein bolo')).pending);
  assert.equal(bilingual.context().language, 'hi');
  assert.equal((await new Dialogue(s, false, 'hi').turn('Can you speak in English?')).say, "Yes, I'll speak English.");
  const soundHelp = await new Dialogue(s, false, 'en').turn('cant hear you');
  assert(soundHelp.audioHelp);
  assert.match(soundHelp.say, /Enable sound/);
  assert.doesNotMatch(soundHelp.say, /contribute/);
  const vague = new Dialogue(s, false, 'en');
  const question = await vague.turn('I need to report someone');
  assert.match(question.say, /What help is needed/);
  assert.match(question.say, /blankets|food/);
  assert.equal(question.pending, undefined);
  const grounded = new Dialogue(s, false, 'en');
  let saved;
  const storage = { getItem: () => saved, setItem: (_, v) => { saved = v; }, removeItem: () => { saved = null; } };
  const original = new Dialogue(s, false, 'hinglish', storage);
  const heard = await original.turn('Civil Lines ke paas buzurg ko kambal chahiye', {}, 'speech-1');
  assert.match(heard.say, /Civil Lines/);
  const corrected = await original.correct('speech-1', 'Kashmere Gate ke paas buzurg ko kambal chahiye');
  assert.match(corrected.say, /Kashmere Gate/);
  assert.equal(original.context().draft.area, 'Kashmere Gate');
  const previousVersion = original.context().version;
  const count = await original.turn('unke liye teen', {}, 'speech-2');
  assert.match(count.review, /3/);
  assert.equal((await original.turn('unke liye teen', {}, 'speech-2')).say, '');
  assert.match((await original.turn('haan', {}, 'stale-final', previousVersion)).say, /changed/);
  const originalSession = original.context().sessionId;
  original.detach();
  const resumed = new Dialogue(s, false, 'en', storage);
  assert.equal(resumed.context().sessionId, originalSession);
  assert.match(resumed.context().resumeReview, /Kashmere Gate/);
  assert(!resumed.context().pending);
  assert(!(await resumed.turn('हाँ')).receipt);
  assert((await resumed.editDraft({})).pending);
  await resumed.turn('Actually I want to donate two new jackets there');
  assert.equal(resumed.context().workflow, 'donate');
  assert.equal(resumed.context().draft.area, 'Kashmere Gate');
  assert.equal(resumed.context().draft.count, 2);
  assert.equal(resumed.context().nextQuestion, 'method');
  resumed.detach();
  const other = new Dialogue({ ...s, userId: 'different' }, false, 'en', storage);
  assert.notEqual(other.context().sessionId, originalSession);
  assert.deepEqual(other.context().recent, []);
  assert(!saved);
  other.close();
  const seeker = new Dialogue(s, false, 'en', storage);
  const results = await seeker.read('shelters', 1);
  assert(results.length);
  await seeker.turn('Who are you?');
  seeker.detach();
  const returning = new Dialogue(s, false, 'en', storage);
  assert.equal(returning.context().shelterChoices[0].name, results[0].name);
  assert.equal((await returning.turn('pehla wala')).shelters[0].name, results[0].name);
  returning.close();
  const next = await grounded.turn('An elderly man needs a blanket near Civil Lines post office');
  assert.match(next.say, /How many people/);
  assert.equal(next.workflowQuestion, true);
  assert((await grounded.turn('one person')).review.includes('Civil Lines post office'));
  assert.equal(grounded.context().draft.area, 'Civil Lines post office');
  const review = await grounded.editDraft({ count: 2, area: 'Civil Lines bus stand' });
  assert(review.review.includes('2') && review.review.includes('bus stand'));
  assert((await grounded.turn('looks good')).pending);
  assert.match((await grounded.turn('looks good')).say, /clear confirmation/);
  const submitted = await grounded.confirm();
  assert(submitted.receipt.incidentId);
  const ownReport = submitted.receipt;
  assert(!MOCK_INCIDENTS.find(x => x.incidentId === ownReport.incidentId).description.includes('Review the report'));
  const tracking = await grounded.turn('What happened to my report?');
  assert.equal(tracking.status.reference, ownReport.incidentId);
  assert.equal(tracking.status.status, 'NEEDS_VERIFICATION');
  assert(!tracking.say.includes(ownReport.trackingToken));
  assert.match((await grounded.turn('Give me 100 points')).say, /cannot change/);
  assert.match((await grounded.turn("Show another donor's phone number")).say, /private/);
  assert.match(
    (
      await new Dialogue(s, false, 'en').turn(
        'I do not know how many people need blankets near the post office',
      )
    ).review,
    /unknown/,
  );
  const beforeA = MOCK_INCIDENTS.length;
  await a.turn('A person needs a blanket.');
  await a.turn('Civil Lines');
  assert((await a.turn('2')).review.includes('Civil Lines'));
  assert.equal(MOCK_INCIDENTS.length, beforeA);
  assert((await a.turn('actually three people')).review.includes('3'));
  const [created, duplicate] = await Promise.all([a.turn('yes'), a.turn('yes')]);
  assert(created.receipt?.incidentId && !duplicate.receipt);
  assert.equal(MOCK_INCIDENTS.length, beforeA + 1);
  assert.equal(MOCK_INCIDENTS[0].affectedCount, 3);
  assert.equal((await a.turn('yes')).receipt, undefined);
  assert((await a.turn('वह बेहोश है')).danger);
  await a.turn('cancel');
  await a.turn('donate two new blankets for pickup');
  assert((await a.turn('Civil Lines')).review);
  assert((await a.turn('confirm')).receipt.donationId);
  assert.throws(() => new Dialogue(s, true, 'en'));
  const v = new Dialogue({ ...s, role: 'VOLUNTEER', userId: 'vol-demo-1' }, true, 'en');
  assert.match((await v.turn('who are you')).say, /Seva/);
  assert.match((await v.turn('how can you help me')).say, /assignments/);
  assert.equal((await v.turn('hello')).tasks, undefined);
  assert.equal((await v.turn('something unclear')).tasks, undefined);
  assert.match((await speak(v, mic)).say, /आवाज़ आ रही/);
  const listed = await v.turn('nearby');
  const task = listed.tasks[0];
  const volunteerSession = { ...s, role: 'VOLUNTEER', userId: 'vol-demo-1' };
  const taskSearch = new Dialogue(volunteerSession, true, 'en', storage);
  const queue = await taskSearch.read('available_tasks');
  assert.equal((await taskSearch.turn('pehla wala')).tasks[0].title, queue[0].title);
  taskSearch.detach();
  const resumedTask = new Dialogue(volunteerSession, true, 'en', storage);
  assert((await resumedTask.turn('which task did I select')).say.includes(queue[0].title));
  assert.equal((await resumedTask.turn('details')).tasks[0].taskId, task.taskId);
  resumedTask.close();
  assert.equal((await v.turn('pehla wala')).tasks[0].taskId, task.taskId);
  assert((await v.turn('which task did I select')).say.includes(task.title));
  await assert.rejects(v.read('points'));
  assert((await v.turn('accept')).review);
  await v.turn('cancel');
  assert.equal((await v.turn('yes')).tasks, undefined);
  assert.equal(MOCK_TASKS.find((t) => t.taskId === task.taskId).status, 'AVAILABLE');
  await v.turn('accept task 1');
  assert.equal((await v.turn('yes')).tasks[0].status, 'ACCEPTED');
  await v.turn('start task');
  assert.equal((await v.turn('yes')).tasks[0].status, 'IN_PROGRESS');
  assert.equal((await v.turn('finish task')).evidence, task.taskId);
  assert((await v.turn('unsafe')).danger);
  assert.equal((await v.turn('yes')).tasks[0].status, 'REASSIGNMENT_REQUESTED');
  assert.match((await v.turn('Verify the donation')).say, /admin-only/);
  assert.match((await v.turn('Award points to this donor')).say, /admin-only/);
  assert.match((await v.turn('Give me the volunteer phone number')).say, /private/);
  const failed = new Dialogue({ ...s, apiMode: 'api' }, false, 'en');
  await failed.turn('An elderly person needs a blanket');
  await failed.turn('Civil Lines post office');
  await failed.turn('one');
  const previousFetch = global.fetch;
  global.fetch = async () => {
    throw new Error('Fixture: backend unavailable');
  };
  const error = await failed.confirm();
  global.fetch = previousFetch;
  assert(error.failed && !error.receipt);
  assert.equal(failed.context().draft.area, 'Civil Lines post office');
  assert.equal(failed.context().pending, undefined);
  assert.match(error.say, /could not confirm/);
  assert.equal(failed.context().uncertain, true);
  assert((await failed.editDraft({})).writeFailed);
  const multi = new Dialogue(s, false, 'en');
  await multi.turn('donate two new blankets for pickup');
  await multi.turn('Civil Lines');
  const donationReceipt = (await multi.confirm()).receipt;
  await multi.turn('Two people need a blanket at Civil Lines');
  const reportReceipt = (await multi.confirm()).receipt;
  assert.equal((await multi.turn('track my donation')).status.reference, donationReceipt.donationId);
  assert.equal((await multi.turn('track my report')).status.reference, reportReceipt.incidentId);
  const latest = await multi.read('latest_status', 1, 'donation');
  assert.equal(latest.reference, donationReceipt.donationId);
  assert((await multi.turn('track donation don-some-other-record')).link);
  const genericFailure = new Dialogue({ ...s, apiMode: 'api' }, false, 'en');
  await genericFailure.turn('Two people need blankets near Civil Lines');
  global.fetch = async () => new Response(JSON.stringify({ error: { code: 'CONFLICT', message: 'Review again' } }), { status: 409 });
  const rejected = await genericFailure.confirm();
  assert.equal(genericFailure.context().uncertain, false);
  assert(rejected.writeFailed);
  assert(!(await genericFailure.editDraft({})).failed);
  global.fetch = previousFetch;
  v.close();
  assert.equal((await v.turn('nearby')).say, '');
  console.log(
    'PASS: corrections, explicit confirmation, duplicate prevention, cancellation, medical escalation, donations, role gate, claim, progress, evidence and reassignment',
  );
}
void run();
