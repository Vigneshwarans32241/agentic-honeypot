"use client";

import { useMemo, useState } from "react";
import type { ThreatActorArchetype } from "@/lib/types";
import {
  ARTERIALS,
  BEACH,
  BUILT_UP,
  CABLE_LANDINGS,
  CITY_SENSORS,
  COAST,
  PLATE_BOUNDS,
  RIVERS,
  ZONES,
  type Quarter,
} from "@/data/chennai";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------
   Chennai density plate.

   Deterministic stippling carries the built-up area: dot density rises
   toward the centre and along the arterial corridors, so the city has
   texture instead of floating rectangles. Quarters are markers on that
   texture, not polygons. The Bay fills the right edge with the Marina
   drawn as sand. Everything is seeded, so the plate is stable across
   renders and the two registers are the same drawing in different inks.
   ------------------------------------------------------------------ */

const CLIP_LAND = "plate-land";
const CLIP_SEA = "plate-sea";

const W = 540;
const H = 700;
const PAD = 26;

const [LON_W, LAT_S, LON_E, LAT_N] = PLATE_BOUNDS;
const LAT_MID = (LAT_S + LAT_N) / 2;
const LON_SCALE = Math.cos((LAT_MID * Math.PI) / 180) * 1.14;

const PLOT_W = W - PAD * 2;
const PLOT_H = H - PAD * 2;
const SPAN_X = (LON_E - LON_W) * LON_SCALE;
const SPAN_Y = LAT_N - LAT_S;
const SCALE = Math.min(PLOT_W / SPAN_X, PLOT_H / SPAN_Y);

/** 1 deg latitude ≈ 111.32 km. */
const KM_PER_PX = 111.32 / SCALE;

const DRAW_W = SPAN_X * SCALE;
const DRAW_H = SPAN_Y * SCALE;
const OFF_X = PAD + (PLOT_W - DRAW_W) / 2;
const OFF_Y = PAD + (PLOT_H - DRAW_H) / 2;

function project(lng: number, lat: number): [number, number] {
  return [OFF_X + (lng - LON_W) * LON_SCALE * SCALE, OFF_Y + (LAT_N - lat) * SCALE];
}

