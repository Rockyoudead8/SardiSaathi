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
import { dutyCommand, dutyStatusQuestion, operationalIntent } from './operations';
import { voiceEvent } from './diagnostics';
import { choiceReply, citizenActions, citizenReads, donationCommand, isCompound, permitted, planTurn, recoverReads, roleCapabilities, unsupported, validateActs, volunteerActions, volunteerReads, type Act } from './planner';
import type { Language } from './speech';
import type { ReceiptData } from '@/components/shared/Submission';
import { conversationStorageKey as storageKey } from './session';
import { conversationIntent, isConversationIntent, type ConversationIntent } from './conversation';
import { shelterHelp } from '../shelter-help';

type InterpretationFailure = 'quota' | 'timeout' | 'provider' | 'interpretation';
export type Hint = {
  interpretationFailed?: boolean;
  interpretationFailure?: InterpretationFailure;
  acts?: Act[];
  intent?: string;
  location?: string;
  count?: number;
  supplies?: IncidentNeedType[];
  item?: DonationLineItem['category'];
  condition?: DonationLineItem['condition'];
  method?: 'PICKUP' | 'DROP_OFF';
  number?: number;
  emergency?: boolean;
  dutyTarget?: boolean;
  taskReference?: string;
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
  interpretationFailure?: InterpretationFailure;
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
    acts: validateActs(v.acts),
    interpretationFailed: v.interpretationFailed === true,
    interpretationFailure: enumValue(v.interpretationFailure, ['quota','timeout','provider','interpretation']),
    intent: enumValue(v.intent, ['report', 'donate', 'demand', 'track', 'points', 'weather', 'shelters',
      'nearby', 'mine', 'details', 'accept', 'start', 'handover', 'complete', 'blocked', 'shortage', 'reassign', 'outside',
      'activity', 'ledger', 'catalogue', 'duty', 'next_task', 'pickup_issue', 'immediate_danger',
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
type Pending = {
  summary: string;
  expiresAt: number;
  photoObjectKey?: string;
  execute: (photoObjectKey?: string) => Promise<Answer>;
};
type Offer = 'donate' | 'demand' | 'food' | 'shelter';
const schemaVersion = 2;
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
type CitizenFrame = {
  flow: 'report' | 'donate'; slot: string; place: string; report: Partial<CreateIncidentRequest>;
  donation: Partial<DonationLineItem>; method?: CreateDonationRequest['handoverMethod'];
  question?: { slot: string; en: string; hi: string }; medical: boolean; unknownPeople: boolean;
  donationKey?: string;
};
type ShiftFrame = { flow: 'tasks' | 'duty'; query: string; ids: string[]; selected?: string;
  request?: { intent: string; note: string }; review?: string };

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
  private offer?: Offer;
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
  private paused?: CitizenFrame;
  private pausedShift?: ShiftFrame;
  private lastOutcome?: { workflow: string; state: 'completed' | 'declined' };
  private lastPlan: Array<Pick<Act, 'kind' | 'capability'>> = [];
  private recoveredRead = false;
  private lastResults: string[] = [];
  private lastRead?: { capability: string; summary: string; version: number };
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
    this.s = { ...s };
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
      if ((snapshot.schemaVersion ?? 1) > schemaVersion || snapshot.scope !== this.scope || !this.s.isAuthenticated ||
          !(snapshot.updatedAt + retention > Date.now()) ||
          snapshot.updatedAt > Date.now() || !Number.isInteger(snapshot.version) ||
          typeof snapshot.sessionId !== 'string' || typeof snapshot.slot !== 'string' ||
           typeof snapshot.place !== 'string' || !['', 'duty', 'tasks', 'report', 'donate'].includes(snapshot.flow) ||
           (snapshot.flow === 'duty' && (!this.volunteer || !['on', 'off'].includes(snapshot.query))) ||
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
      if (!this.volunteer && ['donate','demand','food','shelter'].includes(snapshot.offer)) this.offer = snapshot.offer;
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
      if (!this.volunteer && ['report','donate'].includes(snapshot.paused?.flow) &&
          typeof snapshot.paused.place === 'string' && snapshot.paused.report && snapshot.paused.donation)
        this.paused = snapshot.paused;
      this.lastOutcome = snapshot.lastOutcome;
      if (this.volunteer && ['tasks','duty'].includes(snapshot.pausedShift?.flow) &&
          Array.isArray(snapshot.pausedShift.ids)) this.pausedShift = snapshot.pausedShift;
      this.lastResults = Array.isArray(snapshot.lastResults) ? snapshot.lastResults.filter((x: string) =>
        Object.hasOwn(this.volunteer ? volunteerReads : citizenReads, x)).slice(-5) : [];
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
        schemaVersion, offer: this.offer, scope: this.scope, version: this.version, sessionId: this.sessionId, turnId: this.turnId,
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
         paused: this.paused, pausedShift: this.pausedShift, lastOutcome: this.lastOutcome, lastResults: this.lastResults,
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
    if ((this.slot || this.offer) && this.history.length) return this.history.at(-1)!.agent;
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
      if (capability === 'duty') {
        const { onDuty } = await apiClient.listNearbyTasks(this.s);
        return { onDuty: onDuty ?? null };
      }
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
    if (capability === 'activity' || capability === 'catalogue' || capability === 'ledger')
      return { summary: (await this.citizenInformation(capability)).say };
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
           amenities: shelter.amenities,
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
      schemaVersion, sessionId: this.sessionId, turnId: this.turnId, version: this.version,
      createdAt: this.createdAt, updatedAt: this.updatedAt, language: this.language,
      languageLocked: this.languageLocked,
      authenticated: this.s.isAuthenticated,
      page: page.slice(0, 100),
      role: this.volunteer ? 'VOLUNTEER' : this.s.role,
      areaId: this.s.areaId,
      intent: this.lastPlan.at(-1)?.capability ?? this.lastPlan.at(-1)?.kind ?? this.query,
      currentTopic: this.query || this.lastRead?.capability || undefined,
      workflow: this.flow,
      pausedWorkflow: this.paused?.flow ?? this.pausedShift?.flow, lastOutcome: this.lastOutcome, lastPlan: this.lastPlan,
      previousReads: this.lastResults,
      recoveredRead: this.recoveredRead,
      lastRead: this.lastRead,
      lastQuestion: this.offer || this.pending || this.slot === 'task' ? this.history.at(-1)?.agent :
        this.question?.slot === this.slot ? this.say(this.question.en, this.question.hi) : undefined,
      selections: { task: this.chosen?.taskId ?? this.retainedChoice, shelter: this.shelterFocus,
        incident: this.receipts.incidents && 'incidentId' in this.receipts.incidents ? this.receipts.incidents.incidentId : undefined,
        donation: this.receipts.donations && 'donationId' in this.receipts.donations ? this.receipts.donations.donationId : undefined },
      capabilities: roleCapabilities(this.volunteer),
      referenceId: this.chosen?.taskId ?? this.retainedChoice ??
        (this.lastReceipt && ('incidentId' in this.lastReceipt ? this.lastReceipt.incidentId : this.lastReceipt.donationId)),
      choices: (this.retainedTasks.length ? this.retainedTitles : this.list.map(task => task.title))
        .slice(0, 3).map((title, index) => ({ number: index + 1, title })),
      shelterChoices: this.shelterNames.map((name, i) => ({ number: i + 1, name })),
      nextQuestion: this.offer ?? this.slot,
      pendingQuestion: this.offer ? { kind: 'yes_no', target: this.offer } :
        this.question?.slot === this.slot ? { kind: 'field', target: this.slot } : undefined,
      pendingChoice: this.slot === 'task' ? { kind: 'task', ids: this.retainedTasks.length ? [...this.retainedTasks] : this.list.map(x => x.taskId) } :
        this.query === 'shelters' && this.shelterIds.length > 1 ? { kind: 'shelter', ids: [...this.shelterIds] } : undefined,
      pendingConfirmation: this.pending && { summary: this.pending.summary, expiresAt: this.pending.expiresAt },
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
  async confirmWithPhoto(getKey: () => Promise<string>) {
    const pending = this.pending;
    if (!pending || this.busy || this.closed || Date.now() >= pending.expiresAt || !['report', 'donate'].includes(this.flow))
      throw Error('Review your current report or donation before adding a photo.');
    const photoObjectKey = await getKey();
    if (this.pending !== pending || this.busy || this.closed || Date.now() >= pending.expiresAt)
      throw Error('The draft changed. Review the details before confirming.');
    pending.photoObjectKey = photoObjectKey;
    return this.confirm();
  }
  async confirm() {
    return this.turn(this.say('confirm', 'हाँ'));
  }
  async cancel() {
    return this.turn('cancel');
  }
  async editDraft(changes: Draft) {
    if (this.busy || this.closed || this.volunteer || !['report','donate'].includes(this.flow)) return { say: '' };
    this.offer = undefined;
    this.pending = undefined;
    this.amend = undefined;
    if (changes.area !== undefined) this.place = changes.area.trim().slice(0, 150);
    if (changes.count && Number.isInteger(changes.count) && changes.count > 0 && changes.count <= 1000) {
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
    this.lastRead = undefined;
    this.offer = undefined;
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
  private frame(): CitizenFrame | undefined {
    if (this.flow !== 'report' && this.flow !== 'donate') return undefined;
    return { flow: this.flow, slot: this.slot, place: this.place, report: structuredClone(this.report),
      donation: { ...this.donation }, method: this.method, question: this.question,
      medical: this.medical, unknownPeople: this.unknownPeople, donationKey: this.donationKey };
  }
  private async resumeDraft(): Promise<Answer> {
    if (this.volunteer && this.pausedShift) {
      const frame = this.pausedShift;
      this.pausedShift = this.shiftFrame();
      this.reset();
      this.flow = frame.flow;
      this.query = frame.query;
      this.retainedTasks = frame.ids;
      this.retainedChoice = frame.selected;
      this.taskRequest = frame.request;
      this.restoredReview = frame.review ?? '';
      if (frame.flow === 'duty' || frame.review) return this.volunteerTurn('Review restored task', {}, false);
      if (frame.request) return this.volunteerTurn(frame.request.note, { intent: frame.request.intent }, false);
      return this.readShift(frame.selected ? 'details' : frame.query === 'nearby' ? 'nearby' : 'mine', { kind: 'read', text: '' }, {});
    }
    const paused = this.paused;
    if (!paused) return { conversational: true, say: this.flow ? this.opening() :
      this.say('There is no paused draft in this session.', 'इस सत्र में कोई रुका हुआ ड्राफ्ट नहीं है।') };
    this.paused = this.frame();
    this.reset();
    Object.assign(this, paused);
    // Reconstruct the question or a fresh review, never restore an executable approval.
    return this.citizenTurn('', {});
  }
  private shiftFrame(): ShiftFrame | undefined {
    if (!this.volunteer || (this.flow !== 'duty' && this.flow !== 'tasks')) return undefined;
    return { flow: this.flow, query: this.query, ids: this.retainedTasks.length ? this.retainedTasks : this.list.map(x => x.taskId),
      selected: this.retainedChoice ?? this.chosen?.taskId, request: this.taskRequest,
      review: this.pending?.summary ?? this.restoredReview };
  }
  private review(summary: string, execute: Pending['execute']): Answer {
    if (this.uncertain) return {
      failed: true, writeFailed: true, link: this.volunteer ? '/volunteer/assignments' : '/citizen/track',
      say: this.say('The last action has an unknown outcome. Check its status before starting a new session.',
        'पिछले अनुरोध की पुष्टि नहीं हुई। नया सत्र शुरू करने से पहले स्थिति जाँचें।'),
    };
    this.restoredReview = '';
    this.offer = undefined;
    this.question = undefined;
    this.pending = { summary, execute, expiresAt: Date.now() + retention };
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
    this.s.voiceTurnId = id;
    voiceEvent(id, 'plan', 'started');
    const started = performance.now();
    this.version++;
    const before = {
      report: structuredClone(this.report), donation: { ...this.donation }, flow: this.flow, query: this.query,
      place: this.place, slot: this.slot, method: this.method, medical: this.medical, unknownPeople: this.unknownPeople,
      question: this.question, paused: this.paused, donationKey: this.donationKey,
    };
    this.amend = undefined;
    // Only values evidenced in this turn may enter the draft. Item, method
    // and condition are extracted from the corresponding clause below.
    const grounded = (clause: string, values: Pick<Hint, 'count'|'number'|'location'>) => ({
      location: values.location && clause.includes(values.location) ? values.location : undefined,
      count: values.count === countOf(clause) ? values.count : undefined,
      number: values.number === (ordinal(clause) ?? countOf(clause)) ? values.number : undefined,
    });
    this.lastPlan = [];
    this.recoveredRead = false;
    const response = await this.handle(text, { ...h, ...grounded(text, h),
      acts: h.acts?.map(a => {
        const facts = grounded(a.text, a);
        return (a.number && !facts.number) || (a.location && !facts.location) || (a.count && !facts.count)
          ? {kind:'clarify', text:a.text} : { ...a, ...facts };
      }),
      supplies: h.supplies?.filter(key => needs[key]?.test(text)), item: undefined, condition: undefined, method: undefined }, source);
    voiceEvent(id, 'response', response.failed ? 'failed' : response.pending ? 'review' : 'ready',
      Math.round(performance.now() - started));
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
      ? this.say('I can check or change your duty, review your assignments, suggest your next task, and help with pickup problems.',
          'मैं आपकी ड्यूटी देख या बदल सकती हूँ, अगला काम बता सकती हूँ और पिकअप की दिक्कत या प्रगति दर्ज करने में मदद कर सकती हूँ।')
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
      const offer = this.offer;
      this.offer = undefined;
      if (offer && cancel.test(t)) return { workflowQuestion: true, say: this.say('Okay, I won’t start that.', 'ठीक है, मैं वह शुरू नहीं करूँगी।') };
      if (offer && /^(?:yes|yes please|हाँ|हां|जी हाँ|haan|ha|okay|ठीक है)$/i.test(t) && !/[?？]\s*$/.test(raw)) {
        if (offer === 'demand') {
          this.lastPlan = [{kind:'read', capability:'demand'}];
          return (await this.citizenRead('donation demand', {intent:'demand'}))!;
        }
        if (offer === 'shelter') return this.citizenTurn('Shelter assistance requested', {intent:'report'}, 'SHELTER');
        return await this.citizenTurn(offer === 'food' ? (this.hi ? 'खाना' : 'food') : 'donate',
          {intent: offer === 'food' ? 'report' : 'donate'});
      }
      if (cancel.test(t)) {
        this.lastOutcome = { workflow: this.flow, state: 'declined' };
        this.reset();
        this.rememberShelters([]);
        this.lastResults = [];
        this.chosen = undefined;
        this.retainedChoice = undefined;
        return {
          say: this.say('Cancelled. What else can I help with?', 'रद्द कर दिया। और क्या मदद चाहिए?'),
        };
      }
      if (explicit.test(t)) {
        if (/[?？]\s*$/.test(raw)) return this.conversationalTurn('recap', source);
        const p = this.pending;
        if (p && Date.now() >= p.expiresAt) {
          this.pending = undefined;
          return { workflowQuestion: true, say: this.say('That review expired. Please review the details again.', 'पुष्टि का समय निकल गया। जानकारी फिर से जाँचें।') };
        }
        if (!p && this.question?.slot === this.slot)
          return { workflowQuestion: true, say: this.say(this.question.en, this.question.hi) };
        if (!p && this.slot === 'task') return { workflowQuestion: true,
          say: this.say('Which task number do you mean?', 'कौन सा काम नंबर?') };
        if (!p && this.query === 'shelters' && this.shelterIds.length > 1) return { workflowQuestion: true,
          say: this.say('Which shelter number do you mean?', 'कौन सा आश्रय नंबर?') };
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
          voiceEvent(this.turnId, 'tool', 'confirmed_write');
          answer = await p.execute(p.photoObjectKey);
        } catch (error) {
          // A definitive rejection is not an unknown outcome. A timeout remains unresolved.
          if (error instanceof ApiClientError && error.status >= 400 && error.status < 500)
            this.uncertain = false;
          throw error;
        }
        this.uncertain = false;
        this.lastOutcome = { workflow: this.flow, state: 'completed' };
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
      const operation = operationalIntent(t, this.volunteer);
      // A donor not answering the phone is a pickup issue, not evidence of
      // unconsciousness. Explicit symptoms still take precedence.
      const symptomText = operation === 'pickup_issue' ? t.replace(/not responding/ig, '') : t;
      const emergency = needs.MEDICAL_EMERGENCY.test(symptomText) || h.emergency === true;
      const safetyText = t.replace(/\b(?:not in (?:immediate )?danger|no (?:immediate )?danger)\b/ig, '');
      const immediateDanger = /immediate danger|in danger|not safe here|तुरंत खतरा|खतरे में|यहाँ खतरा|khatre mein|yahan khatra/i.test(safetyText) || h.intent === 'immediate_danger';
      const chat = conversationIntent(t) ?? (isConversationIntent(h.intent) ? h.intent : undefined);
      if (!emergency && !immediateDanger) {
        const alternative = /(\S+)\s+(?:or|ya|या)\s+(\S+)/i.exec(t);
        if (alternative && spokenCount(alternative[1]) && spokenCount(alternative[2]) &&
            ['report', 'donate'].includes(this.flow)) {
          this.pending = undefined;
          this.slot = this.flow === 'report' ? 'count' : 'quantity';
          return this.ask(this.slot, `Did you mean ${alternative[1]} or ${alternative[2]}?`,
            `आपका मतलब ${alternative[1]} है या ${alternative[2]}?`);
        }
        if (chat && !h.acts && !danger.test(t) && !isCompound(t)) return this.conversationalTurn(chat, source);
        const state = {
          workflow: this.flow, slot: this.slot, query: this.query, shelterChoices: this.shelterIds.length,
          taskChoices: this.list.length + this.retainedTasks.length,
        };
        const abstained = source === 'voice' && h.acts?.length === 1 &&
          ['clarify','outside','detail'].includes(h.acts[0].kind) && !h.acts[0].capability;
        const recovered = (h.interpretationFailed || abstained) && recoverReads(raw.trim(), this.volunteer, state);
        if (recovered) {
          this.recoveredRead = true;
          voiceEvent(this.turnId, 'plan', 'recovered_read');
          h = {acts:recovered};
        } else if (h.interpretationFailed) {
          this.lastPlan = [{kind:'clarify'}];
          this.suspendReview();
          const reason = h.interpretationFailure ?? 'interpretation';
          const message = {
            quota: this.say('The voice assistant hit its request limit. Wait a bit or switch to text.',
              'वॉइस सहायक की अनुरोध सीमा पूरी हो गई। कुछ देर बाद कोशिश करें या लिखकर जारी रखें।'),
            timeout: this.say('The voice assistant took too long. Try again or switch to text.',
              'वॉइस सहायक ने जवाब देने में ज़्यादा समय लिया। फिर कोशिश करें या लिखकर जारी रखें।'),
            provider: this.say('The voice assistant couldn’t get a response. Try again or switch to text.',
              'वॉइस सहायक को जवाब नहीं मिला। फिर कोशिश करें या लिखकर जारी रखें।'),
            interpretation: this.say('I couldn’t interpret that. Try rephrasing or asking one question at a time.',
              'बात समझ नहीं आई। दूसरे तरीके से पूछें या एक बार में एक सवाल पूछें।'),
          };
          return { conversational:true, failed:true, interpretationFailure:reason, say:message[reason] };
        }
        let acts = recovered || planTurn(raw.trim(), this.volunteer, h.acts, state);
        if (acts.some(a => a.kind === 'answer') &&
            (source !== 'voice' || danger.test(t) || acts.some(a => !['read','answer'].includes(a.kind)))) {
          acts = [{kind:'clarify', text:t}];
        }
        this.lastPlan = acts.map(({ kind, capability }) => ({ kind, capability }));
        const answer = await this.executePlan(acts, h);
        if (answer) return answer;
        // Legacy intent-only model output cannot switch workflows or select
        // a write. Only a validated request or the caller's own words can.
        if (acts[0]?.kind === 'request') h = { ...h, intent: acts[0].capability };
        else if (h.intent && [...citizenActions, ...volunteerActions].some(key => key === h.intent))
          h = { ...h, intent: undefined };
      }
      if (chat && !emergency && !immediateDanger && !danger.test(t) && !isCompound(t)) return this.conversationalTurn(chat, source);
      // Factual side questions must not consume a missing field or an approval.
      if (!emergency && !immediateDanger && !this.volunteer &&
          ['activity', 'ledger', 'catalogue'].includes(operation ?? h.intent ?? '')) {
        const result = await this.citizenTurn(t, h);
        if (this.pending) return { ...result, pending: true, draft: this.draft(),
          reviewKind: this.flow === 'donate' ? 'donate' : 'report', review: this.pending.summary,
          say: `${result.say} ${this.say('Still awaiting confirmation:', 'पुष्टि बाकी है:')} ${this.pending.summary}` };
        if (this.question?.slot === this.slot) result.say += ` ${this.say(this.question.en, this.question.hi)}`;
        return result;
      }
      // A correction or new business request invalidates the preceding approval.
      this.pending = undefined;
      if (immediateDanger && !emergency) {
        this.restoredReview = '';
        if (this.slot === 'confirmation') this.slot = '';
        return { danger: true, say: this.say(
          'Move to safety if you can and call 112 now. This app has not dispatched help.',
          'हो सके तो सुरक्षित जगह जाएँ और अभी 112 पर कॉल करें। इस ऐप ने मदद नहीं भेजी है।') };
      }
      if (emergency && !this.volunteer) {
        if (this.flow !== 'report') {
          this.paused = this.frame() ?? this.paused;
          this.reset();
        }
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
  private suspendReview() {
    if (!this.pending) return;
    this.restoredReview = this.pending.summary;
    this.pending = undefined;
  }
  private async executePlan(acts: Act[], hint: Hint): Promise<Answer | undefined> {
    const clarify = (): Answer => {
      voiceEvent(this.turnId, 'reference', 'clarification');
      this.suspendReview();
      if (hint.acts?.some(a => a.kind === 'answer')) return {
        conversational:true, say:this.say('I can’t verify that answer. Could you rephrase the question?',
          'मैं इस जवाब की पुष्टि नहीं कर सकती। सवाल दूसरे तरीके से पूछेंगे?') };
      const multiple = acts.length > 1 || isCompound(acts[0]?.text ?? '');
      const question = this.question?.slot === this.slot && this.question;
      const say = multiple ? this.say('I couldn’t resolve all those requests. Which should we handle first?',
        'सारी बातें स्पष्ट नहीं हुईं। पहले कौन सा काम करें?') :
        question ? this.say(question.en, question.hi) :
        this.volunteer ? this.say('Which task or shift change do you mean?', 'कौन सा काम या ड्यूटी बदलाव चाहते हैं?') :
        this.flow === 'donate' ? this.say('Which donation detail should I change?', 'दान की कौन सी जानकारी बदलनी है?') :
        this.flow === 'report' ? this.say('Which report detail should I change?', 'रिपोर्ट की कौन सी जानकारी बदलनी है?') :
        this.say('Are you asking for help or offering supplies?', 'आपको मदद चाहिए या आप सामान देना चाहते हैं?');
      return { conversational: true, say };
    };
    if (!acts.length || acts.some(a => a.kind === 'clarify')) return clarify();
    const reads = this.volunteer ? volunteerReads : citizenReads;
    if (acts.length > 5 || acts.some(a => !permitted(this.volunteer, a))) return clarify();
    // A later "yes" could refer to the conversation instead of the review.
    const interrupted = !!this.pending && acts.some(a => a.kind === 'answer');
    if (interrupted) this.suspendReview();
    const edits = acts.filter(a => ['request', 'correct', 'detail'].includes(a.kind));
    const declined = acts.some(a => a.kind === 'decline');
    if (acts.some(a => a.kind === 'correct' && !this.flow) && acts.length > 1) return clarify();
    if (edits.length > 1 && (this.volunteer || !this.flow || edits.some(a => a.kind === 'request'))) return clarify();
    if (acts.some(a => a.kind === 'resume') && (declined || edits.length)) return clarify();
    if (acts.some(a => a.kind === 'request' || a.kind === 'correct')) this.lastRead = undefined;
    if (declined) {
      this.lastOutcome = { workflow: this.flow, state: 'declined' };
      if (edits.some(a => a.kind === 'correct')) this.pending = undefined;
      else this.reset();
      this.rememberShelters([]);
      this.lastResults = [];
    }
    if (!this.volunteer && acts.some(a => ['read','explain','request'].includes(a.kind) && a.capability !== 'shelters')) {
      this.rememberShelters([]);
      if (this.lastRead?.capability === 'shelters') this.lastRead = undefined;
      this.lastResults = this.lastResults.filter(key => key !== 'shelters');
      if (this.query === 'shelters') this.query = '';
    }
    if (acts.length > 1 && edits.some(a => explicit.test(a.text.replace(/[.!?।]+$/, '')))) return clarify();
    if (acts.length === 1 && !declined) {
      const a = acts[0];
      if (choiceReply.test(a.text)) {
        const n = ordinal(a.text)!;
        const ids = this.volunteer ? (this.retainedTasks.length ? this.retainedTasks : this.list.map(x => x.taskId)) : this.shelterIds;
        if (!ids[n - 1] || this.pending) {
          this.pending = undefined;
          return { conversational: true, say: this.volunteer
            ? this.say('Which task? Please list your assignments or nearby tasks first.', 'कौन सा काम? पहले असाइनमेंट या पास के काम देखिए।')
            : this.say('Which shelter? Please search for shelters again.', 'कौन सा आश्रय? पहले आश्रय फिर से खोजें।') };
        }
        if (this.volunteer && this.taskRequest) return this.volunteerTurn(a.text, {number:n}, false);
        if (a.kind === 'request') return clarify();
        const selection: Act = {kind:'read', capability:this.volunteer ? 'details' : 'shelters', number:n, text:a.text};
        this.lastPlan = [{kind:'read', capability:selection.capability}];
        acts = [selection];
        edits.length = 0;
      }
      if (a.kind === 'request' && a.capability === 'field_need' && this.volunteer) return this.fieldReport();
      if (a.kind === 'resume') {
        if (!this.flow && this.lastOutcome?.state === 'declined' && /^continue[.!?।]*$/i.test(a.text))
          return {conversational:true, say:this.say('That was cancelled. Which request do you want to start?', 'वह रद्द हो गया। अब कौन सा अनुरोध शुरू करें?')};
        const named = /donat|दान/i.test(a.text) ? 'donate' : /report|रिपोर्ट/i.test(a.text) ? 'report' : undefined;
        if (!named && this.question?.slot === this.slot && this.flow)
          return {workflowQuestion:true, say:this.say(this.question.en, this.question.hi)};
        if (named === this.flow) return { conversational: true, say: this.opening() };
        if (named && named !== this.paused?.flow) return { conversational: true,
          say: this.say('There is no matching paused draft here.', 'यहाँ उस तरह का रुका हुआ ड्राफ्ट नहीं है।') };
        return this.resumeDraft();
      }
      if (a.kind === 'correct' && !this.flow && (this.lastOutcome?.state === 'completed' || this.lastReceipt))
        return { link: this.volunteer ? '/volunteer/assignments' : '/citizen/track',
          say: this.say('That submission is already recorded. Check its status and contact a coordinator for a correction; I have not changed it.',
            'यह पहले ही दर्ज है। स्थिति जाँचें और सुधार के लिए कोऑर्डिनेटर से कहें। कोई बदलाव नहीं हुआ।') };
      if (a.kind === 'correct' && !this.volunteer && this.flow &&
          /amount|quantity|count|number of people|मात्रा|संख्या/i.test(a.text) && !countOf(a.text)) {
        this.pending = undefined;
        this.restoredReview = '';
        if (this.flow === 'donate') {
          delete this.donation.quantity;
          return this.ask('quantity','How many items should I use instead?', 'अब कितने सामान दर्ज करूँ?');
        }
        delete this.report.affectedCount;
        this.unknownPeople = false;
        return this.ask('count','How many people need help?', 'कितने लोगों को मदद चाहिए?');
      }
      if (acts[0] === a && !hint.acts && (a.kind === 'detail' || a.kind === 'request')) return undefined;
    }
    const answers: Answer[] = [];
    let boardRead: ReturnType<typeof apiClient.listNearbyTasks> | undefined;
    for (const act of acts) {
      if (this.closed) return { say: '' };
      if (act.kind === 'answer') {
        answers.push({ conversational:true, say:act.answer! });
      } else if (act.kind === 'decline') {
        answers.push({ say: this.say('I won’t proceed with that action.', 'मैं वह काम आगे नहीं बढ़ाऊँगी।') });
      } else if (act.kind === 'pause') {
        this.paused = this.frame() ?? this.paused;
        this.pausedShift = this.shiftFrame() ?? this.pausedShift;
        const saved = !!(this.paused || this.pausedShift);
        this.reset();
        this.chosen = undefined;
        this.list = [];
        this.retainedTasks = [];
        this.retainedChoice = undefined;
        answers.push({ conversational: true, say: saved ? this.say('Paused. Say “resume” when you’re ready.', 'ड्राफ्ट रोक दिया। आगे बढ़ने के लिए “जारी रखें” कहें।') :
          this.say('There is no active draft to pause.', 'रोकने के लिए कोई सक्रिय ड्राफ्ट नहीं है।') });
      } else if (act.kind === 'read') {
        const key = act.capability!;
        voiceEvent(this.turnId, 'tool', key);
        const canonical = (reads as Record<string, string>)[key];
        try {
          if (key === 'gaps') {
            const { data } = await apiClient.getResourceGaps(this.s);
            const shortages = data.gaps.filter(g => g.shortageQuantity > 0).slice(0, 3)
              .map(g => `${human(g.itemCategory)}: ${g.shortageQuantity}`).join('; ');
            answers.push({ link: '/', say: shortages ? this.say(`Listed shortages: ${shortages}.`, `दर्ज कमी: ${shortages}।`) :
              this.say('No shortage is listed for this area.', 'इस इलाके में कोई कमी दर्ज नहीं है।') });
          } else if (this.volunteer) {
            if (key !== 'history') boardRead ??= apiClient.listNearbyTasks(this.s);
            answers.push(await this.readShift(key, act, hint, boardRead));
          } else {
            const readHint = { intent: key, count: act.count ?? countOf(act.text) ?? (acts.length === 1 ? hint.count : undefined),
              number: act.number ?? ordinal(act.text) ?? (acts.length === 1 ? hint.number : undefined) };
            // Keep tracking IDs / kinds within this session's secure selector.
            const query = key === 'track' ? `track ${act.text} ${act.reference ?? ''}` :
              key === 'shelters' && (ordinal(act.text) || /\bthere\b|वहाँ/i.test(act.text)) ? act.text : canonical;
            const result = await this.citizenRead(query, readHint);
            if (!result) throw new Error('Unsupported read capability');
            answers.push(result);
          }
          const latest = answers.at(-1);
          if (latest && !latest.failed) this.lastRead = { capability:key, summary:latest.say.slice(0,300), version:this.version };
          this.lastResults = [...this.lastResults.filter(k => k !== key), key].slice(-5);
        } catch {
          this.lastRead = undefined;
          if (key === 'shelters') this.rememberShelters([]);
          answers.push({ failed: true, say: this.say(`I couldn't verify ${key} right now.`, `अभी ${key} की जानकारी जाँची नहीं जा सकी।`) });
        }
      } else if (act.kind === 'explain' && act.capability === shelterHelp.capability && !this.volunteer) {
        const canOffer = act === acts.at(-1) && !edits.length && !this.pending && !this.restoredReview;
        if (canOffer) this.offer = 'shelter';
        answers.push({ conversational:true, link:shelterHelp.href, say:this.say(
          `I can help you request a shelter bed. The request won’t hold a bed; relief staff confirm reservations.${canOffer ? ' Start a shelter help request?' : ''}`,
          `मैं आश्रय में बिस्तर के लिए अनुरोध बना सकती हूँ। अनुरोध से बिस्तर बुक नहीं होता; राहत कर्मचारी पुष्टि करते हैं।${canOffer ? ' क्या अनुरोध शुरू करें?' : ''}`) });
      } else if (act.kind === 'explain' && !this.volunteer && ['categories','donation_process','donate','food_help'].includes(act.capability ?? '')) {
        const food = act.capability === 'food_help';
        const categories = act.capability === 'categories';
        const prompt = act === acts.at(-1) && !edits.length && !this.pending && !this.restoredReview;
        if (prompt) this.offer = food ? 'food' : categories ? 'demand' : 'donate';
        const info = food ? this.say('You can report a need for food. Supply and delivery are not guaranteed.',
          'खाने की मदद के लिए रिपोर्ट कर सकते हैं। सामान या डिलीवरी की गारंटी नहीं है।') :
          categories ? this.say('You can offer blankets, jackets, sweaters, thermal wear, warm clothes or new sealed food packets.',
            'कंबल, जैकेट, स्वेटर, थर्मल, गर्म कपड़े या नए सीलबंद खाने के पैकेट दे सकते हैं।') :
          this.say('Tell me the item, quantity, condition, pickup or drop-off and collection area. Review and confirm to register. Verification happens separately.',
            'सामान, मात्रा, हालत, पिकअप या ड्रॉप और इलाका बताइए। जानकारी जाँचकर पुष्टि करने पर दान दर्ज होगा। सत्यापन अलग से होगा।');
        const question = food ? this.say('Start a food report?', 'क्या खाने की रिपोर्ट शुरू करें?') :
          categories ? this.say('Check local demand?', 'क्या स्थानीय माँग देखें?') :
          this.say('Would you like to start a donation?', 'क्या आप दान करना चाहते हैं?');
        answers.push({ conversational: true, say: prompt ? `${info} ${question}` : info });
      } else if (!this.volunteer && act.kind === 'outside' && unsupported.test(act.text)) {
        answers.push({ conversational:true, say:this.say('I can list shelters or report a need. I can’t reserve beds or guarantee delivery.',
          'मैं आश्रय खोज सकती हूँ या ज़रूरत की रिपोर्ट बना सकती हूँ। बिस्तर बुक या डिलीवरी की गारंटी नहीं दे सकती।') });
      } else if (this.volunteer && act.kind === 'explain' && (act.capability === 'handover' || /handover|hand over/i.test(act.text))) {
        answers.push({ conversational:true, say:this.say('Select your in-progress pickup. Confirm physical receipt only after handing it over at the collection point.',
          'चालू पिकअप चुनें। संग्रह केंद्र पर सामान सौंपने के बाद ही रसीद की पुष्टि करें।') });
      } else if (act.kind === 'outside' || act.kind === 'explain') {
        answers.push({ conversational: true, say: act.kind === 'outside'
          ? this.say('I can help with local relief, but cannot verify that topic.', 'मैं स्थानीय राहत की जानकारी दे सकती हूँ, उस विषय की नहीं।')
          : this.say('I show the details first. Only your explicit confirmation sends a supported action; a coordinator handles verification.',
            'पहले जानकारी दिखाई जाती है। आपकी स्पष्ट पुष्टि पर ही अनुरोध भेजा जाता है; सत्यापन कोऑर्डिनेटर करते हैं।') });
      } else if (act.kind === 'resume') answers.push(await this.resumeDraft());
      else if (!declined || act.kind === 'correct' || act.kind === 'request' ||
          (!this.volunteer && act.kind === 'detail' && interpret(act.text).types.length)) {
        // This path can only prepare a draft/review. It cannot call handle's confirmation branch.
        this.pending = undefined;
        const fields = acts.length === 1 ? hint : {};
        const changedPlace = act.kind === 'correct' ? act.text.match(/(?:location|landmark|area) (?:is|to|should be) (.{2,150})$/i)?.[1] : undefined;
        const perAct = { ...fields, acts, intent: act.capability, location: act.location ?? fields.location,
          count: act.count ?? fields.count, number: act.number ?? fields.number,
          taskReference: this.volunteer ? act.reference : undefined,
          dutyTarget: this.volunteer && act.kind === 'request' && act.capability === 'duty' ? act.available : undefined };
        const shelterRequest = act.kind === 'request' && !this.volunteer && act.capability === shelterHelp.capability;
        if (shelterRequest) perAct.intent = 'report';
        if (!perAct.location && changedPlace) perAct.location = changedPlace;
        // A correction applies to a draft, never to its already submitted record.
        if (act.kind === 'correct' && !this.flow) return clarify();
        if (act.capability === 'field_need' && this.volunteer) {
          answers.push(this.fieldReport());
          continue;
        }
        const utterance = act.kind === 'correct' && !this.volunteer ? `Actually ${act.text}` : act.text;
        const revised = this.volunteer ? await this.volunteerTurn(utterance, perAct, false) :
          await this.citizenTurn(utterance, perAct, shelterRequest ? 'SHELTER' : undefined);
        if (shelterRequest) revised.say = this.say(
          'I can prepare a shelter help request. This won’t hold a bed. ',
          'मैं आश्रय का अनुरोध बना सकती हूँ। इससे बिस्तर बुक नहीं होगा। ') + revised.say;
        if (act === edits.at(-1) || revised.failed || revised.danger) answers.push(revised);
      }
    }
    const result = Object.assign({}, ...answers) as Answer;
    result.say = answers.map(a => a.say).join(' ');
    result.workflowQuestion = true; // Grounded result, not an invitation for an LLM rewrite.
    if (interrupted) {
      result.say += this.say(' Review your draft again before confirming.', 'पुष्टि से पहले ड्राफ्ट फिर से जाँचें।');
    } else if (!edits.length && this.pending) {
      Object.assign(result, { pending: true, review: this.pending.summary, draft: this.draft(),
        reviewKind: this.volunteer ? 'task' : this.flow === 'donate' ? 'donate' : 'report' });
      result.say += ` ${this.say('Awaiting confirmation:', 'पुष्टि बाकी है:')} ${this.pending.summary}`;
    } else if (!edits.length && !declined && !this.offer && !this.volunteer && this.question && this.question.slot === this.slot &&
        !result.say.includes('?') && !result.failed && !acts.some(a => a.kind === 'outside' || a.kind === 'answer')) {
      result.say += ` ${this.say(this.question.en, this.question.hi)}`;
    }
    return result;
  }
  private resolveTaskIndex(number?: number, reference?: string) {
    const titles = this.retainedTasks.length ? this.retainedTitles : this.list.map(task => task.title);
    if (!reference) return number === undefined ? undefined : titles[number - 1] !== undefined ? number : null;
    const normalize = (title: string) => title.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
    const matches = titles.flatMap((title, i) => title && normalize(title) === normalize(reference) ? [i + 1] : []);
    return matches.length === 1 && (!number || matches[0] === number) ? matches[0] : null;
  }

  private async readShift(key: string, act: Act, hint: Hint, boardRead?: ReturnType<typeof apiClient.listNearbyTasks>): Promise<Answer> {
    if (key === 'history') return { link: '/volunteer/assignments', say: this.say(
      'I can check unfinished assignments. The task feed does not provide your completed history.',
      'मैं अधूरे काम देख सकती हूँ। पूरी हो चुकी असाइनमेंट का इतिहास यहाँ उपलब्ध नहीं है।') };
    const board = await (boardRead ?? apiClient.listNearbyTasks(this.s));
    if (key === 'duty') return { link: '/volunteer/profile', say: board.onDuty === undefined ?
      this.say('No shift status is available. Check your profile.', 'ड्यूटी की जानकारी उपलब्ध नहीं है। अपनी प्रोफ़ाइल देखें।') :
      board.onDuty ? this.say('You are on duty.', 'आप ड्यूटी पर हैं।') : this.say('You are off duty.', 'आप ड्यूटी पर नहीं हैं।') };
    const owned = board.data.filter(t => t.assignedVolunteerId === this.s.userId);
    const active = owned.filter(t => ['ACCEPTED', 'IN_PROGRESS'].includes(t.status));
    let tasks: TaskRecord[];
    if (key === 'details') {
      const n = this.resolveTaskIndex(act.number ?? ordinal(act.text) ?? hint.number, act.reference);
      const id = n ? (this.retainedTasks[n - 1] ?? this.list[n - 1]?.taskId) : this.chosen?.taskId ?? this.retainedChoice;
      if (n === null || !id) return { tasks: this.list, workflowQuestion:true, say:this.say(
        'Which listed task do you mean? You can say its number or ask me to list your assignments.',
        'सूची में कौन सा काम? उसका नंबर बोलें या अपने असाइनमेंट की सूची माँगें।') };
      tasks = board.data.filter(t => t.taskId === id &&
        (t.status === 'AVAILABLE' && this.query !== 'mine' && this.query !== 'incomplete' ||
          t.assignedVolunteerId === this.s.userId));
      if (!tasks.length) {
        this.list = [];
        this.retainedTasks = [];
        this.chosen = undefined;
        this.retainedChoice = undefined;
        this.taskRequest = undefined;
        this.slot = '';
        return { tasks: [], say: this.say('The task list changed. Please list your tasks again.', 'काम की सूची बदल गई है। अपने काम फिर से देखिए।') };
      }
    } else if (key === 'next_task') {
      const next = active.find(t => t.status === 'IN_PROGRESS') ?? active[0] ?? board.data.find(t => t.status === 'AVAILABLE');
      tasks = next ? [next] : [];
    } else tasks = (key === 'nearby' ? board.data.filter(t => t.status === 'AVAILABLE') : key === 'incomplete' ? owned : active).slice(0, 3);
    if (!this.pending && !this.taskRequest) {
      this.list = tasks;
      this.retainedTasks = [];
      this.retainedChoice = undefined;
      this.chosen = tasks.length === 1 ? tasks[0] : undefined;
      this.flow = 'tasks';
      this.query = key;
      this.slot = tasks.length ? 'task' : '';
    }
    const summary = tasks.map((t,i) => `${i + 1}. ${t.title} (${human(t.status)})`).join('. ');
    return { tasks, say: summary ? `${summary}. ${key === 'details' || key === 'next_task' ? tasks[0].instructions.slice(0, 200) :
      this.say('Which listed task?', 'सूची में कौन सा काम?')}` : this.say('No matching task in this area.', 'इस इलाके में ऐसा कोई काम नहीं मिला।') };
  }
  private async citizenInformation(operation: 'activity' | 'ledger' | 'catalogue'): Promise<Answer> {
    const s = this.s;
    if (operation === 'activity') {
      const map = (await apiClient.getRiskMap(s)).data;
      const activity = map.activeVolunteers;
      if (!activity) return { link: '/', say: this.say('No volunteer activity count is available for this area.', 'इस इलाके की स्वयंसेवक संख्या उपलब्ध नहीं है।') };
      const count = activity.cells.reduce((sum, cell) => sum + cell.count, activity.withoutLocation);
      return { link: '/', say: this.say(`The area count is ${count} volunteers on duty or already on an assignment. It does not tell us who can respond.`,
        `इस इलाके में ${count} स्वयंसेवक ड्यूटी पर या किसी काम पर हैं। इससे पता नहीं चलता कि कौन मदद के लिए खाली है।`) };
    }
    const link = '/citizen/rewards';
    if (operation === 'catalogue') {
      const { items } = await relief(s).catalogue();
      const offers = items.slice(0, 3).map(x => `${x.title}: ${x.pointsCost}`).join('; ');
      return { link, say: offers ? this.say(`Demo offers in points: ${offers}. These cannot be redeemed.`,
        `अंकों में डेमो ऑफ़र: ${offers}। इन्हें भुनाया नहीं जा सकता।`) : this.say('No demo offers are listed.', 'कोई डेमो ऑफ़र नहीं है।') };
    }
    if (!s.isAuthenticated) return { link, say: this.say('Sign in to check your points history.', 'अंकों का इतिहास देखने के लिए साइन इन करें।') };
    const { entries } = await relief(s).ledger();
    const deltas = entries.slice(0, 3).map(x => `${x.pointsDelta > 0 ? '+' : ''}${x.pointsDelta}`).join(', ');
    return { link, say: deltas ? this.say(`Your ledger shows these points changes: ${deltas}.`, `आपके खाते में अंकों के ये बदलाव दर्ज हैं: ${deltas}।`) :
      this.say('Your points ledger has no entries.', 'आपके खाते में अंकों की कोई एंट्री नहीं है।') };
  }
  private async citizenRead(t: string, h: Hint): Promise<Answer | undefined> {
    const s = this.s;
    if (
      /(give|add|credit|award).*(points|reward)|verify.*donation|mark.*resolved|donor.*(phone|number)|volunteer.*(phone|number)/i.test(t)
    )
      return {
        say: this.say(
          'I cannot change rewards or verification, or share another person’s private details. Only authorised staff can do that.',
          'मैं अंक या सत्यापन नहीं बदल सकती और किसी की निजी जानकारी नहीं दे सकती। यह केवल अधिकृत टीम कर सकती है।',
        ),
      };
    const operation = h.intent ?? operationalIntent(t, false);
    if (operation === 'activity' || operation === 'ledger' || operation === 'catalogue')
      return this.citizenInformation(operation);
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
          `You have ${b} Seva Points. Only verified donations earn points.`,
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
    const hasShelterContext = this.shelterIds.length > 0 && (this.query === 'shelters' ||
      /shelter|bed|आश्रय|बिस्तर|^(?:the )?(?:first|second|third|pehla|doosra|पहला|दूसरा)/i.test(t));
    const refersToShelter = hasShelterContext && /^(?:and |aur )?(?:there|wahan|वहाँ|वहां)|(?:beds?|beds available|बिस्तर) (?:are )?(?:there|वहाँ)/i.test(t);
    if (refersToShelter && !this.shelterFocus && this.shelterIds.length > 1 && !ordinal(t))
      return { say: this.say('Which listed shelter do you mean: first, second, or third?',
        'कौन सा आश्रय: पहला, दूसरा या तीसरा?'), link: '/citizen/shelters' };
      const shelterRef = hasShelterContext && (h.number ?? ordinal(t) ??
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
      if (shelterRef && !rows.length) {
        this.rememberShelters([]);
        return { shelters:[], link:'/citizen/shelters', say:this.say('That shelter is no longer listed for this request. Search again?',
          'वह आश्रय अब इस अनुरोध के लिए सूची में नहीं है। फिर से खोजें?') };
      }
      const a = rows[0];
      return {
        shelters: rows.slice(0, 3),
        say: a
          ? this.say(
              `${a.name} (${human(a.operatingStatus)}) lists ${a.availableBeds} beds in ${a.approximateAddress}. Updated: ${a.updatedAt || 'unknown'}. Check before travelling; this is not a reservation.`,
              `${a.name} (${human(a.operatingStatus)}) में ${a.availableBeds} बिस्तर दर्ज हैं। अपडेट: ${a.updatedAt || 'अज्ञात'}। जाने से पहले जाँचें। यह आरक्षण नहीं है।`,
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
    return undefined;
  }
  private async citizenTurn(t: string, h: Hint, requestedNeed?: IncidentNeedType): Promise<Answer> {
    const s = this.s;
    // Validated edits cannot initiate another read based on a word in a
    // landmark or a task description. Local free text still needs read routing.
    const editing = !!h.acts || h.intent === 'report' || h.intent === 'donate';
    const information = editing ? undefined : await this.citizenRead(t, h);
    if (information) return information;
    const offerAfterDemand = this.query === 'demand' && /^(?:i have|we have|i can offer|मेरे पास|mere paas)\s/i.test(t)
      && Object.values(items).some(rx => rx.test(t));
    const intent = editing ? h.intent :
      donationCommand.test(t) || offerAfterDemand ? 'donate' : /\breport\b|रिपोर्ट/i.test(t) ? 'report' : undefined;
    if (intent && intent !== this.flow) {
      const previousPlace = this.place;
      this.paused = this.frame() ?? this.paused;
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
      t.match(/^(.{3,100}?)\s+(?:ke paas|के पास)/i)?.[1] ||
      (this.slot === 'location' && !/^(?:actually|instead|change|correct|make it|what|who|why|when|where|how|can|could|would|will|please|क्या|कहाँ|kya|kaise|i need|i want)\s/i.test(t) &&
       /[a-z\u0900-\u097f]/i.test(t) && !/^(?:for them|unke liye|उनके लिए)$/i.test(t) &&
       !/people|person|लोग|(?:^|\s)log\b/i.test(t) && !spokenCount(t) ? t.slice(0,150) : undefined);
    if (this.slot === 'location' && !h.location && /^(?:what|who|why|how|can you|could you|क्या आप|kya aap)\s/i.test(t))
      return this.ask('location', 'I still need the neighbourhood or a public landmark. Where is it?', 'मुझे अभी इलाका या सार्वजनिक पहचान की जगह चाहिए। वह कहाँ है?');
    if (place && !samePlace.test(place)) this.place = place;
    // “दो नहीं, तीन” / “not two, three people”: the rejected count is not the correction.
    const replacement = t.match(/(?:\S+\s+(?:नहीं|nahi[n]?)\s*[,،]?\s*|\bnot\s+\w+\s*[,،]\s*)(\S+)/iu);
    const n = unknownCount.test(t) ? undefined : (replacement && spokenCount(replacement[1])) ||
      (place ? countOf(t.replace(place, '')) : h.count || countOf(t));
    if (this.flow === 'donate') {
      const d = this.donation;
      const detail = place ? t.replace(place, '') : t;
      if (/\b(?:medicines?|medication|drugs?)\b|दवा|दवाई/i.test(detail))
        return this.ask('item', 'I cannot register medicines. Which approved relief item can you offer?',
          'दवा का दान दर्ज नहीं कर सकती। कौन सा स्वीकृत राहत सामान देना चाहेंगे?');
      const offered = detail.replace(/(?:not|instead of)\s+[^,]+/i, '').replace(/^.*(?:change|replace) .+ (?:to|with) /i, '');
      const matches = (Object.keys(items) as DonationLineItem['category'][]).filter(k => items[k].test(offered));
      if (matches.length > 1) {
        delete d.category;
        delete d.quantity;
        return this.ask('item', 'Which one item should I register first?', 'पहले कौन सा सामान दर्ज करें?');
      }
      const item = matches[0];
      if (item && Object.hasOwn(items, item)) d.category = item;
      if (n && (!this.slot || this.slot === 'quantity' || item || /actually|instead|मात्रा|बदल|नहीं|nahi/i.test(t))) d.quantity = n;
      if (/\bnew\b|नए|नया|नयी|नई/i.test(detail)) d.condition = 'NEW';
      else if (/used|पुराने|पुराना/i.test(detail)) d.condition = 'GENTLY_USED';
      else if (/clean|साफ/i.test(detail)) d.condition = 'CLEAN_USABLE';
      if (/pick ?up|पिकअप/i.test(detail)) this.method = 'PICKUP';
      else if (/drop|ड्रॉप/i.test(detail)) this.method = 'DROP_OFF';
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
        async (photoObjectKey) => {
          const receipt = await relief(s).donate({ ...body, photoObjectKey });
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
    const parsed = interpret(place ? t.replace(place, '') : t);
    // Replace the named need, retaining other confirmed needs (e.g. clothing).
    const contrast = /(.+?)\s+(?:instead of|rather than|not)\s+(.+)/i.exec(t);
    const fromTo = /(?:change|switch|replace)\s+(.+?)\s+(?:to|with)\s+(.+)/i.exec(t);
    const removed = fromTo ? interpret(fromTo[1]).types : contrast ? interpret(contrast[2]).types : [];
    const added = fromTo ? interpret(fromTo[2]).types : contrast ? interpret(contrast[1]).types : [];
    const types = requestedNeed ? [requestedNeed, ...parsed.types] : added.length && removed.length ? added : parsed.types;
    if (types.length)
      draft.needTypes = [
        ...new Set([
           ...(removed.length && added.length ? (draft.needTypes ?? []).filter(x => !removed.includes(x)) :
             this.slot === 'confirmation' || /actually|instead|नहीं|nahi/i.test(t) ? [] : (draft.needTypes ?? [])),
          ...types,
          ...(this.medical ? ['MEDICAL_EMERGENCY' as const] : []),
        ]),
      ];
    draft.vulnerabilitySignals = { ...draft.vulnerabilitySignals, ...parsed.flags };
    if (!draft.description || this.slot === 'confirmation')
      draft.description = [draft.description, t].filter(Boolean).join(' · ').slice(0, 1800);
    const itemCount = /(\S+)\s+(?:blankets?|jackets?|sweaters?|कंबल|kambal)/i.exec(t);
    if (
      n && !(itemCount && spokenCount(itemCount[1]) === n && !/people|person|लोग|log\b/i.test(t)) &&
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
    const includesShelter = body.needTypes.includes('SHELTER');
    return this.review(
      this.say(
        `Report ${label} ${total} at ${this.place}${includesShelter ? '. This requests help and does not reserve a bed' : ''}`,
        `${this.place} में ${total} ${label} की रिपोर्ट भेजूँ${includesShelter ? '। इस अनुरोध से बिस्तर बुक नहीं होगा' : ''}`,
      ),
      async (photoObjectKey) => {
        const receipt = await relief(s).report({ ...body, photoObjectKey });
        return {
          receipt,
          say: this.say(
            `Report registered for review. ${includesShelter ? 'No bed has been reserved. ' : ''}Save the private tracking details on screen.`,
            `रिपोर्ट दर्ज हुई। ${includesShelter ? 'बिस्तर बुक नहीं हुआ है। ' : ''}स्क्रीन पर ट्रैकिंग जानकारी सुरक्षित रख लें।`,
          ),
        };
      },
    );
  }
  private fieldReport(): Answer {
    this.pending = undefined;
    return { link: '/citizen/report', say: this.say(
      'Open Report a need to record the new situation for a coordinator. I have not submitted a report or changed your assignment.',
      'नई ज़रूरत दर्ज करने के लिए रिपोर्ट फ़ॉर्म खोलें। अभी कोई रिपोर्ट नहीं भेजी गई है और आपका काम नहीं बदला है।') };
  }
  private async volunteerTurn(t: string, h: Hint, emergency: boolean): Promise<Answer> {
    const s = this.s,
      api = relief(s);
    if (
      /(?:volunteer|donor).*(?:phone number|number|contact details)|(?:give|share|tell|what is|what's).*(?:donor|volunteer).*phone|(?:phone|number).*(?:of the|for the) (?:volunteer|donor)|verify.*donation|award.*points|mark.*(resolved|verified)/i.test(
        t,
      )
    )
      return {
        say: this.say(
          'That is private information or an admin-only action. I cannot provide it.',
          'यह निजी जानकारी या केवल एडमिन का काम है। मैं इसे नहीं कर सकती।',
        ),
      };
    const restoreDuty = t === 'Review restored task' && !!this.restoredReview && this.flow === 'duty';
    const duty = restoreDuty ? this.query === 'on' : dutyCommand(t) ??
      (h.intent === 'duty' && !dutyStatusQuestion(t) ? h.dutyTarget : undefined);
    const operation = h.intent ?? operationalIntent(t, true);
    if (operation === 'field_need') return this.fieldReport();
    if (duty !== undefined || operation === 'duty') {
      if (duty === undefined && h.acts?.some(a => a.kind === 'request' && a.capability === 'duty'))
        return { workflowQuestion:true, say:this.say('Say “set me on duty” or “set me off duty” to prepare the change.',
          'बदलाव के लिए कहें: “ड्यूटी शुरू करो” या “ड्यूटी बंद करो।”') };
      const { onDuty } = await apiClient.listNearbyTasks(s);
      const link = '/volunteer/profile';
      if (onDuty === undefined) return { link, say: this.say('Set up your shift preferences before changing duty.', 'पहले अपनी शिफ्ट की प्राथमिकताएँ सेट करें।') };
      const dutyLabel = (on: boolean) => on ? this.say('on duty', 'ड्यूटी पर') : this.say('off duty', 'ड्यूटी से बाहर');
      if (duty === undefined || duty === onDuty) {
        if (restoreDuty) this.reset();
        return { link, say: this.say(`You are ${dutyLabel(onDuty)}.`, `आप ${dutyLabel(onDuty)} हैं।`) };
      }
      if (this.flow === 'tasks') this.pausedShift = this.shiftFrame();
      this.flow = 'duty';
      this.query = duty ? 'on' : 'off';
      return this.review(this.say(`Set your shift to ${dutyLabel(duty)}`, `अपनी शिफ्ट बदलें: ${dutyLabel(duty)}`), async () => {
        const updated = await api.duty(duty);
        return { link, say: this.say(`You are now ${dutyLabel(updated.available)}.`, `अब आप ${dutyLabel(updated.available)} हैं।`) };
      });
    }
    if (operation === 'next_task') return this.readShift(operation, { kind: 'read', text: t }, h);
    const requestedNumber = h.number || ordinal(t) ||
      ((/^(?:task|काम|option|number)?\s*\S+$/i.test(t) || /(?:task|काम|option)\s+\d/i.test(t)) ? countOf(t) : undefined);
    const n = this.resolveTaskIndex(requestedNumber, h.taskReference);
    const selectedId = n ? this.retainedTasks[n - 1] ?? this.list[n - 1]?.taskId : undefined;
    const reviewing = !!this.restoredReview && t === 'Review restored task';
    const continuation = (n && this.slot === 'task' && !operation) || reviewing ? this.taskRequest : undefined;
    const request = continuation?.note ?? t;
    const requestedIntent = continuation?.intent ?? operation;
    const pickupIssue = requestedIntent === 'pickup_issue';
    const shortage = /shortage|ran out|not enough|कम पड़|कमी|kami/i.test(request) || requestedIntent === 'shortage';
    const unsafe = emergency || danger.test(request);
    const blocked = pickupIssue || unsafe || shortage || /reassign|दूसरे को/i.test(request) ||
      requestedIntent === 'blocked' || requestedIntent === 'reassign';
    const mine = /mine|assignment|active|मेरे|mere/i.test(t) || h.intent === 'mine';
    const accept = requestedIntent ? requestedIntent === 'accept' : /accept|claim|स्वीकार|लेना है/i.test(t);
    const start = requestedIntent ? requestedIntent === 'start' : /start|in progress|शुरू|shuru/i.test(t);
    const handover = requestedIntent ? requestedIntent === 'handover' : /handover|handed over|सौंप/i.test(t);
    const complete = requestedIntent ? requestedIntent === 'complete' : /complete|finish|evidence|पूरा|सबूत/i.test(t);
    const action = blocked || accept || start || handover || complete;
    const listRequest = mine || /nearby|available|urgent|पास|paas/i.test(t) || h.intent === 'nearby';
    const details = h.intent === 'details' || /detail|explain|बताओ|विवरण/i.test(t);
    if (!action && !listRequest && !details && n === undefined) return {
      say: this.say('Did you mean a particular task, or do you need help with something in the field?',
        'क्या आप किसी खास काम के बारे में पूछ रहे हैं, या मौके पर कोई दिक्कत है?'),
    };
    if (n === null) return {
      say: this.say('I can’t match that to one listed task. Ask for your assignments or nearby tasks, then name one or say its number.',
        'यह किसी एक सूचीबद्ध काम से नहीं मिला। अपने असाइनमेंट या पास के काम पूछें, फिर नाम या नंबर बताएं।'), tasks: this.list,
    };
    let board: Awaited<ReturnType<typeof apiClient.listNearbyTasks>> | undefined;
    if (this.retainedTasks.length) {
      board = await apiClient.listNearbyTasks(s);
      const fresh = board.data;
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
    if (!selectedId && (
      !this.list.length ||
      (pickupIssue && !continuation && !(this.chosen?.taskType === 'DONATION_PICKUP' && this.chosen.assignedVolunteerId === s.userId)) ||
      (!action && (mine || /nearby|available|urgent|पास|paas/i.test(t) || h.intent === 'nearby')) ||
      ((blocked || start || handover || complete) &&
        !this.chosen &&
        !this.list.some((x) => x.assignedVolunteerId === s.userId))
    )) {
      const assigned = mine || blocked || start || handover || complete;
      board ??= await apiClient.listNearbyTasks(s);
      this.list = board.data.filter((x) =>
        assigned
          ? x.assignedVolunteerId === s.userId && (!pickupIssue || x.taskType === 'DONATION_PICKUP') && ['ACCEPTED', 'IN_PROGRESS'].includes(x.status)
          : x.status === 'AVAILABLE',
      ).slice(0, 3);
      this.chosen = undefined;
    }
    const warning = this.say(
      'Move to safety. Call 112 for danger and contact your coordinator. ',
      'सुरक्षित जगह जाएँ। खतरे में 112 और अपने कोऑर्डिनेटर को कॉल करें। ',
    );
    if (selectedId) this.chosen = this.list.find(task => task.taskId === selectedId);
    if (!n && this.list.length === 1) this.chosen = this.list[0];
    let task = this.chosen;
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
             : pickupIssue ? this.say('No active pickup is assigned to you here. Check with your coordinator; no issue was sent.',
               'यहाँ आपको कोई सक्रिय पिकअप नहीं सौंपा गया है। कोऑर्डिनेटर से बात करें; कोई सूचना नहीं भेजी गई।')
             : this.say('No matching tasks in this area.', 'यहाँ कोई काम नहीं मिला।')),
      };
    }
    if (action) {
      // Refresh by stable ID; never re-run the caller's ordinal against new results.
      board ??= await apiClient.listNearbyTasks(s);
      const id = task.taskId;
      task = board.data.find(row => row.taskId === id);
      if (!task) {
        this.chosen = undefined;
        this.list = [];
        this.taskRequest = undefined;
        this.slot = '';
        return { tasks:[], say:this.say('That task is no longer listed. Ask for current tasks before trying again.',
          'वह काम अब सूची में नहीं है। फिर कोशिश करने से पहले मौजूदा काम पूछें।') };
      }
      this.chosen = task;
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
    const op = blocked && ['ACCEPTED', 'IN_PROGRESS'].includes(task.status)
      ? 'blocked'
      : accept && task.status === 'AVAILABLE'
        ? 'accept'
        : start && task.status === 'ACCEPTED'
          ? 'start'
          : handover && task.donationId && task.status === 'IN_PROGRESS'
            ? 'handover'
            : '';
    if (!op || (op !== 'accept' && task.assignedVolunteerId !== s.userId))
      return { link:'/volunteer/assignments', say:this.say(
        'That change isn’t available for this task now. Check your current assignments before trying again.',
        'इस काम पर अभी यह बदलाव नहीं हो सकता। फिर कोशिश करने से पहले अपने मौजूदा असाइनमेंट देखें।') };
    const label = {
      blocked: pickupIssue ? this.say(`Request coordinator reassignment with pickup note: ${request}`, `पिकअप की समस्या के साथ काम बदलने का अनुरोध: ${request}`) : 'Request reassignment',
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
    if (answer.pending) this.taskRequest = { intent: pickupIssue ? 'pickup_issue' : op, note: request };
    return { ...answer, danger: unsafe };
  }
}
