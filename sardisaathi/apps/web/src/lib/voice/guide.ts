import type { IncidentNeedType, VulnerabilitySignals } from '@sardisaathi/shared-contracts';

export const needs: Record<IncidentNeedType, RegExp> = {
  BLANKET: /blanket|kambal|कंबल|कम्बल|रजाई/i,
  SHELTER: /shelter|rain basera|रैन बसेरा|आश्रय|rehne ki jagah/i,
  FOOD: /food|hungry|khana|bhook|खाना|भूख|भोजन/i,
  WARM_CLOTHING: /clothes|clothing|sweater|jacket|kapde|कपड़|जैकेट|स्वेटर/i,
  MEDICAL_EMERGENCY:
    /medical|unconscious|collapsed|not responding|breathing|ambulance|chest pain|hypothermia|frostbite|bleeding|seizure|behosh|saans|बेहोश|सांस|साँस|एम्बुलेंस|चिकित्सा|खून बह|सीने में दर्द/i,
  OTHER: /\bother\b|अन्य/i,
};
export const signals: Record<
  Exclude<keyof VulnerabilitySignals, 'suspectedMedicalEmergency'>,
  string
> = {
  elderly: 'Older adult',
  youngChild: 'Young child',
  outdoorsExposed: 'Exposed outdoors',
  noWarmClothing: 'No warm clothing',
};
export function interpret(text: string) {
  const types = (Object.keys(needs) as IncidentNeedType[]).filter((key) => needs[key].test(text));
  const flags: VulnerabilitySignals = {};
  if (/elder|older|old (man|woman)|buzurg|bujurg|बुजुर्ग|बुज़ुर्ग/i.test(text)) flags.elderly = true;
  if (/child|baby|bachch|बच्च/i.test(text)) flags.youngChild = true;
  if (/outside|outdoor|street|bahar|बाहर|सड़क/i.test(text)) flags.outdoorsExposed = true;
  if (/(without|no) (warm )?(clothing|clothes)|kapde nahi|कपड़े नहीं/i.test(text))
    flags.noWarmClothing = true;
  return { types, flags };
}
export function spokenCount(text: string) {
  const words = [
    /^(one|ek|एक)$/i,
    /^(two|do|दो)$/i,
    /^(three|teen|तीन)$/i,
    /^(four|chaar|चार)$/i,
    /^(five|paanch|पांच|पाँच)$/i,
  ];
  const value = text.trim().replace(/[.,!?।]$/, '').replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966));
  const more: Record<string, number> = { six: 6, chhe: 6, छह: 6, seven: 7, saat: 7, सात: 7,
    eight: 8, aath: 8, आठ: 8, nine: 9, nau: 9, नौ: 9, ten: 10, das: 10, दस: 10,
    eleven: 11, ग्यारह: 11, twelve: 12, बारह: 12, twenty: 20, बीस: 20 };
  return /^\d{1,4}$/.test(value) ? Number(value) : more[value.toLowerCase()] ?? words.findIndex((w) => w.test(value)) + 1;
}
