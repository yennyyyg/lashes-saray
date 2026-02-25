export const BOOKING_TZ = process.env.BOOKING_TZ || "America/Bogota";

export function parseHM(hm: string): { h: number; m: number } {
  const [h, m] = hm.split(":").map((x) => Number(x));
  if (!Number.isFinite(h) || !Number.isFinite(m)) throw new Error(`Invalid time: ${hm}`);
  return { h, m };
}

/**
 * Convierte "YYYY-MM-DD" + "HH:mm" en un Date (UTC) representando ese instante en la TZ objetivo.
 * Nota: Bogota no tiene DST, así que este enfoque es seguro para este proyecto.
 */
export function bogotaLocalToUtc(dateISO: string, hm: string): Date {
  const { h, m } = parseHM(hm);
  const [Y, M, D] = dateISO.split("-").map((x) => Number(x));
  // Bogotá = UTC-5 fijo
  // Local 09:00 => UTC 14:00
  const utc = new Date(Date.UTC(Y, M - 1, D, h + 5, m, 0, 0));
  return utc;
}

export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

export function toISOTimeBogota(dUtc: Date): string {
  // De UTC a Bogotá: restar 5h
  const ms = dUtc.getTime() - 5 * 60 * 60 * 1000;
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function isPastUtc(d: Date): boolean {
  return d.getTime() < Date.now();
}

export function dayOfWeekBogota(dateISO: string): number {
  // Devuelve 0=Dom ... 6=Sáb, basado en la fecha local Bogotá.
  // Como Bogotá es UTC-5, tomamos mediodía UTC para evitar bordes.
  const [Y, M, D] = dateISO.split("-").map((x) => Number(x));
  const noonUtc = new Date(Date.UTC(Y, M - 1, D, 17, 0, 0)); // 12:00 Bogotá = 17:00 UTC
  return noonUtc.getUTCDay();
}

export function parseWorkDays(envVal?: string): Set<number> {
  const raw = envVal || "1,2,3,4,5,6";
  const nums = raw
    .split(",")
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isFinite(x) && x >= 0 && x <= 6);
  return new Set(nums);
}