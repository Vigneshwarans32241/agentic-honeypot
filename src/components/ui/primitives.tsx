"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

export function Panel({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "aside";
}) {
  return <Tag className={cn("panel", className)}>{children}</Tag>;
}

export function PanelHeader({
  title,
  subtitle,
  icon,
  right,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b border-hair px-4 py-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {icon ? (
          <span className="mt-0.5 text-accent/80 [&_svg]:size-4">{icon}</span>
        ) : null}
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 truncate text-[11px] text-dim">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Badge                                                               */
/* ------------------------------------------------------------------ */

const TONES: Record<string, string> = {
  neutral: "border-edge bg-white/[0.03] text-muted",
  accent: "border-accent/30 bg-accent/10 text-accent",
  ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  warn: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  danger: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  violet: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  dim: "border-hair bg-transparent text-dim",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[10px] font-medium leading-4 tracking-wide",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee ticker                                                      */
/* ------------------------------------------------------------------ */

export function Ticker({ items }: { items: string[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden">
      <div className="marquee flex w-max gap-8 whitespace-nowrap">
        {doubled.map((it, i) => (
          <span key={i} className="mono flex items-center gap-2 text-[11px] text-muted">
            <span className="size-1 rounded-full bg-accent/70" />
            {it}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress / meters                                                   */
/* ------------------------------------------------------------------ */

export function Meter({
  value,
  tone = "accent",
  className,
  height = "h-1.5",
  label,
}: {
  value: number;
  tone?: "accent" | "ok" | "warn" | "danger" | "violet";
  className?: string;
  height?: string;
  label?: boolean;
}) {
  const colors: Record<string, string> = {
    accent: "bg-accent",
    ok: "bg-emerald-400",
    warn: "bg-amber-400",
    danger: "bg-rose-400",
    violet: "bg-violet-400",
  };
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn("relative w-full overflow-hidden rounded-full bg-white/[0.06]", height)}>
        <div
          className={cn("h-full rounded-full transition-all duration-700 ease-out", colors[tone])}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
        />
      </div>
      {label ? (
        <span className="mono w-9 shrink-0 text-right text-[10px] text-dim">
          {Math.round(value)}
        </span>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sparkline                                                           */
/* ------------------------------------------------------------------ */

export function Sparkline({
  data,
  className,
  stroke = "var(--color-accent)",
  fill = true,
  height = 34,
}: {
  data: number[];
  className?: string;
  stroke?: string;
  fill?: boolean;
  height?: number;
}) {
  if (!data.length) return null;
  const w = 100;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * w;
    const y = height - ((d - min) / span) * (height - 6) - 3;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `${line} L${w},${height} L0,${height} Z`;
  const gid = `sg-${stroke.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${height}`}
      preserveAspectRatio="none"
      className={cn("w-full", className)}
      style={{ height }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.32" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill ? <path d={area} fill={`url(#${gid})`} /> : null}
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Bar chart                                                           */
/* ------------------------------------------------------------------ */

export function BarChart({
  data,
  labels,
  className,
}: {
  data: number[];
  labels?: string[];
  className?: string;
}) {
  const max = Math.max(...data, 1);
  return (
    <div className={cn("flex items-end gap-1.5", className)}>
      {data.map((d, i) => (
        <div key={i} className="group flex flex-1 flex-col items-center gap-1.5">
          <div className="relative flex w-full flex-1 items-end">
            <div
              className="w-full rounded-sm bg-gradient-to-t from-accent/25 to-accent/70 transition-all group-hover:from-accent/40 group-hover:to-accent"
              style={{ height: `${Math.max(4, (d / max) * 100)}%` }}
              title={`${labels?.[i] ?? i}: ${d}`}
            />
          </div>
          {labels ? (
            <span className="mono text-[9px] text-dim">{labels[i]}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Radial score                                                        */
/* ------------------------------------------------------------------ */

export function Radial({
  value,
  size = 76,
  label,
  sublabel,
  tone = "var(--color-accent)",
  thickness = 5,
}: {
  value: number;
  size?: number;
  label?: string;
  sublabel?: string;
  tone?: string;
  thickness?: number;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={thickness}
          strokeDasharray={c}
          strokeDashoffset={off}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 700ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="mono text-sm font-semibold text-ink">{label ?? Math.round(value)}</span>
        {sublabel ? <span className="label mt-0.5 text-[8px]">{sublabel}</span> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Segmented control                                                   */
/* ------------------------------------------------------------------ */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-0.5 rounded-lg border border-hair bg-black/30 p-0.5", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
            value === o.value
              ? "bg-white/[0.09] text-ink"
              : "text-dim hover:text-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

export function Empty({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon ? <div className="text-dim/60 [&_svg]:size-7">{icon}</div> : null}
      <p className="text-[13px] font-medium text-muted">{title}</p>
      {hint ? <p className="max-w-xs text-[11px] leading-relaxed text-dim">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Key-value row                                                       */
/* ------------------------------------------------------------------ */

export function KV({
  k,
  v,
  mono,
  className,
}: {
  k: string;
  v: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 py-1.5", className)}>
      <span className="shrink-0 text-[11px] text-dim">{k}</span>
      <span className={cn("truncate text-right text-[11.5px] text-ink", mono && "mono")}>{v}</span>
    </div>
  );
}
