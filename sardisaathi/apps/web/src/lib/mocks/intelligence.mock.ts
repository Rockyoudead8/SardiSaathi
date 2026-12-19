import {
  DEMO_AREA_ID,
  groupMapActivity,
  DEMO_AREA_LABEL,
  DEMO_INTELLIGENCE_OVERVIEW_FIXTURE,
  type IntelligenceAlertsResponse,
  type IntelligenceOverviewResponse,
  type IntelligenceResourceGapsResponse,
  type IntelligenceRiskMapResponse,
  type IntelligenceWeatherResponse,
  type UserRole,
} from '@sardisaathi/shared-contracts';

import { MOCK_INCIDENTS, MOCK_TASKS, MOCK_VOLUNTEERS, MOCK_SHELTERS } from './admin.mock';
import { AREA_OPTIONS } from '../auth/session';

export function getMockIntelligenceOverview(
  areaId: string,
  role: UserRole,
): IntelligenceOverviewResponse {
  const base = structuredClone(DEMO_INTELLIGENCE_OVERVIEW_FIXTURE);
  base.areaId = areaId;
  base.areaLabel = areaId === DEMO_AREA_ID ? DEMO_AREA_LABEL : `Zone ${areaId} (Mock Demo)`;
  base.areaLabel = AREA_OPTIONS.find((a) => a.areaId === areaId)?.label ?? base.areaLabel;
  const reports = MOCK_INCIDENTS.filter(
    (i) =>
      i.areaId === areaId &&
      !['RESOLVED', 'CANCELLED', 'DUPLICATE', 'UNABLE_TO_RESOLVE'].includes(i.status),
  );
  const beds = MOCK_SHELTERS.filter(
    (h) => h.areaId === areaId && h.verified && ['OPEN', 'LIMITED'].includes(h.operatingStatus),
  );
  const verifiedActive = reports.filter((i) => i.sourceType === 'VERIFIED_REPORT').length;
  Object.assign(base.incidentSummary, {
    totalActive: reports.length,
    verifiedActive,
    reportedUnverified: reports.length - verifiedActive,
    needsVerification: reports.filter((i) => i.status === 'NEEDS_VERIFICATION').length,
    criticalOrMedicalEscalated: reports.filter(
      (i) => i.priorityLevel === 'CRITICAL' || i.medicalEscalationRequired,
    ).length,
    resolvedLast24h: 0,
  });
  Object.assign(base.shelterSummary, {
    verifiedOpenShelters: beds.length,
    totalCapacityBeds: beds.reduce((n, h) => n + h.capacityBeds, 0),
    occupiedBeds: beds.reduce((n, h) => n + h.occupiedBeds, 0),
    availableBeds: beds.reduce((n, h) => n + h.availableBeds, 0),
  });
  base.resourceGaps = base.resourceGaps.filter((g) => g.areaId === areaId);
  for (const p of [
    base.incidentSummary.provenance,
    base.shelterSummary.provenance,
    ...base.alerts.map((a) => a.provenance),
  ])
    Object.assign(p, { areaId, areaLabel: base.areaLabel });
  base.viewerRole = role;
  base.weather.provenance.areaId = areaId;
  base.weather.provenance.areaLabel = base.areaLabel;

  if (role === 'VOLUNTEER' || role === 'ADMIN' || role === 'NGO') {
    base.volunteerReadiness = {
      availableVolunteers: MOCK_VOLUNTEERS.filter((v) => v.areaId === areaId && v.available).length,
      activeVolunteersOnTask: MOCK_VOLUNTEERS.filter(
        (v) => v.areaId === areaId && v.activeTaskCount,
      ).length,
      unassignedTasks: MOCK_TASKS.filter((t) => t.areaId === areaId && t.status === 'AVAILABLE')
        .length,
      provenance: {
        sourceType: 'OPERATIONAL_RECORD',
        sourceName: 'SardiSaathi Mock Volunteer Store',
        observedAt: base.updatedAt,
        updatedAt: base.updatedAt,
        areaId,
        areaLabel: base.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'OPERATIONAL',
        isSyntheticDemo: true,
      },
    };
  }

  return base;
}

