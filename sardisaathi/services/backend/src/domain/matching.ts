import type {
  ShelterPublicView,
  ShelterRecommendation,
  TaskRecord,
  VolunteerProfile,
} from '@sardisaathi/shared-contracts';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Deterministic shelter matching: filters strictly to verified + open/limited shelters
 * with available beds > 0, and ranks by distance + amenity fit.
 */
export function recommendShelters(
  shelters: ShelterPublicView[],
  targetLat: number,
  targetLng: number,
  requiredBeds = 1,
  desiredAmenities: string[] = [],
): ShelterRecommendation[] {
  const candidates = shelters.filter(
    (s) =>
      s.verified &&
      (s.operatingStatus === 'OPEN' || s.operatingStatus === 'LIMITED') &&
      s.availableBeds >= requiredBeds,
  );

  return candidates
    .map((shelter) => {
      const distanceKm = Number(haversineKm(targetLat, targetLng, shelter.lat, shelter.lng).toFixed(2));
      const matchedAmenities = desiredAmenities.filter((a) =>
        shelter.amenities.map((x) => x.toLowerCase()).includes(a.toLowerCase()),
      );
      const distanceScore = Math.max(0, 60 - distanceKm * 5);
      const capacityScore = Math.min(25, shelter.availableBeds * 2);
      const amenityScore = matchedAmenities.length * 10;
      const fitScore = Math.round(distanceScore + capacityScore + amenityScore);

      const fitReasons = [
        `Verified ${shelter.operatingStatus} shelter with ${shelter.availableBeds} beds available`,
        `Approx. ${distanceKm} km from target zone`,
      ];
      if (matchedAmenities.length > 0) {
        fitReasons.push(`Matches amenities: ${matchedAmenities.join(', ')}`);
      }

      return {
        shelter,
        distanceKm,
        fitScore,
        fitReasons,
        recommendationOnly: true as const,
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore);
}

const PRIORITY_WEIGHT = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 } as const;

export function rankTasksForVolunteer(
  tasks: TaskRecord[],
  volunteer?: VolunteerProfile | null,
): TaskRecord[] {
  return [...tasks].sort((a, b) => {
    const pDiff = PRIORITY_WEIGHT[b.priorityLevel] - PRIORITY_WEIGHT[a.priorityLevel];
    if (pDiff !== 0) return pDiff;
    if (volunteer) {
      const aSameArea = a.areaId === volunteer.areaId ? 1 : 0;
      const bSameArea = b.areaId === volunteer.areaId ? 1 : 0;
      if (bSameArea !== aSameArea) return bSameArea - aSameArea;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}
