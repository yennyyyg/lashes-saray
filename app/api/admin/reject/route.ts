import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

const BodySchema = z.object({
  id: z.string().min(1),
  adminNote: z.string().max(500).optional().or(z.literal("")),
});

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

  const adminNote = body.data.adminNote?.trim() || null;

  const updated = await prisma.bookingRequest.update({
    where: { id: booking.id },
    data: {
      status: "REJECTED",
      decision_at: new Date(),
      admin_note: adminNote,
    },
  });

  const when = formatBogota(updated.start_time_utc.toISOString());
  const msg =
    `❌ *Solicitud no aprobada*\n` +
    `Servicio: ${updated.service_slug}\n` +
    `Fecha/Hora solicitada: ${when} (Bogotá)\n` +
    (adminNote ? `Motivo: ${adminNote}\n` : "") +
    `Si deseas, puedes elegir otro horario.`;

  return NextResponse.json({
    ok: true,
    whatsappUrl: waLink(updated.client_whatsapp, msg),
  });
}