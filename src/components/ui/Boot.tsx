"use client";

import { useHoneypot } from "@/lib/store";

/** Renders a boot placeholder until the client dataset is generated. */
export function Boot({ children }: { children: React.ReactNode }) {
  const hydrated = useHoneypot((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3">
        <div className="relative grid size-11 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
          <span className="mono text-[15px]">◎</span>
          <span className="pulse-ring absolute inset-0 rounded-xl text-accent/50" />
        </div>
        <p className="mono text-[11px] tracking-wider text-dim">INITIALISING DECOY GRID…</p>
        <p className="max-w-xs text-center text-[10.5px] leading-relaxed text-dim/70">
          Generating correlated engagement dataset, agent mesh and attribution graph.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
