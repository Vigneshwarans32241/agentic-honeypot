"use client";

import { useHoneypot } from "@/lib/store";

/** Renders a boot placeholder until the client dataset is generated. */
export function Boot({ children }: { children: React.ReactNode }) {
  const hydrated = useHoneypot((s) => s.hydrated);
  if (!hydrated) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-6">
        <div className="border-t border-ink pt-3">
          <p className="text-[10.5px] text-dim">Initialising decoy grid</p>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Generating correlated engagement dataset, agent mesh and attribution graph.
          </p>
          <div className="mt-4 h-[3px] w-full bg-rule">
            <div className="h-full w-1/3 bg-accent" />
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
