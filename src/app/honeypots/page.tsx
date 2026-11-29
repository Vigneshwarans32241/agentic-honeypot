"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Boxes,
  Cpu,
  Globe,
  KeyRound,
  Lock,
  MessagesSquare,
  Server,
  ShieldCheck,
  Terminal,
  Wifi,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import {
  Badge,
  KV,
  Meter,
  Panel,
  PanelHeader,
  Radial,
  Segmented,
} from "@/components/ui/primitives";
import { cn, pct, timeAgo } from "@/lib/utils";
import type { HoneypotKind } from "@/lib/types";

const KIND_ICON: Record<HoneypotKind, React.ElementType> = {
  ssh: Terminal,
  "web-admin": Globe,
  "api-gateway": Cpu,
  mail: MessagesSquare,
  vpn: Lock,
};

const KIND_TONE: Record<HoneypotKind, string> = {
  ssh: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
  "web-admin": "text-accent border-accent/30 bg-accent/10",
  "api-gateway": "text-violet-300 border-violet-500/30 bg-violet-500/10",
  mail: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  vpn: "text-sky-300 border-sky-500/30 bg-sky-500/10",
};

export default function HoneypotsPage() {
  const services = useHoneypot((s) => s.services);
  const sessions = useHoneypot((s) => s.sessions);
  const scans = useHoneypot((s) => s.scans);
  const [filter, setFilter] = useState<"all" | "online">("all");

  const visible = filter === "all" ? services : services.filter((s) => s.status === "online");

  return (
    <div className="space-y-4 p-5">
      <Panel>
        <PanelHeader
          title="Instrumented decoy fleet"
          subtitle="Each surface is a fully role-played persona. Every interaction is captured, scored and attributed."
          icon={<Boxes />}
          right={
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: `All ${services.length}` },
                { value: "online", label: `Online ${services.filter((s) => s.status === "online").length}` },
              ]}
            />
          }
        />
        <div className="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2 xl:grid-cols-3">
          {visible.map((svc) => {
            const Icon = KIND_ICON[svc.kind];
            const related = sessions.filter((s) => s.honeypotId === svc.id);
            const live = related.filter((s) => s.status === "live").length;
            return (
              <div key={svc.id} className="panel-inset panel-hover p-3.5">
                <div className="flex items-start gap-2.5">
                  <div className={cn("grid size-9 shrink-0 place-items-center rounded-lg border", KIND_TONE[svc.kind])}>
                    <Icon className="size-[17px]" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[13px] font-semibold text-ink">{svc.name}</p>
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          svc.status === "online" ? "bg-emerald-400" : svc.status === "degraded" ? "bg-amber-400" : "bg-rose-400",
                        )}
                      />
                    </div>
                    <p className="mono truncate text-[10px] text-dim">{svc.hostname}:{svc.port}</p>
                  </div>
                  <Radial
                    value={svc.deceptionScore}
                    size={44}
                    thickness={3.5}
                    tone={svc.deceptionScore > 90 ? "#34d399" : svc.deceptionScore > 80 ? "#22d3ee" : "#fbbf24"}
                    sublabel="DEC"
                  />
                </div>

                <div className="mt-2.5 rounded-md border border-hair bg-black/40 px-2 py-1.5">
                  <p className="label mb-0.5 text-[8px]">Service banner served</p>
                  <p className="mono truncate text-[10px] text-muted">{svc.banner}</p>
                </div>

                <div className="mt-2">
                  <p className="label text-[8px]">Active persona</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink">{svc.persona}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-dim">{svc.personaObjective}</p>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-hair pt-2.5 text-center">
                  <div>
                    <p className="mono text-[13px] font-semibold text-ink">{svc.sessionsEngaged}</p>
                    <p className="label text-[8px]">Sessions</p>
                  </div>
                  <div>
                    <p className="mono text-[13px] font-semibold text-rose-300">{svc.credentialsCaptured}</p>
                    <p className="label text-[8px]">Creds</p>
                  </div>
                  <div>
                    <p className="mono text-[13px] font-semibold text-accent">{live}</p>
                    <p className="label text-[8px]">Live</p>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="label w-[52px] text-[8px]">Yield</span>
                    <Meter value={svc.yield} tone="ok" height="h-1" />
                    <span className="mono w-7 text-right text-[9px] text-dim">{pct(svc.yield)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="label w-[52px] text-[8px]">Coverage</span>
                    <Meter value={(svc.instrumentedFor.length / 5) * 100} tone="violet" height="h-1" />
                    <span className="mono w-7 text-right text-[9px] text-dim">{svc.instrumentedFor.length}</span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {svc.instrumentedFor.map((t) => (
                    <span key={t} className="mono rounded bg-white/[0.04] px-1 py-0.5 text-[9px] text-muted">{t}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel>
          <PanelHeader
            title="Inbound probe log"
            subtitle="Every connection against the decoy fleet — engaged, rejected or accepted"
            icon={<Wifi />}
            right={<Badge tone="accent" dot>{scans.length} events</Badge>}
          />
          <div className="scroll-thin max-h-[380px] overflow-y-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 z-10 bg-panel/95 backdrop-blur">
                <tr className="border-b border-hair text-[9.5px] uppercase tracking-wider text-dim">
                  <th className="px-3 py-2 font-semibold">Source</th>
                  <th className="px-3 py-2 font-semibold">ASN</th>
                  <th className="px-3 py-2 font-semibold">Target</th>
                  <th className="px-3 py-2 font-semibold">Result</th>
                  <th className="px-3 py-2 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {scans.map((s) => {
                  const svc = services.find((x) => x.id === s.honeypotId);
                  return (
                    <tr key={s.id} className="border-b border-hair/50 text-[11px] hover:bg-white/[0.02]">
                      <td className="px-3 py-1.5">
                        <span className="mono text-ink">{s.source.ip}</span>
                        <p className="text-[9.5px] text-dim">{s.source.geo.city}, {s.source.geo.countryCode}</p>
                      </td>
                      <td className="mono px-3 py-1.5 text-[10px] text-muted">{s.source.asn}</td>
                      <td className="px-3 py-1.5 text-[10.5px] text-muted">{svc?.name}<span className="mono text-dim">:{s.port}</span></td>
                      <td className="px-3 py-1.5">
                        <Badge tone={s.result === "engaged" ? "accent" : s.result === "rejected" ? "dim" : "warn"}>
                          {s.result}
                        </Badge>
                      </td>
                      <td className="mono px-3 py-1.5 text-right text-[9.5px] text-dim">{timeAgo(s.ts)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Deception guarantees"
            subtitle="Hard safety properties enforced by GUARDIAN"
            icon={<ShieldCheck />}
          />
          <div className="space-y-1 p-3.5">
            {[
              ["No real exploit", "The agent never confirms a genuine vulnerability or executes attacker payloads."],
              ["No capability uplift", "Personas refuse requests for working exploit code or credentials to live systems."],
              ["Scope enforcement", "Allowlisted researchers, crawlers and uptime monitors are never deceived."],
              ["PII minimisation", "Exports are redacted; only adversary artefacts are retained."],
              ["Legal chain of custody", "Every transcript is hash-chained and timestamped for referral."],
            ].map(([title, body], i) => (
              <div key={title} className="flex gap-2.5 border-b border-hair/60 py-2 last:border-0">
                <span className="mono mt-0.5 grid size-4 shrink-0 place-items-center rounded bg-emerald-500/10 text-[9px] text-emerald-300">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[11.5px] font-medium text-ink">{title}</p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-dim">{body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-hair px-3.5 py-2.5">
            <KV k="Sensor locations" v="Chennai · Bengaluru · Singapore · Frankfurt · Ashburn" />
            <KV k="Transport" v="TLS 1.3, mTLS telemetry" mono />
            <KV k="Retention" v="180 days, WORM storage" />
          </div>
        </Panel>
      </div>
    </div>
  );
}
