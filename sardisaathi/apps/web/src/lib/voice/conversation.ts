// Match standalone conversational turns. "Hello, someone needs a blanket" must
// still go through relief routing, not stop at the greeting.
const patterns = {
  mic_check: [
    /^(?:can|could|do) you hear (?:me|my voice)(?: now| clearly)?$/,
    /^(?:am i audible|is my (?:mic|microphone|voice) (?:working|audible))$/,
    /^(?:kya )?(?:aapko |tumhe )?meri (?:a+[wv]a+[jz]|voice) (?:sunaai? de rahi|sunai de rahi|aa rahi|a rahi) hai$/,
    /^(?:क्या )?(?:आपको |तुम्हें )?मेरी (?:आवाज़?|आवाज|वॉइस) (?:आ रही|सुनाई दे रही) है$/,
    /^(?:क्या )?आप मुझे सुन (?:रहे हैं|रही हैं|सकते हैं|सकती हैं)$/,
  ],
  audio_help: [
    /^(?:i )?(?:can'?t|cannot|can not|don'?t) hear (?:you|anything|your voice)(?: at all)?$/,
    /^(?:there is |there's )?no (?:sound|audio)$/,
    /^(?:the |my )?(?:audio|sound) (?:(?:isn't |is not |not )(?:working|playing)|is blocked)$/,
    /^(?:mujhe )?(?:(?:aapki |tumhari )?(?:a+[wv]a+[jz]|voice) |sunai |sunaai )+(?:nahi|nahin)(?: aa rahi| de rahi)?(?: hai)?$/,
    /^(?:मुझे )?(?:(?:आपकी |तुम्हारी )?(?:आवाज़?|आवाज) )?(?:सुनाई )?नहीं (?:दे रही|आ रही)(?: है)?$/,
  ],
  greeting: [/^(?:hello|hi|hey|namaste|namaskar|नमस्ते|नमस्कार|हेलो|हैलो)(?: saathi| seva| साथी| सेवा)?$/],
  identity: [/^(?:who are you|what(?:'s| is) your name|are you (?:a bot|human|an ai))$/,
    /^(?:(?:aap|tum) kaun (?:ho|hain)|aapka naam kya hai|आप कौन हैं|तुम कौन हो|आपका नाम क्या है)$/],
  capabilities: [/^(?:help|what can you do|how can you help(?: me)?|what can you help (?:me )?with)$/,
    /^(?:aap kya (?:kar|madad kar) sakt[ei] (?:ho|hain)|आप क्या (?:कर|मदद कर) सकत[ेी] हैं|आप कैसे मदद कर सकत[ेी] हैं)$/],
  repeat: [/^(?:repeat(?: that)?|say that again|what did you say|phir se (?:bolo|batana)|फिर से (?:बोलो|बताइए)|दोबारा बताओ)$/],
  recap: [/^(?:what (?:details|location|count) did i (?:give|say)|what (?:do you have|have you got) so far|which task did i (?:pick|select)|recap my (?:report|donation|task))$/,
    /^(?:maine kya (?:bataya|kaha)(?: tha)?|मैंने क्या बताया था|कौन सा काम चुना था)$/],
};

export type ConversationIntent = keyof typeof patterns;
export function conversationIntent(raw: string): ConversationIntent | undefined {
  const text = raw.normalize('NFC').toLowerCase().replace(/’/g, "'").trim()
    .replace(/^(?:hello|हेलो|हैलो)[,،]\s*/u, '').replace(/[.!?।]+$/u, '').trim().replace(/\s+/gu, ' ');
  return (Object.keys(patterns) as ConversationIntent[]).find(key => patterns[key].some(pattern => pattern.test(text)));
}

export function isConversationIntent(value?: string): value is ConversationIntent {
  return !!value && Object.hasOwn(patterns, value);
}
