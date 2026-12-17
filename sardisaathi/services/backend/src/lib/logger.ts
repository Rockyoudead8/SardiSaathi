const REDACTED_KEYS = new Set([
  'phone',
  'contact',
  'reportercontactopsonly',
  'donorcontactopsonly',
  'trackingtoken',
  'trackingtokenhash',
  'authorization',
  'exactlandmarkopsonly',
  'password',
  'secret',
]);

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactValue);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactValue(v);
      }
    }
    return out;
  }
  return value;
}

export function logInfo(event: string, data?: Record<string, unknown>): void {
  console.log(
    JSON.stringify({
      level: 'INFO',
      timestamp: new Date().toISOString(),
      event,
      ...(data ? (redactValue(data) as Record<string, unknown>) : {}),
    }),
  );
}

export function logWarn(event: string, data?: Record<string, unknown>): void {
  console.warn(
    JSON.stringify({
      level: 'WARN',
      timestamp: new Date().toISOString(),
      event,
      ...(data ? (redactValue(data) as Record<string, unknown>) : {}),
    }),
  );
}

export function logError(event: string, error: unknown, data?: Record<string, unknown>): void {
  const errObj =
    error instanceof Error
      ? { name: error.name, message: error.message }
      : { message: String(error) };
  console.error(
    JSON.stringify({
      level: 'ERROR',
      timestamp: new Date().toISOString(),
      event,
      error: errObj,
      ...(data ? (redactValue(data) as Record<string, unknown>) : {}),
    }),
  );
}
