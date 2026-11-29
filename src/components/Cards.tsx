"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import type { Session, SuspectProfile } from "@/lib/types";
import { cn, clock, timeAgo } from "@/lib/utils";
import { Dot, Rule, Tag, type Tone } from "@/components/ui/primitives";
import { useHoneypot } from "@/lib/store";

export const SEV_TONE: Record<string, Tone> = {
  critical: "crit",
  high: "high",
  medium: "med",
  low: "low",
};

/* ------------------------------------------------------------------ */
/* Suspect ledger row                                                  */
/* ------------------------------------------------------------------ */

export function SuspectRow({
  profile,
  rank,
  onSelect,
  active,
}: {
  profile: SuspectProfile;
  rank?: number;
  onSelect?: (id: string) => void;
  active?: boolean;
}) {
  const setActive = useHoneypot((s) => s.setActiveProfile);

  const inner = (
    <>
      {rank !== undefined ? (
        <span className="tnum w-5 shrink-0 text-[9.5px] text-dim">
          {String(rank).padStart(2, "0")}
        </span>
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate text-[12px] font-medium leading-tight text-ink group-hover:text-accent">
            {profile.callsign}
          </p>
          <span className="eyebrow shrink-0">{ARCHETYPE_LABEL[profile.archetype]}</span>
        </div>
        <p className="mt-0.5 truncate text-[10px] leading-tight text-dim">
          {INTENT_LABEL[profile.intent]}
          <span className="px-1 text-rule-strong">/</span>
          {profile.estimatedOrigin}
          <span className="px-1 text-rule-strong">/</span>
          {profile.sessionIds.length} sess.
        </p>
      </div>

      <div className="w-14 shrink-0">
        <Rule value={profile.threatScore} tone={SEV_TONE[profile.severity]} />
      </div>

      <span className="tnum w-8 shrink-0 text-right text-[12px] text-ink">{profile.confidence}</span>

      <ChevronRight className="size-3 shrink-0 text-rule-strong transition-colors group-hover:text-accent" />
    </>
  );

  const cls = cn(
    "group flex w-full items-center gap-3 border-b border-rule px-3.5 py-2.5 text-left transition-colors last:border-0",
    active ? "bg-surface-2" : "hover:bg-surface-2",
  );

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
/* Session ledger row                                                  */
/* ------------------------------------------------------------------ */

export function SessionRow({ session, active }: { session: Session; active?: boolean }) {
  const setActive = useHoneypot((s) => s.setActiveSession);
  const services = useHoneypot((s) => s.services);
  const svc = services.find((s) => s.id === session.honeypotId);

  return (
    <Link
      href={`/sessions?id=${session.id}`}
      onClick={() => setActive(session.id)}
      className={cn(
        "group flex items-center gap-2.5 border-b border-rule px-3.5 py-2 transition-colors last:border-0",
        active ? "bg-surface-2" : "hover:bg-surface-2",
      )}
    >
      <Dot tone={SEV_TONE[session.severity]} pulse={session.status === "live"} />
      <span className="tnum w-[46px] shrink-0 text-[9.5px] text-dim">{session.id}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] leading-tight text-ink group-hover:text-accent">
          {session.attackerHandle}
        </p>
        <p className="truncate text-[9.5px] leading-tight text-dim">
          {svc?.name} <span className="px-0.5 text-rule-strong">/</span> {INTENT_LABEL[session.intent]}
        </p>
      </div>
      <span className="tnum hidden w-10 shrink-0 text-right text-[9.5px] text-dim sm:block">
        {session.detections.length} det.
      </span>
      <span className="tnum w-7 shrink-0 text-right text-[11px] text-ink">{session.matchConfidence}</span>
      <span className="tnum hidden w-12 shrink-0 text-right text-[9px] text-dim sm:block">
        {session.status === "live" ? "live" : timeAgo(session.startedAt)}
      </span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Event line                                                          */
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
  const tone: Tone =
    level === "alert" ? "crit" : level === "warn" ? "med" : level === "success" ? "ok" : "info";
  return (
    <div className="flex items-start gap-2 border-b border-rule px-3.5 py-[7px] last:border-0">
      <span className="tnum shrink-0 pt-px text-[9px] text-dim">{clock(ts)}</span>
      <Dot tone={tone} />
      <span className="w-[62px] shrink-0 text-[9px] font-medium uppercase tracking-[0.06em] text-ink">
        {actor}
      </span>
      <span className="min-w-0 flex-1 text-[10.5px] leading-snug text-muted">{text}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export function MiniLabel({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

export function SeverityTag({ severity }: { severity: string }) {
  return (
    <Tag tone={SEV_TONE[severity] ?? "dim"}>
      <span>{severity}</span>
    </Tag>
  );
}
