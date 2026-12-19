import type { AlertLevel, SourceType, UserRole } from './enums.js';

export interface ProvenanceMetadata {
  sourceType: SourceType;
  sourceName: string;
  observedAt: string;
  updatedAt: string;
  areaId: string;
  areaLabel: string;
  granularity: 'CITY_ZONE' | 'DISTRICT' | 'REGIONAL_FALLBACK';
  statusOrConfidence: 'MEASURED' | 'VERIFIED' | 'UNVERIFIED' | 'OPERATIONAL' | 'ESTIMATED' | 'STALE_FALLBACK';
  isSyntheticDemo?: boolean;
}

export interface WeatherForecastPeriod {
  timestamp: string;
  temperatureC: number;
  feelsLikeC: number;
  windKmh: number;
  precipitationMm: number;
}

export interface WeatherConditionSnapshot {
  temperatureC: number;
  feelsLikeC: number;
  minExpected24hC: number;
  windKmh: number;
  humidityPercent?: number;
  conditionSummary: string;
  isStale: boolean;
  provenance: ProvenanceMetadata;
  forecastNext24h: WeatherForecastPeriod[];
}

export type AreaWeather = WeatherConditionSnapshot | {
  temperatureC: null;
  feelsLikeC: null;
  minExpected24hC: null;
  windKmh: null;
  humidityPercent?: undefined;
  isStale: true;
  conditionSummary: string;
  provenance: ProvenanceMetadata;
  forecastNext24h: [];
};

export interface ColdWaveAlert {
  alertId: string;
  level: AlertLevel;
  title: string;
  summary: string;
  basis: 'DETERMINISTIC_THRESHOLD';
  ruleId: string;
  thresholdCelsius: number;
  observedValueCelsius: number;
  provenance: ProvenanceMetadata;
}

export interface IncidentSummaryCounts {
  totalActive: number;
  reportedUnverified: number;
  needsVerification: number;
  verifiedActive: number;
  criticalOrMedicalEscalated: number;
  resolvedLast24h: number;
  provenance: ProvenanceMetadata;
}

export interface ShelterCapacitySummary {
  verifiedOpenShelters: number;
  totalCapacityBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  staleInventoryShelters: number;
  provenance: ProvenanceMetadata;
}

export interface ResourceGapItem {
  areaId: string;
  itemCategory: string;
  unit: string;
  estimatedActiveNeed: number;
  availableShelterStock: number;
  shortageQuantity: number;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  provenance: ProvenanceMetadata;
}

export interface VolunteerReadinessSummary {
  availableVolunteers: number;
  activeVolunteersOnTask: number;
  unassignedTasks: number;
  provenance: ProvenanceMetadata;
}

export interface GroundedSituationSummary {
  text: string;
  provider: 'AMAZON_BEDROCK' | 'DETERMINISTIC_TEMPLATE';
  modelId?: string;
  groundedOnTimestamp: string;
  disclaimer: string;
}

export interface IntelligenceOverviewResponse {
  areaId: string;
  areaLabel: string;
  viewerRole: UserRole;
  updatedAt: string;
  weather: AreaWeather;
  alerts: ColdWaveAlert[];
  advisoryNotice: string;
  incidentSummary: IncidentSummaryCounts;
  shelterSummary: ShelterCapacitySummary;
  resourceGaps: ResourceGapItem[];
  volunteerReadiness?: VolunteerReadinessSummary;
  aiSummary?: GroundedSituationSummary;
}

export interface IntelligenceWeatherResponse {
  areaId: string;
  areaLabel: string;
  weather: AreaWeather;
}

export interface IntelligenceAlertsResponse {
  areaId: string;
  areaLabel: string;
  updatedAt: string;
  alerts: ColdWaveAlert[];
}

export interface RiskMapZoneSummary {
  areaId: string;
  areaLabel: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  alertLevel: AlertLevel;
  activeIncidentCount: number;
  verifiedIncidentCount: number;
  availableShelterBeds: number;
  provenance: ProvenanceMetadata;
}

export interface MapPublicShelterPin {
  shelterId: string;
  name: string;
  areaId: string;
  lat: number;
  lng: number;
  operatingStatus: string;
  availableBeds: number;
  provenance: ProvenanceMetadata;
}

export interface IntelligenceRiskMapResponse {
  areaId: string;
  updatedAt: string;
  privacyNote: string;
  zones: RiskMapZoneSummary[];
  publicShelters: MapPublicShelterPin[];
  activeVolunteers?: MapActivity;
  helpNeeded?: MapActivity;
}

export interface MapActivity {
  cells: Array<{ lat: number; lng: number; count: number }>;
  withoutLocation: number;
}

/** Group records into roughly kilometre-wide neighbourhoods; never return individual coordinates. */
export function groupMapActivity(locations: Array<{ lat?: number; lng?: number }>): MapActivity {
  const cells = new Map<string, MapActivity['cells'][number]>();
  let withoutLocation = 0;
  for (const { lat, lng } of locations) {
    if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      withoutLocation++;
      continue;
    }
    const centerLat = Number(lat.toFixed(2));
    const centerLng = Number(lng.toFixed(2));
    const key = `${centerLat},${centerLng}`;
    const cell = cells.get(key);
    if (cell) cell.count++;
    else cells.set(key, { lat: centerLat, lng: centerLng, count: 1 });
  }
  return { cells: [...cells.values()], withoutLocation };
}

export interface IntelligenceResourceGapsResponse {
  areaId: string;
  areaLabel: string;
  updatedAt: string;
  gaps: ResourceGapItem[];
}
