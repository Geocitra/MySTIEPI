export type LogLevel = 'info' | 'warn' | 'error';

export function logEvent(
  level: LogLevel,
  service: string,
  event: string,
  meta?: Record<string, unknown>
): void {
  if (process.env.NODE_ENV === 'test' && level === 'info') {
    return;
  }

  const entry = {
    ts: new Date().toISOString(),
    level,
    service,
    event,
    ...(meta ?? {}),
  };

  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}
