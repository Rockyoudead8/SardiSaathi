import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type {
  GroundedSituationSummary,
  IntelligenceOverviewResponse,
} from '@sardisaathi/shared-contracts';
import type { BackendConfig } from '../lib/config.js';
import { logWarn } from '../lib/logger.js';

const SUMMARY_DISCLAIMER =
  'Grounded summary generated strictly from current Cold Wave Intelligence records. Weather risk does not prove an individual emergency; verify operational records before dispatch.';

export class AiSummaryService {
  private readonly bedrock?: BedrockRuntimeClient;

  constructor(private readonly config: BackendConfig) {
    if (config.bedrockModelId) {
      this.bedrock = new BedrockRuntimeClient({ region: config.awsRegion });
    }
  }

  async summarizeOverview(
    overview: Omit<IntelligenceOverviewResponse, 'aiSummary'>,
    allowModel = false,
  ): Promise<GroundedSituationSummary> {
    const topAlert = overview.alerts[0];
    const topGap = overview.resourceGaps[0];

    const deterministicText = [
      `${overview.areaLabel}: ${overview.weather.temperatureC?.toFixed(1)} °C (feels like ${overview.weather.feelsLikeC?.toFixed(1)} °C).`,
      topAlert
        ? `Alert level: ${topAlert.level} (${topAlert.title}).`
        : 'No active threshold alerts.',
      `Active incidents: ${overview.incidentSummary.totalActive} (${overview.incidentSummary.verifiedActive} verified, ${overview.incidentSummary.reportedUnverified} unverified/review).`,
      `Verified shelter availability: ${overview.shelterSummary.availableBeds} of ${overview.shelterSummary.totalCapacityBeds} beds across ${overview.shelterSummary.verifiedOpenShelters} open shelters.`,
      topGap
        ? `Primary resource gap: ${topGap.itemCategory} short by ${topGap.shortageQuantity} ${topGap.unit}.`
        : 'No major resource shortages currently flagged.',
    ].join(' ');

    if (!allowModel || !this.bedrock || !this.config.bedrockModelId) {
      return {
        text: deterministicText,
        provider: 'DETERMINISTIC_TEMPLATE',
        groundedOnTimestamp: overview.updatedAt,
        disclaimer: SUMMARY_DISCLAIMER,
      };
    }

    try {
      const groundedFacts = JSON.stringify({
        areaLabel: overview.areaLabel,
        updatedAt: overview.updatedAt,
        temperatureC: overview.weather.temperatureC,
        feelsLikeC: overview.weather.feelsLikeC,
        isWeatherStale: overview.weather.isStale,
        alerts: overview.alerts.map((a) => ({ level: a.level, title: a.title })),
        incidentSummary: {
          totalActive: overview.incidentSummary.totalActive,
          verifiedActive: overview.incidentSummary.verifiedActive,
          unverifiedOrReview: overview.incidentSummary.reportedUnverified,
          criticalOrMedical: overview.incidentSummary.criticalOrMedicalEscalated,
        },
        shelterSummary: {
          verifiedOpenShelters: overview.shelterSummary.verifiedOpenShelters,
          availableBeds: overview.shelterSummary.availableBeds,
          totalCapacityBeds: overview.shelterSummary.totalCapacityBeds,
        },
        resourceGaps: overview.resourceGaps.map((g) => ({
          category: g.itemCategory,
          shortage: g.shortageQuantity,
          unit: g.unit,
        })),
      });

      const response = await this.bedrock.send(
        new ConverseCommand({
          modelId: this.config.bedrockModelId,
          system: [
            {
              text: 'You summarise grounded Cold Wave Intelligence JSON in 2-3 concise factual sentences for responders. Never invent numbers, alerts, partnerships, or medical diagnoses. Distinguish verified vs unverified incidents.',
            },
          ],
          messages: [
            {
              role: 'user',
              content: [{ text: `Summarise these grounded facts:\n${groundedFacts}` }],
            },
          ],
          inferenceConfig: { maxTokens: 180, temperature: 0.1 },
        }),
      );

      const textBlock = response.output?.message?.content?.find((c) => 'text' in c);
      const modelText = textBlock && 'text' in textBlock ? textBlock.text?.trim() : undefined;
      if (modelText) {
        return {
          text: modelText,
          provider: 'AMAZON_BEDROCK',
          modelId: this.config.bedrockModelId,
          groundedOnTimestamp: overview.updatedAt,
          disclaimer: SUMMARY_DISCLAIMER,
        };
      }
    } catch (err) {
      logWarn('bedrock_summary_fallback', {
        modelId: this.config.bedrockModelId,
        error: err instanceof Error ? err.message : String(err),
      });
    }

    return {
      text: deterministicText,
      provider: 'DETERMINISTIC_TEMPLATE',
      groundedOnTimestamp: overview.updatedAt,
      disclaimer: SUMMARY_DISCLAIMER,
    };
  }
}