function path(pts: [number, number][]): string {
  return pts
    .map(([lng, lat], i) => {
      const [x, y] = project(lng, lat);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/** Smooth the coast instead of a polyline, so the Marina curve reads. */
function smoothPath(pts: [number, number][]): string {
  const p = pts.map(([lng, lat]) => project(lng, lat));
  if (p.length < 2) return "";
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i];
    const [x1, y1] = p[i + 1];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    d += ` Q${x0.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
  }
  const last = p[p.length - 1];
  d += ` L${last[0].toFixed(1)},${last[1].toFixed(1)}`;
  return d;
}

/** Mulberry32 — stable stipple placement without a dependency. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance from a point to a polyline in lon/lat space, roughly in km. */
function distToLine(lng: number, lat: number, line: [number, number][]) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const [x1, y1] = line[i];
    const [x2, y2] = line[i + 1];
    const dx = (x2 - x1) * LON_SCALE;
    const dy = y2 - y1;
    const len = dx * dx + dy * dy || 1;
    let t = (((lng - x1) * LON_SCALE) * dx + (lat - y1) * dy) / len;
    t = Math.max(0, Math.min(1, t));
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    const ddx = (lng - px) * LON_SCALE;
    const ddy = lat - py;
    best = Math.min(best, Math.hypot(ddx, ddy));
  }
  return best * 111.32;
}

const TONE_FILL: Record<Quarter["tone"] | "unknown", string> = {
  central: "fill-ink",
  "state-sponsored": "fill-crit",
  "ransomware-affiliate": "fill-high",
  "commodity-criminal": "fill-med",
  "script-kiddie": "fill-low",
  hacktivist: "fill-info",
  insider: "fill-ok",
  unknown: "fill-dim",
};

const TONE_TEXT: Record<Quarter["tone"] | "unknown", string> = {
  central: "text-ink",
  "state-sponsored": "text-crit",
  "ransomware-affiliate": "text-high",
  "commodity-criminal": "text-med",
  "script-kiddie": "text-low",
  hacktivist: "text-info",
  insider: "text-ok",
  unknown: "text-dim",
};

export interface PlateZone extends Quarter {
  sessions: number;
  live: number;
  archetype: ThreatActorArchetype;
}

export function ChennaiMap({
  zones,
  className,
  onSelect,
  compact = false,
}: {
  zones: PlateZone[];
  className?: string;
  onSelect?: (id: string) => void;
  compact?: boolean;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const byId = useMemo(() => new Map(zones.map((z) => [z.id, z])), [zones]);

  const maxSessions = Math.max(1, ...zones.map((z) => z.sessions));
  const total = zones.reduce((a, z) => a + z.sessions, 0);
  const active = hovered ? byId.get(hovered) : null;

  const builtUp = useMemo(() => BUILT_UP.map(([lng, lat]) => project(lng, lat)), []);
  const coastPx = useMemo<[number, number][]>(() => {
    const side = COAST.map(([lng, lat]) => project(lng, lat));
    return [...side, [W, H], [W, 0]];
  }, []);

  /** Labels are placed radially outward from the dense core, then nudged
   *  apart vertically, so George Town / Egmore / Anna Nagar never overlap. */
  const placedLabels = useMemo(() => {
    const [cx, cy] = project(80.256, 13.045);
    const items = zones.map((z) => {
      const [x, y] = project(z.lng, z.lat);
      const ang = Math.atan2(y - cy, x - cx);
      const r = 17;
      return {
        id: z.id,
        name: z.name,
        x: x + Math.cos(ang) * r,
        y: y + Math.sin(ang) * r + 3,
        anchor: (Math.cos(ang) < -0.35 ? "end" : Math.cos(ang) > 0.35 ? "start" : "middle") as
          | "start"
          | "end"
          | "middle",
        hot: hovered === z.id,
        sortY: y,
      };
    });
    // keep every label inside the plate: text width is estimated from length
    for (const it of items) {
      const w = it.name.length * 4.9;
      const left = it.anchor === "end" ? it.x - w : it.anchor === "start" ? it.x : it.x - w / 2;
      if (left < PAD + 4) it.x += PAD + 4 - left;
      if (left + w > W - PAD - 4) it.x -= left + w - (W - PAD - 4);
    }
    // resolve collisions: any two labels within 11px vertically get pushed apart
    const sorted = [...items].sort((a, b) => a.y - b.y);
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i].y - sorted[i - 1].y;
      if (gap < 11 && Math.abs(sorted[i].x - sorted[i - 1].x) < 74) {
        sorted[i].y = sorted[i - 1].y + 11;
      }
    }
    return items;
  }, [zones, hovered]);

  /** Stipple: dense at the centre, thinning outward, denser near roads. */
  const dots = useMemo(() => {
    const r = rng(20261129);
    const out: { x: number; y: number; o: number; s: number }[] = [];
    const centre: [number, number] = [80.256, 13.062];
    const [cx, cy] = project(centre[0], centre[1]);
    const maxR = 235;
    let guard = 0;
    while (out.length < 4200 && guard < 90000) {
      guard++;
      const lng = LON_W + r() * (LON_E - LON_W);
      const lat = LAT_S + r() * (LAT_N - LAT_S);
      const [x, y] = project(lng, lat);
      if (!pointInPoly(x, y, builtUp)) continue;
      // keep the water clear
      if (pointInPoly(x, y, coastPx)) continue;
      const rad = Math.hypot(x - cx, y - cy);
      const falloff = Math.pow(Math.max(0, 1 - rad / maxR), 0.85);
      const nearRoad = ARTERIALS.some((a) => distToLine(lng, lat, a) < 0.55);
      const p = 0.14 + falloff * 0.8 + (nearRoad ? 0.12 : 0);
      if (r() > p) continue;
      out.push({ x, y, o: 0.07 + falloff * 0.3 + (nearRoad ? 0.07 : 0), s: r() > 0.9 ? 1.3 : 0.85 });
    }
    return out;
  }, [builtUp]);

  const hq = CITY_SENSORS.find((s) => s.role === "hq")!;
  const edge = CITY_SENSORS.find((s) => s.role === "edge")!;
  const hqXY = project(hq.lng, hq.lat);
  const edgeXY = project(edge.lng, edge.lat);

  // The coast divides the frame into land (left) and sea (right). Both are
// built from the same traced shore so nothing can drift across the tideline.
  const coastD = smoothPath(COAST);
  const seaPath = `M${W},0 L${project(LON_E, LAT_N)[0]},0 ${coastD} L${project(LON_E, LAT_S)[0]},${H} L${W},${H} Z`;
  const landPath = `M0,0 L${project(LON_E, LAT_N)[0]},0 ${coastD} L${project(LON_E, LAT_S)[0]},${H} L0,${H} Z`;
  const beachPath = smoothPath(BEACH);

  return (
    <div className={cn("relative", className)}>
      <div className="flex flex-col gap-6 sm:flex-row">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[380px] shrink-0 self-start"
          role="img"
          aria-label="Chennai density plate: decoy sensor coverage and attacker egress by quarter"
        >
          {/* sea */}
          <path d={seaPath} className="fill-accent-soft" />
          <path d={seaPath} className="fill-accent" opacity="0.1" />
          {/* bathymetric hint: two hairlines parallel to the shore */}
          <g className="stroke-accent" fill="none" opacity="0.18" strokeWidth="0.6">
            <path
              transform="translate(6,0)"
              d={smoothPath(COAST)}
            />
            <path transform="translate(13,0)" d={smoothPath(COAST)} />
          </g>

          <defs>
            <clipPath id={CLIP_LAND}>
              <path d={landPath} />
            </clipPath>
            <clipPath id={CLIP_SEA}>
              <path d={seaPath} />
            </clipPath>
          </defs>

          {/* everything drawn on land is clipped to the shoreline */}
          <g clipPath={`url(#${CLIP_LAND})`}>
          {/* built-up silhouette */}
          <polygon
            points={builtUp.map((p) => p.join(",")).join(" ")}
            className="fill-surface-2"
            opacity="0.85"
          />

          {/* arterial corridor wash */}
          <g className="stroke-ink" fill="none" opacity="0.09" strokeWidth="5" strokeLinecap="round">
            {ARTERIALS.slice(0, 4).map((a, i) => (
              <path key={i} d={path(a)} />
            ))}
          </g>

          {/* stipple */}
          <g className="fill-ink">
            {dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r={d.s} opacity={d.o} />
            ))}
          </g>

          {/* arterials */}
          <g className="stroke-ink" fill="none" opacity="0.34" strokeWidth="0.85" strokeLinecap="round">
            {ARTERIALS.map((a, i) => (
              <path key={i} d={path(a)} />
            ))}
          </g>

          </g>

          {/* beach then shoreline on top */}
          <path d={beachPath} className="stroke-gold" fill="none" opacity="0.4" strokeWidth="5.5" />
          <path d={beachPath} className="stroke-gold" fill="none" opacity="0.55" strokeWidth="1" strokeDasharray="1 3" />
          <path d={smoothPath(COAST)} className="stroke-accent" fill="none" strokeWidth="1.2" />

          {/* waterways */}
          <g>
            {RIVERS.map((r) => (
              <path
                key={r.name}
                d={smoothPath(r.path)}
                fill="none"
                className="stroke-accent"
                strokeWidth="2"
                opacity="0.55"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* cable landings */}
          {CABLE_LANDINGS.map((c) => {
            const [x, y] = project(c.lng, c.lat);
            return (
              <g key={c.id}>
                <circle cx={x} cy={y} r="3.4" fill="none" className="stroke-gold" strokeWidth="1" />
                <circle cx={x} cy={y} r="1" className="fill-gold" />
              </g>
            );
          })}

          {/* sensor coverage: rings on the HQ scale with the city, not decorative */}
          <g>
            {[5, 10].map((km) => (
              <circle
                key={km}
                cx={hqXY[0]}
                cy={hqXY[1]}
                r={km / KM_PER_PX}
                fill="none"
                className="stroke-gold"
                strokeWidth="0.55"
                opacity={km === 5 ? 0.42 : 0.2}
                strokeDasharray={km === 5 ? undefined : "2 5"}
              />
            ))}
          </g>

          {/* port link */}
          <path
            d={smoothPath([
              [edge.lng, edge.lat],
              [(edge.lng + hq.lng) / 2 + 0.006, (edge.lat + hq.lat) / 2 + 0.004],
              [hq.lng, hq.lat],
            ])}
            fill="none"
            className="stroke-accent"
            strokeWidth="0.9"
            strokeDasharray="2 3"
            opacity="0.8"
          />

          {/* sensors */}
          {[
            { s: hq, xy: hqXY },
            { s: edge, xy: edgeXY },
          ].map(({ s, xy }) => (
            <g key={s.id}>
              <rect
                x={xy[0] - 3.6}
                y={xy[1] - 3.6}
                width="7.2"
                height="7.2"
                className="fill-paper stroke-ink"
                strokeWidth="1.1"
              />
              <rect x={xy[0] - 1.4} y={xy[1] - 1.4} width="2.8" height="2.8" className="fill-ink" />
            </g>
          ))}

          {/* quarter markers, sized by caseload */}
          {zones.map((z) => {
            const [x, y] = project(z.lng, z.lat);
            const r = 2.4 + (z.sessions / maxSessions) * 4.2;
            const hot = hovered === z.id;
            return (
              <g
                key={z.id}
                onMouseEnter={() => setHovered(z.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect?.(z.id)}
                className={cn(onSelect && "cursor-pointer")}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={r + 5}
                  fill="transparent"
                  stroke="none"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  className={cn(TONE_FILL[z.tone], hot ? "stroke-ink" : "stroke-transparent")}
                  strokeWidth={hot ? 1.4 : 0}
                  opacity={hot ? 1 : 0.82}
                />
                {hot ? (
                  <circle cx={x} cy={y} r={r + 3} fill="none" className="stroke-ink" strokeWidth="0.7" />
                ) : null}
              </g>
            );
          })}

          {/* labels: pushed outward from the city centre so the dense core
              does not stack three names on top of each other */}
          <g>
            {placedLabels.map((l) => (
              <text
                key={l.id}
                x={l.x}
                y={l.y}
                textAnchor={l.anchor}
                className={l.hot ? "fill-ink" : "fill-muted"}
                style={{
                  fontSize: 9.5,
                  fontFamily: "var(--font-mono)",
                  letterSpacing: "0.02em",
                  paintOrder: "stroke",
                  stroke: "var(--paper)",
                  strokeWidth: 3.2,
                  strokeLinejoin: "round",
                  fontWeight: l.hot ? 600 : 400,
                }}
              >
                {l.name}
              </text>
            ))}
          </g>

          {/* HQ label, kept inside the plate */}
          <g>
            <line
              x1={hqXY[0] + 6}
              y1={hqXY[1] + 5}
              x2={hqXY[0] + 16}
              y2={hqXY[1] + 20}
              className="stroke-gold"
              strokeWidth="0.8"
            />
            <text
              x={hqXY[0] + 17}
              y={hqXY[1] + 26}
              textAnchor="start"
              className="fill-gold"
              style={{
                fontSize: 9.5,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.06em",
                paintOrder: "stroke",
                stroke: "var(--paper)",
                strokeWidth: 3,
                strokeLinejoin: "round",
              }}
            >
              SOC-1
            </text>
          </g>

          {/* bay label, vertical down the water */}
          <text
            x={W - 15}
            y={H - 120}
            textAnchor="middle"
            className="fill-accent"
            transform={`rotate(90 ${W - 15} ${H - 120})`}
            style={{
              fontSize: 9,
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.22em",
              opacity: 0.55,
            }}
          >
            BAY OF BENGAL
          </text>

          {/* north arrow */}
          <g>
            <line x1={W - 30} y1={52} x2={W - 30} y2={32} className="stroke-ink" strokeWidth="0.9" />
            <path d={`M${W - 33},${38} L${W - 30},${31} L${W - 27},${38}`} className="fill-ink" />
            <text
              x={W - 30}
              y={63}
              textAnchor="middle"
              className="fill-dim"
              style={{ fontSize: 8.5, fontFamily: "var(--font-mono)" }}
            >
              N
            </text>
          </g>

          {/* scale bar: derived from the projection */}
          <g>
            <line
              x1={PAD + 8}
              y1={H - 16}
              x2={PAD + 8 + 5 / KM_PER_PX}
              y2={H - 16}
              className="stroke-ink"
              strokeWidth="1.2"
            />
            <line x1={PAD + 8} y1={H - 19} x2={PAD + 8} y2={H - 13} className="stroke-ink" strokeWidth="1.2" />
            <line
              x1={PAD + 8 + 5 / KM_PER_PX}
              y1={H - 19}
              x2={PAD + 8 + 5 / KM_PER_PX}
              y2={H - 13}
              className="stroke-ink"
              strokeWidth="1.2"
            />
            <text
              x={PAD + 10}
              y={H - 21}
              className="fill-dim"
              style={{ fontSize: 8.5, fontFamily: "var(--font-mono)" }}
            >
              5 km
            </text>
          </g>
        </svg>

        {/* -------- readout -------- */}
        <div className="min-w-0 flex-1 sm:pt-1">
          {active ? (
            <div className="border border-rule bg-surface-2 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-medium text-ink">{active.name}</p>
                <p className={cn("text-[10px]", TONE_TEXT[active.archetype])}>
                  {ARCHETYPE_LABEL[active.archetype]}
                </p>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div>
                  <p className="tnum text-[15px] text-ink">{active.sessions}</p>
                  <p className="text-[10px] text-dim">sessions</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">{active.live}</p>
                  <p className="text-[10px] text-dim">live</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">
                    {Math.round((active.sessions / Math.max(1, total)) * 100)}%
                  </p>
                  <p className="text-[10px] text-dim">of total</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-rule px-3 py-2.5">
              <p className="text-[11px] leading-relaxed text-muted">
                Dot density is built-up area. The coloured markers are quarters, sized by engagement
                volume and coloured by the dominant actor class seen there.
              </p>
            </div>
          )}

          <div className="mt-3">
            <p className="eyebrow-cap mb-1">Quarters</p>
            <ul className="flex flex-col">
              {zones.map((z) => (
                <li key={z.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHovered(z.id)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelect?.(z.id)}
                    className={cn(
                      "row-hover flex w-full items-center gap-2 py-[2.5px] text-left",
                      hovered === z.id && "bg-surface-2",
                    )}
                  >
                    <span className={cn("size-[6px] shrink-0 rounded-full", TONE_FILL[z.tone])} />
                    <span className="truncate text-[11px] text-ink">{z.name}</span>
                    <span className="tnum ml-auto text-[10px] text-dim">{z.sessions}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {!compact ? (
            <div className="mt-3 border-t border-rule pt-2">
              <p className="eyebrow-cap mb-1">Key</p>
              <ul className="flex flex-col gap-1">
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="size-[6px] rounded-full bg-ink opacity-40" />
                  built-up density
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="size-[7px] border-[1.1px] border-ink bg-paper" />
                  sensor site
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="size-[7px] rounded-full border border-gold bg-paper" />
                  cable landing
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="h-[1.5px] w-4 bg-accent opacity-60" />
                  Cooum / Adyar / canal
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="h-[3px] w-4 bg-gold opacity-50" />
                  Marina sand
                </li>
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <p className="mt-3 text-[10px] text-dim">
        Quarter centres are centres of gravity, not boundaries · shore, rivers and canals traced
        from actual courses · road alignments approximate
      </p>
    </div>
  );
}
