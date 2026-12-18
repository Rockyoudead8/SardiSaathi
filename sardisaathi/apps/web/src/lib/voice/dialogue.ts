import type {
  CreateDonationRequest,
  CreateIncidentRequest,
  TaskRecord,
  IncidentNeedType,
  DonationLineItem,
  ShelterPublicView,
} from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import { apiClient, ApiClientError } from '../api/client';
import { relief } from '../api/relief';
import { interpret, spokenCount, needs } from './guide';
import type { Language } from './speech';
import type { ReceiptData } from '@/components/shared/Submission';
import { conversationStorageKey as storageKey } from './session';
import { conversationIntent, isConversationIntent, type ConversationIntent } from './conversation';

export type Hint = {
  intent?: string;
  location?: string;
  count?: number;
  supplies?: IncidentNeedType[];
  item?: DonationLineItem['category'];
  condition?: DonationLineItem['condition'];
  method?: 'PICKUP' | 'DROP_OFF';
  number?: number;
  emergency?: boolean;
};
export type Draft = {
  need?: IncidentNeedType[];
  area?: string;
  count?: number;
  item?: DonationLineItem['category'];
  condition?: DonationLineItem['condition'];
  handover?: 'PICKUP' | 'DROP_OFF';
};
export type Answer = {
  say: string;
  receipt?: ReceiptData;
  link?: string;
  danger?: boolean;
  review?: string;
  reviewKind?: 'report' | 'donate' | 'task';
  pending?: boolean;
  failed?: boolean;
  draft?: Draft;
  tasks?: TaskRecord[];
  shelters?: ShelterPublicView[];
  status?: { kind: 'Report' | 'Donation'; reference: string; status: string; updatedAt?: string };
  evidence?: string;
  completed?: boolean;
  /** Only true when a confirmed mutation failed or its outcome is unknown. */
  writeFailed?: boolean;
  audioHelp?: boolean;
  workflowQuestion?: boolean;
  languageChange?: Language;
  conversational?: boolean;
};
export type ConversationContext = ReturnType<Dialogue['context']>;
/** Runtime boundary for a model/worker RPC; unknown fields cannot become draft properties. */
export function parseHint(raw: unknown): Hint {
  if (typeof raw !== 'object' || !raw) return {};
  const v = raw as Record<string, unknown>;
  const enumValue = <T extends string>(value: unknown, values: readonly T[]) =>
    values.find(entry => entry === value);
  const integer = (value: unknown, max: number) =>
    typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max ? value : undefined;
  return {
    intent: enumValue(v.intent, ['report', 'donate', 'demand', 'track', 'points', 'weather', 'shelters',
      'nearby', 'mine', 'details', 'accept', 'start', 'handover', 'complete', 'blocked', 'shortage', 'reassign', 'outside',
      'audio_help', 'mic_check', 'greeting', 'identity', 'capabilities', 'repeat', 'recap']),
    location: typeof v.location === 'string' ? v.location.trim().slice(0, 150) : undefined,
    count: integer(v.count, 1000), number: integer(v.number, 3),
    supplies: Array.isArray(v.supplies) ? v.supplies.filter((x): x is IncidentNeedType =>
      typeof x === 'string' && Object.hasOwn(needs, x)).slice(0, 6) : undefined,
    item: enumValue(v.item, Object.keys(items) as (keyof typeof items)[]),
    condition: enumValue(v.condition, ['NEW', 'GENTLY_USED', 'CLEAN_USABLE'] as const),
    method: enumValue(v.method, ['DROP_OFF', 'PICKUP'] as const), emergency: v.emergency === true,
  };
}
const words: Record<IncidentNeedType, string> = {
  BLANKET: 'कंबल',
  FOOD: 'खाना',
  SHELTER: 'आश्रय',
  WARM_CLOTHING: 'गर्म कपड़े',
  MEDICAL_EMERGENCY: 'चिकित्सा सहायता',
  OTHER: 'अन्य मदद',
};
const items = {
  BLANKETS: /blanket|kambal|कंबल|कम्बल/i,
  JACKETS: /jacket|जैकेट/i,
  SWEATERS: /sweater|स्वेटर/i,
  FOOD_PACKETS: /food|khana|खाना|भोजन/i,
  THERMAL_WEAR: /thermal|थर्मल/i,
  WARM_CLOTHING: /clothes|clothing|kapde|कपड़/i,
};
const human = (s: string) => s.replaceAll('_', ' ').toLowerCase();
const explicit =
  /^(yes|confirm|yes please|yes confirm|yes submit|submit it|yes accept|accept it|haan|ha|haan kar do|kar do|हाँ|हां|हाँ कर दो|हां कर दो|पुष्टि करें)$/i;
