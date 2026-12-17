import { KNOWN_AREAS } from '../lib/config.js';
import { logError, logInfo } from '../lib/logger.js';
import { getDefaultRuntime } from './runtime.js';

/**
 * EventBridge scheduled handler (runs every 15 minutes in AWS).
 * Refreshes weather cache for configured zones, checks severe cold-wave thresholds,
 * and sends operational SNS notifications when thresholds trigger.
 */
export const handler = async (): Promise<{
  checkedAreas: number;
  severeAlerts: number;
}> => {
  const runtime = getDefaultRuntime();
  let checkedAreas = 0;
  let severeAlerts = 0;

  for (const areaId of Object.keys(KNOWN_AREAS)) {
    try {
      const overview = await runtime.intelligence.getOverview(areaId, {
        role: 'ADMIN',
        groups: ['Admin'],
        isAuthenticated: true,
        userId: 'system-eventbridge',
        source: 'COGNITO_JWT',
      });
      checkedAreas += 1;

      const severe = overview.alerts.filter((a) => a.level === 'SEVERE');
      if (severe.length > 0) {
        severeAlerts += severe.length;
        await runtime.notifier.notifyOperationalAlert({
          areaId,
          severity: 'SEVERE',
          subject: `[SardiSaathi] SEVERE Cold Wave Alert in ${overview.areaLabel}`,
          message: [
            `Area: ${overview.areaLabel}`,
            `Measured temp: ${overview.weather.temperatureC} C (feels like ${overview.weather.feelsLikeC} C)`,
            `Active incidents: ${overview.incidentSummary.totalActive}`,
            `Available shelter beds: ${overview.shelterSummary.availableBeds}`,
          ].join('\n'),
        });
      }
    } catch (err) {
      logError('scheduled_intelligence_area_failed', err, { areaId });
    }
  }

  logInfo('scheduled_intelligence_run_completed', { checkedAreas, severeAlerts });
  return { checkedAreas, severeAlerts };
};
