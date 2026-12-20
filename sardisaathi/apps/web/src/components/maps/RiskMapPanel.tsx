'use client';

import React, { useState } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import type { IntelligenceRiskMapResponse, MapPublicShelterPin } from '@sardisaathi/shared-contracts';
import { Card } from '@/components/shared/Card';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function RiskMapPanel({ riskMap }: { riskMap: IntelligenceRiskMapResponse }) {
  const [selectedShelter, setSelectedShelter] = useState<MapPublicShelterPin | null>(
    riskMap.publicShelters[0] ?? null,
  );

  const zone = riskMap.zones[0];
  const centerLat = zone?.centerLat ?? 28.6863;
  const centerLng = zone?.centerLng ?? 77.2217;

  const projectPoint = (lat: number, lng: number) => {
    const dx = (lng - centerLng) * 900;
    const dy = (centerLat - lat) * 900;
    return {
      x: Math.max(30, Math.min(370, 200 + dx)),
      y: Math.max(30, Math.min(210, 120 + dy)),
    };
  };

  return (
    <Card
      title="Area Risk & Verified Shelter Map"
      subtitle="Zone-level operational aggregates & public shelters"
      action={zone && <StatusBadge value={zone.alertLevel} />}
    >
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 lg:col-span-3">
          <svg
            viewBox="0 0 400 240"
            className="h-60 w-full"
            role="img"
            aria-label="Zone risk and verified shelter locations map"
          >
            <defs>
              <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1e293b" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="400" height="240" fill="url(#grid)" />

            {zone && (
              <g>
                <circle
                  cx="200"
                  cy="120"
                  r="82"
                  fill={zone.alertLevel === 'SEVERE' ? '#ef444422' : '#0284c722'}
                  stroke={zone.alertLevel === 'SEVERE' ? '#ef4444' : '#38bdf8'}
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <text x="200" y="30" textAnchor="middle" fill="#cbd5e1" fontSize="11">
                  {zone.areaLabel} · Active: {zone.activeIncidentCount} · Verified: {zone.verifiedIncidentCount}
                </text>
              </g>
            )}

            {riskMap.publicShelters.map((shelter) => {
              const { x, y } = projectPoint(shelter.lat, shelter.lng);
              const isSelected = selectedShelter?.shelterId === shelter.shelterId;
              return (
                <g
                  key={shelter.shelterId}
                  className="cursor-pointer"
                  onClick={() => setSelectedShelter(shelter)}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 10 : 7}
                    fill={shelter.availableBeds > 0 ? '#10b981' : '#f59e0b'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text x={x} y={y + 18} textAnchor="middle" fill="#e2e8f0" fontSize="9">
                    {shelter.name.split(' ').slice(0, 2).join(' ')} ({shelter.availableBeds})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-3 lg:col-span-2">
          {selectedShelter ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span>{selectedShelter.name}</span>
                </div>
                <StatusBadge value={selectedShelter.operatingStatus} />
              </div>
              <p className="mt-2 text-xs text-slate-700">
                Available beds: <strong>{selectedShelter.availableBeds}</strong>
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified public shelter record
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              No verified public shelters registered in this zone yet.
            </div>
          )}

          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            {riskMap.privacyNote}
          </p>
        </div>
      </div>
    </Card>
  );
}
