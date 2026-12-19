import type { AreaDefinition, BackendConfig } from '../lib/config.js';
import { resolveArea } from '../lib/config.js';
import { groupMapActivity, type VolunteerProfile } from '@sardisaathi/shared-contracts';
import type {
  ColdWaveAlert,
  IncidentSummaryCounts,
  IntelligenceAlertsResponse,
  IntelligenceOverviewResponse,
  IntelligenceResourceGapsResponse,
  IntelligenceRiskMapResponse,
  IntelligenceWeatherResponse,
  ProvenanceMetadata,
  ResourceGapItem,
  ShelterCapacitySummary,
  VolunteerReadinessSummary,
  WeatherConditionSnapshot,
} from '@sardisaathi/shared-contracts';
import type { StoredIncident } from '../domain/privacy.js';
import { evaluateColdWaveAlerts } from '../domain/weather-alerts.js';
import type { AuthContext } from '../lib/auth.js';
import { logWarn } from '../lib/logger.js';
import type { DataStore, StoreItem } from '../lib/store.js';
import type { AiSummaryService } from './ai-summary.service.js';
import { readShelterInventories, type StoredInventory, type StoredShelter } from './shelters.service.js';

export interface WeatherProvider {
  fetchWeather(area: AreaDefinition): Promise<WeatherConditionSnapshot>;
}

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    wind_speed_10m?: number;
    relative_humidity_2m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    apparent_temperature?: number[];
    wind_speed_10m?: number[];
    precipitation?: number[];
  };
}

export class OpenMeteoWeatherProvider implements WeatherProvider {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async fetchWeather(area: AreaDefinition): Promise<WeatherConditionSnapshot> {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(area.lat));
    url.searchParams.set('longitude', String(area.lng));
    url.searchParams.set(
      'current',
      'temperature_2m,apparent_temperature,wind_speed_10m,relative_humidity_2m',
    );
    url.searchParams.set(
      'hourly',
      'temperature_2m,apparent_temperature,wind_speed_10m,precipitation',
    );
    url.searchParams.set('forecast_days', '2');
    url.searchParams.set('timezone', 'UTC');

    const res = await this.fetchImpl(url.toString(), { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenMeteoResponse;
    const nowIso = new Date().toISOString();
    const observedAt = data.current?.time ? `${data.current.time}Z`.replace(/ZZ$/, 'Z') : nowIso;
    if (
      !data.current?.time ||
      !Number.isFinite(Date.parse(observedAt)) ||
      !Number.isFinite(data.current.temperature_2m) ||
      !Number.isFinite(data.current.apparent_temperature) ||
      !Number.isFinite(data.current.wind_speed_10m)
    )
      throw new Error('Missing weather observations');
    const tempC = data.current.temperature_2m!;
    const feelsLikeC = data.current?.apparent_temperature ?? tempC;
    const windKmh = data.current?.wind_speed_10m ?? 0;

    const times = data.hourly?.time ?? [];
    const temps = data.hourly?.temperature_2m ?? [];
    const apparents = data.hourly?.apparent_temperature ?? [];
    const winds = data.hourly?.wind_speed_10m ?? [];
    const precips = data.hourly?.precipitation ?? [];

    const forecastNext24h = times
      .map((t, idx) => ({
        timestamp: t.endsWith('Z') ? t : `${t}Z`,
        temperatureC: temps[idx] ?? tempC,
        feelsLikeC: apparents[idx] ?? feelsLikeC,
        windKmh: winds[idx] ?? windKmh,
        precipitationMm: precips[idx] ?? 0,
      }))
      .filter(
        (period, i) =>
          Date.parse(period.timestamp) > Date.parse(observedAt) &&
          Date.parse(period.timestamp) <= Date.parse(observedAt) + 86400000 &&
          [temps[i], apparents[i], winds[i], precips[i]].every(Number.isFinite),
      )
      .slice(0, 24);
    if (!forecastNext24h.length) throw new Error('Missing hourly forecast');

    const minExpected24hC =
      forecastNext24h.length > 0 ? Math.min(...forecastNext24h.map((f) => f.temperatureC)) : tempC;

    return {
      temperatureC: tempC,
      feelsLikeC,
      minExpected24hC,
      windKmh,
      humidityPercent: data.current?.relative_humidity_2m,
      conditionSummary:
        tempC <= 6
          ? 'Severe/high winter chill observed'
          : tempC <= 12
            ? 'Cold winter conditions'
            : 'Cool seasonal conditions',
      isStale: false,
      provenance: {
        sourceType: 'WEATHER_PROVIDER',
        sourceName: 'Open-Meteo Forecast API',
        observedAt,
        updatedAt: nowIso,
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'MEASURED',
      },
      forecastNext24h,
    };
  }
}

interface CachedWeatherItem extends StoreItem {
  areaId: string;
  fetchedAtEpoch: number;
  snapshot: WeatherConditionSnapshot;
}

export class IntelligenceService {
  constructor(
    private readonly store: DataStore,
    private readonly config: BackendConfig,
    private readonly weatherProvider: WeatherProvider = new OpenMeteoWeatherProvider(),
    private readonly aiSummary?: AiSummaryService,
  ) {}

