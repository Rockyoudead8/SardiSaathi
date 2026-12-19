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
        <div className="relative overflow-hidden border border-neutral-200 bg-black lg:col-span-3">
          <svg
            viewBox="0 0 400 240"
            className="h-60 w-full"
            role="img"
            aria-label="Zone risk and verified shelter locations map"
          >
            <defs>
              <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#525252" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="400" height="240" fill="url(#grid)" />

            {zone && (
              <g>
                <circle
                  cx="200"
                  cy="120"
                  r="82"
                  fill={zone.alertLevel === 'SEVERE' ? '#ffffff22' : '#ffffff0d'}
                  stroke={zone.alertLevel === 'SEVERE' ? '#ffffff' : '#a3a3a3'}
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <text x="200" y="30" textAnchor="middle" fill="#ffffff" fontSize="11">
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
                    fill={shelter.availableBeds > 0 ? '#ffffff' : '#000000'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text x={x} y={y + 18} textAnchor="middle" fill="#ffffff" fontSize="9">
                    {shelter.name.split(' ').slice(0, 2).join(' ')} ({shelter.availableBeds})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="space-y-3 lg:col-span-2">
          {selectedShelter ? (
            <div className="border border-neutral-200 bg-neutral-100 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-black">
                  <MapPin className="h-4 w-4 text-black" />
                  <span>{selectedShelter.name}</span>
                </div>
                <StatusBadge value={selectedShelter.operatingStatus} />
              </div>
              <p className="mt-2 text-xs text-black">
                Available beds: <strong>{selectedShelter.availableBeds}</strong>
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-black">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified public shelter record
              </p>
            </div>
          ) : (
            <div className="border border-neutral-200 bg-neutral-100 p-3 text-xs text-black">
              No verified public shelters registered in this zone yet.
            </div>
          )}

          <p className="border border-neutral-200 bg-neutral-100 px-3 py-2 text-[11px] text-black">
            {riskMap.privacyNote}
          </p>
        </div>
      </div>
    </Card>
  );
}
