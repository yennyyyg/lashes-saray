import ServiceTabs from "@/components/ServiceTabs";
import WhatsAppFloat from "@/components/WhatsAppFloat";

export default function Home() {
  return (
    <main className="min-h-screen bg-neutral-50">
      <header className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="font-extrabold tracking-tight">Lashes Saray</div>
          <nav className="flex gap-4 text-sm font-semibold text-neutral-700">
            <a href="#servicios" className="hover:text-black">
              Servicios
            </a>
            <a href="/agenda" className="hover:text-black">
              Agenda
            </a>
            <a href="#contacto" className="hover:text-black">
              Contacto
            </a>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-10">
        <div className="rounded-3xl bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Pestañas que resaltan tu mirada ✨
          </h1>
          <p className="mt-3 max-w-2xl text-neutral-700">
            Agenda tu cita en minutos. Selecciona el servicio y envía una
            solicitud. Te confirmaremos por WhatsApp.
          </p>

          <div className="mt-6">
            <a
              href="#servicios"
              className="inline-flex rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              Ver servicios
            </a>
          </div>
        </div>
      </section>

      <section id="servicios" className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">
          Servicios
        </h2>
        <ServiceTabs />
      </section>

      <section id="contacto" className="mx-auto max-w-5xl px-4 pb-20">
        <div className="rounded-2xl border bg-white p-6">
          <h2 className="text-xl font-extrabold">Contacto</h2>
          <p className="mt-2 text-sm text-neutral-700">
            Escríbenos por WhatsApp para resolver dudas o confirmar tu cita.
          </p>
        </div>
      </section>

      <WhatsAppFloat />
    </main>
  );
}