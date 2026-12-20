/** LiveKit caption segments are display events. Only a committed worker turn can run a workflow. */
export function caption(sessionId: string, segment: { id: string; text: string; final: boolean }) {
  return { sessionId, segmentId: segment.id, kind: segment.final ? 'final' : 'partial',
    text: segment.text.trim().slice(0, 1000) } as const;
}

/** Room-scoped display only. A late interim must not replace its final caption. */
export function captionStream() {
  const finals = new Set<string>();
  return (sessionId: string, segment: { id: string; text: string; final: boolean }) => {
    if (!segment.text.trim() || finals.has(segment.id)) return;
    if (segment.final && segment.id) {
      finals.add(segment.id);
      if (finals.size > 128) finals.delete(finals.values().next().value!);
    }
    return caption(sessionId, segment);
  };
}