  private readonly weatherRequests = new Map<string, Promise<IntelligenceWeatherResponse>>();

  async getWeather(areaId: string): Promise<IntelligenceWeatherResponse> {
    const pending = this.weatherRequests.get(areaId);
    if (pending) return pending;
    const request = this.loadWeather(areaId).finally(() => this.weatherRequests.delete(areaId));
    this.weatherRequests.set(areaId, request);
    return request;
  }

  private async loadWeather(areaId: string): Promise<IntelligenceWeatherResponse> {
    const area = resolveArea(areaId);
    const nowEpoch = Math.floor(Date.now() / 1000);
    const cached = await this.store.get<CachedWeatherItem>(`WEATHER#${area.areaId}`, 'LATEST');

    if (cached && nowEpoch - cached.fetchedAtEpoch < this.config.weatherCacheTtlSeconds) {
      return {
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        weather: cached.snapshot,
      };
    }

    try {
      const fresh = await this.weatherProvider.fetchWeather(area);
      await this.store.put({
        PK: `WEATHER#${area.areaId}`,
        SK: 'LATEST',
        areaId: area.areaId,
        fetchedAtEpoch: nowEpoch,
        ttlEpoch: nowEpoch + this.config.weatherCacheTtlSeconds * 4,
        snapshot: fresh,
      });
      return {
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        weather: fresh,
      };
    } catch (err) {
      logWarn('weather_provider_fetch_failed', {
        areaId: area.areaId,
        error: err instanceof Error ? err.message : String(err),
      });

      if (
        cached &&
        nowEpoch - cached.fetchedAtEpoch < Math.max(3600, 4 * this.config.weatherCacheTtlSeconds)
      ) {
        return {
          areaId: area.areaId,
          areaLabel: area.areaLabel,
          weather: {
            ...cached.snapshot,
            isStale: true,
            provenance: {
              ...cached.snapshot.provenance,
              statusOrConfidence: 'STALE_FALLBACK',
            },
          },
        };
      }

      const nowIso = new Date().toISOString();
      const fallback: IntelligenceWeatherResponse['weather'] = {
        temperatureC: null,
        feelsLikeC: null,
        minExpected24hC: null,
        windKmh: null,
        conditionSummary: 'Weather provider unavailable',
        isStale: true,
        provenance: {
          sourceType: 'SYSTEM_ESTIMATE',
          sourceName: 'SardiSaathi Fallback (Weather Provider Unavailable)',
          observedAt: nowIso,
          updatedAt: nowIso,
          areaId: area.areaId,
          areaLabel: area.areaLabel,
          granularity: 'REGIONAL_FALLBACK',
          statusOrConfidence: 'STALE_FALLBACK',
        },
        forecastNext24h: [],
      };
      return {
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        weather: fallback,
      };
    }
  }

  async getAlerts(areaId: string): Promise<IntelligenceAlertsResponse> {
    const area = resolveArea(areaId);
    const { weather } = await this.getWeather(area.areaId);
    const { alerts } = evaluateColdWaveAlerts(weather, this.config.coldWaveThresholds);
    return {
      areaId: area.areaId,
      areaLabel: area.areaLabel,
      updatedAt: new Date().toISOString(),
      alerts,
    };
  }

  async getResourceGaps(areaId: string): Promise<IntelligenceResourceGapsResponse> {
    const area = resolveArea(areaId);
    const { incidents, demands, inventories } = await this.loadAreaResources(area);
    const gaps = this.computeResourceGaps(area, incidents, demands, inventories);
    return {
      areaId: area.areaId,
      areaLabel: area.areaLabel,
      updatedAt: new Date().toISOString(),
      gaps,
    };
  }

