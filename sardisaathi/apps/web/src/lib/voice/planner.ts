import { dutyCommand, dutyStatusQuestion, operationalIntent } from './operations';
import { conversationalSpeech } from './generatedSpeech';
import { shelterHelp } from '../shelter-help';

// These are semantic capabilities, not API paths supplied by the interpreter.
// The canonical read request cannot contain a model-proposed confirmation or mutation.
export const citizenReads = {
  weather: 'weather', shelters: 'find shelters', points: 'my points', ledger: 'my points history',
  catalogue: 'reward offers', activity: 'how many volunteers are nearby', demand: 'donation demand',
  track: 'track', gaps: 'area resource gaps',
} as const;
export const volunteerReads = {
  nearby: 'nearby tasks', mine: 'my assignments', details: 'task details',
  duty: 'am I on duty', next_task: 'my next task', gaps: 'area resource gaps', incomplete: 'unfinished assignments',
  history: 'completed task history',
} as const;
export const citizenActions = ['report', 'donate', shelterHelp.capability] as const;
export const volunteerActions = ['accept', 'start', 'handover', 'complete', 'pickup_issue', 'shortage', 'reassign', 'blocked', 'duty', 'field_need'] as const;
const descriptions: Record<string, string> = {
  'read.weather': 'Look up the latest local weather. Stale readings are reported as unavailable.',
  'read.shelters': 'Check verified shelter listings, locations and listed bed availability. This does not hold beds.',
  'read.points': 'Read the signed-in citizen’s verified donation rewards balance.',
  'read.ledger': 'Read why the signed-in citizen earned points and their reward history.',
  'read.catalogue': 'List simulated demo rewards; they are not guaranteed to be redeemable.',
  'read.activity': 'Read aggregate volunteer presence, without names or contact details.',
  'read.demand': 'Read supplies currently needed in the selected area.',
  'read.track': 'Check the status of the caller’s own report or donation when a receipt is available.',
  'read.gaps': 'Read listed relief shortages in the selected area.',
  'read.nearby': 'List open volunteer tasks; a listing does not claim a task.',
  'read.mine': 'List the caller’s active volunteer assignments.',
  'read.details': 'Inspect a specified task from the current list, or ask which one if ambiguous.',
  'read.duty': 'Check whether the caller is on duty. Does not change their shift.',
  'read.next_task': 'Find the next priority task from the current board.',
  'read.incomplete': 'List unfinished assignments owned by the caller.',
  'read.history': 'Explain the limits of the completed task history available here.',
  'request.report': 'Prepare an assistance report for review and confirmation. Sending a report does not dispatch help.',
  'request.donate': 'Prepare a donation of eligible supplies for confirmation. Verification and points happen separately.',
  [`request.${shelterHelp.capability}`]: shelterHelp.description,
  'request.accept': 'Prepare an explicit task acceptance for review. Inspecting a task does not accept it.',
  'request.start': 'Prepare a status change to in progress for an owned task.',
  'request.handover': 'Prepare confirmation of a physical handover on an owned pickup.',
  'request.complete': 'Open the evidence and review flow for an owned task; do not mark it complete from speech alone.',
  'request.pickup_issue': 'Handle a pickup problem, including an unreachable donor, through the existing reassignment workflow.',
  'request.shortage': 'Prepare a report about supplies missing from an owned task.',
  'request.reassign': 'Prepare a request to reassign an owned task.',
  'request.blocked': 'Prepare a change for an owned task that cannot proceed.',
  'request.duty': 'Prepare a duty change only when explicitly requested. Set available to true for on duty or false for off duty. If the caller does not specify a direction, clarify. Use read.duty for questions about current status.',
  'request.field_need': 'Open the reporting form for newly observed relief needs.',
  'explain.donation_process': 'Explain how to submit a donation and what separate verification means.',
  'explain.categories': 'Explain the categories eligible for donation.',
  'explain.food_help': 'Explain how to report a need for food. Supply and delivery are not guaranteed.',
  [`explain.${shelterHelp.capability}`]: 'Explain how to request a shelter bed without implying a staff-confirmed reservation.',
  'explain.handover': 'Explain the physical handover procedure without changing the task.',
  'explain.accept': 'Explain the task review and acceptance process without claiming a task.',
};

