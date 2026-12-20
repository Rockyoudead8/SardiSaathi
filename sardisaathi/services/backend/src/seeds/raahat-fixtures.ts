import { writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { mock } from 'node:test';
import type { ApprovedDonationCategory, IncidentNeedType, ShelterPublicView } from '@sardisaathi/shared-contracts';
import { createRuntime } from '../handlers/runtime.js';
import type { AuthContext } from '../lib/auth.js';
import { KNOWN_AREAS, loadConfig } from '../lib/config.js';
import { InMemoryDataStore } from '../lib/memory-store.js';
import { StubEvidenceStorage } from '../lib/s3.js';
import type { StoreItem, TransactOperation, UpdateOptions } from '../lib/store.js';

const areas = {
  'delhi-north-demo': [
    ['Civil Lines', 28.6798, 77.2242], ['Model Town', 28.7034, 77.1939],
    ['Kashmere Gate', 28.6668, 77.2294], ['Timarpur', 28.6986, 77.2192],
  ],
  'delhi-central-demo': [
    ['Daryaganj', 28.6426, 77.2411], ['Paharganj', 28.6421, 77.2138],
    ['Karol Bagh', 28.6514, 77.1913], ['Mandi House', 28.6259, 77.2337],
  ],
  'delhi-east-demo': [
    ['Mayur Vihar', 28.6049, 77.2936], ['Preet Vihar', 28.6412, 77.2959],
    ['Patparganj', 28.6241, 77.2984], ['Laxmi Nagar', 28.6308, 77.2779],
  ],
  'noida-sector18-demo': [
    ['Sector 18', 28.5696, 77.3237], ['Sector 16', 28.5802, 77.3118],
    ['Sector 19', 28.5778, 77.3216], ['Sector 27', 28.5822, 77.3318],
  ],
} as const;
type Neighbourhood = (typeof areas)[keyof typeof areas][number];

// Stable, irregular fixture positions around neighbourhoods, not actual addresses.
function nearby([, lat, lng]: Neighbourhood, key: number, spread: number) {
  let value = Math.imul(key ^ (key >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = (value ^ (value >>> 16)) >>> 0;
  const angle = (value & 65535) / 65536 * 2 * Math.PI;
  const radius = Math.sqrt((value >>> 16) / 65536) * spread;
  return {
    lat: Number((lat + Math.sin(angle) * radius).toFixed(4)),
    lng: Number((lng + Math.cos(angle) * radius / Math.cos(lat * Math.PI / 180)).toFixed(4)),
  };
}
const categories: ApprovedDonationCategory[] = ['BLANKETS', 'JACKETS', 'SWEATERS', 'WARM_CLOTHING', 'THERMAL_WEAR', 'FOOD_PACKETS'];
const unit = (category: ApprovedDonationCategory) => category === 'FOOD_PACKETS' ? 'packets' : 'pieces';
const dayMs = 86_400_000;
const istOffset = 19_800_000;
const dayInIndia = (timestamp: number) => new Date(timestamp + istOffset).toISOString().slice(0, 10);
const cases: Array<{ needTypes: IncidentNeedType[]; description: string }> = [
  { needTypes: ['SHELTER', 'BLANKET'], description: 'A group at the outreach desk is asking for a warm place to stay tonight.' },
  { needTypes: ['FOOD'], description: 'People waiting at the community desk asked for sealed meal packets.' },
  { needTypes: ['WARM_CLOTHING'], description: 'The evening outreach team received requests for warm adult clothing.' },
  { needTypes: ['BLANKET'], description: 'The community collection desk reported a shortage of clean blankets.' },
  { needTypes: ['SHELTER'], description: 'A group is asking for directions and assistance getting to a night shelter.' },
  { needTypes: ['WARM_CLOTHING', 'FOOD'], description: 'A group at the public meeting point asked for warm layers and a meal.' },
];

// Capture touched keys, then read final rows back after transactions have settled.
class ExportStore extends InMemoryDataStore {
  private keys = new Map<string, readonly [string, string]>();

  private remember(pk: string, sk: string) {
    this.keys.set(JSON.stringify([pk, sk]), [pk, sk]);
  }

  override async put(...args: Parameters<InMemoryDataStore['put']>) {
    await super.put(...args);
    this.remember(args[0].PK, args[0].SK);
  }

  override async update<T extends StoreItem = StoreItem>(pk: string, sk: string, options: UpdateOptions) {
    const item = await super.update<T>(pk, sk, options);
    this.remember(pk, sk);
    return item;
  }

  override async transactWrite(operations: TransactOperation[]) {
    await super.transactWrite(operations);
    for (const op of operations) {
      if (op.op === 'PUT') this.remember(op.item.PK, op.item.SK);
      if (op.op === 'UPDATE') this.remember(op.pk, op.sk);
    }
  }

  async rows(): Promise<StoreItem[]> {
    const items = await Promise.all([...this.keys.values()].map(([pk, sk]) => this.get(pk, sk)));
    return items.flatMap(item => item ? [{ ...item, isSyntheticDemo: true }] : [])
      .sort((a, b) => a.PK.localeCompare(b.PK) || a.SK.localeCompare(b.SK));
  }
}

async function generate() {
  const store = new ExportStore();
  const config = {
    ...loadConfig(),
    authMode: 'local-dev' as const,
    alertsSnsTopicArn: undefined,
    bedrockModelId: undefined,
    trackingTokenSecret: randomBytes(32).toString('hex'),
  };
  const runtime = createRuntime({
    store, config, evidenceStorage: new StubEvidenceStorage(), useAwsTranscribe: false,
  });
  const { shelters, incidents, donationsRewards, volunteersTasks } = runtime;
  const admin: AuthContext = {
    role: 'ADMIN', userId: 'admin-demo-1', groups: [], isAuthenticated: true, source: 'LOCAL_DEV_HEADER',
  };
  const now = new Date().toISOString();
  const nowMs = Date.parse(now);
  const todayStart = Math.floor((nowMs + istOffset) / dayMs) * dayMs - istOffset;
  const traffic: Array<Record<string, string | number>> = [];

  for (const [zone, [areaId, neighbourhoods]] of Object.entries(areas).entries()) {
    const places = neighbourhoods.map(([name]) => name);
    const area = KNOWN_AREAS[areaId];
    if (!area) throw Error(`Seed area is missing from backend configuration: ${areaId}`);
    const { areaLabel } = area;
    const citizen = (i: number): AuthContext => ({
      ...admin, role: 'CITIZEN', userId: `citizen-seed-${zone}-${i % 5}`,
    });
    const volunteer = (i: number): AuthContext => ({
      ...admin, role: 'VOLUNTEER', userId: zone === 0 && i === 0 ? 'vol-demo-1' : `vol-seed-${zone}-${i}`,
    });
    const positionNear = (place: number, key: number, spread: number) =>
      nearby(neighbourhoods[place]!, (zone + 1) * 10_000 + key, spread);

    // Write earlier activity before the current fixtures, so dates, index keys and audits agree.
    for (let daysAgo = 29; daysAgo >= 1; daysAgo--) {
      const dayStart = todayStart - daysAgo * dayMs;
      const busyDay = [2, 6, 11, 17, 23].includes(daysAgo);
      const reportCount = 4 + (daysAgo * 3 + zone) % 5 + (busyDay ? 4 : 0);
      const donationCount = 3 + (daysAgo + zone * 2) % 4 + (busyDay ? 2 : 0);
      for (let i = 0; i < reportCount; i++) {
        mock.timers.setTime(dayStart + (8 * 60 + i * 36) * 60_000);
        const person = i % 4 === 0 ? (daysAgo + i) % 12 : 12 + daysAgo * 12 + i;
        const scenario = cases[(i + daysAgo + zone) % cases.length]!;
        const place = (i + daysAgo) % places.length;
        const spot = places[place]!;
        const position = positionNear(place, daysAgo * 100 + i, .004);
        const { incidentId } = await incidents.createIncident({
          ...scenario, areaId, sourceChannel: i % 5 === 0 ? 'VOICE_AGENT' : 'WEB_FORM',
          approximateLocation: spot, approximateLat: position.lat, approximateLng: position.lng,
          affectedCount: 1 + (daysAgo + i * 3) % 7,
          vulnerabilitySignals: { elderly: i % 4 === 0, outdoorsExposed: i % 3 === 0 },
        }, { ...admin, role: 'CITIZEN', userId: `citizen-history-${zone}-${person}` });
        mock.timers.setTime(Date.now() + 12 * 60_000);
        if (i % 9 === 2) {
          await incidents.verifyIncident(incidentId, { decision: 'REJECT', note: 'Outside the exercise scope.' }, admin);
          continue;
        }
        if (daysAgo <= 2 && i % 4 === 0) continue;
        await incidents.verifyIncident(incidentId, { decision: 'VERIFY' }, admin);
        if (daysAgo > 2 || i % 4 !== 1) {
          await incidents.updateStatus(incidentId, { status: 'IN_PROGRESS', note: 'Coordinator is handling the request directly.' }, admin);
          mock.timers.setTime(Date.now() + 14 * 60_000);
          await incidents.updateStatus(incidentId, { status: 'RESOLUTION_PENDING_VERIFICATION' }, admin);
          mock.timers.setTime(Date.now() + 8 * 60_000);
          await incidents.updateStatus(incidentId, { status: 'RESOLVED', note: 'Coordinator reviewed the outreach log.' }, admin);
        }
      }
      for (let i = 0; i < donationCount; i++) {
        mock.timers.setTime(dayStart + (15 * 60 + i * 32) * 60_000);
        const category = categories[(daysAgo + i + zone) % categories.length]!;
        const quantity = 4 + (daysAgo * 3 + i * 7) % 27;
        const actor = {
          ...admin, role: 'CITIZEN' as const,
          userId: `citizen-history-${zone}-${i % 3 === 0 ? (daysAgo + i) % 12 : 12 + daysAgo * 12 + i}`,
        };
        const { donationId } = await donationsRewards.createDonation({
          areaId, collectionZone: places[i % places.length]!, handoverMethod: 'DROP_OFF',
          items: [{ category, quantity, condition: 'NEW', unit: unit(category) }],
        }, actor);
        if (daysAgo <= 2 && i % 3 === 1) continue;
        mock.timers.setTime(Date.now() + 18 * 60_000);
        await donationsRewards.recordHandover(donationId, { receivedAtCollectionPoint: true }, admin);
        if (daysAgo <= 2 && i % 3 === 2) continue;
        const partial = i % 4 === 1;
        mock.timers.setTime(Date.now() + 13 * 60_000);
        await donationsRewards.verifyDonation(donationId, {
          decision: partial ? 'PARTIALLY_VERIFIED' : 'VERIFIED',
          verifiedItems: [{ category, receivedQuantity: partial ? quantity - 1 : quantity, condition: 'NEW' }],
        }, admin);
      }
    }
    mock.timers.setTime(nowMs);
    const localShelters: ShelterPublicView[] = [];
    const shelterPlans = [
      ['Night Shelter', 'OPEN', 48, 23],
      ['Community Room', 'LIMITED', 26, 22],
      ['Rest Centre', 'FULL', 30, 30],
      ['Winter Relief Hall', 'OPEN', 21, 8],
      ['Overflow Hall', 'CLOSED', 18, 0],
    ] as const;
    for (const [i, [name, state, beds, occupied]] of shelterPlans.entries()) {
      const capacityBeds = beds + zone * 2;
      localShelters.push(await shelters.createShelter({
        name: `${places[i % places.length]} ${name} (Demo)`,
        areaId, approximateAddress: `${places[i % places.length]} outreach desk (synthetic)`,
        ...positionNear(i % places.length, 4100 + i, .0021),
        operatingStatus: state, capacityBeds, occupiedBeds: state === 'FULL' ? capacityBeds : occupied,
        verified: true, amenities: i % 2 ? ['drinking water', 'step-free entrance'] : ['blankets', 'hot drinks'],
        initialInventory: categories.map((itemCategory, c) => ({
          itemCategory, unit: unit(itemCategory),
          quantity: c === zone % categories.length ? (i * 19 + c * 13 + zone * 9) % 75 : (i * 7 + c * 5 + zone * 3) % 14,
        })),
      }, admin));
    }
    for (const [i, category] of categories.entries()) {
      const demandId = `demand-seed-${zone}-${category.toLowerCase()}`;
      await store.put({
        PK: `DEMAND#${demandId}`, SK: 'DETAILS',
        GSI1PK: 'DEMAND_ALL', GSI1SK: `${areaId}#${category}`,
        GSI3PK: `AREA#${areaId}#DEMAND`, GSI3SK: category,
        demandId, areaId, areaLabel, category, unit: unit(category),
        neededQuantity: i === zone % categories.length ? 36 : 47 + i * 8 + zone * 5, fulfilledQuantity: i * 2,
        urgency: i === 0 ? 'CRITICAL' : i < 3 ? 'HIGH' : 'MEDIUM',
        verifiedDemand: true, updatedAt: now, isSyntheticDemo: true,
      });
    }
    for (let i = 0; i < 8; i++) {
      await volunteersTasks.upsertVolunteerProfile({
        areaId, displayName: ['Aarav', 'Meera', 'Imran', 'Neha', 'Kavya', 'Kabir', 'Zoya', 'Rohan'][i] + ' (Demo)',
        available: i < 6, radiusKm: 6 + (i % 3),
        skills: i % 2 ? ['Hindi', 'Outreach'] : ['Hindi', 'English', 'Logistics'],
        resources: i % 2 ? ['Blankets'] : ['Transport'],
        ...positionNear([0, 0, 2, 1, 0, 3, 1, 3][i]!, 5100 + i, .003),
      }, volunteer(i));
    }
    for (let i = 0; i < 14; i++) {
      const scenario = cases[i % cases.length]!;
      const place = Math.floor(i / cases.length) % places.length;
      const approximateLocation = places[place]!;
      const position = positionNear(place, 6100 + i, .004);
      const incident = await incidents.createIncident({
        ...scenario, areaId, sourceChannel: 'WEB_FORM', approximateLocation,
        approximateLat: position.lat, approximateLng: position.lng, affectedCount: 1 + (i * 3 + zone) % 8,
        vulnerabilitySignals: { elderly: i % 4 === 0, outdoorsExposed: i % 3 === 0, youngChild: i % 5 === 0 },
        idempotencyKey: `seed-report-${zone}-${i}`,
      }, citizen(i));
      if (i >= 10) continue;
      await incidents.verifyIncident(incident.incidentId, { decision: 'VERIFY' }, admin);
      if (i === 0) await shelters.reserveBeds(localShelters[0]!.shelterId, {
        incidentId: incident.incidentId, bedsRequested: 1,
      }, admin);
      const task = await volunteersTasks.createTask({
        areaId, incidentId: incident.incidentId, taskType: 'ASSISTANCE',
        title: `${['Arrange shelter assistance', 'Deliver meal packets', 'Distribute winter clothing', 'Deliver clean blankets', 'Help with shelter directions', 'Prepare food and winter kits'][i % cases.length]} · ${approximateLocation}`,
        instructions: 'Check in at the outreach desk before collecting supplies. Confirm quantities with the coordinator.',
      }, admin);
      if (i < 6) {
        const actor = volunteer(i);
        await volunteersTasks.acceptTask(task.taskId, { explicitConfirmation: true }, actor);
        if (i < 4) await volunteersTasks.updateTaskStatus(task.taskId, { status: 'IN_PROGRESS' }, actor);
        if (i === 2) await volunteersTasks.updateTaskStatus(task.taskId, {
          status: 'REASSIGNMENT_REQUESTED', note: 'The outreach desk will reopen after this shift. Please reassign.',
        }, actor);
        if (i === 3) await volunteersTasks.updateTaskStatus(task.taskId, {
          status: 'CANCELLED', note: 'Coordinator moved this handoff to a later round.',
        }, admin);
      }
    }
    const routes = [
      { taskType: 'DONATION_DELIVERY', title: 'Restock meal packets at the night shelter', needTypes: ['FOOD'], priorityLevel: 'HIGH', assigned: true },
      { taskType: 'SHELTER_TRANSFER', title: 'Meet the evening shelter transfer at reception', needTypes: ['SHELTER'], priorityLevel: 'HIGH', assigned: true },
      { taskType: 'DONATION_DELIVERY', title: 'Distribute winter jackets at the community room', needTypes: ['WARM_CLOTHING'], priorityLevel: 'MEDIUM', assigned: true },
      { taskType: 'ASSISTANCE', title: 'Set up the overnight intake desk', needTypes: ['SHELTER'], priorityLevel: 'MEDIUM', assigned: true },
      { taskType: 'DONATION_DELIVERY', title: 'Replenish blankets before the late shift', needTypes: ['BLANKET'], priorityLevel: 'CRITICAL', assigned: false },
      { taskType: 'ASSISTANCE', title: 'Sort winter kits for the outreach round', needTypes: ['WARM_CLOTHING'], priorityLevel: 'MEDIUM', assigned: false },
      { taskType: 'DONATION_DELIVERY', title: 'Deliver sealed breakfast packets', needTypes: ['FOOD'], priorityLevel: 'LOW', assigned: false },
    ] as const;
    for (const [i, route] of routes.entries()) {
      const shelter = localShelters[i % 2]!;
      const task = await volunteersTasks.createTask({
        areaId, shelterId: shelter.shelterId, taskType: route.taskType,
        title: `${route.title} · ${places[i % 2]}`,
        instructions: 'Meet the coordinator at the shelter entrance and log quantities at the handoff.',
        needTypes: [...route.needTypes], priorityLevel: route.priorityLevel,
      }, admin);
      if (route.assigned) {
        const actor = volunteer(zone === 0 ? 0 : i % 4);
        await volunteersTasks.acceptTask(task.taskId, { explicitConfirmation: true }, actor);
        if (i < 2) await volunteersTasks.updateTaskStatus(task.taskId, {
          status: 'IN_PROGRESS', note: i === 0 ? 'Coordinator confirmed the handoff window.' : 'Reception is expecting the transfer.',
        }, actor);
      }
    }
    for (let i = 0; i < 16; i++) {
      const category = categories[i % categories.length]!;
      const featuredDonor = zone === 0 && [1, 6, 11].includes(i);
      const quantity = featuredDonor ? (i === 6 ? 4 : 2) : 5 + (i * 3 + zone) % 12;
      const condition = i % 3 === 0 && category !== 'FOOD_PACKETS' ? 'GENTLY_USED' : 'NEW';
      const { donationId } = await donationsRewards.createDonation({
        areaId, collectionZone: places[i % places.length]!, handoverMethod: i % 4 === 0 ? 'PICKUP' : 'DROP_OFF',
        items: [{ category, quantity, condition, unit: unit(category) }],
        matchedDemandId: `demand-seed-${zone}-${category.toLowerCase()}`,
        idempotencyKey: `seed-donation-${zone}-${i}`,
      }, featuredDonor ? { ...citizen(i), userId: 'citizen-demo-1' } : citizen(i));
      if (i % 4 === 0) {
        const task = await volunteersTasks.createTask({
          areaId, donationId, taskType: 'DONATION_PICKUP',
          title: `Collect ${category.toLowerCase().replaceAll('_', ' ')} from ${places[(i / 4) % places.length]}`,
          instructions: 'Confirm the pickup window with the collection desk before setting out.',
          priorityLevel: i === 0 ? 'HIGH' : 'MEDIUM',
        }, admin);
        if (i === 0) await volunteersTasks.acceptTask(task.taskId, { explicitConfirmation: true }, volunteer(0));
        continue;
      }
      await donationsRewards.recordHandover(donationId, { receivedAtCollectionPoint: true }, admin);
      if (i % 4 === 1 && i !== 1) continue;
      const rejected = i === 15;
      const partial = i % 4 === 2;
      await donationsRewards.verifyDonation(donationId, {
        decision: rejected ? 'REJECTED' : partial ? 'PARTIALLY_VERIFIED' : 'VERIFIED',
        verifiedItems: [{ category, receivedQuantity: rejected ? 0 : partial ? quantity - 2 : quantity, condition }],
        note: rejected ? 'Items did not meet collection criteria.' : 'Checked at the collection desk.',
      }, admin);
    }
  }
  const items = await store.rows();
  for (const [zone, areaId] of Object.keys(areas).entries()) {
    const activity = items.filter(item => item.areaId === areaId && item.SK === 'DETAILS' &&
      (item.PK.startsWith('INCIDENT#') || item.PK.startsWith('DONATION#')));
    for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
      const date = dayInIndia(todayStart - daysAgo * dayMs);
      const daily = activity.filter(item => typeof item.createdAt === 'string' && dayInIndia(Date.parse(item.createdAt)) === date);
      const uniqueVisitors = 230 + zone * 58 + (29 - daysAgo) * 9 + ((daysAgo * 37 + zone * 23) % 112) +
        ([0, 2, 6, 11, 17, 23].includes(daysAgo) ? 210 : 0);
      const sessions = Math.round(uniqueVisitors * (1.23 + (daysAgo % 4) * 0.08));
      traffic.push({
        date, areaId, uniqueVisitors, sessions, pageViews: Math.round(sessions * (2.7 + (zone % 3) * .3)),
        voiceStarts: Math.round(sessions * .12), shelterSearches: Math.round(sessions * .27),
        reportsSubmitted: daily.filter(item => item.PK.startsWith('INCIDENT#')).length,
        donationsSubmitted: daily.filter(item => item.PK.startsWith('DONATION#')).length,
      });
    }
  }
  return { generatedAt: now, synthetic: true, items, simulatedTraffic: {
    label: 'Simulated traffic · not measured analytics',
    timezone: 'Asia/Kolkata',
    rows: traffic,
  } };
}

const output = process.argv[2];
if (!output) throw Error('Pass the path for a new JSON seed file.');
mock.timers.enable({ apis: ['Date'], now: Date.now() });
let pack: Awaited<ReturnType<typeof generate>>;
try {
  pack = await generate();
} finally {
  mock.timers.reset();
}
await writeFile(output, `${JSON.stringify(pack, null, 2)}\n`, { flag: 'wx' });
console.log(`Exported ${pack.items.length} synthetic records.`);
