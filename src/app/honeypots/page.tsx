"use client";

import { useState } from "react";
import { useHoneypot } from "@/lib/store";
import {
  Chips,
  Columns,
  Def,
  Dot,
  Figure,
  Head,
  Rule,
  Stat,
  Tabs,
  Tag,
} from "@/components/ui/primitives";
import { cn, timeAgo } from "@/lib/utils";
import type { HoneypotKind } from "@/lib/types";

const KIND_LABEL: Record<HoneypotKind, string> = {
  ssh: "SSH",
  "web-admin": "Web admin",
  "api-gateway": "API gateway",
  mail: "SMTP relay",
  vpn: "VPN",
};

export default function Fleet() {
  const services = useHoneypot((s) => s.services);
  const sessions = useHoneypot((s) => s.sessions);
  const scans = useHoneypot((s) => s.scans);
  const [filter, setFilter] = useState<"all" | "online">("all");

  const visible = filter === "all" ? services : services.filter((s) => s.status === "online");
  const totals = {
    sessions: services.reduce((a, s) => a + s.sessionsEngaged, 0),
    creds: services.reduce((a, s) => a + s.credentialsCaptured, 0),
    dec: Math.round(services.reduce((a, s) => a + s.deceptionScore, 0) / (services.length || 1)),
    yield: Math.round(services.reduce((a, s) => a + s.yield, 0) / (services.length || 1)),
  };

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Decoy fleet</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">Five surfaces, five personas</h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Each decoy is a fully role-played identity with its own objective. Fidelity is how
            convincingly it holds cover; yield is how much intelligence it extracts.
          </p>
        </div>
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: services.length },
            { value: "online", label: "Online", count: services.filter((s) => s.status === "online").length },
          ]}
        />
      </section>

      <section className="grid grid-cols-2 gap-y-6 px-6 lg:grid-cols-4 lg:px-10">
        <Stat label="Sessions engaged" value={totals.sessions.toLocaleString()} note="lifetime" className="px-0" />
        <Stat label="Credentials captured" value={totals.creds} note="decoy only" className="px-0 lg:pl-8" />
        <Stat label="Mean fidelity" value={`${totals.dec}%`} note="persona realism" className="px-0 lg:pl-8" />
        <Stat label="Mean yield" value={`${totals.yield}%`} note="intel per session" className="px-0 lg:pl-8" />
      </section>

      <section className="mt-12 grid gap-x-10 gap-y-10 px-6 md:grid-cols-2 lg:px-10 xl:grid-cols-3">
        {visible.map((svc) => {
          const related = sessions.filter((s) => s.honeypotId === svc.id);
          const live = related.filter((s) => s.status === "live").length;
          return (
            <article key={svc.id}>
              <div className="flex items-center gap-2">
                <Dot tone={svc.status === "online" ? "ok" : svc.status === "degraded" ? "med" : "crit"} />
                <h2 className="text-[13px] font-medium text-ink">{svc.name}</h2>
                <span className="ml-auto text-[10.5px] text-dim">{KIND_LABEL[svc.kind]}</span>
              </div>
              <p className="mt-1 text-[10.5px] text-dim">{svc.hostname}:{svc.port}</p>

              <div className="mt-3">
                <p className="text-[11px] text-dim">Active persona</p>
                <p className="mt-1 text-[11.5px] leading-snug text-ink">{svc.persona}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-dim">{svc.personaObjective}</p>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-[10.5px] text-dim">Fidelity</span>
                  <Rule value={svc.deceptionScore} tone="ink" />
                  <span className="tnum w-6 text-right text-[10.5px] text-ink">{Math.round(svc.deceptionScore)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-[10.5px] text-dim">Yield</span>
                  <Rule value={svc.yield} tone="accent" />
                  <span className="tnum w-6 text-right text-[10.5px] text-ink">{Math.round(svc.yield)}</span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-[10.5px] text-dim">
                <span className="tnum">{svc.sessionsEngaged} sessions</span>
                <span className="tnum">{svc.credentialsCaptured} creds</span>
                <span className="ml-auto flex items-center gap-1.5">
                  <Dot tone={live ? "crit" : "dim"} pulse={live > 0} />
                  {live ? `${live} live` : "idle"}
                </span>
              </div>
              <Chips values={svc.instrumentedFor.slice(0, 3)} className="mt-1.5" />
            </article>
          );
        })}
      </section>

      <section className="mt-14 grid gap-x-12 px-6 lg:grid-cols-[1.4fr_1fr] lg:px-10">
        <div>
          <Head
            title="Inbound probe log"
            meta="Every connection against the fleet."
            right={<span className="tnum text-[10.5px] text-dim">{scans.length} events</span>}
            className="px-0"
          />
          <div className="scroll-thin max-h-[420px] overflow-y-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 z-10 border-b border-rule bg-paper">
                <tr>
                  {["Source", "Target", "Result", "When"].map((h, i) => (
                    <th key={h} className={cn("pb-1.5 text-[10.5px] font-normal text-dim", i === 3 && "text-right")}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => {
                  const svc = services.find((x) => x.id === s.honeypotId);
                  return (
                    <tr key={s.id} className="hover:bg-surface-2">
                      <td className="py-1.5">
                        <span className="tnum text-[11px] text-ink">{s.source.ip}</span>
                        <span className="ml-2 text-[10px] text-dim">{s.source.geo.city}</span>
                      </td>
                      <td className="py-1.5 text-[10.5px] text-muted">{svc?.name}</td>
                      <td className="py-1.5">
                        <Tag tone={s.result === "engaged" ? "accent" : s.result === "rejected" ? "dim" : "med"}>
                          {s.result}
                        </Tag>
                      </td>
                      <td className="tnum py-1.5 text-right text-[10px] text-dim">{timeAgo(s.ts)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <Head title="Deception limits" meta="What guardian enforces, in plain terms." className="px-0" />
          <ol className="space-y-3">
            {[
              ["No real exploit", "The agent never confirms a genuine vulnerability or runs attacker payloads."],
              ["No capability uplift", "Personas refuse working exploit code or credentials to live systems."],
              ["Scope enforcement", "Allowlisted researchers and crawlers are never deceived."],
              ["PII minimisation", "Exports are redacted; only adversary artefacts are retained."],
              ["Chain of custody", "Every transcript is hash-chained and timestamped for referral."],
            ].map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[18px_1fr] gap-2">
                <span className="tnum text-[10px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="text-[11.5px] text-ink">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-dim">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-5 space-y-0">
            <Def k="Sensor sites" v="Chennai (HQ) / Coimbatore / Bengaluru / Singapore / Dubai" mono={false} />
            <Def k="Transport" v="TLS 1.3, mTLS telemetry" />
            <Def k="Retention" v="180 days, WORM" mono={false} />
          </div>
        </div>
      </section>
    </div>
  );
}