export function roleCapabilities(volunteer: boolean) {
  const reads = Object.keys(volunteer ? volunteerReads : citizenReads);
  const reviewableActions = volunteer ? volunteerActions : citizenActions;
  const explanations = volunteer ? ['handover','accept'] : ['donation_process','categories','food_help',shelterHelp.capability];
  const keys = [...reads.map(key => `read.${key}`), ...reviewableActions.map(key => `request.${key}`),
    ...explanations.map(key => `explain.${key}`)];
  return { reads, reviewableActions, explanations,
    descriptions: Object.fromEntries(keys.map(key => [key, descriptions[key]])) };
}
export function permitted(volunteer: boolean, act: Act) {
  if (act.available !== undefined && !(volunteer && act.kind === 'request' && act.capability === 'duty')) return false;
  if (act.kind === 'answer') return !act.capability && !act.field && !act.location &&
    !act.count && !act.reference && !act.number && !!conversationalSpeech(act.text, act.answer);
  if (act.answer !== undefined) return false;
  const reads = volunteer ? volunteerReads : citizenReads;
  const actions: readonly string[] = volunteer ? volunteerActions : citizenActions;
  if (act.kind === 'read') return Object.hasOwn(reads, act.capability ?? '');
  if (act.kind === 'request') return actions.includes(act.capability ?? '');
  if (act.kind === 'explain') return !act.capability || actions.includes(act.capability) ||
    (!volunteer && ['food_help', 'categories', 'donation_process'].includes(act.capability));
  return !act.capability;
}
type State = { workflow: string; slot: string; shelterChoices: number; taskChoices: number; query: string };
export const donationCommand = /^(?:actually[ ,]+)?(?:please |i (?:want to|would like to|will|can) )?(?:donate\b|register (?:a |my )?donation)|^(?:i|we) have .+ (?:to donate|for donation)\b|(?:donate|दान|daan) (?:करना|करनी|karna|karni|करूँगा|करूंगा)|^(?:start|create) (?:a |my )?donation/i;
export const choiceReply = /^(?:the )?(?:first|second|third|pehl[aie]|doosr[aie]|dusr[aie]|teesr[aie]|पहला|दूसरा|तीसरा)(?: one| वाला| wala)?[.!?।]*$/i;
const resume = /^(?:resume\b|continue$|continue (?:my|the|previous)|go back to|back to|जारी रख|वापस|wapas)/i;
const correction = /^(?:actually|instead|change|correct|rather|make it|update (?:the|my) location|असल में|बदल)/i;
const refusalStart = /^(?:no\b|नहीं|nahi[n]?\b|do not |don't |never mind|cancel|not now|मत करो|रद्द|अभी नहीं)/i;
const categories = /what (?:can|could|may) (?:i|we) donate|what (?:i|we) can donate|accepted (?:items|categories)|क्या (?:दान|donate)|kya (?:daan|donate)/i;
const processQuestion = (s: string) => /donat|दान|daan|offer them/i.test(s) &&
  /(?:how|should i|can i|कैसे|kaise|process|procedure|कितने|तरीका)/i.test(s);
const needRequest = (s: string) => /^(?:(?:i |we )?need |(?:\S+ )?people need |मुझे .+ चाहिए|mujhe .+ chahiye)/i.test(s) &&
  /blanket|shelter|food|clothes|clothing|kambal|khana|कंबल|खाना|आश्रय|भोजन|कपड़/i.test(s);
const shelterBooking = /(?:book|reserv(?:e|ation)).{0,30}(?:beds?\b|shelter)|(?:beds?\b|shelter).{0,30}(?:book|reserv(?:e|ation))|बिस्तर बुक/i;
export const unsupported = /guarantee.{0,30}(?:bed|shelter|delivery)|(?:deliver|send).{0,24}(?:food|blankets?).{0,20}(?:now|to me|home)|खाना भेज/i;
const wantsShelterHelp = (text: string, state?: State) => shelterBooking.test(text) ||
  (state?.query === 'shelters' && /\breserv(?:e|ation)\b/i.test(text));
export const kinds = ['answer', 'read', 'request', 'correct', 'decline', 'pause', 'resume', 'explain', 'clarify', 'outside', 'detail'] as const;
export type Act = { kind: typeof kinds[number]; text: string; capability?: string; reference?: string; field?: string;
  location?: string; count?: number; number?: number; answer?: string; available?: boolean };
export const isCompound = (text: string) => /[;?？।]\s*\S|\s(?:and|also|then|but|aur|phir|और|फिर|लेकिन)\s/i.test(text);

export function validateActs(raw: unknown): Act[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 5) return [];
  const acts: Act[] = [];
  for (const a of raw) {
    if (!a || !kinds.includes(a.kind) || typeof a.text !== 'string' || !a.text.trim() || a.text.length > 1000) return [];
    if (a.kind === 'answer') {
      if (Object.keys(a).some(key => !['kind','text','answer'].includes(key))) return [];
      acts.push({kind:'answer', text:a.text.trim(), answer:a.answer});
      continue;
    }
    if (a.answer !== undefined) return [];
    if (a.available !== undefined && typeof a.available !== 'boolean') return [];
    acts.push({ kind: a.kind, text: a.text.trim(), capability: typeof a.capability === 'string' ? a.capability.slice(0, 32) : undefined,
      available: a.available,
      reference: typeof a.reference === 'string' ? a.reference.slice(0, 64) : undefined,
      field: typeof a.field === 'string' ? a.field.slice(0, 30) : undefined,
      // Preserve spelling; a provider must not translate or invent a landmark.
      location: typeof a.location === 'string' && a.text.includes(a.location) ? a.location.trim().slice(0, 150) : undefined,
      count: Number.isInteger(a.count) && a.count > 0 && a.count <= 1000 ? a.count : undefined,
      number: Number.isInteger(a.number) && a.number > 0 && a.number <= 3 ? a.number : undefined });
  }
  return acts;
}

