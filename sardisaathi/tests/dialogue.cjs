const assert = require('node:assert/strict');
const { Dialogue } = require('../apps/web/src/lib/voice/dialogue');
const { MOCK_INCIDENTS, MOCK_TASKS } = require('../apps/web/src/lib/mocks/admin.mock');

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
  const vague = new Dialogue(s, false, 'en');
  const question = await vague.turn('I need to report someone');
  assert.match(question.say, /What help is needed/);
  assert.match(question.say, /blankets|food/);
  assert.equal(question.pending, undefined);
  const grounded = new Dialogue(s, false, 'en');
  const next = await grounded.turn('An elderly man needs a blanket near Civil Lines post office');
  assert.match(next.say, /How many people/);
  assert((await grounded.turn('one person')).review.includes('Civil Lines post office'));
  assert.equal(grounded.context().draft.area, 'Civil Lines post office');
  const review = await grounded.editDraft({ count: 2, area: 'Civil Lines bus stand' });
  assert(review.review.includes('2') && review.review.includes('bus stand'));
  assert((await grounded.turn('looks good')).pending);
  assert.match((await grounded.turn('looks good')).say, /clear confirmation/);
  const submitted = await grounded.confirm();
  assert(submitted.receipt.incidentId);
  const ownReport = submitted.receipt;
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
  const listed = await v.turn('nearby');
  const task = listed.tasks[0];
  await v.turn('task 1');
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
  v.close();
  assert.equal((await v.turn('nearby')).say, '');
  console.log(
    'PASS: corrections, explicit confirmation, duplicate prevention, cancellation, medical escalation, donations, role gate, claim, progress, evidence and reassignment',
  );
}
void run();