  async getOverview(
    areaId: string,
    auth: AuthContext,
    options?: { includeSummary?: boolean },
  ): Promise<IntelligenceOverviewResponse> {
    const area = resolveArea(areaId);
    const nowIso = new Date().toISOString();
    const canViewVolunteerReadiness =
      auth.isAuthenticated && ['VOLUNTEER', 'ADMIN', 'NGO'].includes(auth.role);
    const [{ weather }, resources, volunteerReadiness] = await Promise.all([
      this.getWeather(area.areaId),
      this.loadAreaResources(area),
      canViewVolunteerReadiness ? this.aggregateVolunteers(area, nowIso) : undefined,
    ]);

    const { alerts } = evaluateColdWaveAlerts(weather, this.config.coldWaveThresholds);
    const { incidents, shelters, demands, inventories } = resources;
    const incidentSummary = this.aggregateIncidents(area, incidents, nowIso);
    const shelterSummary = this.aggregateShelters(area, shelters, inventories, nowIso);
    const resourceGaps = this.computeResourceGaps(area, incidents, demands, inventories);

    const baseOverview: Omit<IntelligenceOverviewResponse, 'aiSummary'> = {
      areaId: area.areaId,
      areaLabel: area.areaLabel,
      viewerRole: auth.role,
      updatedAt: nowIso,
      weather,
      alerts,
      advisoryNotice:
        'Cold-wave alerts reflect environmental thresholds and operational records. Weather conditions alone are not proof of confirmed individual emergencies.',
      incidentSummary,
      shelterSummary,
      resourceGaps,
      volunteerReadiness,
    };

    const aiSummary =
      !weather.isStale && options?.includeSummary && this.aiSummary
        ? await this.aiSummary.summarizeOverview(baseOverview, ['ADMIN', 'NGO'].includes(auth.role))
        : undefined;

    return {
      ...baseOverview,
      aiSummary,
    };
  }

  async getRiskMap(areaId: string, auth?: AuthContext): Promise<IntelligenceRiskMapResponse> {
    const area = resolveArea(areaId);
    const nowIso = new Date().toISOString();
    const volunteerView = auth?.isAuthenticated && auth.role === 'VOLUNTEER';
    const citizenView = !auth || auth.role === 'PUBLIC' || auth.role === 'CITIZEN';
    const [{ weather }, incidents, shelters, volunteers] = await Promise.all([
      this.getWeather(area.areaId),
      this.store.queryGsi<StoredIncident>('GSI1', `AREA#${area.areaId}#INCIDENTS`),
      this.store.queryGsi<StoredShelter>('GSI3', `AREA#${area.areaId}#SHELTER`),
      citizenView ? this.store.queryGsi<StoreItem & VolunteerProfile>('GSI3', `AREA#${area.areaId}#VOLUNTEER`) : undefined,
    ]);

    const { highestLevel } = evaluateColdWaveAlerts(weather, this.config.coldWaveThresholds);
    const verifiedShelters = shelters.filter(
      (s) => s.verified && ['OPEN', 'LIMITED'].includes(s.operatingStatus),
    );
    const availableShelterBeds = verifiedShelters.reduce((sum, s) => sum + s.availableBeds, 0);
    const activeIncidents = incidents.filter(
      (i) => !['RESOLVED', 'CANCELLED', 'DUPLICATE', 'UNABLE_TO_RESOLVE'].includes(i.status),
    );
    const verifiedActiveCount = activeIncidents.filter(
      (i) => i.sourceType === 'VERIFIED_REPORT',
    ).length;

    return {
      areaId: area.areaId,
      updatedAt: nowIso,
      privacyNote:
        'Activity markers show approximate neighbourhoods, not individual locations.',
      activeVolunteers: volunteers && groupMapActivity(volunteers.filter(v => v.available || v.activeTaskCount > 0)),
      helpNeeded: volunteerView ? groupMapActivity(activeIncidents
        .filter(i => i.sourceType === 'VERIFIED_REPORT' && i.status === 'ASSISTANCE_REQUIRED')
        .map(i => ({ lat: i.approximateLat, lng: i.approximateLng }))) : undefined,
      zones: [
        {
          areaId: area.areaId,
          areaLabel: area.areaLabel,
          centerLat: area.lat,
          centerLng: area.lng,
          radiusMeters: area.radiusMeters,
          alertLevel: highestLevel,
          activeIncidentCount: activeIncidents.length,
          verifiedIncidentCount: verifiedActiveCount,
          availableShelterBeds,
          provenance: {
            sourceType: 'OPERATIONAL_RECORD',
            sourceName: 'SardiSaathi Area Risk Aggregator',
            observedAt: nowIso,
            updatedAt: nowIso,
            areaId: area.areaId,
            areaLabel: area.areaLabel,
            granularity: 'CITY_ZONE',
            statusOrConfidence: 'OPERATIONAL',
          },
        },
      ],
      publicShelters: verifiedShelters.map((s) => ({
        shelterId: s.shelterId,
        name: s.name,
        areaId: s.areaId,
        lat: s.lat,
        lng: s.lng,
        operatingStatus: s.operatingStatus,
        availableBeds: s.availableBeds,
        provenance: {
          sourceType: 'OPERATIONAL_RECORD',
          sourceName: 'Verified Shelter Registry',
          observedAt: s.updatedAt,
          updatedAt: s.updatedAt,
          areaId: s.areaId,
          areaLabel: area.areaLabel,
          granularity: 'CITY_ZONE',
          statusOrConfidence: 'VERIFIED',
          isSyntheticDemo: s.isSyntheticDemo,
        },
      })),
    };
  }