const topics: [string, RegExp][] = [
  ['history', /(?:task|assignment|volunteer) history|completed (?:tasks|assignments)/i],
  ['incomplete', /unfinished|incomplete|अधूरे काम/i],
  ['weather', /weather|temperature|mausam|मौसम|तापमान/i],
  ['points', /points|अंक|पॉइंट/i],
  ['gaps', /resource gaps|area shortages|इलाके में कमी/i],
  ['mine', /assignments|my tasks|मेरे काम/i],
  ['nearby', /nearby tasks|available (?:tasks|jobs)|पास के काम/i],
  ['shelters', /find.*shelter|shelter availability|nearby shelters|रैन बसेरा कहाँ/i],
  ['track', /track|status of my|स्थिति बताओ|(?:report|donation).*status|where is my donation/i],
];
function classify(text: string, volunteer: boolean, state?: State): Act {
  const act = (kind: Act['kind'], capability?: string): Act => ({ text, kind, capability });
  if (/^(?:no[, ]|no$|do not |don't |never mind|cancel|not now|nahi[, ]|मत करो|रद्द|नहीं[, ]|अभी नहीं)/i.test(text)
      && !/not .+[,].+|नहीं[, ]+\d/i.test(text)) return act('decline');
  if (resume.test(text)) return act('resume');
  if (choiceReply.test(text)) return act('detail');
  if (!volunteer && unsupported.test(text)) return act('outside');
  if (!volunteer && !isCompound(text) && wantsShelterHelp(text, state)) return act('explain', shelterHelp.capability);
  if (/^(?:pause|set (?:this|that) aside|hold (?:this|that) for later|अभी रोक|rok do)/i.test(text)) return act('pause');
  if (!volunteer) {
    if (/(?:don't|do not|never) want to donate|(?:दान|donate|daan).*?(?:नहीं|nahi)/i.test(text)) return act('decline');
    if (/(?:track|status|where is|what happened to|check|स्थिति).*(?:report|donation|रिपोर्ट|दान)|(?:report|donation).*status/i.test(text)) return act('read', 'track');
    if (categories.test(text)) return act('explain', 'categories');
    if (/what.*needed near|local demand|donation demand|इलाके में क्या चाहिए/i.test(text)) return act('read', 'demand');
    if (/why.*(?:points|अंक)/i.test(text)) return act('read', 'ledger');
    if (processQuestion(text)) return act('explain', 'donation_process');
    if (/(?:food|खान[ेा]|भोजन|khana|khane)/i.test(text) && /(?:can i|where|how|available|मिल|कैसे|milega|kaise|मदद)/i.test(text))
      return act('explain', 'food_help');
    if (donationCommand.test(text)) return act('request', 'donate');
    if (needRequest(text)) return act('request', 'report');
    if (/^i have\b/i.test(text) && state?.workflow !== 'donate' && state?.query !== 'demand' && /sweater|blanket|jacket/i.test(text)) return act('clarify');
  }
  if (volunteer && /(?:report|found|discovered) (?:a |another |a new )?(?:new need|need|family in need)|नई ज़रूरत/i.test(text)) return act('request', 'field_need');
  if (/^(?:how (?:do|does|would|can)|what (?:if|happens)|can i|क्या मैं).*(?:accept|submit|claim|handover|verify|donate|reassign|change.*duty|रिपोर्ट|स्वीकार)/i.test(text)) return act('explain');
  if (correction.test(text) && !/want to donate|want to report/i.test(text)) return act('correct');
  if (volunteer && dutyCommand(text) !== undefined) return act('request', 'duty');
  const operation = operationalIntent(text, volunteer);
  if (operation) {
    if (Object.hasOwn(volunteer ? volunteerReads : citizenReads, operation)) return act('read', operation);
    return permitted(volunteer, act('request', operation)) ? act('request', operation) : act('clarify');
  }
  if (/\b(?:give|credit|award|add|verify|resolve)\b/i.test(text)) return act('detail');
  const topic = topics.find(([, pattern]) => pattern.test(text))?.[0];
  if (topic) return act('read', topic);
  if (!volunteer && /donat|दान|daan/i.test(text)) return /my donation|मेरे दान/i.test(text) ? act('read', 'track') : act('clarify');
  if (/\breport\b|रिपोर्ट/i.test(text)) return act('request', 'report');
  if (/^(?:who|why|what|when|where|कौन|क्यों|कब)\s/i.test(text) &&
      !/task|assignment|donation|help|report|detail|shelter|identity|you|बताया|क्या/i.test(text))
    return act('outside');
  if (state?.workflow || state?.slot || state?.taskChoices || state?.shelterChoices || state?.query === 'demand' ||
      /blanket|shelter|food|clothes|clothing|kambal|khana|कंबल|खाना|आश्रय|भोजन|कपड़|nearby|details|unsafe|blocked|shortage|reassign|task|donor|phone|volunteer|help/i.test(text)) return act('detail');
  return act('clarify');
}

// An abstention or transport failure has no authority to edit a draft. Reuse
// only a complete local read plan; never recover one clause of a mixed command.
export function recoverReads(text: string, volunteer: boolean, state: State): Act[] | undefined {
  if (refusalStart.test(text) || correction.test(text) || unsupported.test(text) ||
      donationCommand.test(text) || needRequest(text) || dutyCommand(text) !== undefined) return;
  const reads = planTurn(text, volunteer, undefined, state);
  if (!reads.length || !reads.every(a => a.kind === 'read' && permitted(volunteer, a))) return;
  if (isCompound(text) && reads.length === 1) return;
  return reads;
}

export function planTurn(text: string, volunteer: boolean, proposed?: Act[], state?: State): Act[] {
  const unclear: Act[] = [{kind:'clarify', text}];
  if (/^(?:that one|this one|it|वही|वो वाला|woh wala)[.!?।]*$/i.test(text)) return unclear;
  const mixed = /^(?:yes|haan|हाँ|हां|confirm)[,\s]+(?:(?:but|lekin|लेकिन)\s+)?(.+)/i.exec(text);
  if (mixed && state?.slot === 'confirmation') {
    return correction.test(mixed[1]) ? [{kind:'correct',text:mixed[1]}] : unclear;
  }
  const refusal = /^(?:no|नहीं|nahi[n]?)(?:,\s*|\s+)(?=(?:क्या|खान|भोजन|मुझे|how|what|can i|i need|i want to|khana|kya|mujhe)|(?:not the shelter|shelter नहीं चाहिए)[.।])/iu.exec(text);
  if (refusal && !proposed) {
    const rest = text.slice(refusal[0].length).replace(/^(?:not the shelter|shelter नहीं चाहिए)[.।]\s*/i, '');
    const follow = planTurn(rest, volunteer, undefined, state);
    return [{ kind: 'decline', text: refusal[0] }, ...follow];
  }
  if (proposed) {
    // A proposal must account for the actual utterance, including any refusal.
    // Only punctuation, whitespace and conjunctions may be left between quoted acts.
    let rest = text;
    const glue = /^[\s,;:.!?।]*(?:(?:and|also|then|but|aur|phir|और|फिर|लेकिन)[\s,;:.!?।]+)*$/iu;
    const valid = proposed.length && proposed.every(a => {
      const i = rest.toLowerCase().indexOf(a.text.toLowerCase());
      if (i < 0 || !glue.test(rest.slice(0, i))) return false;
      rest = rest.slice(i + a.text.length);
      return true;
    }) && glue.test(rest);
    if (!valid) return unclear;
    if (!volunteer && proposed.length === 1 && ['answer','outside','clarify','detail'].includes(proposed[0].kind) &&
        !isCompound(text) && !refusalStart.test(text) && !unsupported.test(text) && wantsShelterHelp(text, state))
      return [{kind:'explain', capability:shelterHelp.capability, text}];
    const speech = proposed.filter(a => a.kind === 'answer');
    if (speech.length) {
      if (speech.length !== 1 || proposed.some(a => a.kind !== 'answer' && a.kind !== 'read')) return unclear;
      // A misrouted factual question can only recover through an allowed read.
      if (!permitted(volunteer, speech[0])) {
        const local = classify(speech[0].text, volunteer, state);
        if (local.kind !== 'read' || !permitted(volunteer, local)) return unclear;
        proposed = proposed.map(a => a.kind === 'answer' ? local : a);
      }
    }
    if (proposed.some(a => !permitted(volunteer, a) ||
        (a.reference && !a.text.includes(a.reference)))) return [{ kind: 'clarify', text }];
    // A collapsed refusal would lose the user's second intent. Recover only
    // an explicit split, never run the full local classifier over valid acts.
    if (refusal && (proposed.length === 1 || proposed[0].kind !== 'decline'))
      return planTurn(text, volunteer, undefined, state);
    return proposed.map(a => {
      if (a.kind === 'clarify') return a;
      if (!volunteer && unsupported.test(a.text)) return {kind:'outside',text:a.text};
      if (refusalStart.test(a.text) && a.kind !== 'decline' && a.kind !== 'correct') return unclear[0];
      if (a.kind === 'answer') {
        if (choiceReply.test(a.text) || correction.test(a.text) || resume.test(a.text) ||
            donationCommand.test(a.text) || needRequest(a.text) ||
            (volunteer && dutyCommand(a.text) !== undefined)) return unclear[0];
        return a;
      }
      if (a.kind === 'decline' && operationalIntent(a.text, volunteer) === 'pickup_issue') return unclear[0];
      if (!volunteer && categories.test(a.text)) return {kind:'explain', capability:'categories',text:a.text};
      if (!volunteer && processQuestion(a.text)) return {kind:'explain', capability:'donation_process',text:a.text};
      if (!volunteer && ((needRequest(a.text) && a.capability !== 'report' && a.capability !== shelterHelp.capability) ||
          (donationCommand.test(a.text) && a.capability !== 'donate'))) return unclear[0];
      if (a.kind === 'detail' && !state?.workflow && !state?.slot && !state?.taskChoices &&
          !state?.shelterChoices && state?.query !== 'demand') return unclear[0];
      if (volunteer) {
        const duty = dutyCommand(a.text);
        if (a.capability === 'duty' && a.kind === 'request') {
          if (dutyStatusQuestion(a.text)) return {kind:'read',capability:'duty',text:a.text};
          if (duty !== undefined && a.available !== undefined && duty !== a.available) return unclear[0];
        }
        const command = duty !== undefined ? 'duty' : operationalIntent(a.text, true);
        if (command && (volunteerActions as readonly string[]).includes(command) &&
            (command !== 'duty' || duty !== undefined) &&
            (a.kind !== 'request' || a.capability !== command) && a.kind !== 'explain') return unclear[0];
      }
      if (a.kind === 'detail' && (resume.test(a.text) || correction.test(a.text))) return unclear[0];
      if (a.kind === 'request' && /^(?:what if|how (?:can|do)|can i|क्या मैं)/i.test(a.text)) return unclear[0];
      if (a.kind === 'request' && /(?:don't|do not|never|नहीं|nahi)/i.test(a.text) &&
          a.capability !== 'pickup_issue' && a.capability !== 'blocked') return unclear[0];
      return a;
    });
  }
  const parts = text.split(/\s*(?:[;?？।]+|,\s*(?=(?:actually|instead|what|how|change|correct|make it)\b)|\s+(?:and then|and|also|then|but|aur|phir|और|फिर|लेकिन)\s+)\s*/iu)
    .map(t => t.trim()).filter(Boolean);
  if (parts.length > 5) return [{ kind: 'clarify', text }];
  const acts = parts.map(t => classify(t, volunteer, state));
  // Keep coordinated nouns and locality names together, e.g. "food and blankets".
  if (acts.length > 1 && acts.some(a => a.kind !== 'detail') &&
      !acts.slice(1).some(a => ['detail','clarify'].includes(a.kind) && !/^(?:yes|confirm|हाँ|haan)$/i.test(a.text))) return acts;
  return [classify(text, volunteer, state)];
}
