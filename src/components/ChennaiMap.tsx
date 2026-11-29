"use client";

import { useMemo, useState } from "react";
import type { ThreatActorArchetype } from "@/lib/types";
import {
  ARTERIALS,
  CABLE_LANDINGS,
  CITY_SENSORS,
  COAST,
  PLACE_LABELS,
  PLATE_BOUNDS,
  RIVERS,
  ZONES,
  type Zone,
} from "@/data/chennai";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import { cn, titleCase } from "@/lib/utils";

/* ------------------------------------------------------------------
   A Chennai plate, not a world map.

   The city is drawn as an engraved diagram: the Bay of Bengal fills the
   right edge, the Cooum and Adyar cut across, arterial roads are single
   hairlines, and administrative quarters are hatched envelopes. Sensor
   arcs and egress points sit on top in the accent inks.

   Projection is a simple plate carrée with longitude corrected for the
   latitude, so the city reads at true shape instead of stretched.
   ------------------------------------------------------------------ */

const W = 556;
const H = 762;
const PAD = 26;

const [LON_W, LAT_S, LON_E, LAT_N] = PLATE_BOUNDS;
const LAT_MID = (LAT_S + LAT_N) / 2;
/** cos(lat) correction keeps the city from looking squashed. */
const LON_SCALE = Math.cos((LAT_MID * Math.PI) / 180) * 1.06;

const PLOT_W = W - PAD * 2;
const PLOT_H = H - PAD * 2;

const SPAN_X = (LON_E - LON_W) * LON_SCALE;
const SPAN_Y = LAT_N - LAT_S;
const SCALE = Math.min(PLOT_W / SPAN_X, PLOT_H / SPAN_Y);

/** 1 deg latitude ≈ 111.32 km, so the plate scale converts to real distance. */
const KM_PER_PX = 111.32 / SCALE;

const DRAW_W = SPAN_X * SCALE;
const DRAW_H = SPAN_Y * SCALE;
const OFF_X = PAD + (PLOT_W - DRAW_W) / 2;
const OFF_Y = PAD + (PLOT_H - DRAW_H) / 2;

function project(lng: number, lat: number): [number, number] {
  return [OFF_X + (lng - LON_W) * LON_SCALE * SCALE, OFF_Y + (LAT_N - lat) * SCALE];
}