  private aggregateIncidents(
    area: AreaDefinition,
    incidents: StoredIncident[],
    nowIso: string,
  ): IncidentSummaryCounts {
    const cutoff24h = Date.now() - 24 * 3600 * 1000;
    let totalActive = 0;
    let reportedUnverified = 0;
    let needsVerification = 0;
    let verifiedActive = 0;
    let criticalOrMedicalEscalated = 0;
    let resolvedLast24h = 0;

    for (const inc of incidents) {
      if (inc.status === 'RESOLVED') {
        if (Date.parse(inc.updatedAt) >= cutoff24h) resolvedLast24h += 1;
        continue;
      }
      if (['CANCELLED', 'DUPLICATE', 'UNABLE_TO_RESOLVE'].includes(inc.status)) continue;

      totalActive += 1;
      if (inc.sourceType === 'UNVERIFIED_REPORT') reportedUnverified += 1;
      if (inc.status === 'NEEDS_VERIFICATION') needsVerification += 1;
      if (inc.sourceType === 'VERIFIED_REPORT') verifiedActive += 1;
      if (inc.priorityLevel === 'CRITICAL' || inc.medicalEscalationRequired) {
        criticalOrMedicalEscalated += 1;
      }
    }

    return {
      totalActive,
      reportedUnverified,
      needsVerification,
      verifiedActive,
      criticalOrMedicalEscalated,
      resolvedLast24h,
      provenance: {
        sourceType:
          verifiedActive > 0 && reportedUnverified === 0 ? 'VERIFIED_REPORT' : 'OPERATIONAL_RECORD',
        sourceName: 'SardiSaathi Incident Store',
        observedAt: nowIso,
        updatedAt: nowIso,
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'OPERATIONAL',
      },
    };
  }

  private aggregateShelters(
    area: AreaDefinition,
    shelters: StoredShelter[],
    inventories: Map<string, StoredInventory[]>,
    nowIso: string,
  ): ShelterCapacitySummary {
    const verifiedOpen = shelters.filter(
      (s) => s.verified && ['OPEN', 'LIMITED'].includes(s.operatingStatus),
    );
    const staleCutoffMs = Date.now() - this.config.staleInventoryHours * 3600 * 1000;
    let staleInventoryShelters = 0;

    for (const s of verifiedOpen) {
      const inventory = inventories.get(s.shelterId) ?? [];
      if (
        !inventory.length ||
        inventory.some((item) => Date.parse(String(item.updatedAt)) < staleCutoffMs)
      ) {
        staleInventoryShelters += 1;
      }
    }

    return {
      verifiedOpenShelters: verifiedOpen.length,
      totalCapacityBeds: verifiedOpen.reduce((sum, s) => sum + s.capacityBeds, 0),
      occupiedBeds: verifiedOpen.reduce((sum, s) => sum + s.occupiedBeds, 0),
      availableBeds: verifiedOpen.reduce((sum, s) => sum + s.availableBeds, 0),
      staleInventoryShelters,
      provenance: {
        sourceType: 'OPERATIONAL_RECORD',
        sourceName: 'SardiSaathi Verified Shelters',
        observedAt: nowIso,
        updatedAt: nowIso,
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'VERIFIED',
      },
    };
  }

  private async loadAreaResources(area: AreaDefinition) {
    const [incidents, shelters, demands] = await Promise.all([
      this.store.queryGsi<StoredIncident>('GSI1', `AREA#${area.areaId}#INCIDENTS`),
      this.store.queryGsi<StoredShelter>('GSI3', `AREA#${area.areaId}#SHELTER`),
      this.store.queryGsi<
        StoreItem & {
          category: string;
          neededQuantity: number;
          fulfilledQuantity: number;
          unit: string;
        }
      >('GSI3', `AREA#${area.areaId}#DEMAND`),
    ]);

    const inventories = await readShelterInventories(this.store,
      shelters.filter(s => s.verified && s.operatingStatus !== 'CLOSED'));
    return { incidents, shelters, demands, inventories };
  }

