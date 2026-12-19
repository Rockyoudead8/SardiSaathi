const assert = require('node:assert/strict');
const { Dialogue, parseHint } = require('../apps/web/src/lib/voice/dialogue');
const { planTurn } = require('../apps/web/src/lib/voice/planner');
const session = { role:'CITIZEN', apiMode:'mock', userId:'citizen-demo-1', isAuthenticated:true,
  isDemoAuthMode:true, areaId:'delhi-north-demo' };
const citizen = () => new Dialogue(session, false, 'en');

async function run() {
  for (const source of ['voice','text']) {
    const d = citizen();
    const send = (text, hint = {}) => d.turn(text, source === 'voice' ? parseHint(hint) : {},
      crypto.randomUUID(), d.context().version, source);
    assert((await send('find shelters')).shelters.length);
    const food = 'नहीं, shelter नहीं चाहिए। क्या खाने की मदद मिल सकती है और मेरे पुराने report का status भी बता दो?';
    const reply = await send(food, {acts:[{text:food,kind:'decline'}]});
    assert.match(reply.say,/खाने/);
    assert.deepEqual(d.context().lastPlan.map(a => a.kind),['decline','explain','read']);
    assert.deepEqual(d.context().shelterChoices,[]);
    assert(!reply.shelters && !reply.pending);
    const question = 'मैं सामान donate कैसे कर सकता हूँ?';
    const answer = await send(question, {acts:[{kind:'request',capability:'donate',text:question}],item:'SWEATERS'});
    assert.match(answer.say,/सत्यापन/);
    assert.equal(d.context().pendingQuestion.target,'donate');
    assert(!d.context().workflow && !d.context().pendingConfirmation);
    assert.match((await send('हाँ')).say,/सामान/);
    assert.equal(d.context().nextQuestion,'item');
    assert.match((await send('हाँ')).say,/सामान/);
    await send('some supplies', {item:'SWEATERS',location:'Invented',count:7,condition:'NEW',method:'PICKUP'});
    assert(!d.draft().item && !d.draft().count && !d.draft().area && !d.draft().condition);
    await send('I have five sweaters');
    assert.equal(d.draft().count,5);
    await send('change sweaters to blankets');
    assert.equal(d.draft().item,'BLANKETS');
    assert.equal(d.draft().count,5);
    await send("No, I don't want to donate.");
    assert(!(await send('yes')).completed);
    assert(!d.context().workflow);
  }
  for (const task of ['accept','start','handover','complete'])
    assert.equal(planTurn(`${task} task 1`,true)[0].kind,'request');
  assert.equal(planTurn('What can I donate?',false)[0].capability,'categories');
  assert.equal(planTurn('What is needed near me?',false)[0].capability,'demand');
  assert.equal(planTurn('Where is my donation?',false)[0].capability,'track');
  assert.equal(planTurn('How many sweaters should I donate?',false)[0].kind,'explain');
  assert.equal(planTurn('I need food and blankets.',false).length,1);
  const mixed = citizen();
  await mixed.turn('I need food and blankets.');
  assert.deepEqual(new Set(mixed.draft().need),new Set(['FOOD','BLANKET']));
  const restricted = citizen();
  assert.match((await restricted.turn('donate two medicines')).say,/cannot register medicines/);
  assert(!restricted.draft().item && !restricted.draft().count);
  const invalid = citizen();
  await invalid.turn('hello there', parseHint({acts:[{kind:'request',capability:'accept',text:'hello there'}]}));
  assert(!invalid.context().pendingConfirmation && !invalid.context().workflow);
  // Replay real Evon mistakes independently of provider access.
  const categories = 'What can I donate?';
  await invalid.turn(categories, parseHint({acts:[{kind:'explain',capability:'donation_process',text:categories}]}));
  assert.equal(invalid.context().pendingQuestion.target,'demand');
  const refusal = 'नहीं, खाना कैसे मिलेगा?';
  await invalid.turn(refusal, parseHint({acts:[{kind:'explain',capability:'food_help',text:refusal}]}));
  assert.deepEqual(invalid.context().lastPlan.map(a => a.kind),['decline','explain']);
  const command = 'Accept the second task';
  const conflicting = planTurn(command,true,[{kind:'read',capability:'incomplete',text:command}]);
  assert.equal(conflicting[0].kind,'clarify');
  const pickup = 'Donor phone nahi utha raha';
  assert.equal(planTurn(pickup,true,[{kind:'decline',text:pickup}])[0].kind,'clarify');
  const switched = citizen();
  await switched.turn('donate two new blankets for pickup near Civil Lines');
  await switched.turn('No, I need food');
  assert.equal(switched.context().workflow,'report');
  assert.deepEqual(switched.draft().need,['FOOD']);
  assert(!switched.context().pendingConfirmation);
  const x = citizen();
  await x.turn('nonsense');
  assert.equal(x.context().lastPlan[0].kind,'clarify');
  await x.turn('What can I donate?');
  assert.equal(x.context().pendingQuestion.target,'demand');
  assert((await x.turn('yes')).link);
  assert(!x.context().pendingConfirmation);
  await x.turn('Two people need blankets near Civil Lines');
  const now = Date.now;
  try {
    Date.now = () => now() + 901000;
    assert.match((await x.turn('yes')).say,/expired/);
  } finally { Date.now = now; }
  // Generated combinations outside the original 90 fixtures. Mock data only.
  let cases = 0;
  for (const refusal of ['No, ', 'नहीं, ', 'nahi '])
    for (const query of ['Can I ask for food?', 'खाना कैसे मिलेगा?', 'khana kaise milega?'])
      for (const yes of ['yes','हाँ','haan']) {
        const d = citizen();
        await d.turn('nearby shelters');
        await d.turn(refusal + query);
        assert.equal(d.context().pendingQuestion?.target,'food',refusal + query);
        const result = await d.turn(yes);
        assert(!result.completed && !result.shelters && !result.receipt);
        assert.deepEqual(d.draft().need,['FOOD']);
        cases++;
      }
  console.log(`PASS: policy regressions and ${cases} generated switches, mock API / no inference`);
}
run().catch(err => { console.error(err); process.exitCode=1; });
