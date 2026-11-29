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
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-rule px-5 py-5 lg:px-7">
        <div>
          <p className="eyebrow">Chapter 02 / Decoy fleet</p>
          <h1 className="headline mt-2 text-[30px] lg:text-[38px]">
            Five surfaces<span className="text-accent">,</span> five personas
          </h1>
          <p className="mt-2 max-w-xl text-[12px] leading-relaxed text-muted">
            Each decoy is a fully role-played identity with its own objective. Fidelity is the
            measure of how convincingly it holds cover; yield is how much intelligence it extracts.
          </p>
        </div>
        <div className="flex items-stretch border border-rule">
          <Tabs
            value={filter}
            onChange={setFilter}
            className="px-1"
            options={[
              { value: "all", label: "All", count: services.length },
              { value: "online", label: "Online", count: services.filter((s) => s.status === "online").length },
            ]}
          />
        </div>
      </section>

      <section className="grid grid-cols-2 border-b border-rule lg:grid-cols-4">
        <Stat label="Sessions engaged" value={totals.sessions.toLocaleString()} note="lifetime" />
        <Stat label="Credentials captured" value={totals.creds} note="decoy only, never live" />
        <Stat label="Mean fidelity" value={totals.dec} unit="%" note="persona realism" />
        <Stat label="Mean yield" value={totals.yield} unit="%" note="intel extracted / session" />
      </section>

      <section className="grid border-b border-rule md:grid-cols-2 xl:grid-cols-3">
        {visible.map((svc, i) => {
          const related = sessions.filter((s) => s.honeypotId === svc.id);
          const live = related.filter((s) => s.status === "live").length;
          return (
            <article
              key={svc.id}
              className={cn(
                "border-b border-rule p-4 md:border-r xl:border-r",
                i % 2 === 1 && "md:border-r-0 xl:border-r",
                (i + 1) % 3 === 0 && "xl:border-r-0",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Dot tone={svc.status === "online" ? "ok" : svc.status === "degraded" ? "med" : "crit"} />
                    <h2 className="truncate text-[13px] font-medium text-ink">{svc.name}</h2>
                  </div>
                  <p className="tnum mt-0.5 truncate text-[9.5px] text-dim">
                    {svc.hostname}:{svc.port}
                  </p>
                </div>
                <span className="eyebrow shrink-0">{KIND_LABEL[svc.kind]}</span>
              </div>

              <div className="mt-3 border border-rule bg-surface-2 px-2 py-1.5">
                <p className="eyebrow text-[8px]">Banner served</p>
                <p className="tnum mt-0.5 truncate text-[9.5px] text-muted">{svc.banner}</p>
              </div>

              <div className="mt-3">
                <p className="eyebrow">Active persona</p>
                <p className="mt-1 text-[11px] leading-snug text-ink">{svc.persona}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-dim">{svc.personaObjective}</p>
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="eyebrow w-[46px] shrink-0 text-[8px]">Fidelity</span>
                  <Rule value={svc.deceptionScore} tone="ink" />
                  <span className="tnum w-6 text-right text-[9.5px] text-ink">{Math.round(svc.deceptionScore)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="eyebrow w-[46px] shrink-0 text-[8px]">Yield</span>
                  <Rule value={svc.yield} tone="accent" />
                  <span className="tnum w-6 text-right text-[9.5px] text-ink">{Math.round(svc.yield)}</span>
                </div>
              </div>

              <div className="mt-3 flex items-end justify-between border-t border-rule pt-2">
                <div className="space-y-0.5">
                  <p className="tnum text-[11px] text-ink">
                    {svc.sessionsEngaged} <span className="text-[9px] text-dim">sessions</span>
                  </p>
                  <p className="tnum text-[11px] text-ink">
                    {svc.credentialsCaptured} <span className="text-[9px] text-dim">creds</span>
                  </p>
                </div>
                <span className="flex items-center gap-1.5">
                  <Dot tone={live ? "crit" : "dim"} pulse={live > 0} />
                  <span className="eyebrow">{live ? `${live} live` : "idle"}</span>
                </span>
              </div>

              <Chips values={svc.instrumentedFor} className="mt-2" />
            </article>
          );
        })}
      </section>

      <section className="grid border-b border-rule xl:grid-cols-[1.5fr_1fr]">
        <div className="border-b border-rule xl:border-b-0 xl:border-r">
          <Head index="02.1" title="Inbound probe log" meta="every connection against the fleet" right={<span className="tnum text-[9.5px] text-dim">{scans.length} events</span>} />
          <div className="scroll-thin max-h-[400px] overflow-y-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 z-10 border-b border-rule bg-surface">
                <tr>
                  {["Source", "ASN", "Target", "Result", "Note", "When"].map((h, i) => (
                    <th
                      key={h}
                      className={cn(
                        "eyebrow px-3 py-1.5 font-medium",
                        i === 5 && "text-right",
                        i === 4 && "hidden md:table-cell",
                      )}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => {
                  const svc = services.find((x) => x.id === s.honeypotId);
                  return (
                    <tr key={s.id} className="border-b border-rule last:border-0 hover:bg-surface-2">
                      <td className="px-3 py-1.5">
                        <span className="tnum text-[10.5px] text-ink">{s.source.ip}</span>
                        <p className="text-[9px] text-dim">
                          {s.source.geo.city}, {s.source.geo.countryCode}
                        </p>
                      </td>
                      <td className="tnum px-3 py-1.5 text-[9.5px] text-muted">{s.source.asn}</td>
                      <td className="px-3 py-1.5 text-[10px] text-muted">
                        {svc?.name}
                        <span className="tnum text-dim">:{s.port}</span>
                      </td>
                      <td className="px-3 py-1.5">
                        <Tag tone={s.result === "engaged" ? "accent" : s.result === "rejected" ? "dim" : "med"}>
                          {s.result}
                        </Tag>
                      </td>
                      <td className="hidden px-3 py-1.5 text-[9.5px] text-dim md:table-cell">{s.note}</td>
                      <td className="tnum px-3 py-1.5 text-right text-[9px] text-dim">{timeAgo(s.ts)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <Head index="02.2" title="Deception guarantees" meta="enforced by guardian" />
          <div className="px-4 py-3">
            <ol className="space-y-2.5">
              {[
                ["No real exploit", "The agent never confirms a genuine vulnerability or executes attacker payloads."],
                ["No capability uplift", "Personas refuse working exploit code or credentials to live systems."],
                ["Scope enforcement", "Allowlisted researchers, crawlers and uptime monitors are never deceived."],
                ["PII minimisation", "Exports are redacted; only adversary artefacts are retained."],
                ["Chain of custody", "Every transcript is hash-chained and timestamped for referral."],
              ].map(([title, body], i) => (
                <li key={title} className="grid grid-cols-[20px_1fr] gap-2">
                  <span className="tnum border-t border-ink pt-0.5 text-[9px] text-dim">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[11px] font-medium text-ink">{title}</p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-dim">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="border-t border-rule px-4 py-2.5">
            <Def k="Sensor sites" v="Chennai / Bengaluru / Singapore / Frankfurt / Ashburn" mono={false} />
            <Def k="Transport" v="TLS 1.3, mTLS telemetry" />
            <Def k="Retention" v="180 days, WORM" mono={false} />
            <Def k="Coverage" v={`${services.reduce((a, s) => a + s.instrumentedFor.length, 0)} techniques`} />
          </div>
        </div>
      </section>

      <section>
        <Head index="02.3" title="Probe outcome mix" meta="rolling 72h" />
        <div className="grid grid-cols-3 divide-x divide-rule">
          {(["engaged", "rejected", "accepted"] as const).map((k) => {
            const n = scans.filter((s) => s.result === k).length;
            return (
              <div key={k} className="px-4 py-3">
                <p className="eyebrow">{k}</p>
                <p className="display mt-1.5 text-[26px]">
                  {n}
                  <span className="ml-1 text-[10px] font-normal tracking-normal text-dim">
                    {Math.round((n / Math.max(1, scans.length)) * 100)}%
                  </span>
                </p>
                <Columns
                  data={Array.from({ length: 16 }, (_, i) => 2 + Math.round(Math.sin(i / 2 + n) * 3 + i / 3))}
                  className="mt-2 h-8"
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
