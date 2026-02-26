import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { getBusyIntervals, createEvent } from "@/lib/googleCalendar";

const BodySchema = z.object({ id: z.string().min(1) });

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart < bEnd && aEnd > bStart;
}

function waLink(phone: string, text: string) {
  const p = phone.replace(/[^\d+]/g, "");
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

function formatBogota(isoUtc: string) {
  const d = new Date(isoUtc);
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = BodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Body inválido" }, { status: 400 });

  const booking = await prisma.bookingRequest.findUnique({ where: { id: body.data.id } });
  if (!booking) return NextResponse.json({ error: "No existe" }, { status: 404 });
  if (booking.status !== "PENDING") return NextResponse.json({ error: "No está PENDING" }, { status: 409 });

  // Revalidar contra Google Calendar (freebusy)
  const busy = await getBusyIntervals({
    timeMin: new Date(booking.start_time_utc.getTime() - 1 * 60_000),
    timeMax: new Date(booking.end_time_utc.getTime() + 1 * 60_000),
  });

  for (const b of busy) {
    if (overlaps(booking.start_time_utc, booking.end_time_utc, b.start, b.end)) {
      return NextResponse.json(
        { error: "Ese horario ya no está disponible, elige otro." },
        { status: 409 }
      );
    }
  }

  const summary = `Cita Pestañas - ${booking.service_slug} - ${booking.client_name}`;
  const description =
    `WhatsApp: ${booking.client_whatsapp}\n` +
    `Servicio: ${booking.service_slug}\n` +
    `Notas: ${booking.notes ?? ""}\n` +
    `SolicitudID: ${booking.id}`;

const created = await createEvent({
  startUtc: booking.start_time_utc,
  endUtc: booking.end_time_utc,
  summary,
  description,
  timeZone: "America/Bogota",
});

  const updated = await prisma.bookingRequest.update({
    where: { id: booking.id },
    data: {
      status: "CONFIRMED",
      google_event_id: created.id,
      decision_at: new Date(),
      admin_note: null,
    },
  });

  const when = formatBogota(updated.start_time_utc.toISOString());
  const msg =
    `✅ *Cita confirmada*\n` +
    `Servicio: ${updated.service_slug}\n` +
    `Fecha/Hora: ${when} (Bogotá)\n` +
    `Nombre: ${updated.client_name}\n` +
    `WhatsApp: ${updated.client_whatsapp}\n` +
    (updated.notes ? `Notas: ${updated.notes}\n` : "") +
    `ID: ${updated.id}`;

  return NextResponse.json({
    ok: true,
    whatsappUrl: waLink(updated.client_whatsapp, msg),
  });
}