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

function formatCOP(value: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ServiceTabs() {
  const [services, setServices] = useState<ServiceDTO[]>([]);
  const [activeSlug, setActiveSlug] = useState<string>("");

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/services");
      const data = (await res.json()) as ServiceDTO[];
      setServices(data);
      setActiveSlug((prev) => prev || data[0]?.slug || "classic");
    })();
  }, []);

  const activeService = useMemo(
    () => services.find((s) => s.slug === activeSlug),
    [services, activeSlug]
  );

  if (!services.length) {
    return (
      <div className="rounded-xl border p-6">
        <p className="text-sm text-neutral-600">Cargando servicios…</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {services.map((s) => {
          const isActive = s.slug === activeSlug;
          return (
            <button
              key={s.slug}
              onClick={() => setActiveSlug(s.slug)}
              className={[
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                isActive
                  ? "bg-black text-white"
                  : "bg-neutral-100 text-neutral-800 hover:bg-neutral-200",
              ].join(" ")}
            >
              {s.name}
            </button>
          );
        })}
      </div>

      {activeService ? (
        <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-xl bg-neutral-50 p-4">
            <h3 className="text-xl font-bold">{activeService.name}</h3>
            <p className="mt-1 text-sm text-neutral-700">
              {activeService.description}
            </p>

            <div className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Duración</span>
                <span className="font-semibold">
                  {activeService.duration_min} min
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Precio</span>
                <span className="font-semibold">
                  {formatCOP(activeService.price)}
                </span>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-sm font-semibold text-neutral-800">Incluye</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutral-700">
                {activeService.includes.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border p-4">
            <p className="text-sm text-neutral-600">¿Lista para agendar?</p>
            <Link
              href={`/agenda?service=${encodeURIComponent(activeService.slug)}`}
              className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-pink-600 px-4 py-3 text-sm font-semibold text-white hover:bg-pink-700"
            >
              Agendar
            </Link>

            <p className="mt-3 text-xs text-neutral-500">
              En el siguiente paso conectaremos la disponibilidad real con tu
              calendario.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}