"use client";

import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useHoneypot } from "@/lib/store";
import { Dot } from "@/components/ui/primitives";

const TONE: Record<string, { text: string; rule: string }> = {
  info: { text: "text-info", rule: "bg-info" },
  warn: { text: "text-med", rule: "bg-med" },
  alert: { text: "text-crit", rule: "bg-crit" },
  success: { text: "text-ok", rule: "bg-ok" },
};

export function Toaster() {
  const toasts = useHoneypot((s) => s.toasts);
  const dismiss = useHoneypot((s) => s.dismissToast);
  const key = toasts.map((t) => t.id).join("|");

  useEffect(() => {
    const timers = toasts.map((t) => setTimeout(() => dismiss(t.id), 6500));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-0 right-0 z-50 flex w-[352px] max-w-[calc(100vw-1rem)] flex-col border-t border-l border-rule bg-surface">
      <div className="flex items-center justify-between border-b border-rule px-3 py-1.5">
        <span className="text-[10.5px] text-dim">Dispatches</span>
        <span className="tnum text-[10.5px] text-dim">{toasts.length} pending</span>
      </div>
      {toasts.map((t) => {
        const tone = TONE[t.level] ?? TONE.info;
        return (
          <button
            key={t.id}
            onClick={() => dismiss(t.id)}
            className="tick-in group relative flex flex-col border-b border-rule px-3 py-2 text-left transition-colors last:border-0 hover:bg-surface-2"
          >
            <span className={cn("absolute inset-y-0 left-0 w-[2px]", tone.rule)} />
            <span className="flex items-center gap-1.5 pl-1.5">
              <Dot tone={t.level === "alert" ? "crit" : t.level === "warn" ? "med" : t.level === "success" ? "ok" : "info"} />
              <span className={cn("text-[10px] font-medium uppercase tracking-[0.08em]", tone.text)}>
                {t.title}
              </span>
            </span>
            <span className="mt-0.5 pl-1.5 text-[10.5px] leading-snug text-muted">{t.body}</span>
          </button>
        );
      })}
    </div>
  );
}
