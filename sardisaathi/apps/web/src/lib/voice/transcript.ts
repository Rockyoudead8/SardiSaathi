/** LiveKit caption segments are display events. Only a committed worker turn can run a workflow. */
export function caption(sessionId: string, segment: { id: string; text: string; final: boolean }) {
  return { sessionId, segmentId: segment.id, kind: segment.final ? 'final' : 'partial',
    text: segment.text.trim().slice(0, 1000) } as const;
}