function line(pts: [number, number][]): string {
  return pts
    .map(([lng, lat], i) => {
      const [x, y] = project(lng, lat);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

/** Two-way arc bowed perpendicular to the chord, used for sensor links. */
function arc(lng1: number, lat1: number, lng2: number, lat2: number, bow = 0.16): string {
  const [x1, y1] = project(lng1, lat1);
  const [x2, y2] = project(lng2, lat2);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  // nudge the control point to the left of the chord
  const cx = mx - dy * bow;
  const cy = my + dx * bow;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

const TONE_FILL: Record<Zone["tone"], string> = {
  central: "fill-ink",
  "state-sponsored": "fill-crit",
  "ransomware-affiliate": "fill-high",
  "commodity-criminal": "fill-med",
  "script-kiddie": "fill-low",
  hacktivist: "fill-info",
  insider: "fill-ok",
  unknown: "fill-dim",
};

const TONE_TEXT: Record<Zone["tone"], string> = {
  central: "text-ink",
  "state-sponsored": "text-crit",
  "ransomware-affiliate": "text-high",
  "commodity-criminal": "text-med",
  "script-kiddie": "text-low",
  hacktivist: "text-info",
  insider: "text-ok",
  unknown: "text-dim",
};

export interface PlateZone extends Zone {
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
  const hq = CITY_SENSORS.find((s) => s.role === "hq")!;
  const edge = CITY_SENSORS.find((s) => s.role === "edge")!;
  const hqXY = project(hq.lng, hq.lat);
  const edgeXY = project(edge.lng, edge.lat);

  const maxSessions = Math.max(1, ...zones.map((z) => z.sessions));
  const totalSessions = zones.reduce((a, z) => a + z.sessions, 0);
  const active = hovered ? byId.get(hovered) : null;

  return (
    <div className={cn("relative", className)}>
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* ---------------- the plate ---------------- */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[420px] shrink-0 self-start"
          role="img"
          aria-label="Chennai city plate showing decoy sensor coverage and attacker egress by quarter"
        >
          {/* graticule */}
          <g className="stroke-rule" strokeWidth="0.5" opacity="0.75">
            {[13.0, 13.05, 13.1, 13.15].map((lat) => {
              const [, y] = project(LON_W, lat);
              return <line key={`lat-${lat}`} x1={PAD} y1={y} x2={W - PAD} y2={y} />;
            })}
            {[80.16, 80.2, 80.24, 80.28, 80.32].map((lng) => {
              const [x] = project(lng, LAT_S);
              return <line key={`lng-${lng}`} x1={x} y1={PAD} x2={x} y2={H - PAD} />;
            })}
          </g>
          {/* the Bay of Bengal */}
          <path
            d={`M${W},0 L${project(LON_E, LAT_N)[0]},0 ${line(COAST)} L${project(LON_E, LAT_S)[0]},${H} L${W},${H} Z`}
            className="fill-accent-soft"
          />
          {/* shoreline */}
          <path d={line(COAST)} fill="none" className="stroke-accent" strokeWidth="1.1" />


          {/* quarters */}
          <g>
            {ZONES.map((z) => {
              const data = byId.get(z.id);
              const hot = hovered === z.id;
              const weight = data ? data.sessions / maxSessions : 0;
              return (
                <g
                  key={z.id}
                  onMouseEnter={() => setHovered(z.id)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelect?.(z.id)}
                  className={cn("transition-opacity", onSelect && "cursor-pointer")}
                  opacity={hovered && !hot ? 0.45 : 1}
                >
                  <polygon
                    points={z.polygon.map(([lng, lat]) => project(lng, lat).join(",")).join(" ")}
                    className={cn(
                      TONE_FILL[z.tone],
                      hot ? "stroke-ink" : "stroke-transparent",
                    )}
                    fillOpacity={0.06 + weight * 0.2}
                    strokeWidth={hot ? 1 : 0}
                  />
                  {hot ? (
                    <polygon
                      points={z.polygon.map(([lng, lat]) => project(lng, lat).join(",")).join(" ")}
                      className={cn("stroke-current", TONE_TEXT[z.tone])}
                      fill="none"
                      strokeWidth="1.2"
                    />
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* rivers, then roads on top */}
          <g>
            {RIVERS.map((r) => (
              <path
                key={r.name}
                d={line(r.path)}
                fill="none"
                className="stroke-accent"
                strokeWidth="1.6"
                opacity="0.5"
                strokeLinecap="round"
              />
            ))}
          </g>
          <g className="stroke-ink" opacity="0.2">
            {ARTERIALS.map((a) => (
              <path
                key={a.name}
                d={line(a.path)}
                fill="none"
                strokeWidth="0.8"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* cable landings */}
          <g>
            {CABLE_LANDINGS.map((c) => {
              const [x, y] = project(c.lng, c.lat);
              return (
                <g key={c.id}>
                  <circle cx={x} cy={y} r="3.2" fill="none" className="stroke-gold" strokeWidth="1" />
                  <circle cx={x} cy={y} r="1" className="fill-gold" />
                </g>
              );
            })}
          </g>

          {/* sensor links: port sensor to HQ */}
          <path
            d={arc(edge.lng, edge.lat, hq.lng, hq.lat, 0.22)}
            fill="none"
            className="stroke-accent"
            strokeWidth="1"
            strokeDasharray="2 3"
          />

          {/* radius rings around the command centre */}
          <g>
            {[26, 52, 78].map((r) => (
              <circle
                key={r}
                cx={hqXY[0]}
                cy={hqXY[1]}
                r={r}
                fill="none"
                className="stroke-gold"
                strokeWidth="0.5"
                opacity={r === 26 ? 0.55 : 0.28}
                strokeDasharray={r === 26 ? undefined : "1 4"}
              />
            ))}
          </g>

          {/* sensor sites */}
          {[
            { s: hq, xy: hqXY },
            { s: edge, xy: edgeXY },
          ].map(({ s, xy }) => (
            <g key={s.id}>
              <rect
                x={xy[0] - 4}
                y={xy[1] - 4}
                width="8"
                height="8"
                className="fill-paper stroke-ink"
                strokeWidth="1.2"
              />
              <rect
                x={xy[0] - 1.6}
                y={xy[1] - 1.6}
                width="3.2"
                height="3.2"
                className="fill-ink"
              />
            </g>
          ))}

          {/* place labels */}
          <g>
            {PLACE_LABELS.map((p) => {
              const [x, y] = project(p.lng, p.lat);
              const z = ZONES.find((zz) => zz.name === p.name);
              const hot = z && hovered === z.id;
              return (
                <text
                  key={p.name}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  className={cn("fill-dim", hot && "fill-ink")}
                  style={{
                    fontSize: 9,
                    fontFamily: "var(--font-mono)",
                    letterSpacing: "0.04em",
                  }}
                >
                  {p.name}
                </text>
              );
            })}
          </g>

          {/* HQ callout */}
          <g>
            <line
              x1={hqXY[0] + 8}
              y1={hqXY[1]}
              x2={hqXY[0] + 30}
              y2={hqXY[1] - 16}
              className="stroke-gold"
              strokeWidth="0.8"
            />
            <text
              x={hqXY[0] + 33}
              y={hqXY[1] - 15}
              className="fill-gold"
              style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}
            >
              SOC-1 · CHENNAI
            </text>
          </g>

          {/* corners: plate registration marks */}
          <g className="stroke-rule-strong" strokeWidth="0.8">
            <path d={`M${PAD},${PAD + 8} L${PAD},${PAD} L${PAD + 8},${PAD}`} fill="none" />
            <path d={`M${W - PAD - 8},${PAD} L${W - PAD},${PAD} L${W - PAD},${PAD + 8}`} fill="none" />
            <path
              d={`M${PAD},${H - PAD - 8} L${PAD},${H - PAD} L${PAD + 8},${H - PAD}`}
              fill="none"
            />
            <path
              d={`M${W - PAD - 8},${H - PAD} L${W - PAD},${H - PAD} L${W - PAD},${H - PAD - 8}`}
              fill="none"
            />
          </g>

          {/* north arrow + scale */}
          <g>
            <line x1={W - 44} y1={44} x2={W - 44} y2={24} className="stroke-ink" strokeWidth="0.9" />
            <path d={`M${W - 47},${30} L${W - 44},${23} L${W - 41},${30}`} className="fill-ink" />
            <text
              x={W - 44}
              y={56}
              textAnchor="middle"
              className="fill-dim"
              style={{ fontSize: 9, fontFamily: "var(--font-mono)" }}
            >
              N
            </text>
            <line
              x1={PAD + 10}
              y1={H - 14}
              x2={PAD + 10 + (5 / KM_PER_PX)}
              y2={H - 14}
              className="stroke-ink"
              strokeWidth="1"
            />
            <text
              x={PAD + 12}
              y={H - 18}
              className="fill-dim"
              style={{ fontSize: 9, fontFamily: "var(--font-mono)" }}
            >
              5 km
            </text>
          </g>
        </svg>

        {/* ---------------- the legend / readout ---------------- */}
        <div className="min-w-0 flex-1">
          {active ? (
            <div className="border border-rule bg-surface-2 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-medium text-ink">{active.name}</p>
                <p className={cn("tnum text-[10px]", TONE_TEXT[active.tone])}>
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
                  <p className="text-[10px] text-dim">live now</p>
                </div>
                <div>
                  <p className="tnum text-[15px] text-ink">
                    {Math.round((active.sessions / Math.max(1, totalSessions)) * 100)}%
                  </p>
                  <p className="text-[10px] text-dim">of caseload</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-rule px-3 py-2.5">
              <p className="text-[11px] leading-relaxed text-muted">
                Hover a quarter to read its caseload. Density shows engagement volume; the
                colour is the dominant actor class seen there.
              </p>
            </div>
          )}

          <div className="mt-3">
            <p className="eyebrow-cap mb-1.5">Quarters</p>
            <ul className="flex flex-col">
              {ZONES.map((z) => {
                const d = byId.get(z.id);
                const hot = hovered === z.id;
                return (
                  <li key={z.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHovered(z.id)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => onSelect?.(z.id)}
                      className={cn(
                        "row-hover flex w-full items-center gap-2 py-[3px] text-left",
                        hot && "bg-surface-2",
                      )}
                    >
                      <span className={cn("size-[6px] shrink-0", TONE_FILL[z.tone])} />
                      <span className="truncate text-[11px] text-ink">{z.name}</span>
                      <span className="tnum ml-auto text-[10px] text-dim">{d?.sessions ?? 0}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {!compact ? (
            <div className="mt-3 border-t border-rule pt-2">
              <p className="eyebrow-cap mb-1">Plate legend</p>
              <ul className="flex flex-col gap-1">
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="h-[2px] w-4 bg-gold" />
                  decoy coverage ring
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="size-[7px] border-[1.2px] border-ink bg-paper" />
                  sensor site
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="size-[5px] shrink-0 rounded-full bg-accent" />
                  cable landing
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="h-[1.5px] w-4 bg-accent opacity-60" />
                  Cooum / Adyar / canal
                </li>
                <li className="flex items-center gap-2 text-[10.5px] text-dim">
                  <span className="h-[1px] w-4 bg-ink opacity-30" />
                  arterial road
                </li>
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <p className="mt-3 text-[10px] text-dim">
        Schematic plate · {titleCase("chennai")} metropolitan area · boundaries indicative,
        not cadastral
      </p>
    </div>
  );
}
