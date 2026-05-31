"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, ShieldAlert, X } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function PrivacyPanel() {
  const [visible, setVisible] = useState(false);
  const [consent, setConsent] = useState<boolean | null>(null);
  const { info, success } = useToast();

  useEffect(() => {
    // Check if the user has already set a preference
    const storedConsent = localStorage.getItem("analytics_consent");
    if (storedConsent === null) {
      // Show the panel after a small delay for premium entrance choreography
      const timer = setTimeout(() => {
        setVisible(true);
      }, 3500);
      return () => clearTimeout(timer);
    } else {
      setConsent(storedConsent === "true");
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("analytics_consent", "true");
    setConsent(true);
    setVisible(false);
    success("Analytics preferences saved. Thank you for supporting the lab.", 3500);
    
    // Custom window event to notify other scripts of consent changes
    window.dispatchEvent(new Event("analytics_consent_updated"));
  };

  const handleOptOut = () => {
    localStorage.setItem("analytics_consent", "false");
    setConsent(false);
    setVisible(false);
    info("Opt-out acknowledged. Anonymized analytics disabled.", 4000);
    
    // Custom window event to notify other scripts of consent changes
    window.dispatchEvent(new Event("analytics_consent_updated"));
  };

  // If the user already set their preference, or the panel is dismissed, return null
  if (!visible) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[9999] max-w-xs w-[calc(100vw-40px)] border border-border/80 bg-bg2/98 backdrop-blur-md p-5 rounded-lg shadow-2xl animate-privacy-slide select-none overflow-hidden"
      role="dialog"
      aria-labelledby="privacy-title"
      aria-describedby="privacy-desc"
    >
      {/* Visual dithered grid backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.003)_0.5px,transparent_0.5px)] bg-[size:4px_4px] pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 pb-2.5 mb-3.5 relative z-10">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-gold" />
          <span 
            id="privacy-title"
            className="font-mono text-[9px] font-bold text-text3 tracking-widest uppercase"
          >
            Privacy Console
          </span>
        </div>
        <button
          onClick={() => setVisible(false)}
          className="text-text4 hover:text-text p-0.5 border border-transparent hover:border-border rounded bg-transparent transition-all cursor-pointer"
          aria-label="Dismiss panel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Description */}
      <p 
        id="privacy-desc"
        className="font-mono text-[10.5px] text-text2 leading-relaxed mb-4 relative z-10"
      >
        I utilize privacy-safe, anonymized analytics to measure reading streaks and verify that lab resources load smoothly. No tracking pixels or ad networks.
      </p>

      {/* Buttons */}
      <div className="flex gap-2.5 relative z-10">
        <button
          onClick={handleAccept}
          className="flex-1 font-mono text-[9px] font-bold text-moss hover:text-white border border-moss/30 hover:border-moss px-3 py-2 rounded transition-colors cursor-pointer text-center"
        >
          Accept
        </button>
        <button
          onClick={handleOptOut}
          className="flex-1 font-mono text-[9px] font-bold text-text4 hover:text-text border border-border hover:border-border2 px-3 py-2 rounded transition-colors cursor-pointer text-center"
        >
          Opt Out
        </button>
      </div>

      {/* Entry animation */}
      <style>{`
        .animate-privacy-slide {
          animation: privacySlideIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes privacySlideIn {
          from { opacity: 0; transform: translateY(24px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
