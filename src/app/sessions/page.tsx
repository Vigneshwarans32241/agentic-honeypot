"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useHoneypot } from "@/lib/store";
import { EngagementConsole } from "@/components/EngagementConsole";
import { Dot, Tabs } from "@/components/ui/primitives";

type Tab = "all" | "live" | "escalated" | "critical";

function Inner() {
  const sessions = useHoneypot((s) => s.sessions);
  const params = useSearchParams();
  const focusId = params.get("id");
  const [tab, setTab] = useState<Tab>("all");

  const filtered = useMemo(() => {
    let list = [...sessions].sort((a, b) => b.startedAt - a.startedAt);
    if (tab === "live") list = list.filter((s) => s.status === "live");
    if (tab === "escalated") list = list.filter((s) => s.status === "escalated");
    if (tab === "critical") list = list.filter((s) => s.severity === "critical");
    if (focusId) {
      const t = list.find((s) => s.id === focusId);
      if (t) list = [t, ...list.filter((s) => s.id !== focusId)];
    }
    return list;
  }, [sessions, tab, focusId]);

  const counts = useMemo(
    () => ({
      all: sessions.length,
      live: sessions.filter((s) => s.status === "live").length,
      escalated: sessions.filter((s) => s.status === "escalated").length,
      critical: sessions.filter((s) => s.severity === "critical").length,
    }),
    [sessions],
  );

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Engagements</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">
            The conversation<span className="text-accent">,</span> as it happens
          </h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Read the transcript while the deception agent holds cover. Every adversary line is
            scored for detections the moment it lands; you may inject the next turn to test the persona.
          </p>
        </div>
        <div className="flex items-stretch border border-rule px-1">
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "live", label: "Live", count: counts.live },
              { value: "escalated", label: "Escalated", count: counts.escalated },
              { value: "critical", label: "Critical", count: counts.critical },
            ]}
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-rule px-6 py-2 lg:px-10">
        <span className="flex items-center gap-1.5 text-[10.5px] text-dim">
          <Dot tone="ok" pulse />
          Guardian review on
        </span>
        <span className="text-[11px] text-dim">
          Injected messages are attributed to the current analyst and appended to the audit trail.
        </span>
      </div>

      <div className="px-6 lg:px-10">
        <EngagementConsole sessions={filtered} />
      </div>
    </div>
  );
}

export default function SessionsPage() {
  return (
    <Suspense fallback={<div className="px-5 py-6 text-[11px] text-dim">Loading engagement console…</div>}>
      <Inner />
    </Suspense>
  );
}