export function getMockWeather(areaId: string): IntelligenceWeatherResponse {
  const overview = getMockIntelligenceOverview(areaId, 'PUBLIC');
  return {
    areaId: overview.areaId,
    areaLabel: overview.areaLabel,
    weather: overview.weather,
  };
}

export function getMockAlerts(areaId: string): IntelligenceAlertsResponse {
  const overview = getMockIntelligenceOverview(areaId, 'PUBLIC');
  return {
    areaId: overview.areaId,
    areaLabel: overview.areaLabel,
    updatedAt: overview.updatedAt,
    alerts: overview.alerts,
  };
}

export function getMockRiskMap(areaId: string, role: UserRole = 'PUBLIC'): IntelligenceRiskMapResponse {
  const info = getMockIntelligenceOverview(areaId, 'PUBLIC');
  const now = info.updatedAt;
  const centers: Record<string, number[]> = {
    'delhi-central-demo': [28.6328, 77.2197],
    'delhi-east-demo': [28.6289, 77.2912],
    'noida-sector18-demo': [28.5708, 77.3261],
  };
  const [centerLat, centerLng] = centers[areaId] ?? [28.6863, 77.2217];
  return {
    areaId,
    updatedAt: now,
    privacyNote:
      'Demo activity markers show approximate neighbourhoods, not individual locations.',
    activeVolunteers: ['PUBLIC', 'CITIZEN'].includes(role) ? groupMapActivity(MOCK_VOLUNTEERS
      .filter(v => v.areaId === areaId && (v.available || v.activeTaskCount > 0))) : undefined,
    helpNeeded: role === 'VOLUNTEER' ? groupMapActivity(MOCK_INCIDENTS
      .filter(i => i.areaId === areaId && i.sourceType === 'VERIFIED_REPORT' && i.status === 'ASSISTANCE_REQUIRED')
      .map(i => ({ lat: i.approximateLat, lng: i.approximateLng }))) : undefined,
    zones: [
      {
        areaId,
        areaLabel: areaId === DEMO_AREA_ID ? DEMO_AREA_LABEL : `Zone ${areaId} (Demo)`,
        centerLat,
        centerLng,
        radiusMeters: 4500,
        alertLevel: 'HIGH',
        activeIncidentCount: info.incidentSummary.totalActive,
        verifiedIncidentCount: info.incidentSummary.verifiedActive,
        availableShelterBeds: info.shelterSummary.availableBeds,
        provenance: {
          sourceType: 'OPERATIONAL_RECORD',
          sourceName: 'Mock Risk Aggregator',
          observedAt: now,
          updatedAt: now,
          areaId,
          areaLabel: DEMO_AREA_LABEL,
          granularity: 'CITY_ZONE',
          statusOrConfidence: 'OPERATIONAL',
          isSyntheticDemo: true,
        },
      },
    ],
    publicShelters: MOCK_SHELTERS.filter(
      (h) => h.areaId === areaId && h.verified && h.operatingStatus !== 'CLOSED',
    ).map((s) => ({
      shelterId: s.shelterId,
      name: s.name,
      areaId: s.areaId,
      lat: s.lat,
      lng: s.lng,
      operatingStatus: s.operatingStatus,
      availableBeds: s.availableBeds,
      provenance: {
        sourceType: 'OPERATIONAL_RECORD',
        sourceName: 'Mock Shelter Registry',
        observedAt: s.updatedAt,
        updatedAt: s.updatedAt,
        areaId: s.areaId,
        areaLabel: DEMO_AREA_LABEL,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'VERIFIED',
        isSyntheticDemo: true,
      },
    })),
  };
}

export function getMockResourceGaps(areaId: string): IntelligenceResourceGapsResponse {
  const overview = getMockIntelligenceOverview(areaId, 'PUBLIC');
  return {
    areaId: overview.areaId,
    areaLabel: overview.areaLabel,
    updatedAt: overview.updatedAt,
    gaps: overview.resourceGaps,
  };
}
