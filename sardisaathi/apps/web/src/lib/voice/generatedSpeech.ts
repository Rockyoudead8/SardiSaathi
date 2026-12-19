// Generated speech is presentation data only. These checks are defense in depth;
// the executor separately forbids operations in a conversational plan.
const privateOrMarkup = /[<>@`{}\p{Cc}\p{Cf}]|https?:|www\.|\b(?:inc|don|task)-|(?:\p{N}[\s().+-]*){6}|password|token|\botp\b|पासवर्ड/iu;
const operational = /sardisaathi|sardi\s*points|seva\s*points|\byour (?:balance|points|report|donation|task|assignment|shift)\b|\b(?:reserved|booked|submitted|registered|dispatched|approved|accepted|credited|confirmed|cancelled)\b|(?:beds?|shelters?).{0,24}(?:available|open now)|(?:current|today.s|latest) (?:temperature|forecast|weather|alert)|दर्ज हो गया|भेज दिया|भेज दी|बिस्तर उपलब्ध|bhej diya/iu;
const directive = /[?？]|(?:say|reply|press|click|tap|choose|बोलें|कहें|दबाएं|bolo).{0,24}(?:yes|confirm|submit|हाँ|haan)|\b(?:i|we)(?:'ve| have| will|'ll|’ll|’ve)? (?:sent|send|book|reserve|submit|deliver|dispatch|contact|call|arrange|register|accept|cancel|verify|credit)|diagnos|prescri|dosage|दवा|खुराक/iu;
const needsTool = /(?:right now|currently|nearby|near me|how cold is it|weather|temperature|my (?:report|donation|task|points)|status|on duty|off duty|live alert|मौसम|तापमान|अभी कितनी ठंड|मेरे पास के|mausam|kitni thand|abhi kitn)/iu;
const generalTopic = /^(?:why\b|what (?:is|are) .{0,60}\b(?:mean|different from)\b|how (?:does|do) .{0,60}\bwork\b|what causes\b|क्यों|कैसे काम|kyun\b|kaise kaam)/iu;
const localReference = /\b(?:right now|currently|today|nearby|near me|here|my)\b|अभी|आसपास|मेरे/iu;

export function conversationalSpeech(quote: string, value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 480) return;
  const normalized = value.normalize('NFKC');
  if ((needsTool.test(quote) && (!generalTopic.test(quote) || localReference.test(quote))) || privateOrMarkup.test(normalized) ||
      operational.test(normalized) || directive.test(normalized)) return;
  return value.trim();
}
