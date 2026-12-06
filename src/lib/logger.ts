export type LogLevel = "info" | "warn" | "error";

export function logStructured(
  level: LogLevel,
  event: string,
  meta: Record<string, string | number | boolean | null | undefined> = {}
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  };
  if (level === "error") {
    console.error(JSON.stringify(entry));
  } else if (level === "warn") {
    console.warn(JSON.stringify(entry));
  } else if (process.env.NODE_ENV !== "test") {
    console.info(JSON.stringify(entry));
  }
}
