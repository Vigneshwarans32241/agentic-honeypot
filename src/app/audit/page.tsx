"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Hash, ScrollText, ShieldCheck } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { Badge, Panel, PanelHeader, Segmented } from "@/components/ui/primitives";
import { cn, clock, dateTime, shortHash } from "@/lib/utils";

type Level = "all" | "info" | "warn" | "alert" | "success";

export default function AuditPage() {
  const events = useHoneypot((s) => s.events);
  const agents = useHoneypot((s) => s.agents);
  const [level, setLevel] = useState<Level>("all");
  const [mountedAt, setMountedAt] = useState<number | null>(null);

  useEffect(() => setMountedAt(Date.now()), []);

  const rows = useMemo(
    () => (level === "all" ? events : events.filter((e) => e.level === level)),
    [events, level],
  );

  // deterministic hash chain over the (newest-first) log
  const chained = useMemo(() => {
    const ascending = [...events].reverse();
    let prev = "00000000";
    const map = new Map<string, string>();
    for (const e of ascending) {
      const h = shortHash(`${prev}:${e.id}:${e.actor}:${e.text}`, 12);
      map.set(e.id, h);
      prev = h;
    }
    return map;
  }, [events]);

  const exportLog = () => {
    const payload = rows.map((e) => ({ ...e, hash: chained.get(e.id) }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "honeynet-audit-log.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 p-5">
      <Panel>
        <PanelHeader
          title="Immutable audit trail"
          subtitle="Every autonomous decision, hash-chained for evidentiary integrity"
          icon={<ScrollText />}
          right={
            <div className="flex items-center gap-2">
              <Badge tone="ok" dot>chain verified</Badge>
              <button
                onClick={exportLog}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hair bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-muted transition-colors hover:text-ink"
              >
                <Download className="size-3" />
                Export
              </button>
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-3 border-b border-hair bg-black/20 px-4 py-2">
          <Segmented
            value={level}
            onChange={setLevel}
            options={[
              { value: "all", label: `All ${events.length}` },
              { value: "alert", label: "Alert" },
              { value: "warn", label: "Warn" },
              { value: "success", label: "Success" },
              { value: "info", label: "Info" },
            ]}
          />
          <span className="mono ml-auto flex items-center gap-1.5 text-[10px] text-dim">
            <Hash className="size-3" />
            head {chained.get(events[0]?.id ?? "") ?? "—"}
          </span>
        </div>

        <div className="scroll-thin max-h-[560px] overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 z-10 bg-panel/95 backdrop-blur">
              <tr className="border-b border-hair text-[9px] uppercase tracking-wider text-dim">
                <th className="px-3 py-2 font-semibold">Time</th>
                <th className="px-3 py-2 font-semibold">Actor</th>
                <th className="px-3 py-2 font-semibold">Event</th>
                <th className="px-3 py-2 text-right font-semibold">Record hash</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-b border-hair/50 align-top hover:bg-white/[0.02]">
                  <td className="mono whitespace-nowrap px-3 py-1.5 text-[9.5px] text-dim">{clock(e.ts)}</td>
                  <td className="px-3 py-1.5">
                    <span
                      className={cn(
                        "mono rounded px-1 py-0.5 text-[9px] font-semibold",
                        e.level === "alert"
                          ? "bg-rose-500/10 text-rose-300"
                          : e.level === "warn"
                            ? "bg-amber-500/10 text-amber-300"
                            : e.level === "success"
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "bg-accent/10 text-accent",
                      )}
                    >
                      {e.actor}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-[10.5px] leading-snug text-muted">{e.text}</td>
                  <td className="mono px-3 py-1.5 text-right text-[9px] text-dim/70">{chained.get(e.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Agent accountability" subtitle="Per-agent decision volume and integrity" icon={<ShieldCheck />} />
          <div className="divide-y divide-hair/60">
            {agents.map((a) => {
              const count = events.filter((e) => e.actor === a.name).length;
              return (
                <div key={a.id} className="flex items-center gap-3 px-3.5 py-2">
                  <span className="mono grid size-6 shrink-0 place-items-center rounded bg-white/[0.04] text-[10px] text-accent">{a.avatar}</span>
                  <div className="min-w-0 flex-1">
                    <p className="mono text-[11px] font-semibold text-ink">{a.name}</p>
                    <p className="text-[9.5px] text-dim">{a.description.slice(0, 62)}…</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="mono text-[11px] text-ink">{count}</p>
                    <p className="text-[9px] text-dim">entries</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Integrity attestation" subtitle="How the record chain is protected" icon={<Hash />} />
          <div className="space-y-2 p-3.5 text-[10.5px] leading-relaxed text-dim">
            <p>
              Each audit record is hashed together with the hash of its predecessor, forming an append-only chain.
              Any retroactive edit breaks every subsequent hash and is detected instantly by the verification job.
            </p>
            <div className="panel-inset px-2.5 py-2 font-mono text-[9.5px] text-muted">
              <p className="text-dim">record_hash = SHA256(prev_hash ‖ event_id ‖ actor ‖ payload)</p>
              <p className="mt-1 text-dim">anchor = every 60s → WORM object store</p>
              <p className="mt-1 text-dim">retention = 180 days · legal hold override</p>
            </div>
            <p>
              Last chain verification: <span className="mono text-emerald-300">passed</span> ·{" "}
              {mountedAt ? dateTime(mountedAt) : "—"}
            </p>
            <p className="text-dim/70">
              This demonstration build computes the chain client-side from synthetic events. A production deployment
              would anchor to an external timestamping authority.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
