// Local fallback for explicit commands. Semantic voice requests can supply
// a typed target; neither path can change duty without review.
const dutyTarget = /\b(on|off)\b/gi;
export function dutyCommand(text: string): boolean | undefined {
  const value = text.trim().replace(/[.!?।]+$/, '');
  if (/\b(?:duty|shift|availability)\b/i.test(value) &&
      /^(?:(?:can|could|would) you |please )*(?:turn|switch|set|change|put|mark|go|take me)\b/i.test(value) &&
      !/\b(?:not|don['’]t|never|or|and|but|if)\b/i.test(value)) {
    const targets = [...value.matchAll(dutyTarget)];
    if (targets.length === 1) return targets[0][1].toLowerCase() === 'on';
  }
  if (/^(?:please )?(?:(?:go|put me|set me|take me|mark me) off[- ]duty|end my shift|mark me unavailable|ड्यूटी बंद करो|duty band karo)$/i.test(value)) return false;
  if (/^(?:please )?(?:(?:go|put me|set me|mark me) on[- ]duty|start my shift|mark me available|ड्यूटी शुरू करो|duty shuru karo)$/i.test(value)) return true;
  return undefined;
}

export function dutyStatusQuestion(text: string) {
  return /^(?:am i|are we|is (?:my|the)|what(?:'s| is)|check|show|tell me).{0,45}(?:duty|shift|availability)\b|(?:ड्यूटी|duty).{0,20}(?:पर हूँ|par hoon|chalu hai kya|चालू है क्या)/i.test(text);
}

export function operationalIntent(text: string, volunteer: boolean) {
  if (volunteer) {
    if (/^(?:please )?(?:accept|claim)\b/i.test(text)) return 'accept';
    if (/^(?:please )?start (?:the |my )?(?:task|assignment|delivery)\b/i.test(text)) return 'start';
    if (/^(?:please )?(?:record )?(?:handover|hand over)\b/i.test(text)) return 'handover';
    if (/^(?:please )?(?:complete|finish) (?:the |my )?(?:task|assignment|delivery)\b/i.test(text)) return 'complete';
    if (/damaged (?:supplies|items)|(?:supplies|items) (?:are |were )?damaged/i.test(text)) return 'pickup_issue';
    if (/which (?:task )?should i do first|पहले कौन सा काम/i.test(text)) return 'next_task';
    if (/donor.{0,28}(?:unreachable|not (?:found|answering|responding|picking up)|isn['’]?t (?:answering|responding|picking up))|(?:can['’]?t|cannot) find (?:the )?donor|(?:wrong|incorrect) (?:pickup )?address|(?:quantity|condition) (?:mismatch|is wrong|differs)|फोन नहीं उठा|phone nahi utha/i.test(text)) return 'pickup_issue';
    if (/next (?:task|assignment|job)|अगला काम|agla kaam/i.test(text)) return 'next_task';
    if (/on[- ]duty|off[- ]duty|duty status|my availability|ड्यूटी|duty par/i.test(text)) return 'duty';
  } else {
    if (/(?:how many|count|kitne|कितने|nearby|आसपास).{0,32}(?:volunteers?|स्वयंसेवक)|volunteers?.{0,24}(?:nearby|in my area)/i.test(text)) return 'activity';
    if (/(?:points?|reward).{0,15}(?:history|ledger)|(?:history of my points|अंकों का इतिहास)/i.test(text)) return 'ledger';
    if (/catalogue|catalog|coupon|reward offers|rewards available|कूपन/i.test(text)) return 'catalogue';
  }
  return undefined;
}
