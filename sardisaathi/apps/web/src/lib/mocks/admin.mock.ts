import {
  DEMO_AREA_ID,
  DEMO_SHELTERS_FIXTURE,
  type DonationOperationalView,
  type OperationalIncidentView,
  type ShelterOperationalView,
  type TaskRecord,
  type VolunteerProfile,
} from '@sardisaathi/shared-contracts';

const NOW = '2026-12-17T20:30:00.000Z';

export const MOCK_INCIDENTS: OperationalIncidentView[] = [
  {
    incidentId: 'inc-demo-101',
    areaId: DEMO_AREA_ID,
    approximateLocation: 'Outside Kashmere Gate Metro Gate 3',
    exactLandmarkOpsOnly: 'Near North Exit tea kiosk (Synthetic Demo)',
    approximateLat: 28.6672,
    approximateLng: 77.2289,
    needTypes: ['BLANKET', 'SHELTER'],
    affectedCount: 1,
    vulnerabilitySignals: { elderly: true, outdoorsExposed: true, noWarmClothing: true },
    description:
      'Elderly person sitting outdoors without a blanket in severe chill (Hindi voice report demo).',
    status: 'NEEDS_VERIFICATION',
    priorityLevel: 'CRITICAL',
    priorityScore: 85,
    priorityReasons: [
      'Person exposed outdoors (+30)',
      'Lacks blanket or warm clothing (+20)',
      'Elderly individual reported (+20)',
    ],
    medicalEscalationRequired: false,
    possibleDuplicateIds: [],
    sourceType: 'UNVERIFIED_REPORT',
    transcriptText:
      'Kashmere Gate metro gate 3 ke bahar ek bujurg bina kambal ke thand mein baithe hain.',
    createdAt: '2026-12-17T19:45:00.000Z',
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
  {
    incidentId: 'inc-demo-102',
    assignedTaskId: 'tsk-demo-301',
    areaId: DEMO_AREA_ID,
    approximateLocation: 'ISBT Ring Road Underpass',
    needTypes: ['WARM_CLOTHING', 'FOOD'],
    affectedCount: 3,
    vulnerabilitySignals: { outdoorsExposed: true },
    description: 'Three daily-wage workers needing warm jackets and hot food packets.',
    status: 'ASSISTANCE_REQUIRED',
    priorityLevel: 'HIGH',
    priorityScore: 55,
    priorityReasons: ['Person exposed outdoors (+30)', 'Multiple individuals affected (+10)'],
    medicalEscalationRequired: false,
    possibleDuplicateIds: [],
    sourceType: 'VERIFIED_REPORT',
    verifiedBy: 'admin-demo-1',
    verifiedAt: '2026-12-17T20:05:00.000Z',
    createdAt: '2026-12-17T19:15:00.000Z',
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
];

export const MOCK_SHELTERS: ShelterOperationalView[] = DEMO_SHELTERS_FIXTURE.map((s) => ({
  ...s,
  inventory: [
    {
      itemCategory: 'BLANKETS',
      quantity: s.shelterId.includes('kashmere') ? 14 : 9,
      unit: 'pieces',
      updatedAt: NOW,
      isStale: false,
    },
    { itemCategory: 'FOOD_PACKETS', quantity: 22, unit: 'packets', updatedAt: NOW, isStale: false },
  ],
}));

export const MOCK_DONATIONS: DonationOperationalView[] = [
  {
    donationId: 'don-demo-201',
    areaId: DEMO_AREA_ID,
    collectionZone: 'Kashmere Gate Collection Hub',
    handoverMethod: 'DROP_OFF',
    items: [{ category: 'BLANKETS', quantity: 4, unit: 'pieces', condition: 'NEW' }],
    status: 'PENDING_VERIFICATION',
    donorId: 'citizen-demo-1',
    donorDisplayName: 'Meera (Demo Donor)',
    matchedDemandId: 'demand-blankets-delhi-north',
    createdAt: '2026-12-17T18:50:00.000Z',
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
  {
    donationId: 'don-demo-202',
    areaId: DEMO_AREA_ID,
    collectionZone: 'Rohini Sector 7 Hub',
    handoverMethod: 'PICKUP',
    items: [{ category: 'JACKETS', quantity: 3, unit: 'pieces', condition: 'GENTLY_USED' }],
    status: 'REWARDED',
    verifiedQuantityTotal: 3,
    pointsCredited: 135,
    rewardTransactionId: 'rtx-demo-001',
    donorId: 'citizen-demo-1',
    donorDisplayName: 'Meera (Demo Donor)',
    verifiedBy: 'admin-demo-1',
    verifiedAt: '2026-12-17T19:30:00.000Z',
    createdAt: '2026-12-17T17:10:00.000Z',
    updatedAt: '2026-12-17T19:30:00.000Z',
    isSyntheticDemo: true,
  },
];

export const MOCK_VOLUNTEERS: VolunteerProfile[] = [
  {
    volunteerId: 'vol-demo-1',
    displayName: 'Aarav (Demo Volunteer)',
    areaId: DEMO_AREA_ID,
    available: true,
    skills: ['first-aid', 'hindi', 'outreach'],
    resources: ['scooter', '4-blankets'],
    radiusKm: 6,
    activeTaskCount: 1,
    lat: 28.671,
    lng: 77.224,
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
  {
    volunteerId: 'vol-demo-2',
    displayName: 'Neha (Demo Volunteer)',
    areaId: DEMO_AREA_ID,
    available: true,
    skills: ['logistics', 'hindi', 'english'],
    resources: ['hatchback', 'shelter-transport'],
    radiusKm: 10,
    activeTaskCount: 0,
    lat: 28.698,
    lng: 77.145,
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
];

export const MOCK_TASKS: TaskRecord[] = [
  {
    taskId: 'tsk-demo-301',
    taskType: 'ASSISTANCE',
    incidentId: 'inc-demo-102',
    areaId: DEMO_AREA_ID,
    title: 'Deliver warm clothing & food packets near ISBT Underpass',
    instructions:
      'Verify safety, distribute 3 food packets & warm layers, upload completion photo.',
    needTypes: ['WARM_CLOTHING', 'FOOD'],
    priorityLevel: 'HIGH',
    status: 'AVAILABLE',
    progressNotes: [
      {
        timestamp: NOW,
        actorId: 'admin-demo-1',
        note: 'Task opened for volunteers',
        status: 'AVAILABLE',
      },
    ],
    createdAt: '2026-12-17T20:10:00.000Z',
    updatedAt: NOW,
    isSyntheticDemo: true,
  },
  {
    taskId: 'tsk-demo-302', taskType: 'SHELTER_TRANSFER', areaId: DEMO_AREA_ID,
    title: 'Escort a family to the shelter desk', instructions: 'Meet the relief coordinator at reception.',
    needTypes: ['SHELTER'], priorityLevel: 'MEDIUM', status: 'ACCEPTED', assignedVolunteerId: 'vol-demo-1',
    acceptedAt: NOW, progressNotes: [{ timestamp: NOW, actorId: 'vol-demo-1', note: 'Shift accepted', status: 'ACCEPTED' }],
    createdAt: NOW, updatedAt: NOW, isSyntheticDemo: true,
  },
  {
    taskId: 'tsk-demo-303', taskType: 'DONATION_DELIVERY', areaId: DEMO_AREA_ID,
    title: 'Deliver bedding to the night shelter', instructions: 'Collect bedding at the supply desk.',
    needTypes: ['BLANKET'], priorityLevel: 'MEDIUM', status: 'AVAILABLE',
    progressNotes: [], createdAt: NOW, updatedAt: NOW, isSyntheticDemo: true,
  },
];
