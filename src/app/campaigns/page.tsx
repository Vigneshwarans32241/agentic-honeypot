"use client";

import Link from "next/link";
import { useHoneypot } from "@/lib/store";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import { Chips, Columns, Dot, Head, Rule, Stat, Tag, TONE_CLASS } from "@/components/ui/primitives";
import { SEV_TONE } from "@/components/Cards";
import { cn, dateTime, timeAgo } from "@/lib/utils";

export default function Campaigns() {
  const campaigns = useHoneypot((s) => s.campaigns);
  const suspects = useHoneypot((s) => s.suspects);
  const sessions = useHoneypot((s) => s.sessions);

  return (
    <div>
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
        <div>
          <p className="text-[11px] text-dim">Campaigns</p>
          <h1 className="headline mt-3 text-[30px] lg:text-[36px]">
            Operations, not incidents
          </h1>
          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">
            Individual intrusions are noise. Campaigns are the shape of an adversary's intent across
            time, infrastructure and tooling.
          </p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-rule border border-rule">
          <Stat label="Active" value={campaigns.filter((c) => c.status === "active").length} className="border-l-0 px-3 py-2" />
          <Stat label="Operators" value={suspects.length} className="px-3 py-2" />
          <Stat label="Sessions" value={sessions.length} className="px-3 py-2" />
        </div>
      </section>

      <section className="border-b border-rule">
        <Head title="Campaign register" meta="cluster / actor / posture" />
        <table className="w-full">
          <thead className="border-b border-rule">
            <tr>
              {["ID", "Operation", "Actor", "Sessions", "First seen", "Last seen", "Posture"].map((h, i) => (
                <th
                  key={h}
                  className={cn(
                    "text-[10.5px] px-3.5 py-1.5 text-left font-medium",
                    i === 3 && "text-right",
                    (i === 4 || i === 5) && "hidden text-right md:table-cell",
                    i === 6 && "text-right",
                  )}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c.id} className="border-b border-rule last:border-0 hover:bg-surface-2">
                <td className="tnum px-3.5 py-2 text-[10.5px] text-dim">{c.id}</td>
                <td className="px-3.5 py-2">
                  <p className="text-[11.5px] font-medium text-ink">{c.name}</p>
                  <p className="text-[10px] text-dim">{INTENT_LABEL[c.intent]}</p>
                </td>
                <td className="px-3.5 py-2 text-[10px] text-muted">{ARCHETYPE_LABEL[c.actor]}</td>
                <td className="tnum px-3.5 py-2 text-right text-[10.5px] text-ink">{c.sessionCount}</td>
                <td className="tnum hidden px-3.5 py-2 text-right text-[10px] text-dim md:table-cell">{dateTime(c.firstSeen)}</td>
                <td className="tnum hidden px-3.5 py-2 text-right text-[10px] text-dim md:table-cell">{timeAgo(c.lastSeen)}</td>
                <td className="px-3.5 py-2 text-right">
                  <Tag tone={c.status === "active" ? "crit" : c.status === "contained" ? "ok" : "med"} filled={c.status === "active"}>
                    {c.status}
                  </Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid border-b border-rule lg:grid-cols-2">
        {campaigns.map((c, idx) => {
          const members = suspects.filter((p) => c.profileIds.includes(p.id));
          const series = Array.from({ length: 20 }, (_, i) => 3 + Math.round(Math.sin(i / 2 + c.sessionCount) * 4 + i / 3));
          return (
            <article
              key={c.id}
              className={cn(
                "border-b border-rule p-5",
                idx % 2 === 0 && "lg:border-r",
                idx >= campaigns.length - 2 && "lg:border-b-0",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tnum text-[10.5px] text-dim">{c.id}</span>
                    <span className={cn("text-[10.5px]", TONE_CLASS[SEV_TONE[c.severity]])}>{c.severity}</span>
                  </div>
                  <h2 className="headline mt-1 text-[20px]">{c.name}</h2>
                  <p className="mt-0.5 text-[10.5px] text-dim">
                    {ARCHETYPE_LABEL[c.actor]}
                    <span className="px-1 text-rule-strong">/</span>
                    {INTENT_LABEL[c.intent]}
                  </p>
                </div>
                <div className="w-24 shrink-0">
                  <Columns data={series} className="h-10" highlightIndex={[18, 19]} />
                  <p className="text-[10.5px] mt-1 text-right">trend</p>
                </div>
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-muted">{c.description}</p>

              <div className="mt-2.5">
                <p className="text-[10.5px] mb-1">TTP bundle</p>
                <Chips values={c.ttps} tone="info" />
              </div>

              <div className="mt-3 border-t border-rule pt-2">
                <p className="text-[10.5px] mb-1">Linked dossiers</p>
                <div className="space-y-0">
                  {members.map((m) => (
                    <Link
                      key={m.id}
                      href={`/suspects?id=${m.id}`}
                      className="group flex items-center gap-2 border-b border-rule py-1.5 last:border-0"
                    >
                      <Dot tone={SEV_TONE[m.severity]} />
                      <span className="truncate text-[10.5px] text-ink group-hover:text-accent">{m.callsign}</span>
                      <span className="text-[10.5px] ml-auto shrink-0">{m.archetype}</span>
                      <span className="tnum w-7 shrink-0 text-right text-[10px] text-ink">{m.confidence}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-rule pt-1.5">
                <span className="tnum text-[10px] text-dim">first seen {dateTime(c.firstSeen)}</span>
                <span className="flex items-center gap-2">
                  <Rule value={(c.sessionCount / Math.max(...campaigns.map((x) => x.sessionCount))) * 100} tone="ink" className="w-16" />
                  <span className="tnum text-[10px] text-dim">{c.sessionCount} sess.</span>
                </span>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
