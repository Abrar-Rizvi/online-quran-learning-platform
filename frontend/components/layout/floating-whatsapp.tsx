import { ADMISSIONS_WHATSAPP_URL } from "@/lib/admissions-contact";
import { WhatsAppIcon } from "./footer-icons";

export function FloatingWhatsApp() {
  return (
    <a
      href={ADMISSIONS_WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with admissions on WhatsApp (opens in a new tab)"
      className="floating-whatsapp focus-ring fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-20 grid size-12 place-items-center rounded-full bg-[#25D366] text-white shadow-[var(--shadow-floating)] sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))] sm:left-[max(1.5rem,env(safe-area-inset-left))] sm:size-14"
    >
      <WhatsAppIcon className="size-6 sm:size-7" />
    </a>
  );
}
