import type {
  IncidentNeedType,
  PriorityAssessment,
  PriorityLevel,
  VulnerabilitySignals,
} from '@sardisaathi/shared-contracts';

const MEDICAL_KEYWORDS = [
  'unconscious',
  'not breathing',
  'hypothermia',
  'frostbite',
  'chest pain',
  'bleeding',
  'seizure',
  'behosh',
  'saans',
  'medical emergency',
  'ambulance',
];

export interface PriorityInput {
  needTypes: IncidentNeedType[];
  vulnerabilitySignals?: VulnerabilitySignals;
  description: string;
  affectedCount?: number;
}

/**
 * Deterministic, explainable triage heuristics (NOT clinical criteria).
 * LLM agents must never override or invent priority scores.
 */
export function assessIncidentPriority(input: PriorityInput): PriorityAssessment {
  const signals = input.vulnerabilitySignals ?? {};
  const descLower = input.description.toLowerCase();
  const hasMedicalKeyword = MEDICAL_KEYWORDS.some((kw) => descLower.includes(kw));
  const medicalEscalationRequired =
    Boolean(signals.suspectedMedicalEmergency) ||
    input.needTypes.includes('MEDICAL_EMERGENCY') ||
    hasMedicalKeyword;

  const reasons: string[] = [];
  let score = 15; // baseline incident score

  if (medicalEscalationRequired) {
    reasons.push('Potential medical emergency flagged — immediate human escalation required');
    return {
      level: 'CRITICAL',
      score: 100,
      medicalEscalationRequired: true,
      reasons,
      rulesetVersion: 'v1.0-deterministic',
    };
  }

  if (signals.outdoorsExposed) {
    score += 30;
    reasons.push('Person exposed outdoors (+30)');
  }
  if (signals.noWarmClothing || input.needTypes.includes('BLANKET')) {
    score += 20;
    reasons.push('Lacks blanket or warm clothing (+20)');
  }
  if (signals.elderly) {
    score += 20;
    reasons.push('Elderly individual reported (+20)');
  }
  if (signals.youngChild) {
    score += 20;
    reasons.push('Young child reported (+20)');
  }
  if (input.needTypes.includes('SHELTER')) {
    score += 15;
    reasons.push('Immediate shelter requested (+15)');
  }
  if ((input.affectedCount ?? 1) >= 3) {
    score += 10;
    reasons.push('Multiple individuals affected (+10)');
  }

  const clampedScore = Math.min(95, score);
  let level: PriorityLevel = 'LOW';
  if (clampedScore >= 75) level = 'CRITICAL';
  else if (clampedScore >= 55) level = 'HIGH';
  else if (clampedScore >= 35) level = 'MEDIUM';

  if (reasons.length === 0) {
    reasons.push('Standard cold-wave support request');
  }

  return {
    level,
    score: clampedScore,
    medicalEscalationRequired: false,
    reasons,
    rulesetVersion: 'v1.0-deterministic',
  };
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

/**
 * Flags likely duplicate incidents in the same area within a recent window for human review.
 * Never auto-merges reports.
 */
export function findPossibleDuplicateIds(
  candidate: {
    areaId: string;
    needTypes: IncidentNeedType[];
    description: string;
    approximateLocation: string;
  },
  existing: Array<{
    incidentId: string;
    areaId: string;
    needTypes: IncidentNeedType[];
    description: string;
    approximateLocation: string;
    status: string;
    createdAt: string;
  }>,
  nowMs = Date.now(),
): string[] {
  const WINDOW_MS = 6 * 60 * 60 * 1000;
  const candidateTokens = tokenize(`${candidate.approximateLocation} ${candidate.description}`);
  const matches: string[] = [];

  for (const item of existing) {
    if (item.areaId !== candidate.areaId) continue;
    if (['RESOLVED', 'CANCELLED', 'DUPLICATE'].includes(item.status)) continue;
    const ageMs = nowMs - Date.parse(item.createdAt);
    if (Number.isFinite(ageMs) && ageMs > WINDOW_MS) continue;

    const overlappingNeeds = candidate.needTypes.some((n) => item.needTypes.includes(n));
    if (!overlappingNeeds) continue;

    const existingTokens = tokenize(`${item.approximateLocation} ${item.description}`);
    let intersection = 0;
    for (const token of candidateTokens) {
      if (existingTokens.has(token)) intersection += 1;
    }
    const union = new Set([...candidateTokens, ...existingTokens]).size;
    const jaccard = union > 0 ? intersection / union : 0;

    if (jaccard >= 0.35) {
      matches.push(item.incidentId);
    }
  }

  return matches;
}
