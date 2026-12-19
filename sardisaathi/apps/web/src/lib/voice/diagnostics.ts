const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isTraceId = (value: unknown): value is string => typeof value === 'string' && uuid.test(value);
export function voiceEvent(id: string | undefined, stage: 'plan' | 'reference' | 'tool' | 'response' | 'ui' | 'playback' | 'backend',
  outcome: string, durationMs?: number) {
  if (typeof window === 'undefined' || !isTraceId(id)) return;
  // Call sites supply only fixed outcome codes. Never include request paths or payloads.
  console.debug('sardi.voice', { turnId: id, stage, outcome, durationMs });
}
