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
    incidentId: 'inc-demo-102',
    assignedTaskId: 'tsk-demo-301',
    areaId: DEMO_AREA_ID,
    approximateLocation: 'Demo community hall (Example)',
    needTypes: ['BLANKET'],
    affectedCount: 1,
    vulnerabilitySignals: { outdoorsExposed: true },
    description: 'Sample request for two blankets to demonstrate the handoff workflow.',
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

export const MOCK_DONATIONS: DonationOperationalView[] = [];

export const MOCK_VOLUNTEERS: VolunteerProfile[] = [
  {
    volunteerId: 'vol-demo-1',
    displayName: 'Aarav (Demo Volunteer)',
    areaId: DEMO_AREA_ID,
    available: true,
    skills: ['first-aid', 'hindi', 'outreach'],
    resources: ['scooter', '4-blankets'],
    radiusKm: 6,
    activeTaskCount: 0,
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
    title: 'Example handoff — deliver two blankets',
    instructions:
      'Use this sample task to try the handoff and photo review flow.',
    needTypes: ['BLANKET'],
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
];
