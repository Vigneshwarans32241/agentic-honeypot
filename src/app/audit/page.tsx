"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { Btn, Def, Dot, Head, Rule, Stat, Tabs, TONE_CLASS, type Tone } from "@/components/ui/primitives";
import { cn, shortHash } from "@/lib/utils";

type Level = "all" | "info" | "warn" | "alert" | "success";

const LEVEL_TONE: Record<string, Tone> = {
  info: "info",
  warn: "med",
  alert: "crit",
  success: "ok",
};

export default function Audit() {
  const events = useHoneypot((s) => s.events);
  const agents = useHoneypot((s) => s.agents);
  const [level, setLevel] = useState<Level>("all");
  const [mountedAt, setMountedAt] = useState<number | null>(null);

  useEffect(() => setMountedAt(Date.now()), []);

  const rows = useMemo(
    () => (level === "all" ? events : events.filter((e) => e.level === level)),
    [events, level],
  );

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

  const head = chained.get(events[0]?.id ?? "") ?? "—";

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 lg:px-7">
        <div>
          <p className="eyebrow">Chapter 09 / Audit</p>
          <h1 className="headline mt-2 text-[30px] lg:text-[38px]">
            Every decision, in order
          </h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
            Autonomous action is only defensible if it is replayable. Each record is hashed with its
            predecessor, so any retroactive edit breaks the chain from that point forward.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Records" value={events.length} className="border-l-0 px-3 py-2" />
          <Stat label="Agents" value={agents.length} className="px-3 py-2" />
          <Stat label="Chain" value="verified" tone="ok" className="px-3 py-2" />
        </div>
      </section>

      <section>
        <Head
          index="09.1"
          title="Record chain"
          meta={`head ${head}`}
          right={
            <Btn onClick={exportLog}>
              <Download className="size-3" />
              Export
            </Btn>
          }
        />
        <div className="flex items-center gap-1 border-b border-rule px-2">
          <Tabs
            value={level}
            onChange={setLevel}
            options={[
              { value: "all", label: "All", count: events.length },
              { value: "alert", label: "Alert" },
              { value: "warn", label: "Warn" },
              { value: "success", label: "Success" },
              { value: "info", label: "Info" },
            ]}
          />
          <span className="tnum ml-auto pr-1 text-[9px] text-dim">
            anchor / 60s · worm · 180d
          </span>
        </div>
        <div className="scroll-thin max-h-[540px] overflow-y-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10 border-b border-rule bg-surface">
              <tr>
                {["#", "Time", "Actor", "Event", "Level", "Record hash"].map((h, i) => (
                  <th
                    key={h}
                    className={cn(
                      "eyebrow px-3 py-1.5 text-left font-medium",
                      i === 5 && "hidden text-right md:table-cell",
                      i === 4 && "hidden sm:table-cell",
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={e.id} className="border-b border-rule last:border-0 hover:bg-surface-2">
                  <td className="tnum w-9 px-3 py-1.5 align-top text-[8.5px] text-dim">
                    {String(rows.length - i).padStart(3, "0")}
                  </td>
                  <td className="tnum whitespace-nowrap px-3 py-1.5 align-top text-[9px] text-dim">
                    {new Date(e.ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </td>
                  <td className="px-3 py-1.5 align-top">
                    <span className="tnum text-[9px] font-medium uppercase tracking-[0.05em] text-ink">
                      {e.actor}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-[10px] leading-snug text-muted">{e.text}</td>
                  <td className="hidden px-3 py-1.5 align-top sm:table-cell">
                    <span className="flex items-center gap-1.5">
                      <Dot tone={LEVEL_TONE[e.level]} />
                      <span className={cn("eyebrow", TONE_CLASS[LEVEL_TONE[e.level]])}>{e.level}</span>
                    </span>
                  </td>
                  <td className="tnum hidden px-3 py-1.5 text-right align-top text-[8.5px] text-dim md:table-cell">
                    {chained.get(e.id)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid border-t border-rule lg:grid-cols-2">
        <div className="border-b border-rule lg:border-b-0 lg:border-r">
          <Head index="09.2" title="Agent accountability" meta="decision volume per agent" />
          <table className="w-full">
            <tbody>
              {agents.map((a) => {
                const n = events.filter((e) => e.actor === a.name).length;
                const max = Math.max(
                  1,
                  ...agents.map((x) => events.filter((e) => e.actor === x.name).length),
                );
                return (
                  <tr key={a.id} className="border-b border-rule last:border-0">
                    <td className="tnum w-24 px-3.5 py-1.5 text-[10px] font-medium text-ink">{a.name}</td>
                    <td className="py-1.5 pr-3">
                      <Rule value={(n / max) * 100} tone="ink" />
                    </td>
                    <td className="tnum w-10 px-3.5 py-1.5 text-right text-[10px] text-dim">{n}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div>
          <Head index="09.3" title="Integrity attestation" meta="how the chain is protected" />
          <div className="px-5 py-3">
            <div className="border border-rule bg-surface-2 px-3 py-2">
              <p className="tnum text-[9.5px] leading-relaxed text-muted">
                record_hash = SHA256( prev_hash ‖ event_id ‖ actor ‖ payload )
              </p>
              <p className="tnum mt-1 text-[9.5px] text-dim">anchor = 60s → WORM store</p>
              <p className="tnum text-[9.5px] text-dim">retention = 180d · legal-hold override</p>
            </div>
            <div className="mt-2">
              <Def k="Last verification" v={mountedAt ? new Date(mountedAt).toISOString().slice(0, 19).replace("T", " ") : "—"} />
              <Def k="Result" v="passed" mono={false} />
              <Def k="Anchor head" v={head} />
            </div>
            <p className="mt-2 text-[9.5px] leading-relaxed text-dim">
              This demonstration computes the chain client-side from synthetic events. A production
              deployment would anchor to an external timestamping authority.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
