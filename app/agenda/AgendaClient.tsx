"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type ServiceDTO = {
  slug: string;
  name: string;
  duration_min: number;
  price: number;
  description: string;
  includes: string[];
};

type SlotDTO = {
  startUtc: string;
  endUtc: string;
  label: string; // "HH:mm" Bogotá
};

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AgendaClient({ initialService }: { initialService: string }) {
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [serviceSlug, setServiceSlug] = useState<string>(initialService);
  const [date, setDate] = useState<string>(todayISO());

  const [slots, setSlots] = useState<SlotDTO[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotDTO | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/services");
      const data = (await res.json()) as ServiceDTO[];
      setServices(data);
      setServiceSlug((prev) => prev || data[0]?.slug || "");
    })();
  }, []);

  const selectedService = useMemo(
    () => services.find((s) => s.slug === serviceSlug),
    [services, serviceSlug]
  );

  useEffect(() => {
    if (!serviceSlug || !date) return;

    setLoadingSlots(true);
    setSlotsError(null);
    setSelectedSlot(null);

    (async () => {
      try {
        const res = await fetch(
          `/api/availability?date=${encodeURIComponent(date)}&service=${encodeURIComponent(serviceSlug)}`
        );
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as any;
          throw new Error(body?.error || `Error ${res.status}`);
        }
        const data = (await res.json()) as { slots: SlotDTO[] };
        setSlots(data.slots || []);
      } catch (e: any) {
        setSlotsError(e?.message || "Error consultando disponibilidad");
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    })();
  }, [serviceSlug, date]);

  return (
    <main className="min-h-screen bg-neutral-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-extrabold tracking-tight">
            Lashes Saray
          </Link>
          <Link href="/" className="text-sm font-semibold text-neutral-700 hover:text-black">
            Volver
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-extrabold tracking-tight">Agenda</h1>
        <p className="mt-2 text-sm text-neutral-700">
          Selecciona servicio y fecha. Verás los horarios disponibles (calendario: “Citas Pestañas”).
        </p>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border bg-white p-6">
            <label className="text-sm font-semibold">Servicio</label>
            <select
              className="mt-2 w-full rounded-xl border px-3 py-2 text-sm"
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
            >
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} ({s.duration_min} min)
                </option>
              ))}
            </select>

            <label className="mt-4 block text-sm font-semibold">Fecha</label>
            <input
              type="date"
              className="mt-2 w-full rounded-xl border px-3 py-2 text-sm"
              min={todayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <div className="mt-4 rounded-xl bg-neutral-50 p-4 text-sm text-neutral-700">
              <p className="font-semibold">Zona horaria:</p>
              <p className="mt-1">America/Bogota</p>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6">
            <h2 className="text-lg font-extrabold">Horarios disponibles</h2>

            {loadingSlots ? (
              <p className="mt-3 text-sm text-neutral-600">Cargando horarios…</p>
            ) : slotsError ? (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {slotsError}
              </div>
            ) : slots.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-600">
                No hay horarios disponibles para esta fecha.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((s) => {
                  const isSelected = selectedSlot?.startUtc === s.startUtc;
                  return (
                    <button
                      key={s.startUtc}
                      onClick={() => setSelectedSlot(s)}
                      className={[
                        "rounded-xl border px-3 py-2 text-sm font-semibold",
                        isSelected
                          ? "border-black bg-black text-white"
                          : "bg-white hover:bg-neutral-50",
                      ].join(" ")}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 rounded-xl bg-neutral-50 p-4 text-sm text-neutral-700">
              <p>
                <span className="font-semibold">Servicio:</span>{" "}
                {selectedService?.name ?? "—"}
              </p>
              <p className="mt-1">
                <span className="font-semibold">Fecha:</span> {date}
              </p>
              <p className="mt-1">
                <span className="font-semibold">Hora:</span>{" "}
                {selectedSlot?.label ?? "—"}
              </p>

              <p className="mt-3 text-xs text-neutral-500">
                En el Paso 3 agregamos el formulario y creamos la solicitud (PENDING).
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}