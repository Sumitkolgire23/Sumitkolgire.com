"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, X, AlertOctagon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "info", duration = 4000) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newToast: ToastItem = { id, message, type, duration };

      setToasts((prev) => {
        // Enforce maximum of 3 stacked toasts
        const current = [...prev, newToast];
        if (current.length > 3) {
          return current.slice(current.length - 3);
        }
        return current;
      });

      // Auto dismiss
      setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss]
  );

  const success = useCallback((msg: string, dur?: number) => toast(msg, "success", dur), [toast]);
  const error = useCallback((msg: string, dur?: number) => toast(msg, "error", dur), [toast]);
  const warning = useCallback((msg: string, dur?: number) => toast(msg, "warning", dur), [toast]);
  const info = useCallback((msg: string, dur?: number) => toast(msg, "info", dur), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info, dismiss }}>
      {children}
      
      {/* Toast Portal Container */}
      <div 
        className="fixed bottom-5 right-5 z-[10000] flex flex-col gap-3.5 max-w-sm w-full select-none"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ── TOAST CARD SUBCOMPONENT ──────────────────────────────────────────────────
interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

function ToastCard({ toast, onDismiss }: ToastCardProps) {
  const { id, message, type, duration = 4000 } = toast;

  // Custom styling matching wabi-sabi design tokens
  const iconMap = {
    success: <CheckCircle2 className="w-4 h-4 text-moss shrink-0" />,
    error: <AlertOctagon className="w-4 h-4 text-seal shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber shrink-0" />,
    info: <Info className="w-4 h-4 text-sky shrink-0" />,
  };

  return (
    <div
      className={cn(
        "group relative border flex gap-3.5 p-4 rounded bg-bg2/98 backdrop-blur-md shadow-2xl transition-all duration-300 animate-slide-up overflow-hidden",
        type === "success" && "border-moss/30 shadow-moss/5 hover:border-moss/50",
        type === "error" && "border-seal/30 shadow-seal/5 hover:border-seal/50",
        type === "warning" && "border-amber/30 shadow-amber/5 hover:border-amber/50",
        type === "info" && "border-sky/30 shadow-sky/5 hover:border-sky/50"
      )}
    >
      {/* Animated visual progress timer bar */}
      <div
        className={cn(
          "absolute bottom-0 left-0 h-[2.5px] w-full origin-left animate-toast-progress",
          type === "success" && "bg-moss",
          type === "error" && "bg-seal",
          type === "warning" && "bg-amber",
          type === "info" && "bg-sky"
        )}
        style={{ animationDuration: `${duration}ms` }}
      />

      <div className="pt-0.5 shrink-0">
        {iconMap[type]}
      </div>

      <div className="flex-1 min-w-0 pr-2">
        <p className="font-mono text-[11px] font-semibold text-text leading-relaxed tracking-normal break-words">
          {message}
        </p>
      </div>

      <button
        onClick={() => onDismiss(id)}
        className="text-text4 hover:text-text shrink-0 h-max p-0.5 border border-transparent hover:border-border rounded bg-transparent transition-all cursor-pointer pt-0.5"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Embedded dynamic keyframes for custom entry slide & progress */}
      <style>{`
        .animate-slide-up {
          animation: toastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-toast-progress {
          animation: toastProgress linear forwards;
        }

        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(16px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes toastProgress {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </div>
  );
}
