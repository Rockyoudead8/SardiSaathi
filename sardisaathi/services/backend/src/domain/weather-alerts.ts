import type {
  AlertLevel,
  ColdWaveAlert,
  AreaWeather,
} from '@sardisaathi/shared-contracts';
import type { BackendConfig } from '../lib/config.js';

/**
 * Generates deterministic, source-attributed cold-wave alerts from weather snapshots.
 * Never invents alerts or treats weather risk as proof of an active medical emergency.
 */
export function evaluateColdWaveAlerts(
  weather: AreaWeather,
  thresholds: BackendConfig['coldWaveThresholds'],
): { alerts: ColdWaveAlert[]; highestLevel: AlertLevel } {
  const alerts: ColdWaveAlert[] = [];
  if (weather.isStale) return { alerts, highestLevel: 'INFO' };
  const baseProv = weather.provenance;

  if (weather.temperatureC <= thresholds.severeMaxC) {
    alerts.push({
      alertId: `alert-${baseProv.areaId}-severe`,
      level: 'SEVERE',
      title: `Severe Cold Wave Alert (<= ${thresholds.severeMaxC} °C)`,
      summary: `Measured temperature ${weather.temperatureC.toFixed(1)} °C is at or below the ${thresholds.severeMaxC} °C severe threshold.`,
      basis: 'DETERMINISTIC_THRESHOLD',
      ruleId: 'TEMP_LTE_SEVERE_THRESHOLD',
      thresholdCelsius: thresholds.severeMaxC,
      observedValueCelsius: weather.temperatureC,
      provenance: baseProv,
    });
  } else if (weather.temperatureC <= thresholds.highMaxC) {
    alerts.push({
      alertId: `alert-${baseProv.areaId}-high`,
      level: 'HIGH',
      title: `Cold Wave Alert (<= ${thresholds.highMaxC} °C)`,
      summary: `Measured temperature ${weather.temperatureC.toFixed(1)} °C is at or below the ${thresholds.highMaxC} °C high-alert threshold.`,
      basis: 'DETERMINISTIC_THRESHOLD',
      ruleId: 'TEMP_LTE_HIGH_THRESHOLD',
      thresholdCelsius: thresholds.highMaxC,
      observedValueCelsius: weather.temperatureC,
      provenance: baseProv,
    });
  } else if (weather.temperatureC <= thresholds.moderateMaxC) {
    alerts.push({
      alertId: `alert-${baseProv.areaId}-moderate`,
      level: 'MODERATE',
      title: `Cold Advisory (<= ${thresholds.moderateMaxC} °C)`,
      summary: `Measured temperature ${weather.temperatureC.toFixed(1)} °C is at or below the ${thresholds.moderateMaxC} °C advisory threshold.`,
      basis: 'DETERMINISTIC_THRESHOLD',
      ruleId: 'TEMP_LTE_MODERATE_THRESHOLD',
      thresholdCelsius: thresholds.moderateMaxC,
      observedValueCelsius: weather.temperatureC,
      provenance: baseProv,
    });
  }

  if (weather.feelsLikeC <= thresholds.windChillAdvisoryMaxC) {
    alerts.push({
      alertId: `alert-${baseProv.areaId}-windchill`,
      level: weather.feelsLikeC <= thresholds.severeMaxC ? 'HIGH' : 'MODERATE',
      title: `Wind-Chill Exposure Advisory (Feels like <= ${thresholds.windChillAdvisoryMaxC} °C)`,
      summary: `Apparent temperature is ${weather.feelsLikeC.toFixed(1)} °C with ${weather.windKmh.toFixed(1)} km/h wind.`,
      basis: 'DETERMINISTIC_THRESHOLD',
      ruleId: 'FEELS_LIKE_LTE_ADVISORY_THRESHOLD',
      thresholdCelsius: thresholds.windChillAdvisoryMaxC,
      observedValueCelsius: weather.feelsLikeC,
      provenance: baseProv,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      alertId: `alert-${baseProv.areaId}-info`,
      level: 'INFO',
      title: 'Normal Cold-Season Monitoring',
      summary: `Current temperature ${weather.temperatureC.toFixed(1)} °C is above configured cold-wave thresholds.`,
      basis: 'DETERMINISTIC_THRESHOLD',
      ruleId: 'BELOW_NO_THRESHOLDS',
      thresholdCelsius: thresholds.moderateMaxC,
      observedValueCelsius: weather.temperatureC,
      provenance: baseProv,
    });
  }

  const order: Record<AlertLevel, number> = { INFO: 0, MODERATE: 1, HIGH: 2, SEVERE: 3 };
  let highestLevel: AlertLevel = 'INFO';
  for (const alert of alerts) {
    if (order[alert.level] > order[highestLevel]) {
      highestLevel = alert.level;
    }
  }

  return { alerts, highestLevel };
}
