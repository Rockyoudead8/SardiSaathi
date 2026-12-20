import React from 'react';
import { ThermometerSnowflake, Wind } from 'lucide-react';
import type { WeatherConditionSnapshot } from '@sardisaathi/shared-contracts';
import { Card } from '@/components/shared/Card';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDelhiTime } from '@/lib/delhi-time';

export function WeatherCard({ weather }: { weather: WeatherConditionSnapshot }) {
  return (
    <Card
      title="Local Cold-Wave Weather"
      subtitle={weather.provenance.areaLabel}
      action={
        weather.isStale ? (
          <StatusBadge value="MODERATE" label="Stale Fallback" tone="amber" />
        ) : (
          <StatusBadge value="INFO" label="Live Snapshot" tone="sky" />
        )
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <ThermometerSnowflake className="h-6 w-6" />
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {weather.temperatureC.toFixed(1)} °C
            </div>
            <p className="text-xs text-slate-600">
              Feels like <span className="font-semibold">{weather.feelsLikeC.toFixed(1)} °C</span> · 24h min{' '}
              <span className="font-semibold">{weather.minExpected24hC.toFixed(1)} °C</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-1">
            <Wind className="h-4 w-4 text-slate-400" />
            <span>{weather.windKmh.toFixed(1)} km/h</span>
          </div>
          {weather.humidityPercent !== undefined && (
            <span>Humidity {weather.humidityPercent}%</span>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-700">{weather.conditionSummary}</p>

      {weather.forecastNext24h.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-6">
          {weather.forecastNext24h.slice(0, 6).map((pt) => (
            <div
              key={pt.timestamp}
              className="rounded-lg bg-slate-50 px-2 py-1.5 text-center text-[11px]"
            >
              <div className="text-slate-500">
                {formatDelhiTime(pt.timestamp, true)}
              </div>
              <div className="font-semibold text-slate-900">{pt.temperatureC.toFixed(1)}°</div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 border-t border-slate-100 pt-2.5">
        <ProvenanceBadge provenance={weather.provenance} />
      </div>
    </Card>
  );
}
