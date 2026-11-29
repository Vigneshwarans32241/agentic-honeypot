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
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 lg:px-7">
        <div>
          <p className="eyebrow">Chapter 03 / Engagements</p>
          <h1 className="headline mt-2 text-[30px] lg:text-[38px]">
            The conversation<span className="text-accent">,</span> as it happens
          </h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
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

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-rule bg-surface px-5 py-1.5">
        <span className="flex items-center gap-1.5">
          <Dot tone="ok" pulse />
          <span className="eyebrow">guardian review on</span>
        </span>
        <span className="text-[9.5px] text-dim">
          Injected messages are attributed to the current analyst and appended to the audit trail.
        </span>
        <span className="tnum ml-auto text-[9px] text-dim">read-only adversary simulation</span>
      </div>

      <EngagementConsole sessions={filtered} />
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
