"use client";

import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";

const ICONS = {
  info: Info,
  warn: AlertTriangle,
  alert: AlertTriangle,
  success: CheckCircle2,
};

const TONE = {
  info: "border-accent/30 bg-accent/[0.07] text-accent",
  warn: "border-amber-500/30 bg-amber-500/[0.07] text-amber-300",
  alert: "border-rose-500/30 bg-rose-500/[0.08] text-rose-300",
  success: "border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-300",
};

export function Toaster() {
  const toasts = useHoneypot((s) => s.toasts);
  const dismiss = useHoneypot((s) => s.dismissToast);

  // Schedule one dismissal timer per toast id, independent of unrelated re-renders.
  useEffect(() => {
    const timers = toasts.map((t) => setTimeout(() => dismiss(t.id), 6500));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toasts.map((t) => t.id).join("|")]);

  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[330px] flex-col gap-2">
      {toasts.map((t) => {
        const Icon = ICONS[t.level];
        return (
          <div
            key={t.id}
            className={cn(
              "fade-up pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3 py-2.5 backdrop-blur-xl",
              TONE[t.level],
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold leading-tight text-ink">{t.title}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">{t.body}</p>
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="mt-0.5 text-dim transition-colors hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
