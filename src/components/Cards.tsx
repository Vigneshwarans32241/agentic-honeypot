"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  ChevronRight,
  Crosshair,
  Fingerprint,
} from "lucide-react";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import type { SuspectProfile, Session } from "@/lib/types";
import { cn, severityDot, timeAgo, clock } from "@/lib/utils";
import { Badge, Meter, Radial } from "@/components/ui/primitives";
import { useHoneypot } from "@/lib/store";

/* ------------------------------------------------------------------ */
/* KPI stat                                                            */
/* ------------------------------------------------------------------ */

export function Stat({
  label,
  value,
  unit,
  delta,
  hint,
  spark,
  tone = "accent",
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  hint?: string;
  spark?: React.ReactNode;
  tone?: "accent" | "ok" | "warn" | "danger" | "violet";
}) {
  const toneText: Record<string, string> = {
    accent: "text-accent",
    ok: "text-emerald-300",
    warn: "text-amber-300",
    danger: "text-rose-300",
    violet: "text-violet-300",
  };
  return (
    <div className="panel panel-hover p-3.5">
      <div className="flex items-start justify-between">
        <p className="label">{label}</p>
        {delta ? (
          <span className={cn("mono flex items-center gap-0.5 text-[10px]", toneText[tone])}>
            <ArrowUpRight className="size-3" />
            {delta}
          </span>
        ) : null}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="mono text-[22px] font-semibold leading-none tracking-tight text-ink">{value}</span>
        {unit ? <span className="mono text-[11px] text-dim">{unit}</span> : null}
      </div>
      {spark ? <div className="mt-2 -mb-1">{spark}</div> : null}
      {hint ? <p className="mt-1 text-[10.5px] text-dim">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Suspect row                                                         */
/* ------------------------------------------------------------------ */

export function SuspectRow({
  profile,
  rank,
  compact,
  onSelect,
}: {
  profile: SuspectProfile;
  rank?: number;
  compact?: boolean;
  onSelect?: (id: string) => void;
}) {
  const setActive = useHoneypot((s) => s.setActiveProfile);

  const inner = (
    <>
      {rank ? (
        <span className="mono w-4 shrink-0 text-[10px] text-dim">{rank}</span>
      ) : null}
      <div className="relative grid size-8 shrink-0 place-items-center rounded-lg border border-hair bg-black/40 text-muted">
        <Fingerprint className="size-4" strokeWidth={1.7} />
        <span
          className={cn(
            "absolute -right-0.5 -top-0.5 size-2 rounded-full",
            profile.severity === "critical"
              ? "bg-rose-400 shadow-[0_0_6px_1px] shadow-rose-500/60"
              : profile.severity === "high"
                ? "bg-orange-400"
                : "bg-amber-400",
          )}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[12.5px] font-semibold text-ink group-hover:text-accent">
            {profile.callsign}
          </p>
          <Badge tone="dim" className="hidden shrink-0 sm:inline-flex">
            {ARCHETYPE_LABEL[profile.archetype]}
          </Badge>
        </div>
        <p className="truncate text-[10.5px] text-dim">
          {INTENT_LABEL[profile.intent]} · {profile.estimatedOrigin} · {profile.sessionIds.length} sessions
        </p>
        {!compact ? (
          <Meter
            value={profile.confidence}
            tone={profile.confidence > 80 ? "ok" : profile.confidence > 60 ? "warn" : "danger"}
            className="mt-1.5 max-w-[220px]"
            height="h-1"
          />
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className="mono text-[13px] font-semibold text-ink">{profile.confidence}%</p>
        <p className="text-[9.5px] text-dim">confidence</p>
      </div>
      <ChevronRight className="size-3.5 shrink-0 text-dim transition-colors group-hover:text-accent" />
    </>
  );

  const cls =
    "group flex w-full items-center gap-3 border-b border-hair/70 px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-white/[0.025]";

  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(profile.id)} className={cls}>
        {inner}
      </button>
    );
  }

  return (
    <Link href={`/suspects?id=${profile.id}`} onClick={() => setActive(profile.id)} className={cls}>
      {inner}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Session row                                                         */
/* ------------------------------------------------------------------ */

export function SessionRow({ session }: { session: Session }) {
  const setActive = useHoneypot((s) => s.setActiveSession);
  const services = useHoneypot((s) => s.services);
  const svc = services.find((s) => s.id === session.honeypotId);
  return (
    <Link
      href={`/sessions?id=${session.id}`}
      onClick={() => setActive(session.id)}
      className="group flex items-center gap-3 border-b border-hair/70 px-3 py-2.5 transition-colors last:border-0 hover:bg-white/[0.025]"
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", severityDot(session.severity))} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="mono text-[11px] text-dim">{session.id}</span>
          <span className="truncate text-[12px] font-semibold text-ink group-hover:text-accent">
            {session.attackerHandle}
          </span>
          {session.status === "live" ? (
            <Badge tone="danger" className="animate-pulse">
              LIVE
            </Badge>
          ) : null}
        </div>
        <p className="truncate text-[10.5px] text-dim">
          {svc?.name} · {INTENT_LABEL[session.intent]} · {session.detections.length} detections
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="mono text-[11px] text-ink">{session.matchConfidence}%</p>
        <p className="mono text-[9.5px] text-dim">{session.status === "live" ? "active" : timeAgo(session.startedAt)}</p>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Agent chip                                                          */
/* ------------------------------------------------------------------ */

export function AgentChip({ name, role, status }: { name: string; role: string; status: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-hair bg-black/30 px-2 py-1.5">
      <Bot className="size-3 text-accent/70" />
      <span className="mono text-[10px] font-semibold text-ink">{name}</span>
      <span className="text-[9.5px] text-dim">{role}</span>
      <span
        className={cn(
          "ml-auto size-1.5 rounded-full",
          status === "active" ? "bg-emerald-400" : status === "thinking" ? "animate-pulse bg-accent" : "bg-slate-600",
        )}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Live event line                                                     */
/* ------------------------------------------------------------------ */

export function EventLine({
  ts,
  actor,
  text,
  level,
}: {
  ts: number;
  actor: string;
  text: string;
  level: "info" | "warn" | "alert" | "success";
}) {
  const tone =
    level === "alert"
      ? "text-rose-300"
      : level === "warn"
        ? "text-amber-300"
        : level === "success"
          ? "text-emerald-300"
          : "text-accent";
  return (
    <div className="flex items-start gap-2 border-b border-hair/50 px-3 py-1.5 font-mono text-[10.5px] leading-relaxed last:border-0">
      <span className="shrink-0 text-dim/70">{clock(ts)}</span>
      <span className={cn("w-16 shrink-0 font-semibold", tone)}>{actor}</span>
      <span className="min-w-0 flex-1 text-muted">{text}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Threat gauge block                                                  */
/* ------------------------------------------------------------------ */

export function ThreatCard({ profile }: { profile: SuspectProfile }) {
  return (
    <div className="panel-inset p-3">
      <div className="flex items-start gap-2.5">
        <Radial
          value={profile.threatScore}
          size={54}
          thickness={4}
          tone={profile.threatScore > 70 ? "#fb7185" : profile.threatScore > 45 ? "#fbbf24" : "#22d3ee"}
        />
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-ink">{profile.callsign}</p>
          <p className="text-[10px] text-dim">{ARCHETYPE_LABEL[profile.archetype]}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {profile.fingerprint.anonymizer !== "none" ? (
              <Badge tone="violet">{profile.fingerprint.anonymizer}</Badge>
            ) : (
              <Badge tone="danger">no anonymiser</Badge>
            )}
            <Badge tone="dim">{profile.fingerprint.localeFingerprint}</Badge>
          </div>
        </div>
        <Crosshair className="ml-auto size-3.5 shrink-0 text-dim" />
      </div>
    </div>
  );
}
