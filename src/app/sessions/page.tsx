"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Activity, Filter, ShieldAlert } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { EngagementConsole } from "@/components/EngagementConsole";
import { Badge, Panel, PanelHeader, Segmented } from "@/components/ui/primitives";
import type { Session } from "@/lib/types";

type Tab = "all" | "live" | "escalated" | "critical";

function SessionsInner() {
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
      const target = list.find((s) => s.id === focusId);
      if (target) list = [target, ...list.filter((s) => s.id !== focusId)];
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
    <div className="space-y-4 p-5">
      <Panel>
        <PanelHeader
          title="Engagement operations"
          subtitle="Direct the deception agent, inject adversary turns and watch attribution form in real time"
          icon={<Activity />}
          right={
            <div className="flex items-center gap-2">
              <Badge tone="danger" dot>{counts.live} live</Badge>
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  { value: "all", label: `All ${counts.all}` },
                  { value: "live", label: `Live ${counts.live}` },
                  { value: "escalated", label: `Escalated ${counts.escalated}` },
                  { value: "critical", label: `Critical ${counts.critical}` },
                ]}
              />
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-hair bg-black/20 px-4 py-2">
          <Filter className="size-3 text-dim" />
          <span className="text-[10.5px] text-dim">
            Analyst console — injected messages are attributed to the current analyst identity and logged to the audit trail.
          </span>
          <span className="mono ml-auto flex items-center gap-1.5 text-[10px] text-dim">
            <ShieldAlert className="size-3 text-emerald-400/70" />
            guardian review: on
          </span>
        </div>
      </Panel>

      <EngagementConsole sessions={filtered} />
    </div>
  );
}

export default function SessionsPage() {
  return (
    <Suspense fallback={<div className="p-5 text-[12px] text-dim">Loading engagement console…</div>}>
      <SessionsInner />
    </Suspense>
  );
}
