import React, { useState } from 'react';
import { X } from 'lucide-react';

export default function WhatsAppWidget({ settings }) {
  const [isDismissed, setIsDismissed] = useState(false);

  // Only show if enabled and number configured
  if (!settings?.isWhatsappSupportEnabled || !settings?.whatsappSupportNumber || isDismissed) {
    return null;
  }

  // Clean phone number: remove non-digits
  const rawNumber = String(settings.whatsappSupportNumber).replace(/[^\d]/g, '');
  if (!rawNumber) return null;

  const defaultMessage = settings.whatsappSupportMessage || 'Hello Dramora Support, I would like to ask about VIP streaming subscription.';
  const waUrl = `https://wa.me/${rawNumber}?text=${encodeURIComponent(defaultMessage)}`;

  return (
    <div className="fixed bottom-20 md:bottom-7 right-5 z-40 flex items-end gap-2 pointer-events-auto animate-fade-in group">
      {/* Floating Prompt Bubble */}
      <div className="hidden sm:flex items-center gap-2 bg-[#1C1C1C] border border-white/10 text-white text-xs px-3.5 py-2 rounded-2xl shadow-2xl backdrop-blur-md">
        <span className="w-2 h-2 rounded-full bg-[#25D366] animate-ping" />
        <span className="font-semibold text-slate-200">Need help or VIP Pass?</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsDismissed(true);
          }}
          className="text-cine-muted hover:text-white p-0.5 ml-1 transition-colors cursor-pointer"
          title="Dismiss"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Main WhatsApp Action Button */}
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-13 h-13 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white flex items-center justify-center shadow-[0_8px_25px_rgba(37,211,102,0.4)] hover:shadow-[0_10px_30px_rgba(37,211,102,0.6)] transform hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
        title="Chat with Dramora Support on WhatsApp"
      >
        {/* WhatsApp Icon */}
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          stroke="currentColor"
          strokeWidth="0"
          fill="currentColor"
        >
          <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.979-.275-.1-.476-.15-.676.15-.201.3-.777.979-.953 1.18-.175.201-.351.226-.652.075-.3-.15-1.267-.467-2.414-1.489-.893-.796-1.496-1.78-1.671-2.08-.176-.3-.019-.463.132-.613.136-.135.301-.351.452-.527.15-.175.201-.3.301-.501.101-.2.05-.376-.025-.526-.075-.15-.677-1.631-.928-2.235-.244-.588-.492-.508-.676-.518-.175-.009-.376-.01-.577-.01-.201 0-.527.076-.803.377-.275.3-1.054 1.03-1.054 2.512 0 1.482 1.079 2.912 1.23 3.113.15.201 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.634.721.23 1.378.197 1.897.12.578-.087 1.78-.727 2.031-1.43.251-.703.251-1.305.176-1.43-.075-.125-.276-.201-.577-.351z" />
          <path d="M12.004 0C5.373 0 0 5.373 0 12.004c0 2.115.552 4.175 1.6 5.992L.055 24l6.177-1.517c1.76 0.957 3.75 1.521 5.772 1.521 6.63 0 12.004-5.374 12.004-12.004C24.008 5.373 18.634 0 12.004 0zm0 21.94c-1.879 0-3.679-.508-5.244-1.468l-.376-.229-3.896.958.974-3.799-.245-.39A9.878 9.878 0 0 1 2.062 12.004c0-5.483 4.459-9.942 9.942-9.942 5.484 0 9.942 4.459 9.942 9.942 0 5.483-4.458 9.94-9.942 9.94z" />
        </svg>
      </a>
    </div>
  );
}
