"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type Tone =
  | "ink"
  | "accent"
  | "gold"
  | "crit"
  | "high"
  | "med"
  | "low"
  | "ok"
  | "info"
  | "dim";

/** Static text classes — Tailwind must see these literally to emit them. */
export const TONE_CLASS: Record<Tone, string> = {
  ink: "text-ink",
  accent: "text-accent",
  gold: "text-gold",
  crit: "text-crit",
  high: "text-high",
  med: "text-med",
  low: "text-low",
  ok: "text-ok",
  info: "text-info",
  dim: "text-dim",
};

const TONE_TEXT: Record<Tone, string> = {
  ink: "text-ink",
  accent: "text-accent",
  gold: "text-gold",
  crit: "text-crit",
  high: "text-high",
  med: "text-med",
  low: "text-low",
  ok: "text-ok",
  info: "text-info",
  dim: "text-dim",
};

const TONE_RULE: Record<Tone, string> = {
  ink: "bg-ink",
  accent: "bg-accent",
  gold: "bg-gold",
  crit: "bg-crit",
  high: "bg-high",
  med: "bg-med",
  low: "bg-low",
  ok: "bg-ok",
  info: "bg-info",
  dim: "bg-dim",
};

/* ------------------------------------------------------------------ */
/* Section — a ruled band, the base structural unit                    */
/* ------------------------------------------------------------------ */

export function Section({
  children,
  className,
  flush,
}: {
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn(flush ? "border-t border-rule" : "border border-rule bg-surface", className)}>
      {children}
    </section>
  );
}

