"use client";

export function buildWhatsAppLink(phone: string, text: string) {
  const clean = phone.replace(/[^\d]/g, "");
  const urlText = encodeURIComponent(text);
  return `https://wa.me/${clean}?text=${urlText}`;
}

export default function WhatsAppFloat() {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "573001112233";
  const text = "Hola! Quiero agendar una cita de pestañas 💖";
  const href = buildWhatsAppLink(phone, text);

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-50 rounded-full bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-green-700 active:scale-[0.98]"
      aria-label="Chatear por WhatsApp"
    >
      WhatsApp
    </a>
  );
}