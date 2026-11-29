"use client";

import { useEffect, useState } from "react";
import { useHoneypot } from "@/lib/store";
import { Chips, Def, Dot, Head, Rule, Stat, Tag, type Tone } from "@/components/ui/primitives";
import { cn, timeAgo } from "@/lib/utils";

const ROLE_LABEL: Record<string, string> = {
  orchestrator: "Mission commander",
  deception: "Persona actor",
  profiler: "Behavioural analyst",
  correlator: "Attribution engine",
  "threat-intel": "Intel broker",
  guardian: "Safety & legal",
};

const LEVEL_TONE: Record<string, Tone> = { info: "info", warn: "med", alert: "crit", success: "ok" };

export default function Agents() {
  const agents = useHoneypot((s) => s.agents);
  const events = useHoneypot((s) => s.events);
  const [focus, setFocus] = useState<string>(agents[0]?.id ?? "");
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const active = agents.find((a) => a.id === focus) ?? agents[0];
  const totalTasks = agents.reduce((a, x) => a + x.tasksCompleted, 0);
  const avgAcc = Math.round(agents.reduce((a, x) => a + x.accuracy, 0) / (agents.length || 1));
  const avgLat = Math.round(agents.reduce((a, x) => a + x.avgLatencyMs, 0) / (agents.length || 1));

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 lg:px-7">
        <div>
          <p className="eyebrow">Chapter 05 / Agent mesh</p>
          <h1 className="headline mt-2 text-[30px] lg:text-[38px]">
            Six agents<span className="text-accent">,</span> one case
          </h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
            A cooperating crew with shared memory and a single safety authority. Autonomy is capped
            per agent; every decision is written to the audit trail before it takes effect.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Tasks executed" value={totalTasks.toLocaleString()} className="border-l-0 px-3 py-2" />
          <Stat label="Mean accuracy" value={`${avgAcc}%`} className="px-3 py-2" />
          <Stat label="Mean latency" value={`${avgLat}ms`} className="px-3 py-2" />
        </div>
      </section>

      {/* agent table */}
      <section className="border-b border-rule">
        <Head index="05.1" title="Crew register" meta="select a row to inspect" />
        <table className="w-full">
          <thead className="border-b border-rule">
            <tr>
              {["Agent", "Role", "Model", "State", "Autonomy", "Accuracy", "Tasks"].map((h, i) => (
                <th
                  key={h}
                  className={cn(
                    "eyebrow px-3.5 py-1.5 text-left font-medium",
                    i >= 4 && "text-right",
                    i === 2 && "hidden lg:table-cell",
                    i === 6 && "hidden md:table-cell",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr
                key={a.id}
                onClick={() => setFocus(a.id)}
                className={cn(
                  "cursor-pointer border-b border-rule transition-colors last:border-0",
                  focus === a.id ? "bg-surface-2" : "hover:bg-surface-2",
                )}
              >
                <td className="px-3.5 py-2">
                  <div className="flex items-center gap-2">
                    <Dot tone={a.status === "active" ? "ok" : a.status === "thinking" ? "accent" : "dim"} pulse={a.status === "thinking"} />
                    <span className="tnum text-[11.5px] font-medium text-ink">{a.name}</span>
                  </div>
                </td>
                <td className="px-3.5 py-2 text-[10.5px] text-muted">{ROLE_LABEL[a.role]}</td>
                <td className="tnum hidden px-3.5 py-2 text-[9.5px] text-dim lg:table-cell">{a.model}</td>
                <td className="px-3.5 py-2">
                  <Tag tone={a.status === "active" ? "ok" : a.status === "thinking" ? "accent" : "dim"}>{a.status}</Tag>
                </td>
                <td className="px-3.5 py-2 text-right">
                  <div className="ml-auto w-16"><Rule value={a.autonomy} tone={a.autonomy > 80 ? "med" : "ink"} /></div>
                </td>
                <td className="tnum px-3.5 py-2 text-right text-[10.5px] text-ink">{a.accuracy}%</td>
                <td className="tnum hidden px-3.5 py-2 text-right text-[10px] text-dim md:table-cell">{a.tasksCompleted.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {active ? (
        <section className="grid border-b border-rule lg:grid-cols-[1fr_1.45fr]">
          {/* spec sheet */}
          <div className="border-b border-rule lg:border-b-0 lg:border-r">
            <Head index="05.2" title={`${active.name} / specification`} meta={ROLE_LABEL[active.role]} />
            <div className="px-5 py-3">
              <p className="text-[12px] leading-relaxed text-muted">{active.description}</p>
              <div className="mt-3">
                <Def k="Status" v={active.status} mono={false} />
                <Def k="Model" v={active.model} />
                <Def k="Autonomy" v={`${active.autonomy} / 100`} />
                <Def k="Accuracy" v={`${active.accuracy}%`} />
                <Def k="Latency p50" v={`${active.avgLatencyMs}ms`} />
                <Def k="Focus" v={active.focus ?? "standing by"} />
                <Def k="Trace entries" v={String(active.log.length)} />
              </div>

              <div className="mt-3 border-t border-rule pt-2">
                <p className="eyebrow mb-1.5">Authority split</p>
                {[
                  ["Decide and act", Math.max(0, active.autonomy)],
                  ["Act with guardian review", Math.max(0, 100 - active.autonomy - 10)],
                  ["Recommend to analyst", Math.min(100, Math.max(0, 10))],
                ].map(([label, width], i) => (
                  <div key={label as string} className="mb-1 flex items-center gap-2">
                    <span className="w-[136px] shrink-0 text-[9.5px] text-dim">{label}</span>
                    <Rule value={width as number} tone={i === 0 ? "med" : i === 1 ? "ink" : "ok"} />
                    <span className="tnum w-7 text-right text-[9px] text-dim">{Math.round(width as number)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* reasoning trace */}
          <div>
            <Head
              index="05.3"
              title="Reasoning trace"
              meta="internal monologue, newest first"
              right={<span className="tnum text-[9px] text-dim">{now ? new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--"}</span>}
            />
            <div className="scroll-thin max-h-[420px] overflow-y-auto">
              {active.log.map((e) => (
                <div key={e.id} className="tick-in grid grid-cols-[54px_8px_minmax(0,1fr)_44px] items-start gap-2 border-b border-rule px-3.5 py-1.5 last:border-0">
                  <span className="tnum pt-px text-[9px] text-dim">
                    {new Date(e.ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <Dot tone={LEVEL_TONE[e.level]} />
                  <p className="text-[10.5px] leading-snug text-muted">{e.text}</p>
                  <span className="tnum pt-px text-right text-[8.5px] text-dim/80">{timeAgo(e.ts, now || Date.now())}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* collaboration graph */}
      <section>
        <Head index="05.4" title="Handoff graph" meta="how work moves between agents" />
        <div className="grid md:grid-cols-2 xl:grid-cols-3">
          {[
            ["ORCHESTRA → MIRAGE", "Assigns persona and engagement budget per intrusion"],
            ["MIRAGE → PROFILER", "Streams utterances with per-turn context windows"],
            ["PROFILER → NEXUS", "Emits trait bundles with skill and locale inference"],
            ["NEXUS → SENTRY", "Requests infra reputation and MITRE enrichment"],
            ["SENTRY → GUARDIAN", "Submits referrals for scope and legal validation"],
            ["GUARDIAN → ORCHESTRA", "Approves, blocks or throttles each engagement"],
          ].map(([edge, desc], i) => (
            <div key={edge} className={cn("border-b border-rule px-3.5 py-2.5", i % 2 === 0 && "md:border-r", i % 3 !== 2 && "xl:border-r")}>
              <p className="tnum text-[10px] font-medium text-accent">{edge}</p>
              <p className="mt-0.5 text-[9.5px] leading-snug text-dim">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex items-center gap-4 border-t border-rule px-5 py-2.5">
        <span className="eyebrow">Mesh events</span>
        <Chips
          values={events.slice(0, 4).map((e) => `${e.actor}: ${e.text.slice(0, 46)}`)}
          className="min-w-0 flex-1"
        />
      </footer>
    </div>
  );
}