/** Section head. One title, one optional subtitle. No numbering. */
export function Head({
  title,
  meta,
  right,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex items-baseline gap-3 pb-2 pt-6", className)}>
      <div className="min-w-0">
        <h2 className="headline truncate text-[15px]">{title}</h2>
        {meta ? <p className="mt-0.5 truncate text-[11.5px] text-dim">{meta}</p> : null}
      </div>
      {right ? <div className="ml-auto flex shrink-0 items-center gap-3">{right}</div> : null}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Tags — square, monospace, rule-not-fill                             */
/* ------------------------------------------------------------------ */

export function Tag({
  children,
  tone = "dim",
  filled,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  filled?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap px-1.5 py-[2px] text-[10.5px] font-medium",
        filled
          ? cn("text-accent-ink", TONE_RULE[tone])
          : cn("border border-current/25", TONE_TEXT[tone]),
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ tone = "ink", pulse }: { tone?: Tone; pulse?: boolean }) {
  return (
    <span
      className={cn(
        "inline-block size-[5px] shrink-0",
        TONE_RULE[tone],
        pulse && "live-dot",
      )}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Numerals                                                            */
/* ------------------------------------------------------------------ */

export function Figure({
  value,
  unit,
  label,
  note,
  tone = "ink",
  size = "lg",
  className,
}: {
  value: ReactNode;
  unit?: string;
  label?: string;
  note?: ReactNode;
  tone?: Tone;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "text-[15px]",
    md: "text-[22px]",
    lg: "text-[30px]",
    xl: "text-[44px]",
  };
  return (
    <div className={cn("min-w-0", className)}>
      {label ? <p className="mb-1.5 truncate text-[11px] text-dim">{label}</p> : null}
      <p className={cn("display flex items-baseline gap-1", sizes[size], TONE_TEXT[tone])}>
        {value}
        {unit ? <span className="text-[11px] font-normal tracking-normal text-dim">{unit}</span> : null}
      </p>
      {note ? <p className="mt-1 truncate text-[10.5px] leading-snug text-dim">{note}</p> : null}
    </div>
  );
}

/* A metric cell in a ruled stat row. */
export function Stat({
  label,
  value,
  unit,
  note,
  tone = "ink",
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={cn("px-6 py-4", className)}>
      <p className="text-[11px] text-dim">{label}</p>
      <p className={cn("display mt-1.5 text-[24px]", TONE_TEXT[tone])}>
        {value}
        {unit ? <span className="ml-1 text-[11px] font-normal tracking-normal text-dim">{unit}</span> : null}
      </p>
      {note ? <p className="mt-1 truncate text-[10.5px] text-dim">{note}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data rule — a bar, precisely 3px, ink fill on rule                  */
/* ------------------------------------------------------------------ */

export function Rule({
  value,
  tone = "ink",
  className,
  showValue,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  showValue?: boolean;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="data-rule flex-1">
        <span className={TONE_RULE[tone]} style={{ width: `${v}%` }} />
      </div>
      {showValue ? <span className="tnum w-7 text-right text-[10px] text-dim">{Math.round(v)}</span> : null}
    </div>
  );
}

/* Segmented ink bar for stacked distributions */
export function Stack({
  parts,
  className,
}: {
  parts: { value: number; tone?: Tone; label?: string }[];
  className?: string;
}) {
  const total = parts.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <div className={cn("flex h-[3px] w-full gap-px overflow-hidden bg-rule", className)}>
      {parts.map((p, i) => (
        <span
          key={i}
          className={cn(TONE_RULE[p.tone ?? "ink"], "h-full")}
          style={{ width: `${(p.value / total) * 100}%` }}
          title={p.label ? `${p.label}: ${p.value}` : undefined}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Charts — hairline instrument style                                  */
/* ------------------------------------------------------------------ */

export function Spark({
  data,
  className,
  tone = "ink",
  height = 26,
  area = false,
}: {
  data: number[];
  className?: string;
  tone?: Tone;
  height?: number;
  area?: boolean;
}) {
  if (!data.length) return null;
  const w = 100;
  const h = height;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * w;
    const y = h - 2 - ((d - min) / span) * (h - 4);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M${pts.join(" L")}`;
  const fill = `${line} L${w},${h} L0,${h} Z`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={cn("w-full", className)}
      style={{ height: h }}
      aria-hidden
    >
      {area ? <path d={fill} className={cn(TONE_RULE[tone], "opacity-[0.07]")} stroke="none" /> : null}
      <path
        d={line}
        fill="none"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        className={cn("stroke-current", TONE_TEXT[tone])}
      />
    </svg>
  );
}

export function Columns({
  data,
  labels,
  className,
  highlightIndex,
}: {
  data: number[];
  labels?: string[];
  className?: string;
  highlightIndex?: number[];
}) {
  const max = Math.max(...data, 1);
  return (
    <div className={cn("flex items-end gap-[2px]", className)}>
      {data.map((d, i) => {
        const hot = highlightIndex?.includes(i);
        return (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div
              className={cn("w-full", hot ? "bg-accent" : "bg-ink/75")}
              style={{ height: `${Math.max(2, (d / max) * 100)}%` }}
              title={`${labels?.[i] ?? i}: ${d}`}
            />
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-stretch", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative -mb-px border-b px-3 py-1.5 text-[11.5px] font-medium transition-colors",
              active
                ? "border-accent text-ink"
                : "border-transparent text-dim hover:text-muted",
            )}
          >
            {o.label}
            {o.count !== undefined ? (
              <span className="tnum ml-1.5 text-[10px] text-dim">{o.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  tone = "ghost",
  size = "md",
  className,
  disabled,
  type = "button",
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "ghost" | "solid" | "accent";
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
  title?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "px-2 py-1 text-[10.5px]" : "px-2.5 py-1 text-[11px]",
        tone === "accent"
          ? "border-accent bg-accent text-accent-ink hover:brightness-95"
          : tone === "solid"
            ? "border-ink bg-ink text-paper hover:opacity-85"
            : "border-rule text-muted hover:border-ink hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Definition list — label left, value right, hairline rows            */
/* ------------------------------------------------------------------ */

export function Def({
  k,
  v,
  mono = true,
  className,
}: {
  k: string;
  v: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-6 py-[6px]", className)}>
      <span className="shrink-0 text-[11px] text-dim">{k}</span>
      <span className={cn("min-w-0 truncate text-right text-[11.5px]", mono && "tnum", "text-ink")}>{v}</span>
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-start gap-1 px-6 py-12">
      <p className="text-[12.5px] text-muted">{title}</p>
      {hint ? <p className="max-w-sm text-[11px] leading-relaxed text-dim">{hint}</p> : null}
    </div>
  );
}

/* Mono chip list used for TTPs / tooling / wallets */
export function Chips({
  values,
  tone = "dim",
  className,
}: {
  values: string[];
  tone?: Tone;
  className?: string;
}) {
  if (!values.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-x-2 gap-y-1", className)}>
      {values.map((v, i) => (
        <span
          key={`${v}-${i}`}
          className={cn("tnum max-w-full truncate text-[10.5px]", TONE_TEXT[tone])}
        >
          {v}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page shell — one vertical rhythm for every screen                   */
/* ------------------------------------------------------------------ */

export function Page({ children }: { children: ReactNode }) {
  return <div className="pb-14">{children}</div>;
}

export function Hero({
  kicker,
  title,
  blurb,
  right,
}: {
  kicker: string;
  title: ReactNode;
  blurb: string;
  right?: ReactNode;
}) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-6 px-6 pb-8 pt-10 lg:px-10">
      <div>
        <p className="text-[11px] text-dim">{kicker}</p>
        <h1 className="headline mt-3 text-[30px] lg:text-[36px]">{title}</h1>
        <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-muted">{blurb}</p>
      </div>
      {right ? <div className="flex items-end gap-8">{right}</div> : null}
    </section>
  );
}

export function Band({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("px-6 lg:px-10", className)}>{children}</section>;
}