  private computeResourceGaps(
    area: AreaDefinition,
    incidents: StoredIncident[],
    demands: Array<{ category: string; neededQuantity: number; fulfilledQuantity: number }>,
    inventories: Map<string, StoredInventory[]>,
  ): ResourceGapItem[] {
    const nowIso = new Date().toISOString();
    const needMap = new Map<string, number>();
    const activeIncidents = incidents.filter(
      (i) => !['RESOLVED', 'CANCELLED', 'DUPLICATE', 'UNABLE_TO_RESOLVE'].includes(i.status),
    );

    for (const inc of activeIncidents) {
      const count = inc.affectedCount || 1;
      if (inc.needTypes.includes('BLANKET')) {
        needMap.set('BLANKETS', (needMap.get('BLANKETS') ?? 0) + count);
      }
      if (inc.needTypes.includes('WARM_CLOTHING')) {
        needMap.set('WARM_CLOTHING', (needMap.get('WARM_CLOTHING') ?? 0) + count);
      }
      if (inc.needTypes.includes('FOOD')) {
        needMap.set('FOOD_PACKETS', (needMap.get('FOOD_PACKETS') ?? 0) + count);
      }
    }

    for (const d of demands) {
      const remaining = Math.max(0, (d.neededQuantity ?? 0) - (d.fulfilledQuantity ?? 0));
      if (remaining > 0) {
        const key = d.category.toUpperCase();
        needMap.set(key, Math.max(needMap.get(key) ?? 0, remaining));
      }
    }

    const stockMap = new Map<string, number>();
    for (const inv of inventories.values()) {
      for (const item of inv) {
        if (
          Date.parse(String(item.updatedAt)) <
          Date.now() - this.config.staleInventoryHours * 3600000
        )
          continue;
        const key = item.itemCategory.toUpperCase();
        stockMap.set(key, (stockMap.get(key) ?? 0) + item.quantity);
      }
    }

    const provenance: ProvenanceMetadata = {
      sourceType: 'SYSTEM_ESTIMATE',
      sourceName: 'Active Need & Verified Demand vs Shelter Stock Aggregator',
      observedAt: nowIso,
      updatedAt: nowIso,
      areaId: area.areaId,
      areaLabel: area.areaLabel,
      granularity: 'CITY_ZONE',
      statusOrConfidence: 'ESTIMATED',
    };

    const gaps: ResourceGapItem[] = [];
    for (const [category, estimatedNeed] of needMap.entries()) {
      const stock = stockMap.get(category) ?? 0;
      const shortage = Math.max(0, estimatedNeed - stock);
      if (shortage > 0) {
        gaps.push({
          areaId: area.areaId,
          itemCategory: category,
          unit: category === 'FOOD_PACKETS' ? 'packets' : 'pieces',
          estimatedActiveNeed: estimatedNeed,
          availableShelterStock: stock,
          shortageQuantity: shortage,
          severity:
            shortage >= 25
              ? 'CRITICAL'
              : shortage >= 10
                ? 'HIGH'
                : shortage >= 4
                  ? 'MODERATE'
                  : 'LOW',
          provenance,
        });
      }
    }

    return gaps;
  }

  private async aggregateVolunteers(
    area: AreaDefinition,
    nowIso: string,
  ): Promise<VolunteerReadinessSummary> {
    const [volunteers, tasks] = await Promise.all([
      this.store.queryGsi<StoreItem & { available: boolean; activeTaskCount: number }>(
        'GSI3',
        `AREA#${area.areaId}#VOLUNTEER`,
      ),
      this.store.queryGsi<StoreItem & { status: string }>('GSI3', `AREA#${area.areaId}#TASK`),
    ]);

    return {
      availableVolunteers: volunteers.filter((v) => v.available).length,
      activeVolunteersOnTask: volunteers.filter((v) => (v.activeTaskCount ?? 0) > 0).length,
      unassignedTasks: tasks.filter((t) => t.status === 'AVAILABLE').length,
      provenance: {
        sourceType: 'OPERATIONAL_RECORD',
        sourceName: 'SardiSaathi Volunteer & Task Registry',
        observedAt: nowIso,
        updatedAt: nowIso,
        areaId: area.areaId,
        areaLabel: area.areaLabel,
        granularity: 'CITY_ZONE',
        statusOrConfidence: 'OPERATIONAL',
      },
    };
  }
}
