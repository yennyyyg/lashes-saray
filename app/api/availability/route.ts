import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBusyIntervals } from "@/lib/googleCalendar";
import {
  addMinutes,
  bogotaLocalToUtc,
  dayOfWeekBogota,
  isPastUtc,
  parseWorkDays,
  toISOTimeBogota,
} from "@/lib/time";

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && aEnd > bStart;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const date = url.searchParams.get("date"); // YYYY-MM-DD
  const serviceSlug = url.searchParams.get("service");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Invalid date. Use YYYY-MM-DD" }, { status: 400 });
  }
  if (!serviceSlug) {
    return NextResponse.json({ error: "Missing service" }, { status: 400 });
  }

  const service = await prisma.service.findUnique({
    where: { slug: serviceSlug },
    select: { slug: true, duration_min: true, active: true },
  });

  if (!service || !service.active) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  // Config
  const stepMin = Number(process.env.BOOKING_STEP_MIN || 30);
  const bufferMin = Number(process.env.BOOKING_BUFFER_MIN || 10);
  const workStart = process.env.BOOKING_WORK_START || "09:00";
  const workEnd = process.env.BOOKING_WORK_END || "18:00";
  const allowedDays = parseWorkDays(process.env.BOOKING_WORK_DAYS);

  const dow = dayOfWeekBogota(date); // 0..6
  if (!allowedDays.has(dow)) {
    return NextResponse.json({ date, service: service.slug, slots: [] });
  }

  const dayStartUtc = bogotaLocalToUtc(date, workStart);
  const dayEndUtc = bogotaLocalToUtc(date, workEnd);

  // Busy intervals from Google Calendar
  const busy = await getBusyIntervals({ timeMin: dayStartUtc, timeMax: dayEndUtc });

  const durationTotal = service.duration_min + bufferMin;

  const slots: { startUtc: string; endUtc: string; label: string }[] = [];
  for (let t = dayStartUtc; t.getTime() + durationTotal * 60_000 <= dayEndUtc.getTime(); t = addMinutes(t, stepMin)) {
    const startUtc = t;
    const endUtc = addMinutes(startUtc, service.duration_min);

    if (isPastUtc(startUtc)) continue;

    // buffer: extend the interval to protect time between bookings
    const endWithBuffer = addMinutes(endUtc, bufferMin);

    const collides = busy.some((b) => overlaps(startUtc, endWithBuffer, b.start, b.end));
    if (collides) continue;

    slots.push({
      startUtc: startUtc.toISOString(),
      endUtc: endUtc.toISOString(),
      label: toISOTimeBogota(startUtc),
    });
  }

  return NextResponse.json({
    date,
    service: service.slug,
    slots,
    meta: {
      stepMin,
      bufferMin,
      workStart,
      workEnd,
      durationMin: service.duration_min,
    },
  });
}