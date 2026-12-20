export const delhiTimeZone = 'Asia/Kolkata';

const clock: Intl.DateTimeFormatOptions = {
  timeZone: delhiTimeZone,
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZoneName: 'short',
};
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', ...clock });
const timeOnly = new Intl.DateTimeFormat('en-IN', clock);

export function formatDelhiTime(value: string | null | undefined, short = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return (short ? timeOnly : dateTime).format(date);
}
