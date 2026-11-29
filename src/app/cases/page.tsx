"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Gavel,
  Lock,
  Scale,
  ShieldCheck,
  Timer,
  UserCog,
} from "lucide-react";
import { useHoneypot } from "@/lib/store";
import { Badge, Empty, Panel, PanelHeader, Segmented } from "@/components/ui/primitives";
import { cn, dateTime, timeAgo } from "@/lib/utils";
import type { CaseFile } from "@/lib/types";

type Filter = "all" | "draft" | "under-review" | "referred" | "closed";

const STATUS_TONE: Record<CaseFile["status"], "dim" | "warn" | "ok" | "accent"> = {
  draft: "dim",
  "under-review": "warn",
  referred: "ok",
  closed: "accent",
};

export default function CasesPage() {
  const cases = useHoneypot((s) => s.cases);
  const suspects = useHoneypot((s) => s.suspects);
  const setStatus = useHoneypot((s) => s.setProfileStatus);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(cases[0]?.id ?? null);
  const [exported, setExported] = useState<string | null>(null);

  const list = filter === "all" ? cases : cases.filter((c) => c.status === filter);
  const active = cases.find((c) => c.id === selected) ?? list[0] ?? null;
  const profile = active ? suspects.find((p) => p.id === active.profileId) : null;

  const exportCase = (c: CaseFile) => {
    const p = suspects.find((x) => x.id === c.profileId);
    const payload = {
      caseFile: c,
      subject: p
        ? {
            callsign: p.callsign,
            archetype: p.archetype,
            confidence: p.confidence,
            origin: p.estimatedOrigin,
            aliases: p.aliases,
            ttps: p.fingerprint.ttps,
            wallets: p.fingerprint.wallets,
          }
        : null,
      generatedAt: new Date().toISOString(),
      notice: "Synthetic demonstration dataset — contains fabricated adversary artefacts.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${c.id}-${p?.callsign ?? "subject"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(c.id);
    setTimeout(() => setExported(null), 2200);
  };

  return (
    <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-[minmax(0,380px)_1fr]">
      <Panel className="h-fit">
        <PanelHeader
          title="Case files"
          subtitle={`${cases.length} evidentiary packages`}
          icon={<ClipboardList />}
        />
        <div className="border-b border-hair p-3">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "draft", label: "Draft" },
              { value: "under-review", label: "Review" },
              { value: "referred", label: "Referred" },
            ]}
          />
        </div>
        <div className="scroll-thin max-h-[640px] overflow-y-auto">
          {list.length ? (
            list.map((c) => {
              const p = suspects.find((x) => x.id === c.profileId);
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c.id)}
                  className={cn(
                    "w-full border-b border-hair/60 px-3.5 py-2.5 text-left transition-colors last:border-0",
                    active?.id === c.id ? "bg-white/[0.045]" : "hover:bg-white/[0.02]",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="mono text-[10px] text-dim">{c.id}</span>
                    <Badge tone={STATUS_TONE[c.status]} className="ml-auto text-[8.5px]">{c.status}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-[12px] font-semibold text-ink">{p?.callsign ?? "Unknown subject"}</p>
                  <p className="truncate text-[10px] text-dim">{c.jurisdiction}</p>
                  <div className="mono mt-1 flex items-center justify-between text-[9px] text-dim">
                    <span>{c.evidenceCount} artefacts</span>
                    <span>{timeAgo(c.updatedAt)}</span>
                  </div>
                </button>
              );
            })
          ) : (
            <Empty icon={<FileText />} title="No cases in this state" hint="Open a case from any suspect dossier." />
          )}
        </div>
      </Panel>

      {active && profile ? (
        <div className="space-y-4">
          <Panel>
            <PanelHeader
              title={
                <span className="flex items-center gap-2">
                  <span className="mono text-[11px] text-dim">{active.id}</span>
                  {active.title}
                </span>
              }
              subtitle={`Subject ${profile.callsign} · ${profile.id}`}
              icon={<FileText />}
              right={
                <button
                  onClick={() => exportCase(active)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-[10.5px] font-medium text-accent transition-colors hover:bg-accent/20"
                >
                  {exported === active.id ? <CheckCircle2 className="size-3" /> : <Download className="size-3" />}
                  {exported === active.id ? "Exported" : "Export package"}
                </button>
              }
            />
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 px-4 py-2 sm:grid-cols-4">
              <Field icon={<UserCog />} label="Handler" value={active.handler} />
              <Field icon={<Building2 />} label="Jurisdiction" value={active.jurisdiction} />
              <Field icon={<Timer />} label="Opened" value={dateTime(active.createdAt)} />
              <Field icon={<ShieldCheck />} label="Evidence" value={`${active.evidenceCount} artefacts`} />
            </div>
            <div className="border-t border-hair px-4 py-3">
              <p className="label mb-1">Assessment summary</p>
              <p className="text-[12px] leading-relaxed text-muted">{active.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-hair px-4 py-2.5">
              <span className="label">Set status</span>
              {(["draft", "under-review", "referred", "closed"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(profile.id, s === "closed" ? "dormant" : "referred")}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[10px] font-medium transition-colors",
                    active.status === s
                      ? "border-accent/40 bg-accent/15 text-accent"
                      : "border-hair bg-white/[0.02] text-dim hover:text-ink",
                  )}
                >
                  {s}
                </button>
              ))}
              <Link
                href={`/suspects?id=${profile.id}`}
                className="ml-auto text-[10.5px] text-accent hover:underline"
              >
                Open full dossier →
              </Link>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader title="Evidence manifest" subtitle="Sealed artefacts with integrity hashes" icon={<Lock />} />
              <div className="scroll-thin max-h-[300px] divide-y divide-hair/60 overflow-y-auto">
                {[
                  ["Session transcripts", "JSONL", profile.sessionIds.length * 2],
                  ["Keystroke timing profiles", "CSV", profile.sessionIds.length],
                  ["Network flow records", "PCAP-NG", profile.sessionIds.length * 3],
                  ["Tooling hashes", "SHA-256", 4],
                  ["Wallet addresses", "TXT", profile.fingerprint.wallets.length || 1],
                  ["MITRE technique mappings", "STIX 2.1", profile.fingerprint.ttps.length],
                  ["Agent decision log", "JSONL", 22],
                ].map(([name, format, count], i) => (
                  <div key={name as string} className="flex items-center gap-2 px-3.5 py-2">
                    <span className="mono grid size-5 shrink-0 place-items-center rounded bg-white/[0.05] text-[8.5px] text-dim">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-ink">{name}</p>
                      <p className="mono text-[9px] text-dim">{count} items · {format}</p>
                    </div>
                    <span className="mono shrink-0 text-[8.5px] text-emerald-300/80">sealed</span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="Legal & handling" subtitle="Chain of custody and disclosure posture" icon={<Scale />} />
              <div className="space-y-2 p-3.5">
                {[
                  [Gavel, "Disclosure basis", "Computer Misuse Act analogue + local cybercrime statute; evidence gathered via authorised deception infrastructure."],
                  [ShieldCheck, "Chain of custody", "Append-only log with per-record SHA-256; timestamps anchored every 60s."],
                  [Scale, "Admissibility note", "Honeypot engagement is non-coercive; no privilege or entrapment concerns flagged by GUARDIAN review."],
                  [Lock, "PII handling", "Subject artefacts retained; third-party PII redacted at export."],
                ].map(([Icon, title, body], i) => {
                  const I = Icon as React.ElementType;
                  return (
                    <div key={i} className="flex gap-2.5 rounded-lg border border-hair bg-black/25 px-2.5 py-2">
                      <I className="mt-0.5 size-3.5 shrink-0 text-accent/70" />
                      <div>
                        <p className="text-[11px] font-medium text-ink">{title as string}</p>
                        <p className="mt-0.5 text-[10px] leading-snug text-dim">{body as string}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
        </div>
      ) : (
        <Panel>
          <Empty icon={<FileText />} title="No case selected" hint="Open a dossier and create a case file to begin an evidentiary package." />
        </Panel>
      )}
    </div>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-1.5 py-1">
      <span className="mt-0.5 text-dim [&_svg]:size-3">{icon}</span>
      <div className="min-w-0">
        <p className="label text-[8px]">{label}</p>
        <p className="truncate text-[11px] text-ink">{value}</p>
      </div>
    </div>
  );
}
