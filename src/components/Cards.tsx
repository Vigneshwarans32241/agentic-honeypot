"use client";

import Link from "next/link";
import { ARCHETYPE_LABEL, INTENT_LABEL } from "@/data/attacks";
import type { Session, SuspectProfile } from "@/lib/types";
import { cn, clock, timeAgo } from "@/lib/utils";
import { Dot, Rule, type Tone } from "@/components/ui/primitives";
import { useHoneypot } from "@/lib/store";

export const SEV_TONE: Record<string, Tone> = {
  critical: "crit",
  high: "high",
  medium: "med",
  low: "low",
};

/* Suspect ledger row — quiet by default, two lines of text. */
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
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate text-[12.5px] font-medium text-ink group-hover:text-accent">
            {profile.callsign}
          </p>
          <span className="shrink-0 text-[10.5px] text-dim">
            {ARCHETYPE_LABEL[profile.archetype]}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-dim">
          {INTENT_LABEL[profile.intent]} · {profile.estimatedOrigin} · {profile.sessionIds.length} sessions
        </p>
      </div>

      <div className="hidden w-16 shrink-0 sm:block">
        <Rule value={profile.threatScore} tone={SEV_TONE[profile.severity]} />
      </div>

      <span className="tnum w-8 shrink-0 text-right text-[12px] text-ink">{profile.confidence}</span>
    </>
  );

  const cls = cn(
    "group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors",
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

/* Session row — dot, handle, one quiet meta line. */
export function SessionRow({ session, active }: { session: Session; active?: boolean }) {
  const setActive = useHoneypot((s) => s.setActiveSession);
  const services = useHoneypot((s) => s.services);
  const svc = services.find((s) => s.id === session.honeypotId);

  return (
    <Link
      href={`/sessions?id=${session.id}`}
      onClick={() => setActive(session.id)}
      className={cn(
        "group flex items-center gap-2.5 px-4 py-2 transition-colors",
        active ? "bg-surface-2" : "hover:bg-surface-2",
      )}
    >
      <Dot tone={SEV_TONE[session.severity]} pulse={session.status === "live"} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] text-ink group-hover:text-accent">
          {session.attackerHandle}
        </p>
        <p className="truncate text-[10.5px] text-dim">
          {svc?.name} · {INTENT_LABEL[session.intent]}
        </p>
      </div>
      <span className="tnum w-7 shrink-0 text-right text-[11px] text-ink">{session.matchConfidence}</span>
      <span className="tnum hidden w-12 shrink-0 text-right text-[10px] text-dim sm:block">
        {session.status === "live" ? "live" : timeAgo(session.startedAt)}
      </span>
    </Link>
  );
}

/* Event line — used sparingly; no rule between rows. */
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
    <div className="flex items-start gap-2 px-4 py-1.5">
      <Dot tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] leading-snug text-muted">
          <span className="text-ink">{actor}</span> {text}
        </p>
      </div>
      <span className="tnum shrink-0 pt-px text-[10.5px] text-dim">{clock(ts)}</span>
    </div>
  );
}
