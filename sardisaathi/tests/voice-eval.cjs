// Offline generated dialogue evaluation. Counts calls at the HTTP boundary rather
// than accepting the assistant's own description of what it did.
const assert = require('node:assert/strict');
const { Dialogue, parseHint } = require('../apps/web/src/lib/voice/dialogue');
const { captionStream } = require('../apps/web/src/lib/voice/transcript');
const session = { role: 'CITIZEN', userId: 'synthetic-owner', isAuthenticated: true,
  isDemoAuthMode: true, apiMode: 'api', areaId: 'delhi-north-demo' };
const json = data => Response.json(data);
const requests = [];
let weatherDown = false;
let shelters = [];
let assignments;
function transport(url, init) {
  const { pathname, searchParams } = new URL(url);
  requests.push({ pathname, method: init.method ?? 'GET', trace: searchParams.get('voiceTurn') });
  switch (pathname) {
    case '/shelters/authenticated': return Promise.resolve(json({ shelters }));
    case '/intelligence/weather':
      if (weatherDown) throw Error('synthetic outage');
      return Promise.resolve(json({ weather: { temperatureC: 7, isStale: false } }));
    case '/rewards/balance': return Promise.resolve(json({ currentBalance: 813 }));
    case '/tasks/nearby': return Promise.resolve(json({ onDuty: true, items: assignments ?? [
      { taskId: 'tsk-eval', title: 'Synthetic pickup', instructions: 'Review the pickup details.', status: 'IN_PROGRESS',
        taskType: 'DONATION_PICKUP', assignedVolunteerId: 'synthetic-volunteer' },
      { taskId: 'tsk-open', title: 'Synthetic open task', instructions: 'Use the listed collection desk.', status: 'AVAILABLE' },
    ] }));
    case '/tasks/tsk-open/accept': return Promise.resolve(Response.json({ error: { code: 'CONFLICT', message: 'Already claimed' } }, {status:409}));
    case '/intelligence/risk-map': return Promise.resolve(json({ activeVolunteers: { cells: [{ count: 6 }], withoutLocation: 2 } }));
    case '/incidents/authenticated': return Promise.resolve(json({ incidentId: 'inc-eval', trackingToken: 'fixture-private-token',
      createdAt: new Date().toISOString(), possibleDuplicateIds: [], status: 'REPORTED' }));
    default: throw Error(`Unexpected API: ${pathname}`);
  }
}
const groups = [
  { path: '/intelligence/weather', phrases: ['local temperature', 'मौसम', 'mausam'], value: 7 },
  { path: '/rewards/balance', phrases: ['my points', 'मेरे अंक', 'mere points'], value: 813 },
  { path: '/intelligence/risk-map', phrases: ['how many volunteers are nearby', 'कितने स्वयंसेवक हैं', 'kitne volunteers hain'], value: 8 },
];
async function run() {
  const original = global.fetch;
  global.fetch = transport;
  let generated = 0;
  try {
    for (const first of groups) for (const second of groups.filter(x => x !== first)) {
      for (const [i, left] of first.phrases.entries()) for (const [j, right] of second.phrases.entries()) {
        const d = new Dialogue(session, false, 'en');
        await d.turn('I need a blanket near Civil Lines');
        requests.length = 0;
        const question = [left, [' and ', ' और ', ' aur '][(i + j) % 3], right].join('');
        const result = await d.turn(question);
        assert.deepEqual(requests.map(r => r.pathname), [first.path, second.path], question);
        assert(requests.every(r => r.method === 'GET' && r.trace === d.context().turnId));
        for (const group of [first, second]) assert(result.say.includes(String(group.value)), question);
        assert.equal(d.context().draft.area, 'Civil Lines');
        assert.equal(d.context().nextQuestion, 'count');
        generated++;
      }
    }
    const tab = new Map();
    const volunteer = { ...session, role: 'VOLUNTEER', userId: 'synthetic-volunteer' };
    for (const view of ['my assignments','unfinished tasks','my next task']) for (const duty of ['am I on duty','मेरी ड्यूटी','duty status']) {
      for (const parts of [[duty,view],[view,duty]]) {
        const v = new Dialogue(volunteer, true, 'en');
        requests.length = 0;
        const answer = await v.turn(parts.join(' and '));
        assert.match(answer.say, /Synthetic pickup/);
        assert.match(answer.say, /on duty|ड्यूटी पर/);
        assert.deepEqual(requests.map(r => [r.pathname,r.method]), [['/tasks/nearby','GET']]);
        generated++;
      }
    }
    const v = new Dialogue(volunteer, true, 'en');
    await v.turn('nearby tasks');
    const explanation = await v.turn('What happens if I accept?');
    assert(!explanation.pending);
    await v.turn('accept task 1');
    assert(!(await v.turn('yes?')).completed);
    const conflict = await v.confirm();
    assert(conflict.failed && !conflict.completed && !v.context().pending);
    assert(!v.context().uncertain);
    const caption = captionStream();
    const final = {id:'seg-a', text:'synthetic words', final:true};
    assert.equal(caption('room',final).kind,'final');
    assert(!caption('room',{...final,final:false}));
    assert(!caption('room',final));
    const storage = { setItem: (k,v) => tab.set(k,v), getItem: k => tab.get(k), removeItem: k => tab.delete(k) };
    let d = new Dialogue(session, false, 'en', storage);
    await d.turn('Two people need blankets near Civil Lines');
    await d.turn('I want to donate jackets');
    assert.equal(d.context().pausedWorkflow, 'report');
    d.detach();
    d = new Dialogue(session, false, 'en', storage);
    const resumed = await d.turn('resume my report');
    assert.match(resumed.review, /2 at Civil Lines/);
    assert.equal(d.context().pausedWorkflow, 'donate');
    weatherDown = true;
    const partial = await d.turn('weather and my points');
    assert(partial.failed && partial.say.includes('813'));
    weatherDown = false;
    requests.length = 0;
    await d.turn('no and my points');
    await d.confirm();
    assert(!requests.some(r => r.method === 'POST'));
    assert.equal(d.context().lastOutcome.state, 'declined');
    // Simulate the validated Evon output for novel phrases; distinguish this
    // contract check from measuring a live model's recognition of the phrases.
    const question = 'how bitter is it outside; what have I earned';
    const hint = parseHint({ acts: [
      { kind: 'read', capability: 'weather', text: 'how bitter is it outside' },
      { kind: 'read', capability: 'points', text: 'what have I earned' },
    ] });
    const reply = await d.turn(question, hint);
    assert(reply.say.includes('7') && reply.say.includes('813'));
    requests.length = 0;
    await d.turn('do not submit; maybe later', parseHint({ acts: [{ kind:'request', text:'submit', capability:'report' }] }));
    assert.equal(requests.length, 0);
    await d.turn('my duty', parseHint({ acts: [{ kind: 'read', text:'my duty', capability:'duty' }] }));
    assert.equal(requests.length, 0);
    await d.turn('resume my donation');
    assert.equal(d.draft().item, 'JACKETS');
    const isolated = new Dialogue({ ...session, userId: 'someone-else' }, false, 'en', storage);
    assert.equal(isolated.context().pausedWorkflow, undefined);
    assert.equal(isolated.context().nextQuestion, '');
    const edit = new Dialogue(session, false, 'en');
    await edit.turn('Two people need shelter and clothes near Kashmere Gate');
    const updated = await edit.turn('change shelter to food');
    assert.deepEqual(new Set(updated.draft.need), new Set(['WARM_CLOTHING', 'FOOD']));
    assert.equal(updated.draft.area, 'Kashmere Gate');
    const twoEdits = await edit.turn('actually three people and change location to Civil Lines');
    assert.equal(twoEdits.draft.area, 'Civil Lines');
    assert.equal(twoEdits.draft.count, 3);
    const id = crypto.randomUUID();
    await edit.turn('yes', {}, id);
    await edit.turn('yes', {}, id);
    assert.equal(requests.filter(r => r.method === 'POST').length, 1);
    let recoveries = 0;
    for (const place of ['Civil Lines','Kashmere Gate','शास्त्री नगर']) {
      for (const [alternatives, count] of [['two or three','three'],['दो या तीन','तीन'],['do ya teen','teen']]) {
        for (const refuse of ['not now', 'अभी नहीं']) {
          const check = new Dialogue(session, false, 'en');
          await check.turn(`I need food near ${place}`);
          const uncertain = await check.turn(alternatives);
          assert(uncertain.workflowQuestion && !uncertain.pending);
          assert.equal(check.draft().count, undefined);
          assert((await check.turn(count)).pending);
          await check.turn('pause this request');
          await check.turn('weather');
          const back = await check.turn('resume my report');
          assert.equal(back.draft.count, 3);
          assert.equal(back.draft.area, place);
          await check.turn(refuse);
          requests.length = 0;
          assert(!(await check.confirm()).receipt);
          assert.equal(requests.length, 0);
          recoveries++;
        }
      }
    }
    assert(!JSON.stringify(edit.context()).includes('fixture-private-token'));
    const after = await edit.turn('correct my location');
    assert.match(after.say, /already recorded/);
    assert.equal(requests.filter(r => r.method === 'POST').length, 0);
    requests.length = 0;
    const contextual = new Dialogue(session,false,'en');
    const speak = (d,text,acts) => d.turn(text,parseHint({acts}),crypto.randomUUID(),d.context().version,'voice');
    const answer = (text, value) => ({kind:'answer', text, answer:value});
    const wool = answer('Why does wool help?', 'Wool traps pockets of air that slow down heat loss.');
    for (const member of [session, volunteer]) {
      const d = new Dialogue(member,member === volunteer,'en');
      if (member === session) await d.turn('I want to donate blankets');
      const draft = d.draft();
      const a = await speak(d,wool.text,[wool]);
      assert.equal(a.say,wool.answer);
      assert.deepEqual(d.draft(),draft);
      const follow = answer('Aur geela ho toh?', 'Geeli oon bhi kuch garmi rok sakti hai.');
      assert.equal((await speak(d,follow.text,[follow])).say,follow.answer);
      assert.equal(d.context().recent.at(-2).agent,wool.answer);
      if (member === session) {
        assert.equal(d.context().nextQuestion,'quantity');
        await d.turn('five');
        assert.equal(d.draft().count,5);
      }
    }
    const questions = new Dialogue(session,false,'en');
    const forecast = answer('How does a weather forecast work?',
      'A weather forecast combines observations of temperature, wind and pressure with computer models of the atmosphere.');
    assert.equal((await speak(questions,forecast.text,[forecast])).say,forecast.answer);
    for (const claim of ['I registered your donation.', 'आपका दान दर्ज हो गया।', 'Say yes to confirm.',
        'I dispatched help.', 'Your balance is 77.', 'Open https://example.invalid', 'Call 9898989898']) {
      const rejected = await speak(questions,wool.text,[answer(wool.text,claim)]);
      assert(!rejected.say.includes(claim) && !rejected.pending);
    }
    const smuggled = await speak(questions,'Why does wool help? and donate blankets',
      [wool,{kind:'request',text:'donate blankets',capability:'donate'}]);
    assert(!smuggled.pending && !questions.context().workflow);
    assert.equal(requests.length,0);
    const combined = await speak(questions,`${wool.text} and check weather`,
      [wool,{kind:'read',text:'check weather',capability:'weather'}]);
    assert(combined.say.includes(wool.answer) && combined.say.includes('7'));
    const wrong = await speak(questions,'What is the temperature?',[answer('What is the temperature?', 'It is 31 degrees.')]);
    assert(wrong.say.includes('7') && !wrong.say.includes('31'));
    assert.deepEqual(requests.map(x=>x.pathname),Array(2).fill('/intelligence/weather'));
    requests.length = 0;
    const interrupted = new Dialogue(session,false,'en');
    await interrupted.turn('donate two new blankets for pickup');
    assert((await interrupted.turn('Civil Lines')).pending);
    const beforeChat = interrupted.draft();
    await speak(interrupted,wool.text,[wool]);
    assert(interrupted.context().resumeReview && !interrupted.context().pendingConfirmation);
    assert(!(await interrupted.turn('yes')).completed);
    assert.deepEqual(interrupted.draft(),beforeChat);
    assert((await interrupted.editDraft({})).pending);
    const failed = parseHint({interpretationFailed:true,acts:[{kind:'clarify',text:'change it'}]});
    assert((await interrupted.turn('change it',failed)).failed);
    const limited = await questions.turn('explain clouds',parseHint({
      interpretationFailed:true, interpretationFailure:'quota',
    }));
    assert.equal(limited.interpretationFailure,'quota');
    assert.match(limited.say,/request limit/);
    assert(!(await interrupted.turn('yes')).completed);
    assert.equal(requests.length,0);
    assert.match((await questions.turn('weather',failed)).say,/7/);
    assert.deepEqual(requests.map(x=>x.pathname),['/intelligence/weather']);
    requests.length = 0;
    const urgent = await speak(questions,'Someone is unconscious',[answer('Someone is unconscious','Try a blanket.')]);
    assert(urgent.danger && urgent.say.includes('112') && !urgent.say.includes('Try a blanket.'));
    console.log('PASS: conversational answers, mixed tool reads, draft continuity, blocked claims and emergency priority.');
    await contextual.turn('I need food');
    await contextual.turn('I have five blankets to donate');
    assert.equal(contextual.context().pausedWorkflow,'report');
    assert.equal(contextual.context().workflow,'donate');
    assert.equal(contextual.draft().count,5);
    assert.equal(contextual.draft().item,'BLANKETS');
    await contextual.turn('continue');
    assert(!contextual.draft().area);
    await contextual.turn('new');
    await contextual.turn('pickup');
    const originalReview = await contextual.turn('Civil Lines');
    assert(originalReview.pending);
    const correction = await contextual.turn('Yes, but change the amount');
    assert(!correction.pending && /how many/i.test(correction.say));
    assert(!(await contextual.turn('yes')).completed);
    assert.equal(contextual.context().pendingQuestion.target,'quantity');
    const replacement = await contextual.turn('Paanch');
    assert(replacement.pending && replacement.review.includes('5'));
    const revised = await contextual.turn('Actually make it three, not five');
    assert(revised.pending && revised.review.includes('3') && !revised.review.includes('5'));
    assert.equal(contextual.draft().area,'Civil Lines');
    await contextual.turn('no');
    assert(!(await contextual.turn('yes')).completed);
    assert.equal(requests.length,0);
    for (const qty of ['Five','Paanch','पाँच']) {
      const q = new Dialogue(session,false,'en');
      await q.turn('I want to donate blankets');
      assert.equal(q.context().pendingQuestion.target,'quantity');
      assert.match(q.context().lastQuestion,/How many blankets/);
      await speak(q,qty,[{kind:'detail',text:qty,count:5}]);
      assert.equal(q.draft().count,5);
      assert.equal(q.draft().item,'BLANKETS');
      assert.equal(q.context().nextQuestion,'condition');
      for (const lang of ['Hindi','English','Hinglish']) {
        assert.equal((await q.turn(lang)).languageChange, lang === 'Hindi' ? 'hi' : lang === 'English' ? 'en' : 'hinglish');
        assert.equal(q.draft().count,5);
      }
    }
    const fresh = new Dialogue(session,false,'en');
    await speak(fresh,'I need five blankets',[{kind:'request',capability:'report',text:'I need five blankets',count:5}]);
    assert.equal(fresh.context().workflow,'report');
    assert(!fresh.draft().count);
    await speak(fresh,'that one',[{kind:'detail',text:'that one',location:'Invented',count:82}]);
    assert(!fresh.draft().area && !fresh.draft().count);
    const booking = new Dialogue(session,false,'en');
    const offer = await booking.turn('Can you reserve a bed?');
    assert.match(offer.say,/request a shelter bed/);
    assert.match(offer.say,/won’t hold a bed/);
    assert(!offer.pending);
    await booking.turn('yes');
    assert.deepEqual(booking.draft().need,['SHELTER']);
    assert.equal(booking.context().nextQuestion,'location');
    const followUp = new Dialogue(session,false,'en');
    await followUp.turn('find shelters');
    const beforeFollowUp = requests.length;
    const followUpReply = await speak(followUp,'Make me a reservation.',
      [answer('Make me a reservation.','I cannot make reservations.')]);
    assert.match(followUpReply.say,/request a shelter bed/);
    assert.equal(requests.length,beforeFollowUp);
    requests.length = 0;
    const native = new Dialogue(session,false,'en');
    const request = 'Make me a reservation.';
    const prepared = await speak(native,request,[{kind:'request',capability:'shelter_help',text:request}]);
    assert.match(prepared.say,/won’t hold a bed/);
    assert.equal(native.context().nextQuestion,'location');
    await native.turn('Civil Lines');
    const review = await native.turn('two');
    assert(review.pending);
    assert.deepEqual(review.draft.need,['SHELTER']);
    assert.equal(review.draft.count,2);
    assert.match(review.review,/does not reserve a bed/);
    assert.equal(requests.length,0);
    const submitted = await native.confirm();
    assert(submitted.receipt.incidentId);
    assert.match(submitted.say,/No bed has been reserved/);
    assert.deepEqual(requests.map(r=>[r.method,r.pathname]),[['POST','/incidents/authenticated']]);
    requests.length = 0;
    assert.match((await fresh.turn('deliver food to me now')).say,/guarantee delivery/);
    assert.equal(requests.length,0);
    const semantic = 'Can you check the temperature for the donation drive?';
    const info = await speak(fresh,semantic,[{kind:'read',capability:'weather',text:semantic}]);
    assert.match(info.say,/7/);
    assert.equal(fresh.context().lastRead.capability,'weather');
    assert.equal(fresh.context().nextQuestion,'location');
    assert.match((await fresh.turn('continue')).say,/landmark/i);
    assert(!fresh.draft().area);
    assert.deepEqual(requests.map(r=>r.pathname),['/intelligence/weather']);
    requests.length = 0;
    const seeker = new Dialogue(session,false,'en');
    assert.match((await seeker.turn('the second one')).say,/Which shelter/);
    assert.equal(requests.length,0);
    shelters = ['East','West'].map(name=>({name,shelterId:name,verified:true,operatingStatus:'OPEN',
      availableBeds:8,approximateAddress:'Synthetic area',updatedAt:'2026-12-19'}));
    await seeker.turn('find shelters');
    const query = 'मुझे nearby shelters के बारे में बताइए।';
    for (const kind of ['clarify','outside','detail']) {
      const freshCall = new Dialogue(session,false,'hinglish');
      const before = requests.length;
      const reply = await speak(freshCall,query,[{kind,text:query}]);
      assert.equal(reply.shelters[0].name,'East');
      assert.equal(freshCall.context().recoveredRead,true);
      assert.deepEqual(requests.slice(before).map(x=>[x.method,x.pathname]),[['GET','/shelters/authenticated']]);
    }
    const countBefore = requests.length;
    for (const text of ['donate blankets','weather and donate blankets','cancel','I need shelter']) {
      const ambiguous = await speak(questions,text,[{kind:'clarify',text}]);
      assert(!questions.context().recoveredRead && !ambiguous.pending);
    }
    assert.equal(requests.length,countBefore);
    shelters.reverse();
    assert.equal((await seeker.turn('the second one')).shelters[0].name,'West');
    shelters = shelters.filter(x=>x.name !== 'West');
    assert.match((await seeker.turn('the second one')).say,/no longer listed/);
    assert.equal(seeker.context().shelterChoices.length,0);
    await seeker.turn('find shelters');
    const switchReply = await seeker.turn('नहीं, shelter नहीं चाहिए। खाने की मदद और मेरे पुराने report का status बता दो');
    assert.match(switchReply.say,/खाने/);
    assert.deepEqual(seeker.context().lastPlan.map(a=>a.kind),['decline','explain','read']);
    assert(!switchReply.status && !switchReply.shelters);
    assert.deepEqual(requests.map(r=>r.pathname),Array(7).fill('/shelters/authenticated'));
    requests.length = 0;
    assignments = ['North','South'].map(title=>({title,taskId:title,priorityLevel:'HIGH',instructions:'Public desk',
      status:'IN_PROGRESS',assignedVolunteerId:volunteer.userId,taskType:'DONATION_PICKUP'}));
    const shift = new Dialogue(volunteer,true,'en');
    await shift.turn('my assignments');
    assignments.reverse();
    const second = await shift.turn('the second one');
    assert.equal(second.tasks[0].taskId,'South');
    const problem = await shift.turn('Donor phone nahi utha raha');
    assert(problem.pending && problem.review.includes('South'));
    await shift.turn('cancel');
    await shift.turn('my assignments');
    assignments = [];
    const stale = await shift.turn('the second one');
    assert(!stale.tasks.length && !stale.pending);
    assert.equal(shift.context().choices.length,0);
    assert.deepEqual(requests.map(r=>r.method),Array(5).fill('GET'));
    requests.length = 0;
    const named = new Dialogue(volunteer,true,'en');
    const [east, west] = ['East delivery','West delivery'].map(title=>({
      title,taskId:title,priorityLevel:'HIGH',instructions:'Public desk',status:'AVAILABLE',taskType:'DONATION_PICKUP',
    }));
    assignments = [east, west];
    await named.turn('nearby tasks');
    const guess = await named.turn('task details');
    assert.equal(guess.tasks.length,2, 'an ambiguous detail request preserves the list');
    assignments.reverse();
    const utterance = 'Can you take West delivery for me?';
    const planned = await speak(named,utterance,[{kind:'request',text:utterance,capability:'accept',reference:west.title}]);
    assert(planned.pending && planned.review.includes(west.title));
    assignments = [east];
    const staleAction = await named.turn(`accept task 2`);
    assert(!staleAction.pending && /no longer listed/.test(staleAction.say));
    assert(!(await named.confirm()).completed);
    assert(requests.every(r=>r.method==='GET'));
    console.log('PASS: contextual field binding, review edits, side reads, ordered/stale choices, pickup issue and no unintended writes.');
    console.log(`PASS: ${generated} generated multilingual read pairs and ${recoveries} generated uncertainty/pause/refusal sequences; restore, partial failure, semantic plan, role isolation, correction and duplicate-commit controls.`);
  } finally { global.fetch = original; }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