const cancel = /^(no|cancel|stop|start over|never mind|nahi|नहीं|रद्द करो|रद्द करें|नहीं करो)$/i;
const danger = /unsafe|blocked|danger|khatra|खतरा|असुरक्षित|रुकावट/i;
const unknownCount = /don['’]?t know|do not know|not sure|unknown|पता नहीं/i;
const countOf = (t: string) => t.split(/\s+/).map(spokenCount).find(Boolean);
type Pending = { summary: string; execute: () => Promise<Answer> };
const retention = 15 * 60 * 1000;
const ordinal = (text: string) =>
  /first|pehl[aie]|pahl[aie]|पहल/i.test(text) ? 1 :
  /second|doosr[aie]|dusr[aie]|दूसर/i.test(text) ? 2 :
  /third|teesr[aie]|तीसर/i.test(text) ? 3 : undefined;
const samePlace = /^(?:there|same (?:place|area)|waha[nm]?|वहाँ|वहां)$/i;
// Match requests, not a language mentioned in a landmark or a person's description.
export function requestedLanguage(raw: string): Language | undefined {
  const text = raw.toLowerCase().trim().replace(/[.!?।,]+$/u, '').replace(/,/g, '').replace(/\s+/g, ' ');
  const target = text.replace(/^(?:can you |could you |can we |let's |i prefer |i would prefer )/u, '')
    .replace(/^please /u, '')
    .replace(/^(?:speak|talk|reply|respond|answer|continue|switch|use)(?: to me)?(?: in| to)? /u, '')
    .replace(/ please$/u, '')
    .replace(/ (?:mein|me|में)(?: (?:bolo|boliye|baat karo|बोलो|बोलिए|बात करें))?$/u, '');
  const request = /^(english|hindi|hinglish|अंग्रेज़ी|अंग्रेजी|इंग्लिश|हिंदी|हिन्दी|हिंग्लिश)$/u.exec(target);
  if (!request) return undefined;
  if (/english|अंग्रेज़?ी|इंग्लिश/u.test(request[1])) return 'en';
  return /hinglish|हिंग्लिश/u.test(request[1]) ? 'hinglish' : 'hi';
}
type Exchange = { id: string; user: string; agent: string };

// One instance per conversation. The model may propose fields, never a confirmation or API result.
export class Dialogue {
  private report: Partial<CreateIncidentRequest> = {};
  private donation: Partial<DonationLineItem> = {};
  private method?: CreateDonationRequest['handoverMethod'];
  private place = '';
  private flow = '';
  private slot = '';
  private list: TaskRecord[] = [];
  private chosen?: TaskRecord;
  private pending?: Pending;
  private busy = false;
  private writing = false;
  private closed = false;
  private hi = false;
  private medical = false;
  private history: Exchange[] = [];
  private version = 0;
  private sessionId = crypto.randomUUID();
  private createdAt = Date.now();
  private updatedAt = this.createdAt;
  private turnId = '';
  private recentIds: string[] = [];
  private retainedTasks: string[] = [];
  private retainedTitles: string[] = [];
  private retainedChoice?: string;
  private taskRequest?: { intent: string; note: string };
  private query = '';
  private shelterIds: string[] = [];
  private shelterNames: string[] = [];
  private shelterFocus?: string;
  private uncertain = false;
  private donationKey?: string;
  private restoredReview = '';
  private unknownPeople = false;
  private expiry?: ReturnType<typeof setTimeout>;
  private language: Language;
  private languageLocked = false;
  private question?: { slot: string; en: string; hi: string };
  private receipts: Partial<Record<'incidents' | 'donations', ReceiptData>> = {};
  private lastReceipt?: ReceiptData;
  private amend?: { turnId: string; restore: () => void };
  constructor(
    private s: SessionState,
    readonly volunteer: boolean,
    language: Language,
    private storage?: Storage,
    private onExpire?: () => void,
  ) {
    if (!volunteer && !['PUBLIC', 'CITIZEN'].includes(s.role)) throw Error('Citizen access required');
    if (volunteer && (!s.isAuthenticated || s.role !== 'VOLUNTEER' || !s.userId))
      throw Error('Volunteer access required');
    this.hi = language !== 'en';
    this.language = language;
    this.restore();
  }
  private get scope() {
    return JSON.stringify([this.s.userId ?? null, this.s.role, this.s.areaId, this.s.apiMode, this.s.isAuthenticated]);
  }
  private restore() {
    if (!this.storage) return;
    try {
      const snapshot = JSON.parse(this.storage.getItem(storageKey) ?? 'null');
      if (!snapshot) return;
      if (snapshot.scope !== this.scope || !this.s.isAuthenticated ||
          !(snapshot.updatedAt + retention > Date.now()) ||
          snapshot.updatedAt > Date.now() || !Number.isInteger(snapshot.version) ||
          typeof snapshot.sessionId !== 'string' || typeof snapshot.slot !== 'string' ||
          typeof snapshot.place !== 'string' || !['', 'tasks', 'report', 'donate'].includes(snapshot.flow) ||
          !snapshot.report || !snapshot.donation || !Array.isArray(snapshot.taskIds) ||
          !Array.isArray(snapshot.history) || !snapshot.history.every((x: Exchange) => x &&
            typeof x.user === 'string' && typeof x.agent === 'string' && typeof x.id === 'string') ||
          (snapshot.report.needTypes && (!Array.isArray(snapshot.report.needTypes) ||
            !snapshot.report.needTypes.every((x: string) => Object.hasOwn(needs, x)))) ||
          !Array.isArray(snapshot.recentIds) || !['en', 'hi', 'hinglish'].includes(snapshot.language)) {
        this.storage.removeItem(storageKey);
        return;
      }
      this.sessionId = snapshot.sessionId;
      this.version = snapshot.version;
      this.createdAt = snapshot.createdAt;
      this.updatedAt = snapshot.updatedAt;
      this.turnId = snapshot.turnId;
      this.recentIds = snapshot.recentIds;
      this.language = snapshot.language;
      this.languageLocked = snapshot.languageLocked === true;
      if (typeof snapshot.question?.en === 'string' && typeof snapshot.question?.hi === 'string')
        this.question = snapshot.question;
      this.hi = this.language !== 'en';
      this.flow = snapshot.flow;
      this.query = snapshot.query;
      this.shelterIds = snapshot.shelterIds ?? [];
      this.shelterNames = Array.isArray(snapshot.shelterNames) ? snapshot.shelterNames.slice(0, 3) : [];
      this.shelterFocus = snapshot.shelterFocus;
      this.slot = snapshot.slot;
      this.place = snapshot.place;
      this.report = snapshot.report;
      this.donation = snapshot.donation;
      this.method = snapshot.method;
      this.medical = snapshot.medical;
      this.unknownPeople = snapshot.unknownPeople === true;
      this.history = snapshot.history.slice(-6);
      this.retainedTasks = snapshot.taskIds;
      this.retainedTitles = Array.isArray(snapshot.taskTitles) ? snapshot.taskTitles.slice(0, 3) : [];
      this.retainedChoice = snapshot.taskId;
      this.taskRequest = snapshot.taskRequest;
      this.restoredReview = snapshot.review;
      this.uncertain = snapshot.uncertain;
      this.donationKey = snapshot.donationKey;
      this.armExpiry();
    } catch { /* Invalid or inaccessible snapshot; never restore credentials. */ }
  }
  private armExpiry() {
    clearTimeout(this.expiry);
    if (this.storage) this.expiry = setTimeout(() => {
      if (!this.closed) {
        this.close();
        this.onExpire?.();
      } else {
        // The panel unmounted. Only purge our snapshot if a resumed panel hasn't refreshed it.
        try {
          const snapshot = JSON.parse(this.storage?.getItem(storageKey) ?? 'null');
          if (snapshot?.sessionId === this.sessionId && snapshot.updatedAt + retention <= Date.now())
            this.storage?.removeItem(storageKey);
        } catch { /* Storage may have been disabled since the turn. */ }
      }
    }, Math.max(0, this.updatedAt + retention - Date.now()));
    // Node-based dialogue checks should not keep a process alive for a browser retention timer.
    if (typeof this.expiry === 'object') this.expiry.unref?.();
  }
  private save() {
    this.updatedAt = Date.now();
    if (this.closed || !this.storage) return;
    this.armExpiry();
    if (!this.s.isAuthenticated || !this.s.userId) return;
    try {
      this.storage.setItem(storageKey, JSON.stringify({
        scope: this.scope, version: this.version, sessionId: this.sessionId, turnId: this.turnId,
        createdAt: this.createdAt, updatedAt: this.updatedAt, recentIds: this.recentIds,
        language: this.language, languageLocked: this.languageLocked, question: this.question,
        flow: this.flow, query: this.query, shelterIds: this.shelterIds,
        shelterFocus: this.shelterFocus, shelterNames: this.shelterNames, slot: this.slot,
        place: this.place, report: this.report, donation: this.donation, method: this.method,
        medical: this.medical, unknownPeople: this.unknownPeople, history: this.history, donationKey: this.donationKey,
        taskIds: this.list.length ? this.list.map(x => x.taskId) : this.retainedTasks,
        taskTitles: this.list.length ? this.list.map(x => x.title) : this.retainedTitles,
        taskId: this.chosen?.taskId ?? this.retainedChoice,
        taskRequest: this.taskRequest,
        review: this.pending?.summary ?? this.restoredReview, uncertain: this.uncertain,
      }));
    } catch { /* Restricted storage: continue in memory. */ }
  }
  detach() {
    this.closed = true;
    this.pending = undefined;
  }
  private say(en: string, hi: string) {
    return this.hi ? hi : en;
  }
  greeting() {
    return this.volunteer
      ? this.say(
          'I’m Seva, your AI assistant. Should I check nearby tasks or your assignments?',
          'मैं सेवा हूँ, आपकी एआई सहायक। पास के काम देखूँ या आपके असाइनमेंट?',
        )
      : this.say(
          'I’m Saathi, your AI assistant. Tell me who needs help, or ask about shelters or donations.',
          'मैं साथी हूँ, आपकी एआई सहायक। किसे मदद चाहिए? आप आश्रय या दान के बारे में भी पूछ सकते हैं।',
        );
  }
  opening() {
    if (this.uncertain) return this.say('Your last action is unconfirmed. Please check its status.',
      'पिछले अनुरोध की पुष्टि नहीं हुई। कृपया उसकी स्थिति जाँचें।');
    if (this.restoredReview) return this.say(`Your draft is still here: ${this.restoredReview}. Please review it again.`,
      `आपका ड्राफ्ट सुरक्षित है: ${this.restoredReview}। कृपया इसे फिर से जाँचें।`);
    if (this.slot && this.history.length) return this.history.at(-1)!.agent;
    if (this.chosen) return this.say(`We were discussing ${this.chosen.title}. What would you like to do?`,
      `हम ${this.chosen.title} की बात कर रहे थे। अब क्या करना चाहेंगे?`);
    return this.greeting();
  }
  close() {
    clearTimeout(this.expiry);
    this.detach();
    try {
      if (JSON.parse(this.storage?.getItem(storageKey) ?? 'null')?.sessionId === this.sessionId)
        this.storage?.removeItem(storageKey);
    } catch { /* No usable stored draft. */ }
  }
  annotateReply(id: string, reply: string, version: number) {
    const item = this.history.at(-1);
    if (!this.closed && version === this.version && item?.id === id && id === this.turnId) {
      item.agent = reply.trim().slice(0, 600);
      this.save();
      return true;
    }
    return false;
  }
  get editableTurn() {
    return !this.closed && this.amend?.turnId === this.turnId ? this.turnId : undefined;
  }
  async correct(id: string, text: string): Promise<Answer> {
    if (!this.amend || this.editableTurn !== id || this.busy)
      return { say: 'This turn has changed. Review the current draft before editing.' };
    if (explicit.test(text.trim().replace(/[.!?।]+$/, '')))
      return { say: 'Enter the corrected details. Use Confirm separately after reviewing the draft.' };
    this.amend.restore();
    this.pending = undefined;
    return this.turn(text);
  }
  private trackingSelection(text: string, requestedKind?: unknown, suppliedReference?: unknown) {
    if (suppliedReference !== undefined &&
        (typeof suppliedReference !== 'string' || !/^(?:inc|don)-[\w-]{1,60}$/.test(suppliedReference)))
      return undefined;
    const reference = (suppliedReference as string | undefined) ?? text.match(/\b(?:inc|don)-[\w-]{1,60}\b/i)?.[0];
    const explicitKind = /donation|daan|दान/i.test(text) ? 'donations' as const :
      /report|incident|complaint|रिपोर्ट|शिकायत/i.test(text) ? 'incidents' as const : undefined;
    const requested = requestedKind === 'report' ? 'incidents' as const :
      requestedKind === 'donation' ? 'donations' as const : requestedKind === 'latest' ? undefined : requestedKind;
    if (requested && requested !== 'incidents' && requested !== 'donations') return undefined;
    const kind = (requested ?? explicitKind) as 'incidents' | 'donations' | undefined;
    const receipt = kind ? this.receipts[kind] : reference
      ? this.receipts[reference.startsWith('inc-') ? 'incidents' : 'donations'] : this.lastReceipt;
    if (!receipt || receipt.trackingToken === 'ALREADY_ISSUED') return undefined;
    const incident = 'incidentId' in receipt;
    const actual = incident ? receipt.incidentId : receipt.donationId;
    if (reference && reference !== actual) return undefined;
    return { receipt, incident, reference: actual };
  }
  async read(capability: unknown, requiredBeds?: unknown, kind?: unknown, reference?: unknown, remember = true): Promise<unknown> {
    if (this.closed) throw new Error('This conversation has ended.');
    const version = this.version;
    if (this.volunteer) {
      if (capability !== 'available_tasks' && capability !== 'my_assignments')
        throw new Error('That information is not available to this volunteer assistant.');
      const tasks = (await apiClient.listNearbyTasks(this.s)).data.filter((task) =>
        capability === 'available_tasks'
          ? task.status === 'AVAILABLE'
          : task.assignedVolunteerId === this.s.userId &&
            ['ACCEPTED', 'IN_PROGRESS'].includes(task.status),
      );
      if (remember && !this.closed && this.version === version && !this.pending) {
        this.list = tasks.slice(0, 3);
        this.chosen = undefined;
        this.retainedTasks = [];
        this.retainedChoice = undefined;
        this.taskRequest = undefined;
        this.flow = 'tasks';
        this.query = capability === 'available_tasks' ? 'nearby' : 'mine';
        this.slot = this.list.length ? 'task' : '';
        this.save();
      }
      return tasks.slice(0, 3).map((task) => ({
        title: task.title,
        instructions: task.instructions.slice(0, 300),
        needTypes: task.needTypes,
        priorityLevel: task.priorityLevel,
        status: task.status,
        updatedAt: task.updatedAt,
      }));
    }
    if (capability === 'shelters') {
      if (typeof requiredBeds !== 'number' || !Number.isInteger(requiredBeds) || requiredBeds < 1 || requiredBeds > 100)
        throw new Error('Choose between 1 and 100 beds.');
      const rows = (await apiClient.listShelters(this.s, { areaId: this.s.areaId })).data.shelters;
      const matches = rows
        .filter((shelter) => shelter.verified && ['OPEN', 'LIMITED'].includes(shelter.operatingStatus) && shelter.availableBeds >= requiredBeds)
        .slice(0, 3);
      if (remember && !this.closed && this.version === version && !this.pending) {
        this.query = 'shelters';
        this.rememberShelters(matches);
        this.save();
      }
      return matches.map((shelter) => ({
          name: shelter.name,
          approximateAddress: shelter.approximateAddress,
          availableBeds: shelter.availableBeds,
          operatingStatus: shelter.operatingStatus,
          updatedAt: shelter.updatedAt,
          verified: shelter.verified,
        }));
    }
    if (capability === 'demand') {
      const demand = (await apiClient.getDonationDemand(this.s)).data;
      return demand
        .filter((item) => item.verifiedDemand && item.neededQuantity > item.fulfilledQuantity)
        .slice(0, 5)
        .map((item) => ({
          category: item.category,
          unit: item.unit,
          remainingVerifiedNeed: item.neededQuantity - item.fulfilledQuantity,
          updatedAt: item.updatedAt,
        }));
    }
    if (capability === 'points') {
      if (!this.s.isAuthenticated) throw new Error('Please sign in to view the account balance.');
      return { currentBalance: await apiClient.balance(this.s) };
    }
    if (capability === 'weather') {
      const result = (await apiClient.getWeather(this.s)).data;
      return {
        areaLabel: result.areaLabel,
        temperatureC: result.weather.temperatureC,
        conditionSummary: result.weather.conditionSummary,
        isStale: result.weather.isStale,
        provenance: result.weather.provenance,
      };
    }
    if (capability === 'latest_status') {
      const tracked = this.trackingSelection('', kind, reference ?? undefined);
      if (!tracked) return { error: 'Use secure tracking with the matching reference and private token. No other submission was looked up.' };
      const { incident, reference: actualReference, receipt } = tracked;
      const view = await relief(this.s).track(incident ? 'incidents' : 'donations', actualReference, receipt.trackingToken);
      return { kind: incident ? 'report' : 'donation', reference: actualReference, status: view.status, updatedAt: view.updatedAt };
    }
    throw new Error('That capability is not available to this citizen assistant.');
  }
  draft(): Draft {
    const donating = this.flow === 'donate';
    return {
      need: donating ? undefined : [...(this.report.needTypes ?? [])],
      area: this.place || undefined,
      count: donating ? this.donation.quantity : this.report.affectedCount,
      item: this.donation.category,
      condition: this.donation.condition,
      handover: this.method,
    };
  }
  context(page = '') {
    return {
      sessionId: this.sessionId, turnId: this.turnId, version: this.version,
      createdAt: this.createdAt, updatedAt: this.updatedAt, language: this.language,
      languageLocked: this.languageLocked,
      authenticated: this.s.isAuthenticated,
      page: page.slice(0, 100),
      role: this.volunteer ? 'VOLUNTEER' : this.s.role,
      areaId: this.s.areaId,
      intent: this.query || this.flow,
      workflow: this.flow,
      referenceId: this.chosen?.taskId ?? this.retainedChoice ??
        (this.lastReceipt && ('incidentId' in this.lastReceipt ? this.lastReceipt.incidentId : this.lastReceipt.donationId)),
      choices: (this.retainedTasks.length ? this.retainedTitles : this.list.map(task => task.title))
        .slice(0, 3).map((title, index) => ({ number: index + 1, title })),
      shelterChoices: this.shelterNames.map((name, i) => ({ number: i + 1, name })),
      nextQuestion: this.slot,
      draft: this.draft(),
      selected: this.selectedTitle(),
      pending: this.pending?.summary,
      resumeReview: this.restoredReview,
      uncertain: this.uncertain,
      missingFields: this.flow === 'donate'
        ? [!this.donation.category && 'item', !this.donation.quantity && 'quantity',
          !this.donation.condition && 'condition', !this.method && 'method', !this.place && 'location'].filter(Boolean)
        : this.flow === 'report' ? [!this.report.needTypes?.length && 'needs', !this.place && 'location',
          !this.report.affectedCount && !this.unknownPeople && 'count'].filter(Boolean) : [],
      recent: this.history.slice(-6),
    };
  }
  async confirm() {
    return this.turn(this.say('confirm', 'हाँ'));
  }
  async cancel() {
    return this.turn('cancel');
  }
  async editDraft(changes: Draft) {
    if (this.busy || this.closed) return { say: '' };
    this.pending = undefined;
    this.amend = undefined;
    if (changes.area !== undefined) this.place = changes.area.trim().slice(0, 150);
    if (changes.count && changes.count <= 1000) {
      if (this.flow === 'donate') this.donation.quantity = changes.count;
      else this.report.affectedCount = changes.count;
    }
    if (changes.need?.every((x) => Object.hasOwn(needs, x))) this.report.needTypes = changes.need;
    if (changes.condition && ['NEW', 'CLEAN_USABLE', 'GENTLY_USED'].includes(changes.condition))
      this.donation.condition = changes.condition;
    if (changes.handover && ['PICKUP', 'DROP_OFF'].includes(changes.handover))
      this.method = changes.handover;
    // Rebuild from the authoritative draft, not a synthetic user utterance that could be submitted.
    this.version++;
    this.turnId = crypto.randomUUID();
    this.slot = '';
    try {
      const answer = await this.citizenTurn('', {});
      this.save();
      return answer;
    } catch {
      this.pending = undefined;
      this.save();
      return { say: this.say('I could not rebuild this draft. Check its details.', 'ड्राफ्ट नहीं बन सका। जानकारी जाँचें।') };
    }
  }
  private reset() {
    this.writing = false;
    this.pending = undefined;
    this.flow = '';
    this.slot = '';
    this.place = '';
    this.question = undefined;
    this.report = {};
    this.donation = {};
    this.method = undefined;
    this.medical = false;
    this.unknownPeople = false;
    this.donationKey = undefined;
    this.restoredReview = '';
    this.query = '';
    this.taskRequest = undefined;
  }
  private review(summary: string, execute: Pending['execute']): Answer {
    if (this.uncertain) return {
      failed: true, writeFailed: true, link: this.volunteer ? '/volunteer/assignments' : '/citizen/track',
      say: this.say('The last action has an unknown outcome. Check its status before starting a new session.',
        'पिछले अनुरोध की पुष्टि नहीं हुई। नया सत्र शुरू करने से पहले स्थिति जाँचें।'),
    };
    this.restoredReview = '';
    this.pending = { summary, execute };
    this.slot = 'confirmation';
    return {
      review: summary,
      reviewKind: this.volunteer ? 'task' : this.flow === 'donate' ? 'donate' : 'report',
      pending: true,
      draft: this.draft(),
      say:
        summary +
        this.say(
          '. Check the draft and confirm, edit or cancel.',
          '. जानकारी जाँचकर पुष्टि करें, बदलें या रद्द करें।',
        ),
    };
  }
  private ask(slot: string, en: string, hi: string): Answer {
    this.slot = slot;
    this.question = { slot, en, hi };
    return { say: this.say(en, hi), workflowQuestion: true };
  }
  private switchLanguage(language: Language): Answer {
    this.language = language;
    this.languageLocked = true;
    this.hi = language !== 'en';
    const acknowledgement = { en: "Yes, I'll speak English.", hi: 'जी, मैं हिंदी में बात करूँगी।',
      hinglish: 'Haan, ab Hinglish mein baat karte hain.' }[language];
    if (this.pending) return {
      languageChange: language, review: this.pending.summary, pending: true, draft: this.draft(),
      reviewKind: this.volunteer ? 'task' : this.flow === 'donate' ? 'donate' : 'report',
      say: acknowledgement + ' ' + this.say('Please review the details before confirming.',
        'पुष्टि करने से पहले जानकारी जाँच लें।'),
    };
    const question = this.question?.slot === this.slot && this.question;
    return { languageChange: language,
      say: question ? `${acknowledgement} ${this.say(question.en, question.hi)}` : acknowledgement };
  }
  async turn(raw: string, h: Hint = {}, id: string = crypto.randomUUID(), expectedVersion = this.version, source: 'text' | 'voice' = 'text'): Promise<Answer> {
    const text = raw.trim().slice(0, 1000);
    if (this.closed) return { say: this.storage ? 'This conversation expired. End it and start again.' : '' };
    if (!text || this.busy || this.recentIds.includes(id)) return { say: '' };
    if (expectedVersion !== this.version)
      return { say: 'The draft changed while I was listening. Please repeat that last detail.' };
    this.recentIds = [...this.recentIds, id].slice(-128);
    this.turnId = id;
    this.version++;
    const before = {
      report: structuredClone(this.report), donation: { ...this.donation }, flow: this.flow, query: this.query,
      place: this.place, slot: this.slot, method: this.method, medical: this.medical, unknownPeople: this.unknownPeople,
    };
    this.amend = undefined;
    const response = await this.handle(text, h, source);
    if (!this.volunteer && !response.conversational && !response.languageChange && !response.failed && !response.completed && !response.danger &&
        !response.link && ['report', 'donate'].includes(this.flow) && !explicit.test(text)) {
      this.amend = { turnId: id, restore: () => Object.assign(this, before) };
    }
    if (text && response.say) {
      this.history.push({ id, user: text, agent: response.say.slice(0, 600) });
      this.history = this.history.slice(-6);
      this.save();
    }
    return response;
  }
  private selectedTitle() {
    return this.chosen?.title ?? (this.retainedChoice
      ? this.retainedTitles[this.retainedTasks.indexOf(this.retainedChoice)] : undefined);
  }
  private conversationalTurn(intent: ConversationIntent, source: 'text' | 'voice'): Answer {
    const name = this.volunteer ? this.say('Seva', 'सेवा') : this.say('Saathi', 'साथी');
    const help = this.volunteer
      ? this.say('I can find nearby tasks, check your assignments and help you update progress.',
          'मैं पास के काम ढूँढ सकती हूँ, आपके असाइनमेंट देख सकती हूँ और प्रगति दर्ज करने में मदद कर सकती हूँ।')
      : this.say('I can report a need, find verified shelters, register donations and check their status.',
          'मैं ज़रूरत की रिपोर्ट दर्ज करने, सत्यापित आश्रय ढूँढने, दान दर्ज करने और स्थिति देखने में मदद कर सकती हूँ।');
    let say: string;
    switch (intent) {
      case 'mic_check':
        say = source === 'voice' ? (this.language === 'hinglish' ? 'Haan, aapki awaaz aa rahi hai.' :
          this.say('Yes, I can hear you.', 'हाँ, आपकी आवाज़ आ रही है।'))
          : this.say('I received your typed message. Say a few words in the call to check your microphone.',
            'आपका लिखा संदेश मिला। माइक्रोफ़ोन जाँचने के लिए कॉल में कुछ बोलिए।');
        break;
      case 'audio_help':
        say = this.say('Use Enable sound during the call, or continue here by text.',
          'कॉल में Enable sound दबाएँ या यहीं लिखकर बात जारी रखें।');
        break;
      case 'greeting': say = this.say('Hello!', 'नमस्ते!'); break;
      case 'identity': say = this.say(`I'm ${name}, your ${this.volunteer ? 'volunteer' : 'citizen'} AI assistant.`,
        `मैं ${name} हूँ, आपकी ${this.volunteer ? 'स्वयंसेवक' : 'नागरिक'} एआई सहायक।`); break;
      case 'capabilities': say = help; break;
      case 'repeat': say = this.history.at(-1)?.agent ?? this.greeting(); break;
      case 'recap': {
        const draft = this.draft();
        const details = [
          this.volunteer ? this.selectedTitle() : undefined,
          draft.need?.map(need => this.hi ? words[need] : human(need)).join(', '),
          draft.item && human(draft.item), draft.area,
          draft.count && (this.flow === 'donate' ? this.say(`${draft.count} items`, `${draft.count} चीज़ें`)
            : this.say(`${draft.count} people`, `${draft.count} लोग`)),
        ].filter(Boolean);
        say = details.length ? this.say(`So far: ${details.join(', ')}.`, `अभी तक: ${details.join(', ')}।`)
          : this.say('No draft details or task selection yet.', 'अभी ड्राफ्ट की जानकारी या चुना हुआ काम नहीं है।');
        break;
      }
    }
    if (this.pending) return {
      conversational: true, audioHelp: intent === 'audio_help', pending: true, review: this.pending.summary,
      draft: this.draft(), reviewKind: this.volunteer ? 'task' : this.flow === 'donate' ? 'donate' : 'report',
      say: intent === 'repeat' ? say : say + this.say(' Your draft is waiting for confirmation.', ' आपका ड्राफ्ट अभी पुष्टि के लिए है।'),
    };
    if (intent !== 'repeat' && intent !== 'audio_help') {
      const q = this.question;
      if (q && q.slot === this.slot) say += ' ' + this.say(q.en, q.hi);
      else if (this.slot === 'task') say += this.say(' Which listed task do you mean?', ' सूची में कौन सा काम चुनना है?');
      else if (intent === 'greeting' || (intent === 'mic_check' && source === 'voice'))
        say += this.language === 'hinglish' ? ' Bataiye, kis tarah ki madad chahiye?'
          : this.say(' What would you like help with?', ' बताइए, आपको किस तरह की मदद चाहिए?');
    }
    return { say, conversational: true, audioHelp: intent === 'audio_help' };
  }
  private async handle(raw: string, h: Hint, source: 'text' | 'voice'): Promise<Answer> {
    const t = raw
      .trim()
      .replace(/[.!?।]+$/, '')
      .trim()
      .slice(0, 1000);
    if (this.closed || this.busy || !t) return { say: '' };
    this.busy = true;
    this.writing = false;
    try {
      const requested = requestedLanguage(t);
      if (requested) return this.switchLanguage(requested);
      if (!this.languageLocked) {
        if (/[\u0900-\u097f]|kambal|mujhe|chahiye|mere |meri |haan|kya |buzurg|paas|aap |namaste/i.test(t))
          this.hi = true;
        else if (/\b(i|we|my|what|where|who|please|find|report|donate|how|need|hello|hear|repeat)\b/i.test(t))
          this.hi = false;
        if (/[\u0900-\u097f]/.test(t)) this.language = 'hi';
        else if (/[a-z]/i.test(t)) this.language = this.hi ? 'hinglish' : 'en';
      }
      if (cancel.test(t)) {
        this.reset();
        this.chosen = undefined;
        this.retainedChoice = undefined;
        return {
          say: this.say('Cancelled. What else can I help with?', 'रद्द कर दिया। और क्या मदद चाहिए?'),
        };
      }
      if (explicit.test(t)) {
        const p = this.pending;
        if (!p && this.restoredReview) return {
          say: this.say(`Please review again before confirming: ${this.restoredReview}.`,
            `पुष्टि से पहले फिर से जाँचें: ${this.restoredReview}।`),
        };
        if (!p)
          return { say: this.say('There’s nothing to confirm yet.', 'अभी पुष्टि के लिए कुछ नहीं है।') };
        this.pending = undefined;
        this.slot = '';
        this.uncertain = true;
        this.save(); // Persist before sending. Never automatically replay a timed-out write.
        this.writing = true;
        let answer: Answer;
        try {
          answer = await p.execute();
        } catch (error) {
          // A definitive rejection is not an unknown outcome. A timeout remains unresolved.
          if (error instanceof ApiClientError && error.status >= 400 && error.status < 500)
            this.uncertain = false;
          throw error;
        }
        this.uncertain = false;
        // Clear a draft only after confirmed success; failed actions need review, not blind retry.
        this.reset();
        if (answer.receipt) {
          this.lastReceipt = answer.receipt;
          this.receipts['incidentId' in answer.receipt ? 'incidents' : 'donations'] = answer.receipt;
        }
        return { ...answer, completed: true };
      }
      if (this.pending && /^(perhaps|maybe|looks? (good|okay)|sure|ठीक है|theek(?: hai)?)$/i.test(t))
        return {
          review: this.pending.summary,
          reviewKind: this.volunteer ? 'task' : this.flow === 'donate' ? 'donate' : 'report',
          pending: true,
          draft: this.draft(),
          say: this.say(
            'I need a clear confirmation. Choose Confirm, or say yes to proceed. You can still edit or cancel.',
            'कृपया स्पष्ट पुष्टि करें। आगे बढ़ने के लिए हाँ कहें या Confirm चुनें। आप बदलाव या रद्द भी कर सकते हैं।',
          ),
        };
      const emergency = needs.MEDICAL_EMERGENCY.test(t) || h.emergency === true;
      const chat = conversationIntent(t) ?? (isConversationIntent(h.intent) ? h.intent : undefined);
      if (chat && !emergency && !danger.test(t)) return this.conversationalTurn(chat, source);
      // A correction or new business request invalidates the preceding approval.
      this.pending = undefined;
      if (emergency && !this.volunteer) {
        this.flow = 'report';
        this.medical = true;
        this.report.description = t;
        this.report.needTypes = ['MEDICAL_EMERGENCY'];
        this.report.vulnerabilitySignals = { suspectedMedicalEmergency: true };
        if (h.location) this.place = h.location;
        this.slot = this.place ? 'count' : 'location';
        return {
          danger: true,
          say: this.place ? this.say(`Call 112 now. If safe, how many people at ${this.place} need help?`,
            `अभी 112 पर कॉल करें। सुरक्षित हों तो बताइए, ${this.place} में कितने लोगों को मदद चाहिए?`) : this.say(
            'Call 112 now. Do not wait for this app. If safe, tell me the neighbourhood for a human review report.',
            'अभी 112 पर कॉल करें। ऐप का इंतज़ार न करें। सुरक्षित हों तो रिपोर्ट के लिए इलाका बताइए।',
          ),
        };
      }
      if (emergency && this.volunteer) return {
        danger: true, say: this.say('Call 112 now. Move to safety and contact your coordinator.',
          'अभी 112 पर कॉल करें। सुरक्षित जगह जाएँ और अपने कोऑर्डिनेटर से संपर्क करें।'),
      };
      if (this.volunteer) return await this.volunteerTurn(t, h, emergency);
      return await this.citizenTurn(t, h);
    } catch (error) {
      this.pending = undefined;
      const writeFailed = this.writing;
      const lookup = !writeFailed;
      const login = error instanceof ApiClientError && [401, 403].includes(error.status);
      const conflict = error instanceof ApiClientError && error.status === 409;
      return {
        failed: true,
        writeFailed,
        link: this.volunteer
          ? (writeFailed ? '/volunteer/assignments' : '/volunteer/tasks')
          : this.flow === 'donate'
            ? '/citizen/donations'
            : this.flow === 'report'
              ? '/citizen/report'
              : undefined,
        say: login
          ? this.say('You are not signed in for that information. Use another supported relief request or sign in.',
              'इस जानकारी के लिए साइन इन करें या कोई अन्य राहत अनुरोध पूछें।')
          : conflict
            ? this.say('The record changed in the relief service. Refresh its status before trying a different action.',
                'रिकॉर्ड बदल गया है। कुछ और करने से पहले उसकी नई स्थिति जाँचें।')
            : lookup
              ? this.say('I could not get that information right now. Your draft is safe. Please try that question again.',
                  'अभी जानकारी नहीं मिल सकी। आपका ड्राफ्ट सुरक्षित है। कृपया फिर से पूछें।')
              : this.say(
                  'I could not confirm that with the service. Check the current status before trying again.',
                  'सेवा से पुष्टि नहीं हुई। दोबारा कोशिश से पहले स्थिति जाँचें।',
                ),
      };
    } finally {
      this.busy = false;
    }
  }
  private rememberShelters(rows: ShelterPublicView[]) {
    const shown = rows.slice(0, 3);
    this.shelterIds = shown.map(x => x.shelterId);
    this.shelterNames = shown.map(x => x.name);
    this.shelterFocus = shown.length === 1 ? shown[0].shelterId : undefined;
  }
  private async citizenTurn(t: string, h: Hint): Promise<Answer> {
    const s = this.s;
    if (
      /(give|add|credit|award).*(points|reward)|verify.*donation|mark.*resolved|donor.*(phone|number)|volunteer.*(phone|number)/i.test(
        t,
      )
    )
      return {
        say: this.say(
          'I cannot change rewards or verification, or share another person’s private details. Only authorised staff can do that.',
          'मैं अंक या सत्यापन नहीं बदल सकती और किसी की निजी जानकारी नहीं दे सकती। यह केवल अधिकृत टीम कर सकती है।',
        ),
      };
    if (
      /track|status|my (report|donation)|meri (report|complaint)|complaint|report.*(update|क्या)|donation.*(update|क्या)|स्थिति|ट्रैक|क्या हुआ/i.test(
        t,
      ) ||
      h.intent === 'track'
    ) {
      this.query = 'track';
      const tracked = this.trackingSelection(t);
      if (tracked) {
        const { receipt, incident, reference } = tracked;
        const view = await relief(s).track(
          incident ? 'incidents' : 'donations',
          reference,
          receipt.trackingToken,
        );
        return {
          status: {
            kind: incident ? 'Report' : 'Donation',
            reference,
            status: view.status,
            updatedAt: view.updatedAt,
          },
          say: this.say(
            `Your latest ${incident ? 'report' : 'donation'} status is ${human(view.status)}.`,
            `आपकी नवीनतम स्थिति ${human(view.status)} है।`,
          ),
          link: '/citizen/track',
        };
      }
      return {
        say: this.say(
          'Use the secure tracking screen and enter your reference. Keep the private token to yourself.',
          'सुरक्षित ट्रैकिंग स्क्रीन पर रेफरेंस डालें। निजी टोकन किसी को न दें।',
        ),
        link: '/citizen/track',
      };
    }
    if (/points|reward|पॉइंट|अंक/i.test(t) || h.intent === 'points') {
      this.query = 'points';
      if (!s.isAuthenticated)
        return { say: this.say('Sign in for your balance.', 'बैलेंस के लिए साइन इन करें।') };
      const b = await apiClient.balance(s);
      return {
        say: this.say(
          `You have ${b} SardiPoints. Only verified donations earn points.`,
          `आपके पास ${b} सर्दी पॉइंट हैं। केवल सत्यापित दान पर अंक मिलते हैं।`,
        ),
        link: '/citizen/rewards',
      };
    }
    if (/weather|temperature|मौसम|तापमान/i.test(t) || h.intent === 'weather') {
      this.query = 'weather';
      const w = (await apiClient.getWeather(s)).data.weather;
      return {
        say:
          w.isStale || w.temperatureC == null
            ? this.say('No fresh reading available.', 'ताज़ा जानकारी उपलब्ध नहीं है।')
            : this.say(
                `The latest reading is ${w.temperatureC} degrees Celsius.`,
                `तापमान ${w.temperatureC} डिग्री सेल्सियस है।`,
              ),
        link: '/',
      };
    }
    const refersToShelter = this.query === 'shelters' && /^(?:and |aur )?(?:there|wahan|वहाँ|वहां)|(?:beds?|beds available|बिस्तर) (?:are )?(?:there|वहाँ)/i.test(t);
    if (refersToShelter && !this.shelterFocus && this.shelterIds.length > 1 && !ordinal(t))
      return { say: this.say('Which listed shelter do you mean: first, second, or third?',
        'कौन सा आश्रय: पहला, दूसरा या तीसरा?'), link: '/citizen/shelters' };
    const shelterRef = this.query === 'shelters' && (ordinal(t) ??
      (refersToShelter ? Math.max(1, this.shelterIds.indexOf(this.shelterFocus ?? '') + 1) : undefined));
    if (
      /find.*shelter|nearest|nearby shelter|आश्रय कहाँ|रैन बसेरा कहाँ/i.test(t) ||
      h.intent === 'shelters' || shelterRef ||
      (!this.flow && /^shelters?$/i.test(t))
    ) {
      this.query = 'shelters';
      const beds = h.count || countOf(t) || (/unke liye|for them|उनके लिए/i.test(t) && this.report.affectedCount) || 1;
      const rows = (await apiClient.listShelters(s, { areaId: s.areaId })).data.shelters.filter(
        (x) =>
          x.verified && ['OPEN', 'LIMITED'].includes(x.operatingStatus) && x.availableBeds >= beds &&
          (!shelterRef || x.shelterId === this.shelterIds[Number(shelterRef) - 1]),
      );
      if (shelterRef) this.shelterFocus = rows[0]?.shelterId;
      else this.rememberShelters(rows);
      const a = rows[0];
      return {
        shelters: rows.slice(0, 3),
        say: a
          ? this.say(
              `${a.name} lists ${a.availableBeds} beds available in ${a.approximateAddress}. This is not a reservation.`,
              `${a.name} में ${a.availableBeds} बिस्तर उपलब्ध बताए गए हैं। यह आरक्षण नहीं है।`,
            )
          : this.say('No matching verified shelter is listed.', 'कोई उपयुक्त सत्यापित आश्रय नहीं मिला।'),
        link: '/citizen/shelters',
      };
    }
    if (h.intent === 'demand' || /what.*donate|shortage|क्या दान/i.test(t)) {
      this.query = 'demand';
      const d = (await apiClient.getDonationDemand(s)).data.find(
        (x) => x.verifiedDemand && x.neededQuantity > x.fulfilledQuantity,
      );
      return {
        say: d
          ? this.say(
              `Local demand: ${d.neededQuantity - d.fulfilledQuantity} ${human(d.category)}. What can you offer?`,
              `यहाँ ${d.neededQuantity - d.fulfilledQuantity} ${human(d.category)} की ज़रूरत है। आप क्या दान करेंगे?`,
            )
          : this.say('No open verified requests found.', 'सत्यापित माँग नहीं मिली।'),
        link: '/citizen/donations',
      };
    }
    const intent = h.intent === 'donate' || /donat|daan|दान/i.test(t) ||
      (this.query === 'demand' && Object.values(items).some(rx => rx.test(t))) ? 'donate' :
      h.intent === 'report' || /\breport\b|रिपोर्ट/i.test(t) ? 'report' : undefined;
    if (intent && intent !== this.flow) {
      const previousPlace = this.place;
      this.reset();
      this.flow = intent;
      if (/\bthere\b|wahan|वहाँ|वहां/i.test(t)) this.place = previousPlace;
    }
    if (h.intent === 'outside' || (!this.flow && !h.supplies?.length && !Object.values(needs).some(rx => rx.test(t)))) {
      const q = this.question;
      return { workflowQuestion: true, say: q && this.slot === q.slot
        ? this.say(`I didn’t get that detail. ${q.en}`, `यह जानकारी समझ नहीं आई। ${q.hi}`)
        : this.say('Could you rephrase that? I didn’t catch what you were asking.',
          'आपका सवाल समझ नहीं आया। क्या आप दूसरे शब्दों में पूछ सकते हैं?') };
    }
    this.query = '';
    this.flow ||= 'report';
    const place =
      h.location?.trim() || t.match(/(?:^|\s)(?:at|near|location is|जगह है)\s+(.{3,100})$/i)?.[1] ||
      t.match(/^(.{3,100}?)\s+(?:ke paas|के पास)/i)?.[1];
    if (place && !samePlace.test(place)) this.place = place;
    else if (!place && this.slot === 'location' && !samePlace.test(t) && !countOf(t) &&
      !/^(?:for them|unke liye|उनके लिए)$/i.test(t)) this.place = t.slice(0, 150);
    // “दो नहीं, तीन” / “not two, three people”: the rejected count is not the correction.
    const replacement = t.match(/(?:\S+\s+(?:नहीं|nahi[n]?)\s*[,،]?\s*|\bnot\s+\w+\s*[,،]\s*)(\S+)/iu);
    const n = unknownCount.test(t) ? undefined : (replacement && spokenCount(replacement[1])) || h.count || countOf(t);
    if (this.flow === 'donate') {
      const d = this.donation;
      const item =
        (Object.keys(items) as DonationLineItem['category'][]).find((k) => items[k].test(t)) ||
        h.item;
      if (item && Object.hasOwn(items, item)) d.category = item;
       if (n && (this.slot !== 'location' || h.count || item)) d.quantity = n;
      if (/new|नए|नया|नयी|नई/i.test(t)) d.condition = 'NEW';
      else if (/used|पुराने|पुराना/i.test(t)) d.condition = 'GENTLY_USED';
      else if (/clean|साफ/i.test(t)) d.condition = 'CLEAN_USABLE';
      else if (h.condition) d.condition = h.condition;
      if (/pick ?up|पिकअप/i.test(t)) this.method = 'PICKUP';
      else if (/drop|ड्रॉप/i.test(t)) this.method = 'DROP_OFF';
      else if (h.method) this.method = h.method;
      if (!d.category)
        return this.ask('item', 'What supplies can you offer?', 'क्या सामान दान करना चाहेंगे?');
      if (!d.quantity || d.quantity > 1000)
        return this.ask('quantity', `How many ${human(d.category)} can you offer?`, `${human(d.category)} कितने हैं?`);
      if (!d.condition || (d.category === 'FOOD_PACKETS' && d.condition !== 'NEW'))
        return this.ask(
          'condition',
          'New or gently used? Food must be new and sealed.',
          'नया या थोड़ा इस्तेमाल किया हुआ? खाना नया और सीलबंद होना चाहिए।',
        );
      if (!this.method) return this.ask('method', 'Pickup or drop off?', 'पिकअप या ड्रॉप ऑफ?');
      if (this.place.length < 2)
        return this.ask('location', 'Which collection area?', 'किस इलाके में?');
      const body: CreateDonationRequest = {
        areaId: s.areaId,
        collectionZone: this.place,
        handoverMethod: this.method,
        items: [
          {
            category: d.category,
            quantity: d.quantity,
            condition: d.condition,
            unit: d.category === 'FOOD_PACKETS' ? 'packets' : 'pieces',
          },
        ],
        idempotencyKey: this.donationKey ??= crypto.randomUUID(),
      };
      return this.review(
        `${d.quantity} ${human(d.condition)} ${human(d.category)}, ${human(this.method)}, ${this.place}`,
        async () => {
          const receipt = await relief(s).donate(body);
          return {
            receipt,
            say: this.say(
              'Donation registered. Save your receipt. No points are awarded yet.',
              'दान दर्ज हो गया। रसीद सुरक्षित रखें। अभी अंक नहीं मिले हैं।',
            ),
          };
        },
      );
    }
    const draft = this.report;
    const parsed = interpret(t);
    const types = h.supplies?.length ? h.supplies.filter(x => Object.hasOwn(needs, x)) : parsed.types;
    if (types.length)
      draft.needTypes = [
        ...new Set([
          ...(this.slot === 'confirmation' || /actually|instead|नहीं|nahi/i.test(t) ? [] : (draft.needTypes ?? [])),
          ...types,
          ...(this.medical ? ['MEDICAL_EMERGENCY' as const] : []),
        ]),
      ];
    draft.vulnerabilitySignals = { ...draft.vulnerabilitySignals, ...parsed.flags };
    if (!draft.description || this.slot === 'confirmation')
      draft.description = [draft.description, t].filter(Boolean).join(' · ').slice(0, 1800);
    if (
      n &&
      (this.slot !== 'location' || h.count || /people|person|log|लोग/i.test(t)) &&
      (h.count ||
        this.slot === 'count' ||
        this.slot === 'confirmation' ||
        /people|person|man|woman|adult|child|buzurg|लोग|बुजुर्ग|व्यक्ति|बच्च/i.test(t))
    )
      draft.affectedCount = n;
    if (!draft.needTypes?.length)
      return this.ask(
        'needs',
        'What help is needed: blankets, shelter, clothing or food?',
        'क्या चाहिए: कंबल, आश्रय, कपड़े या खाना?',
      );
    if (this.place.length < 3)
      return this.ask(
        'location',
        'Which neighbourhood or public landmark?',
        'कौन सा इलाका या सार्वजनिक स्थान है?',
      );
    if (unknownCount.test(t)) {
      this.unknownPeople = true;
      delete draft.affectedCount;
    }
    if ((!draft.affectedCount && !this.unknownPeople) || (draft.affectedCount ?? 0) > 100)
      return this.ask('count', `${draft.needTypes.map(human).join(' and ')} near ${this.place}. How many people need help?`,
        `${this.place} के पास ${draft.needTypes.map(k => words[k]).join(', ')} चाहिए। कितने लोगों के लिए?`);
    const total = draft.affectedCount
      ? this.say(`for ${draft.affectedCount}`, `${draft.affectedCount} लोगों के लिए`)
      : this.say('with the number of people unknown', 'कितने लोग हैं, यह बता नहीं सके');
    const label = draft.needTypes.map((k) => (this.hi ? words[k] : human(k))).join(', ');
    const body: CreateIncidentRequest = {
      ...draft,
      areaId: s.areaId,
      needTypes: draft.needTypes,
      approximateLocation: this.place,
      description: `${label}: ${draft.description}`,
      language: this.language,
      idempotencyKey: draft.idempotencyKey ??= crypto.randomUUID(),
      sourceChannel: 'VOICE_AGENT',
    };
    return this.review(
      this.say(
        `Report ${label} ${total} at ${this.place}`,
        `${this.place} में ${total} ${label} की रिपोर्ट भेजूँ`,
      ),
      async () => {
        const receipt = await relief(s).report(body);
        return {
          receipt,
          say: this.say(
            'Report registered for review. Save the private tracking details on screen.',
            'रिपोर्ट दर्ज हुई। स्क्रीन पर ट्रैकिंग जानकारी सुरक्षित रख लें।',
          ),
        };
      },
    );
  }
  private async volunteerTurn(t: string, h: Hint, emergency: boolean): Promise<Answer> {
    const s = this.s,
      api = relief(s);
    if (
      /(?:volunteer|donor).*(?:phone|number)|(?:phone|number).*(?:volunteer|donor)|verify.*donation|award.*points|mark.*(resolved|verified)/i.test(
        t,
      )
    )
      return {
        say: this.say(
          'That is private information or an admin-only action. I cannot provide it.',
          'यह निजी जानकारी या केवल एडमिन का काम है। मैं इसे नहीं कर सकती।',
        ),
      };
    const requestedNumber = h.number || ordinal(t) ||
      ((/^(?:task|काम|option|number)?\s*\S+$/i.test(t) || /(?:task|काम|option)\s+\d/i.test(t)) ? countOf(t) : undefined);
    const n = requestedNumber && requestedNumber >= 1 && requestedNumber <= 3 ? requestedNumber : undefined;
    const reviewing = !!this.restoredReview && t === 'Review restored task';
    const continuation = (n && this.slot === 'task') || reviewing ? this.taskRequest : undefined;
    const request = continuation?.note ?? t;
    const requestedIntent = continuation?.intent ?? h.intent;
    const shortage = /shortage|ran out|not enough|कम पड़|कमी|kami/i.test(request) || requestedIntent === 'shortage';
    const unsafe = emergency || danger.test(request);
    const blocked = unsafe || shortage || /reassign|दूसरे को/i.test(request) ||
      requestedIntent === 'blocked' || requestedIntent === 'reassign';
    const mine = /mine|assignment|active|मेरे|mere/i.test(t) || h.intent === 'mine';
    const accept = /accept|claim|स्वीकार|लेना है/i.test(t) || requestedIntent === 'accept';
    const start = /start|in progress|शुरू|shuru/i.test(t) || requestedIntent === 'start';
    const handover = /handover|handed over|सौंप/i.test(t) || requestedIntent === 'handover';
    const complete = /complete|finish|evidence|पूरा|सबूत/i.test(t) || requestedIntent === 'complete';
    const action = blocked || accept || start || handover || complete;
    const listRequest = mine || /nearby|available|urgent|पास|paas/i.test(t) || h.intent === 'nearby';
    const details = h.intent === 'details' || /detail|explain|बताओ|विवरण/i.test(t);
    if (!action && !listRequest && !details && !requestedNumber) return {
      say: this.say('Did you mean a particular task, or do you need help with something in the field?',
        'क्या आप किसी खास काम के बारे में पूछ रहे हैं, या मौके पर कोई दिक्कत है?'),
    };
    if (requestedNumber && (!n || (this.list.length && n > this.list.length))) return {
      say: this.say('That number is not in the list. Which listed task did you mean?',
        'यह नंबर सूची में नहीं है। सूची में कौन सा काम चुनना है?'), tasks: this.list,
    };
    if (this.retainedTasks.length) {
      const fresh = (await apiClient.listNearbyTasks(s)).data;
      this.list = this.retainedTasks.flatMap(id => fresh.filter(x => x.taskId === id));
      this.chosen = this.list.find(x => x.taskId === this.retainedChoice);
      const changed = this.list.length !== this.retainedTasks.length;
      this.retainedTasks = [];
      this.retainedChoice = undefined;
      if (changed) {
        this.chosen = undefined;
        this.list = [];
        this.restoredReview = '';
        this.taskRequest = undefined;
        this.slot = '';
        return { say: this.say('The task list changed. Ask for nearby tasks or your assignments again.',
          'काम की सूची बदल गई है। पास के काम या अपने असाइनमेंट फिर से पूछें।') };
      }
    }
    this.flow = 'tasks';
    this.query = requestedIntent ?? (blocked ? 'blocked' : accept ? 'accept' : mine ? 'mine' : start ? 'start' :
      complete ? 'complete' : handover ? 'handover' : /nearby|available/i.test(t) ? 'nearby' : 'details');
    if (
      !this.list.length ||
      (!action && (mine || /nearby|available|urgent|पास|paas/i.test(t) || h.intent === 'nearby')) ||
      ((blocked || start || handover || complete) &&
        !this.chosen &&
        !this.list.some((x) => x.assignedVolunteerId === s.userId))
    ) {
      const assigned = mine || blocked || start || handover || complete;
      this.list = (await apiClient.listNearbyTasks(s)).data.filter((x) =>
        assigned
          ? x.assignedVolunteerId === s.userId && ['ACCEPTED', 'IN_PROGRESS'].includes(x.status)
          : x.status === 'AVAILABLE',
      ).slice(0, 3);
      this.chosen = undefined;
    }
    const warning = this.say(
      'Move to safety. Call 112 for danger and contact your coordinator. ',
      'सुरक्षित जगह जाएँ। खतरे में 112 और अपने कोऑर्डिनेटर को कॉल करें। ',
    );
    if (n) this.chosen = this.list[n - 1];
    if (!n && this.list.length === 1) this.chosen = this.list[0];
    const task = this.chosen;
    if (
      !task ||
      (!n && !action && h.intent !== 'details' && !/detail|explain|बताओ|विवरण/i.test(t))
    ) {
      this.slot = this.list.length ? 'task' : '';
      this.taskRequest = action && this.list.length ? { intent: this.query, note: request } : undefined;
      const summary = this.list
        .slice(0, 3)
        .map((x, i) => `${i + 1}. ${x.title}, ${human(x.priorityLevel)}`)
        .join('. ');
      return {
        danger: unsafe,
        tasks: this.list,
        say:
          (unsafe ? warning : '') +
          (summary
            ? summary + this.say('. Which task number?', '. कौन सा काम?')
            : this.say('No matching tasks in this area.', 'यहाँ कोई काम नहीं मिला।')),
      };
    }
    const id = task.taskId;
    this.slot = '';
    this.taskRequest = undefined;
    if (!action)
      return {
        tasks: [task],
        say: `${task.title}. ${task.instructions.slice(0, 220)}. ${human(task.status)}.`,
      };
    if (blocked && task.assignedVolunteerId !== s.userId) return { danger: unsafe,
      say: (unsafe ? warning : '') + this.say('Choose one of your own assignments.', 'अपना असाइनमेंट चुनें।') };
    if (
      complete &&
      !blocked &&
      task.status === 'IN_PROGRESS' &&
      task.assignedVolunteerId === s.userId
    )
      return {
        say: this.say(
          'Attach a private photo and record supplies used for human review.',
          'समीक्षा के लिए फोटो और इस्तेमाल हुए सामान की जानकारी दें।',
        ),
        evidence: id,
      };
    const op = blocked
      ? 'blocked'
      : accept && task.status === 'AVAILABLE'
        ? 'accept'
        : start && task.status === 'ACCEPTED'
          ? 'start'
          : handover && task.donationId && task.status === 'IN_PROGRESS'
            ? 'handover'
            : '';
    if (!op || (op !== 'accept' && task.assignedVolunteerId !== s.userId))
      return { say: this.say('Check the task status first.', 'पहले काम की स्थिति जाँचें।') };
    const label = {
      blocked: 'Request reassignment',
      accept: 'Accept task',
      start: 'Start task',
      handover: 'Confirm physical receipt at collection point',
    }[op];
    const answer = this.review((shortage ? this.say('Resource shortage. ', 'सामग्री की कमी। ') : unsafe ? warning : '') + `${label}: ${task.title}`, async () => {
      this.list = [];
      this.chosen = undefined;
      if (op === 'handover') {
        await apiClient.recordHandover(s, task.donationId!, {
          receivedAtCollectionPoint: true,
          note: request.slice(0, 500),
        });
        return { say: this.say('Handover recorded for review.', 'समीक्षा के लिए हैंडओवर दर्ज हुआ।') };
      }
      const updated =
        op === 'accept'
          ? await api.accept(id, true)
          : await api.progress(
              id,
              blocked ? 'REASSIGNMENT_REQUESTED' : 'IN_PROGRESS',
               blocked ? request.slice(0, 500) : undefined,
            );
      this.chosen = updated;
      this.list = [updated];
      return {
        tasks: [updated],
        say: this.say(
          `Task status: ${human(updated.status)}.`,
          `काम की स्थिति: ${human(updated.status)}।`,
        ),
        link: '/volunteer/assignments',
      };
    });
    if (answer.pending) this.taskRequest = { intent: op, note: request };
    return { ...answer, danger: unsafe };
  }
}
