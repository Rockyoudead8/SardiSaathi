import { loadConfig, type BackendConfig } from '../lib/config.js';
import { DynamoDataStore } from '../lib/dynamo-store.js';
import { S3EvidenceStorage, type EvidenceStorage } from '../lib/s3.js';
import type { DataStore } from '../lib/store.js';
import { AiSummaryService } from '../services/ai-summary.service.js';
import { DonationsRewardsService } from '../services/donations-rewards.service.js';
import { IncidentsService } from '../services/incidents.service.js';
import { IntelligenceService, type WeatherProvider } from '../services/intelligence.service.js';
import { SnsAlertNotifier, type AlertNotifier } from '../services/notifications.service.js';
import { SheltersService } from '../services/shelters.service.js';
import { VoiceService } from '../services/voice.service.js';
import { VolunteersTasksService } from '../services/volunteers-tasks.service.js';

export interface BackendRuntime {
  config: BackendConfig;
  store: DataStore;
  evidenceStorage: EvidenceStorage;
  notifier: AlertNotifier;
  aiSummary: AiSummaryService;
  incidents: IncidentsService;
  shelters: SheltersService;
  volunteersTasks: VolunteersTasksService;
  donationsRewards: DonationsRewardsService;
  intelligence: IntelligenceService;
  voice: VoiceService;
}

export interface RuntimeOverrides {
  config?: BackendConfig;
  store?: DataStore;
  evidenceStorage?: EvidenceStorage;
  weatherProvider?: WeatherProvider;
  notifier?: AlertNotifier;
  useAwsTranscribe?: boolean;
}

export function createRuntime(overrides?: RuntimeOverrides): BackendRuntime {
  const config = overrides?.config ?? loadConfig();
  const store = overrides?.store ?? new DynamoDataStore(config.tableName, config.awsRegion);
  const evidenceStorage =
    overrides?.evidenceStorage ??
    new S3EvidenceStorage(
      config.evidenceBucketName,
      config.awsRegion,
      config.presignedUrlTtlSeconds,
    );
  const notifier = overrides?.notifier ?? new SnsAlertNotifier(config);
  const aiSummary = new AiSummaryService(config);

  return {
    config,
    store,
    evidenceStorage,
    notifier,
    aiSummary,
    incidents: new IncidentsService(store, config, evidenceStorage, notifier),
    shelters: new SheltersService(store, config),
    volunteersTasks: new VolunteersTasksService(store, evidenceStorage),
    donationsRewards: new DonationsRewardsService(store, config, evidenceStorage),
    intelligence: new IntelligenceService(store, config, overrides?.weatherProvider, aiSummary),
    voice: new VoiceService(
      evidenceStorage,
      config,
      overrides?.useAwsTranscribe ?? Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME),
    ),
  };
}

let defaultRuntime: BackendRuntime | undefined;

export function getDefaultRuntime(): BackendRuntime {
  if (!defaultRuntime) {
    defaultRuntime = createRuntime();
  }
  return defaultRuntime;
}
