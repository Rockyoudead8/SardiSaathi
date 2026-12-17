import type { ApprovedDonationCategory } from '@sardisaathi/shared-contracts';

export interface AreaDefinition {
  areaId: string;
  areaLabel: string;
  lat: number;
  lng: number;
  radiusMeters: number;
}

export const KNOWN_AREAS: Record<string, AreaDefinition> = {
  'delhi-north-demo': {
    areaId: 'delhi-north-demo',
    areaLabel: 'North Delhi (Demo Zone)',
    lat: 28.6863,
    lng: 77.2217,
    radiusMeters: 4500,
  },
  'delhi-central-demo': {
    areaId: 'delhi-central-demo',
    areaLabel: 'Central Delhi (Demo Zone)',
    lat: 28.6328,
    lng: 77.2197,
    radiusMeters: 4000,
  },
  'delhi-east-demo': {
    areaId: 'delhi-east-demo',
    areaLabel: 'East Delhi (Demo Zone)',
    lat: 28.6289,
    lng: 77.2912,
    radiusMeters: 4500,
  },
  'noida-sector18-demo': {
    areaId: 'noida-sector18-demo',
    areaLabel: 'Noida Sector 18 (Demo Zone)',
    lat: 28.5708,
    lng: 77.3261,
    radiusMeters: 4000,
  },
};

export function resolveArea(areaId: string): AreaDefinition {
  return (
    Object.hasOwn(KNOWN_AREAS,areaId) ? KNOWN_AREAS[areaId]! : {
      areaId,
      areaLabel: `Area ${areaId} (Regional Fallback)`,
      lat: 28.6139,
      lng: 77.209,
      radiusMeters: 10000,
    }
  );
}

export interface BackendConfig {
  stage: string;
  awsRegion: string;
  tableName: string;
  evidenceBucketName: string;
  presignedUrlTtlSeconds: number;
  authMode: 'cognito' | 'local-dev';
  trackingTokenSecret: string;
  weatherProvider: 'open-meteo' | 'openweathermap';
  weatherApiKey?: string;
  weatherCacheTtlSeconds: number;
  coldWaveThresholds: {
    moderateMaxC: number;
    highMaxC: number;
    severeMaxC: number;
    windChillAdvisoryMaxC: number;
  };
  staleInventoryHours: number;
  prototypePointsPerUnit: Record<ApprovedDonationCategory, number>;
  bedrockModelId?: string;
  alertsSnsTopicArn?: string;
}

function parseNumber(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadConfig(): BackendConfig {
  return {
    stage: process.env.STAGE ?? 'dev',
    awsRegion: process.env.AWS_REGION ?? 'ap-south-1',
    tableName: process.env.DYNAMODB_TABLE_NAME ?? 'SardiSaathi-dev',
    evidenceBucketName: process.env.EVIDENCE_BUCKET_NAME ?? 'sardisaathi-evidence-dev',
    presignedUrlTtlSeconds: parseNumber(process.env.PRESIGNED_URL_TTL_SECONDS, 300),
    authMode: process.env.AUTH_MODE === 'local-dev' && !process.env.AWS_LAMBDA_FUNCTION_NAME && process.env.STAGE !== 'prod' ? 'local-dev' : 'cognito',
    trackingTokenSecret: process.env.TRACKING_TOKEN_SECRET ?? 'dev-only-tracking-secret-do-not-use-in-prod',
    weatherProvider: process.env.WEATHER_PROVIDER === 'openweathermap' ? 'openweathermap' : 'open-meteo',
    weatherApiKey: process.env.WEATHER_API_KEY,
    weatherCacheTtlSeconds: parseNumber(process.env.WEATHER_CACHE_TTL_SECONDS, 900),
    coldWaveThresholds: {
      moderateMaxC: parseNumber(process.env.COLD_WAVE_MODERATE_MAX_C, 10),
      highMaxC: parseNumber(process.env.COLD_WAVE_HIGH_MAX_C, 6),
      severeMaxC: parseNumber(process.env.COLD_WAVE_SEVERE_MAX_C, 4),
      windChillAdvisoryMaxC: parseNumber(process.env.WIND_CHILL_ADVISORY_MAX_C, 5),
    },
    staleInventoryHours: parseNumber(process.env.STALE_INVENTORY_HOURS, 12),
    bedrockModelId: process.env.BEDROCK_MODEL_ID || undefined,
    alertsSnsTopicArn: process.env.ALERTS_SNS_TOPIC_ARN || undefined,
    /**
     * Configurable prototype SardiPoints values per verified unit.
     * Points are NOT cash and have no real monetary redemption value.
     */
    prototypePointsPerUnit: {
      BLANKETS: 50,
      JACKETS: 45,
      SWEATERS: 35,
      WARM_CLOTHING: 25,
      THERMAL_WEAR: 30,
      FOOD_PACKETS: 15,
    },
  };
}
