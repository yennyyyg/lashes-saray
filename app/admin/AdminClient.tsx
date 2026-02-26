"use client";

import { useEffect, useMemo, useState } from "react";

type BookingStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "EXPIRED" | "CANCELLED";

type BookingRow = {
  id: string;
  service_slug: string;
  start_time_utc: string;
  end_time_utc: string;
  client_name: string;
  client_whatsapp: string;
  client_email?: string | null;
  notes?: string | null;
  status: BookingStatus;
  google_event_id?: string | null;
  admin_note?: string | null;
  decision_at?: string | null;
  created_at: string;
};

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

async function fetchJson(url: string) {
  const r = await fetch(url, { cache: "no-store" });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error || `HTTP ${r.status}`);
  return data;
}

export default function AdminClient({ adminEmail }: { adminEmail: string }) {
  const [status, setStatus] = useState<BookingStatus>("PENDING");
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const data = await fetchJson(`/api/admin/list?status=${status}`);
      setRows(data.items ?? []);
    } catch (e: any) {
      setErr(e?.message || "Error cargando solicitudes");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const title = useMemo(() => {
    if (status === "PENDING") return "Solicitudes pendientes";
    if (status === "CONFIRMED") return "Citas confirmadas";
    if (status === "CANCELLED") return "Citas canceladas";
    if (status === "REJECTED") return "Solicitudes rechazadas";
    return "Solicitudes";
  }, [status]);

  async function approve(id: string) {
    if (!confirm("¿Aprobar y crear evento en Google Calendar?")) return;
    try {
      const r = await fetch("/api/admin/approve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error || "Error aprobando");

      alert("Aprobada ✅ (evento creado). Se generó el link de WhatsApp.");
      // abre WhatsApp link si quieres:
      if (data?.whatsappUrl) window.open(data.whatsappUrl, "_blank");
      load();
    } catch (e: any) {
      alert(e?.message || "Error");
    }
  }

  async function reject(id: string) {
    const note = prompt("Motivo (opcional) para rechazo:");
    try {
      const r = await fetch("/api/admin/reject", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, adminNote: note ?? "" }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error || "Error rechazando");

      alert("Rechazada ❌. Se generó link de WhatsApp.");
      if (data?.whatsappUrl) window.open(data.whatsappUrl, "_blank");
      load();
    } catch (e: any) {
      alert(e?.message || "Error");
    }
  }

  async function cancelConfirmed(id: string) {
    const note = prompt("Motivo de cancelación (obligatorio):");
    if (!note || note.trim().length < 3) {
      alert("Debes escribir un motivo.");
      return;
    }

    try {
      const r = await fetch("/api/admin/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, adminNote: note.trim() }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error || "Error cancelando");

      alert("Cancelada 🧾. Se generó link de WhatsApp con el motivo.");
      if (data?.whatsappUrl) window.open(data.whatsappUrl, "_blank");
      load();
    } catch (e: any) {
      alert(e?.message || "Error");
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Admin</h1>
          <p className="text-sm text-neutral-600">Sesión: {adminEmail}</p>
        </div>
        <a className="text-sm underline" href="/api/auth/signout">
          Cerrar sesión
        </a>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["PENDING", "CONFIRMED", "CANCELLED", "REJECTED"] as BookingStatus[]).map((s) => (
          <button
            key={s}
            className={[
              "rounded-xl border px-4 py-2 text-sm",
              status === s ? "bg-black text-white" : "bg-white hover:bg-neutral-50",
            ].join(" ")}
            onClick={() => setStatus(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <h2 className="mt-6 text-lg font-semibold">{title}</h2>

      {loading && <div className="mt-3 text-sm text-neutral-600">Cargando...</div>}
      {err && <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{err}</div>}

      <div className="mt-4 overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left">
            <tr>
              <th className="p-3">Fecha/Hora (Bogotá)</th>
              <th className="p-3">Servicio</th>
              <th className="p-3">Cliente</th>
              <th className="p-3">WhatsApp</th>
              <th className="p-3">Notas</th>
              <th className="p-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !loading && (
              <tr>
                <td className="p-3 text-neutral-600" colSpan={6}>
                  No hay registros.
                </td>
              </tr>
            )}

            {rows.map((r) => {
              const when = formatBogota(r.start_time_utc);
              const confirmMsg =
                `✅ *Cita confirmada*\n` +
                `Servicio: ${r.service_slug}\n` +
                `Fecha/Hora: ${when} (Bogotá)\n` +
                `Nombre: ${r.client_name}\n` +
                `WhatsApp: ${r.client_whatsapp}\n` +
                (r.notes ? `Notas: ${r.notes}\n` : "") +
                `ID: ${r.id}`;

              const rejectMsg =
                `❌ *Solicitud no aprobada*\n` +
                `Servicio: ${r.service_slug}\n` +
                `Fecha/Hora solicitada: ${when} (Bogotá)\n` +
                (r.admin_note ? `Motivo: ${r.admin_note}\n` : "") +
                `Gracias por escribirnos.`;

              const cancelMsg =
                `🧾 *Cita cancelada*\n` +
                `Servicio: ${r.service_slug}\n` +
                `Fecha/Hora: ${when} (Bogotá)\n` +
                (r.admin_note ? `Motivo: ${r.admin_note}\n` : "") +
                `Si deseas, podemos reagendar.`;

              return (
                <tr key={r.id} className="border-t">
                  <td className="p-3">{when}</td>
                  <td className="p-3">{r.service_slug}</td>
                  <td className="p-3">{r.client_name}</td>
                  <td className="p-3">
                    <a className="underline" href={waLink(r.client_whatsapp, "Hola!")} target="_blank" rel="noreferrer">
                      {r.client_whatsapp}
                    </a>
                  </td>
                  <td className="p-3 max-w-[260px] truncate" title={r.notes ?? ""}>
                    {r.notes ?? "—"}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {r.status === "PENDING" && (
                        <>
                          <button className="rounded-lg bg-black px-3 py-2 text-white" onClick={() => approve(r.id)}>
                            Aprobar
                          </button>
                          <button className="rounded-lg border px-3 py-2" onClick={() => reject(r.id)}>
                            Rechazar
                          </button>
                          <a className="rounded-lg border px-3 py-2 underline" href={waLink(r.client_whatsapp, rejectMsg)} target="_blank" rel="noreferrer">
                            WhatsApp (rechazo)
                          </a>
                        </>
                      )}

                      {r.status === "CONFIRMED" && (
                        <>
                          <button className="rounded-lg border px-3 py-2" onClick={() => cancelConfirmed(r.id)}>
                            Cancelar
                          </button>
                          <a className="rounded-lg bg-green-600 px-3 py-2 text-white" href={waLink(r.client_whatsapp, confirmMsg)} target="_blank" rel="noreferrer">
                            WhatsApp (confirmación)
                          </a>
                          <a className="rounded-lg border px-3 py-2 underline" href={waLink(r.client_whatsapp, "Hola! 👋 Tengo una pregunta sobre tu cita.")} target="_blank" rel="noreferrer">
                            WhatsApp (duda)
                          </a>
                        </>
                      )}

                      {r.status === "CANCELLED" && (
                        <a className="rounded-lg border px-3 py-2 underline" href={waLink(r.client_whatsapp, cancelMsg)} target="_blank" rel="noreferrer">
                          WhatsApp (cancelación)
                        </a>
                      )}

                      {r.status === "REJECTED" && (
                        <a className="rounded-lg border px-3 py-2 underline" href={waLink(r.client_whatsapp, rejectMsg)} target="_blank" rel="noreferrer">
                          WhatsApp (rechazo)
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}