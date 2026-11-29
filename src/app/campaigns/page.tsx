"use client";

import Link from "next/link";
import { ArrowUpRight, Crosshair, Layers, Target, Users } from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { Badge, Meter, Panel, PanelHeader, Sparkline } from "@/components/ui/primitives";
import { cn, dateTime, severityColor, timeAgo } from "@/lib/utils";

export default function CampaignsPage() {
  const campaigns = useHoneypot((s) => s.campaigns);
  const suspects = useHoneypot((s) => s.suspects);
  const sessions = useHoneypot((s) => s.sessions);

  return (
    <div className="space-y-4 p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Panel className="p-3.5">
          <p className="label">Active campaigns</p>
          <p className="mono mt-1 text-[24px] font-semibold text-ink">{campaigns.filter((c) => c.status === "active").length}</p>
          <p className="text-[10.5px] text-dim">of {campaigns.length} tracked clusters</p>
        </Panel>
        <Panel className="p-3.5">
          <p className="label">Linked operators</p>
          <p className="mono mt-1 text-[24px] font-semibold text-ink">{suspects.length}</p>
          <p className="text-[10.5px] text-dim">across all campaigns</p>
        </Panel>
        <Panel className="p-3.5">
          <p className="label">Sessions attributed</p>
          <p className="mono mt-1 text-[24px] font-semibold text-ink">{sessions.length}</p>
          <p className="text-[10.5px] text-dim">honeypot engagements clustered</p>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {campaigns.map((c) => {
          const members = suspects.filter((p) => c.profileIds.includes(p.id));
          const spark = Array.from({ length: 18 }, (_, i) => 6 + Math.round(Math.sin(i / 2 + c.sessionCount) * 8 + i));
          return (
            <Panel key={c.id}>
              <PanelHeader
                title={
                  <span className="flex items-center gap-2">
                    <span className="mono text-[10px] text-dim">{c.id}</span>
                    {c.name}
                  </span>
                }
                subtitle={`${ARCHETYPE_LABEL[c.actor]} · ${INTENT_LABEL[c.intent]}`}
                icon={<Target />}
                right={
                  <span className={cn("rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase", severityColor(c.severity))}>
                    {c.severity}
                  </span>
                }
              />
              <div className="p-3.5">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-relaxed text-muted">{c.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.ttps.map((t) => (
                        <span key={t} className="mono rounded bg-violet-500/10 px-1 py-0.5 text-[9px] text-violet-300">{t}</span>
                      ))}
                    </div>
                  </div>
                  <div className="w-24 shrink-0">
                    <Sparkline data={spark} height={38} stroke="#fb7185" />
                    <p className="mono mt-0.5 text-center text-[9px] text-dim">session trend</p>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-hair pt-2.5 text-center">
                  <div><p className="mono text-[13px] font-semibold text-ink">{c.sessionCount}</p><p className="label text-[8px]">Sessions</p></div>
                  <div><p className="mono text-[13px] font-semibold text-ink">{members.length}</p><p className="label text-[8px]">Operators</p></div>
                  <div><p className="mono text-[13px] font-semibold text-accent">{timeAgo(c.lastSeen)}</p><p className="label text-[8px]">Last seen</p></div>
                </div>

                <div className="mt-2.5">
                  <p className="label mb-1">Linked dossiers</p>
                  <div className="space-y-1">
                    {members.map((m) => (
                      <Link
                        key={m.id}
                        href={`/suspects?id=${m.id}`}
                        className="group flex items-center gap-2 rounded-md border border-hair bg-black/30 px-2 py-1.5 transition-colors hover:border-accent/30"
                      >
                        <Users className="size-3 shrink-0 text-dim" />
                        <span className="truncate text-[10.5px] font-medium text-ink group-hover:text-accent">{m.callsign}</span>
                        <span className="text-[9px] text-dim">{ARCHETYPE_LABEL[m.archetype]}</span>
                        <span className="mono ml-auto shrink-0 text-[9.5px] text-muted">{m.confidence}%</span>
                        <ArrowUpRight className="size-3 shrink-0 text-dim group-hover:text-accent" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-hair pt-2 text-[9.5px] text-dim">
                  <span>first seen {dateTime(c.firstSeen)}</span>
                  <span className="flex items-center gap-1">
                    <Layers className="size-3" />
                    {c.status}
                  </span>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
