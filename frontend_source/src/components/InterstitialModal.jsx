import React, { useState, useEffect } from 'react';
import { X, Megaphone } from 'lucide-react';

export default function InterstitialModal({ isOpen, onClose, adContent, skipSeconds = 5 }) {
  const [countdown, setCountdown] = useState(skipSeconds);
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(skipSeconds);
      setCanSkip(false);
      return;
    }

    setCountdown(skipSeconds);
    setCanSkip(false);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, skipSeconds]);

  if (!isOpen || !adContent) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in">
      <div className="relative w-full max-w-2xl bg-cine-surface border border-cine-border rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header with countdown or skip button */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-black/60 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cine-red animate-ping" />
            <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider flex items-center gap-1">
              <Megaphone className="w-3 h-3 text-cine-red" /> Advertisement
            </span>
          </div>

          <div>
            {canSkip ? (
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-1.5 rounded-full transition-all cursor-pointer shadow"
              >
                <span>Skip Ad</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="text-[11px] font-semibold text-cine-muted bg-white/5 px-3 py-1 rounded-full border border-white/5">
                Skip in <strong className="text-white font-mono">{countdown}s</strong>
              </span>
            )}
          </div>
        </div>

        {/* Ad Container */}
        <div className="p-6 overflow-y-auto max-h-[70vh] flex items-center justify-center min-h-[220px]">
          <div
            className="w-full text-white"
            dangerouslySetInnerHTML={{ __html: adContent }}
          />
        </div>

        {/* Footer info */}
        <div className="px-6 py-2.5 bg-black/40 border-t border-white/5 text-center text-[10px] text-cine-muted">
          Subscribe to VIP Pass for an ad-free 4K streaming experience.
        </div>
      </div>
    </div>
  );
}
