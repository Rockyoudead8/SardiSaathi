import type {
  CreateDonationRequest,
  CreateIncidentRequest,
  TaskRecord,
  IncidentNeedType,
  DonationLineItem,
  ShelterPublicView,
} from '@sardisaathi/shared-contracts';
import type { SessionState } from '../auth/session';
import { apiClient } from '../api/client';
import { relief } from '../api/relief';
import { interpret, spokenCount, needs } from './guide';
import type { Language } from './speech';
import type { ReceiptData } from '@/components/shared/Submission';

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
};
export type ConversationContext = ReturnType<Dialogue['context']>;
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
  private closed = false;
  private hi = false;
  private medical = false;
  private history: Array<{ user: string; agent: string }> = [];
  private lastReceipt?: ReceiptData;
  constructor(
    private s: SessionState,
    readonly volunteer: boolean,
    language: Language,
  ) {
    if (volunteer && (!s.isAuthenticated || s.role !== 'VOLUNTEER' || !s.userId))
      throw Error('Volunteer access required');
    this.hi = language !== 'en';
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
  close() {
    this.closed = true;
    this.pending = undefined;
  }
  annotateReply(utterance: string, reply: string) {
    const item = this.history.at(-1);
    if (item && item.user.trim().replace(/[.!?।]+$/, '') === utterance.trim()) {
      item.agent = reply.trim().slice(0, 600);
    }
  }
  async read(capability: unknown, requiredBeds?: unknown): Promise<unknown> {
    if (this.closed) throw new Error('This conversation has ended.');
    if (this.volunteer) {
      if (capability !== 'available_tasks' && capability !== 'my_assignments')
        throw new Error('That information is not available to this volunteer assistant.');
      const tasks = (await apiClient.listNearbyTasks(this.s)).data.filter((task) =>
        capability === 'available_tasks'
          ? task.status === 'AVAILABLE'
          : task.assignedVolunteerId === this.s.userId &&
            ['ACCEPTED', 'IN_PROGRESS'].includes(task.status),
      );
      return tasks.slice(0, 5).map((task) => ({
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
      return rows
        .filter((shelter) => shelter.verified && ['OPEN', 'LIMITED'].includes(shelter.operatingStatus) && shelter.availableBeds >= requiredBeds)
        .slice(0, 3)
        .map((shelter) => ({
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
      const receipt = this.lastReceipt;
      if (!receipt || receipt.trackingToken === 'ALREADY_ISSUED')
        throw new Error('No trackable submission from this conversation. Use the secure tracking form with its reference and private token.');
      const incident = 'incidentId' in receipt;
      const reference = incident ? receipt.incidentId : receipt.donationId;
      const view = await relief(this.s).track(incident ? 'incidents' : 'donations', reference, receipt.trackingToken);
      return { kind: incident ? 'report' : 'donation', reference, status: view.status, updatedAt: view.updatedAt };
    }
    throw new Error('That capability is not available to this citizen assistant.');
  }
  draft(): Draft {
    return {
      need: [...(this.report.needTypes ?? [])],
      area: this.place || undefined,
      count: this.report.affectedCount ?? this.donation.quantity,
      item: this.donation.category,
      condition: this.donation.condition,
      handover: this.method,
    };
  }
  context(page = '', supplied?: { user: string; agent: string }) {
    return {
      page: page.slice(0, 100),
      role: this.volunteer ? 'VOLUNTEER' : this.s.role,
      areaId: this.s.areaId,
      intent: this.flow,
      nextQuestion: this.slot,
      draft: this.draft(),
      selected: this.chosen?.title,
      pending: this.pending?.summary,
      recent: [...this.history, ...(supplied ? [supplied] : [])].slice(-4),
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
    return this.turn(this.flow === 'donate' ? 'Review this donation' : 'Review the report');
  }
  private reset() {
    this.pending = undefined;
    this.flow = '';
    this.slot = '';
    this.place = '';
    this.report = {};
    this.donation = {};
    this.method = undefined;
    this.medical = false;
  }
  private review(summary: string, execute: Pending['execute']): Answer {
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
    return { say: this.say(en, hi) };
  }
  async turn(raw: string, h: Hint = {}): Promise<Answer> {
    const text = raw.trim().slice(0, 1000);
    const response = await this.handle(text, h);
    if (text && response.say) {
      this.history.push({ user: text, agent: response.say.slice(0, 400) });
      this.history = this.history.slice(-4);
    }
    return response;
  }
  private async handle(raw: string, h: Hint = {}): Promise<Answer> {
    const t = raw
      .trim()
      .replace(/[.!?।]+$/, '')
      .trim()
      .slice(0, 1000);
    if (this.closed || this.busy || !t) return { say: '' };
    this.busy = true;
    try {
      if (/[\u0900-\u097f]|kambal|mujhe|chahiye|mere |meri |haan|kya |buzurg|paas/i.test(t))
        this.hi = true;
      else if (/\b(i|we|my|what|where|who|please|find|report|donate|how|need)\b/i.test(t))
        this.hi = false;
      if (cancel.test(t)) {
        this.reset();
        this.chosen = undefined;
        return {
          say: this.say('Cancelled. What else can I help with?', 'रद्द कर दिया। और क्या मदद चाहिए?'),
        };
      }
      if (explicit.test(t)) {
        const p = this.pending;
        if (!p)
          return { say: this.say('There’s nothing to confirm yet.', 'अभी पुष्टि के लिए कुछ नहीं है।') };
        this.pending = undefined;
        this.slot = '';
        const answer = await p.execute();
        // Clear a draft only after confirmed success; failed actions need review, not blind retry.
        this.reset();
        if (answer.receipt) this.lastReceipt = answer.receipt;
        return answer;
      }
      if (this.pending && /perhaps|maybe|looks? (good|okay)|sure|ठीक है|theek/i.test(t))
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
      // Any other utterance invalidates the preceding approval prompt, including corrections.
      this.pending = undefined;
      const emergency = needs.MEDICAL_EMERGENCY.test(t) || h.emergency === true;
      if (emergency && !this.volunteer) {
        this.flow = 'report';
        this.medical = true;
        this.report.description = t;
        this.report.needTypes = ['MEDICAL_EMERGENCY'];
        this.report.vulnerabilitySignals = { suspectedMedicalEmergency: true };
        this.slot = 'location';
        return {
          danger: true,
          say: this.say(
            'Call 112 now. Do not wait for this app. If safe, tell me the neighbourhood for a human review report.',
            'अभी 112 पर कॉल करें। ऐप का इंतज़ार न करें। सुरक्षित हों तो रिपोर्ट के लिए इलाका बताइए।',
          ),
        };
      }
      if (this.volunteer) return await this.volunteerTurn(t, h, emergency);
      return await this.citizenTurn(t, h);
    } catch {
      this.pending = undefined;
      return {
        failed: true,
        link: this.volunteer
          ? '/volunteer/assignments'
          : this.flow === 'donate'
            ? '/citizen/donations'
            : '/citizen/report',
        say: this.say(
          'I could not confirm that with the service. Check the current status before trying again.',
          'सेवा से पुष्टि नहीं हुई। दोबारा कोशिश से पहले स्थिति जाँचें।',
        ),
      };
    } finally {
      this.busy = false;
    }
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
      if (this.lastReceipt && this.lastReceipt.trackingToken !== 'ALREADY_ISSUED') {
        const receipt = this.lastReceipt;
        const incident = 'incidentId' in receipt;
        const reference = incident ? receipt.incidentId : receipt.donationId;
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
    if (
      /find.*shelter|nearest|nearby shelter|आश्रय कहाँ|रैन बसेरा कहाँ/i.test(t) ||
      h.intent === 'shelters' ||
      (!this.flow && /^shelters?$/i.test(t))
    ) {
      const beds = h.count || countOf(t) || 1;
      const rows = (await apiClient.listShelters(s, { areaId: s.areaId })).data.shelters.filter(
        (x) =>
          x.verified && ['OPEN', 'LIMITED'].includes(x.operatingStatus) && x.availableBeds >= beds,
      );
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
    if (h.intent === 'donate' || /donat|daan|दान/i.test(t)) this.flow = 'donate';
    if (h.intent === 'report' || /report a need|रिपोर्ट दर्ज/i.test(t)) this.flow = 'report';
    if (!this.flow && /^(hello|hi|namaste|नमस्ते|help)$/i.test(t)) return { say: this.greeting() };
    this.flow ||= 'report';
    const place =
      h.location?.trim() || t.match(/(?:^|\s)(?:at|near|location is|जगह है)\s+(.{3,100})$/i)?.[1];
    if (place) this.place = place;
    else if (this.slot === 'location' && !/^\d+$/.test(t)) this.place = t.slice(0, 150);
    const n = unknownCount.test(t) ? undefined : h.count || countOf(t);
    if (this.flow === 'donate') {
      const d = this.donation;
      const item =
        (Object.keys(items) as DonationLineItem['category'][]).find((k) => items[k].test(t)) ||
        h.item;
      if (item && Object.hasOwn(items, item)) d.category = item;
      if (n && this.slot !== 'location') d.quantity = n;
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
        return this.ask('quantity', 'How many items?', 'कितनी चीजें हैं?');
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
        idempotencyKey: crypto.randomUUID(),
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
    const types = [...parsed.types, ...(h.supplies ?? []).filter((x) => Object.hasOwn(needs, x))];
    if (types.length)
      draft.needTypes = [
        ...new Set([
          ...(this.slot === 'confirmation' ? [] : (draft.needTypes ?? [])),
          ...types,
          ...(this.medical ? ['MEDICAL_EMERGENCY' as const] : []),
        ]),
      ];
    draft.vulnerabilitySignals = { ...draft.vulnerabilitySignals, ...parsed.flags };
    if (!draft.description || this.slot === 'confirmation')
      draft.description = [draft.description, t].filter(Boolean).join(' · ').slice(0, 1800);
    if (
      n &&
      this.slot !== 'location' &&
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
    if ((!draft.affectedCount || draft.affectedCount > 100) && !unknownCount.test(t))
      return this.ask('count', 'How many people need help?', 'कितने लोगों को मदद चाहिए?');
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
      language: this.hi ? 'hinglish' : 'en',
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
    const blocked = emergency || danger.test(t) || h.intent === 'blocked';
    const mine = /mine|assignment|active|मेरे|mere/i.test(t) || h.intent === 'mine';
    const accept = /accept|claim|स्वीकार|लेना है/i.test(t) || h.intent === 'accept';
    const start = /start|in progress|शुरू|shuru/i.test(t) || h.intent === 'start';
    const handover = /handover|handed over|सौंप/i.test(t) || h.intent === 'handover';
    const complete = /complete|finish|evidence|पूरा|सबूत/i.test(t) || h.intent === 'complete';
    const action = blocked || accept || start || handover || complete;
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
      );
      this.chosen = undefined;
    }
    const warning = this.say(
      'Move to safety. Call 112 for danger and contact your coordinator. ',
      'सुरक्षित जगह जाएँ। खतरे में 112 और अपने कोऑर्डिनेटर को कॉल करें। ',
    );
    const n = h.number || countOf(t);
    if (n) this.chosen = this.list[n - 1];
    if (!n && this.list.length === 1) this.chosen = this.list[0];
    const task = this.chosen;
    if (
      !task ||
      (!n && !action && h.intent !== 'details' && !/detail|explain|बताओ|विवरण/i.test(t))
    ) {
      const summary = this.list
        .slice(0, 3)
        .map((x, i) => `${i + 1}. ${x.title}, ${human(x.priorityLevel)}`)
        .join('. ');
      return {
        danger: blocked,
        tasks: this.list,
        say:
          (blocked ? warning : '') +
          (summary
            ? summary + this.say('. Which task number?', '. कौन सा काम?')
            : this.say('No matching tasks in this area.', 'यहाँ कोई काम नहीं मिला।')),
      };
    }
    const id = task.taskId;
    if (!action)
      return {
        tasks: [task],
        say: `${task.title}. ${task.instructions.slice(0, 220)}. ${human(task.status)}.`,
      };
    if (blocked && task.assignedVolunteerId !== s.userId) return { danger: true, say: warning };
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
    const answer = this.review((blocked ? warning : '') + `${label}: ${task.title}`, async () => {
      this.list = [];
      this.chosen = undefined;
      if (op === 'handover') {
        await apiClient.recordHandover(s, task.donationId!, {
          receivedAtCollectionPoint: true,
          note: t.slice(0, 500),
        });
        return { say: this.say('Handover recorded for review.', 'समीक्षा के लिए हैंडओवर दर्ज हुआ।') };
      }
      const updated =
        op === 'accept'
          ? await api.accept(id, true)
          : await api.progress(
              id,
              blocked ? 'REASSIGNMENT_REQUESTED' : 'IN_PROGRESS',
              blocked ? t.slice(0, 500) : undefined,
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
    return { ...answer, danger: blocked };
  }
}
