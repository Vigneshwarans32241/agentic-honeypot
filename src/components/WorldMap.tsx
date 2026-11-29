"use client";

import { useMemo, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldTopo from "world-atlas/countries-110m.json";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { WorldThreat } from "@/lib/types";
import { CHENNAI, SENSOR_NODES } from "@/data/geo";
import { cn, titleCase } from "@/lib/utils";

const W = 980;
const H = 440;

const PROJ = geoNaturalEarth1()
  .translate([W / 2 + 14, H / 2 + 6])
  .scale(152);

function project(lat: number, lng: number): [number, number] {
  const p = PROJ([lng, lat]);
  return p ? [p[0], p[1]] : [0, 0];
}

/** Quadratic arc between two points, bowed away from the equator. */
function arc(a: [number, number], b: [number, number]) {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const mx = (x1 + x2) / 2;
  const lift = Math.abs(x2 - x1) * 0.18 + 18;
  const my = Math.min(y1, y2) - lift;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

export function WorldMap({
  threats,
  className,
  onSelect,
  limit = 26,
}: {
  threats: WorldThreat[];
  className?: string;
  onSelect?: (t: WorldThreat) => void;
  limit?: number;
}) {
  const [hovered, setHovered] = useState<WorldThreat | null>(null);

  const { shapes, grid } = useMemo(() => {
    const topo = worldTopo as unknown as Topology;
    const geo = feature(topo, topo.objects.countries as GeometryCollection);
    const path = geoPath(PROJ);
    const s = geo.features.map((f) => ({ id: f.id, d: path(f) ?? "" }));
    const g = path({
      type: "MultiLineString",
      coordinates: [
        ...Array.from({ length: 13 }, (_, i) =>
          Array.from({ length: 61 }, (_, j) => [-180 + i * 30, -90 + j * 3] as [number, number]),
        ),
        ...Array.from({ length: 7 }, (_, i) =>
          Array.from({ length: 121 }, (_, j) => [-180 + j * 3, -60 + i * 20] as [number, number]),
        ),
      ],
    } as never);
    return { shapes: s, grid: g ?? "" };
  }, []);

  const chennai = project(CHENNAI.lat, CHENNAI.lng);
  const sensors = SENSOR_NODES.map((s) => ({
    ...s,
    xy: project(s.geo.lat, s.geo.lng),
    isHq: s.geo.city === CHENNAI.city,
  }));
  const nodes = threats.slice(0, limit).map((t) => ({ ...t, xy: project(t.lat, t.lng) }));

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Attacker egress and decoy sensors, command centre Chennai"
      >
        {/* graticule */}
        <path d={grid} fill="none" className="stroke-rule" strokeWidth="0.4" opacity="0.7" />

        {/* landmasses */}
        <g>
          {shapes.map((p) => (
            <path
              key={String(p.id)}
              d={p.d}
              className="fill-surface-3 stroke-rule-strong"
              strokeWidth="0.35"
            />
          ))}
        </g>

        {/* the lines: every hostile node arcs to the Chennai command centre */}
        <g>
          {nodes.map((n, i) => (
            <path
              key={`arc-${i}`}
              d={arc(n.xy, chennai)}
              fill="none"
              className="stroke-gold"
              strokeWidth={hovered?.id === n.id ? 1.15 : 0.7}
              opacity={hovered && hovered.id !== n.id ? 0.28 : 0.85}
              strokeLinecap="round"
              style={{
                strokeDasharray: 900,
                strokeDashoffset: 900,
                animation: `arc-draw 1100ms cubic-bezier(.4,0,.2,1) ${i * 55}ms forwards`,
              }}
            />
          ))}
        </g>

        {/* sensor grid, faint connective tissue to HQ */}
        <g>
          {sensors.map((s, i) =>
            s.isHq ? null : (
              <path
                key={`sensor-${i}`}
                d={arc(s.xy, chennai)}
                fill="none"
                className="stroke-accent"
                strokeWidth="0.5"
                opacity="0.4"
                strokeDasharray="1 4"
              />
            ),
          )}
        </g>

        {/* attacker egress: hollow squares */}
        {nodes.map((n) => {
          const [x, y] = n.xy;
          const s = 2.6 + Math.min(4.5, n.sessions);
          const hot = hovered?.id === n.id;
          return (
            <g
              key={n.id}
              onMouseEnter={() => setHovered(n)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect?.(n)}
              className={cn(onSelect && "cursor-pointer")}
            >
              <rect
                x={x - s * 0.7}
                y={y - s * 0.7}
                width={s * 1.4}
                height={s * 1.4}
                className={hot ? "fill-crit stroke-crit" : "fill-paper stroke-ink"}
                strokeWidth="0.8"
              />
              {hot ? (
                <rect
                  x={x - s - 2.5}
                  y={y - s - 2.5}
                  width={s * 2 + 5}
                  height={s * 2 + 5}
                  fill="none"
                  className="stroke-ink"
                  strokeWidth="0.4"
                />
              ) : null}
            </g>
          );
        })}

        {/* other decoy sensors */}
        {sensors.map((s, i) =>
          s.isHq ? null : (
            <circle key={`dot-${i}`} cx={s.xy[0]} cy={s.xy[1]} r="2" className="fill-accent" />
          ),
        )}

        {/* Chennai command centre: gold ring + crosshair + label */}
        <g>
          <circle cx={chennai[0]} cy={chennai[1]} r="13" fill="none" className="stroke-gold" strokeWidth="0.5" opacity="0.55" />
          <circle cx={chennai[0]} cy={chennai[1]} r="7" fill="none" className="stroke-gold" strokeWidth="0.9" />
          <circle cx={chennai[0]} cy={chennai[1]} r="2.6" className="fill-gold" />
          <line x1={chennai[0] - 19} y1={chennai[1]} x2={chennai[0] - 9} y2={chennai[1]} className="stroke-gold" strokeWidth="0.7" />
          <line x1={chennai[0] + 9} y1={chennai[1]} x2={chennai[0] + 19} y2={chennai[1]} className="stroke-gold" strokeWidth="0.7" />
          <line x1={chennai[0]} y1={chennai[1] - 19} x2={chennai[0]} y2={chennai[1] - 9} className="stroke-gold" strokeWidth="0.7" />
          <line x1={chennai[0]} y1={chennai[1] + 9} x2={chennai[0]} y2={chennai[1] + 19} className="stroke-gold" strokeWidth="0.7" />
          <text
            x={chennai[0] + 24}
            y={chennai[1] + 3.5}
            className="fill-ink"
            style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}
          >
            CHENNAI
          </text>
        </g>
      </svg>

      {hovered ? (
        <div className="pointer-events-none absolute left-3 top-3 border border-ink bg-paper px-2 py-1.5">
          <p className="text-[11px] font-medium text-ink">
            {hovered.city}, {hovered.country}
          </p>
          <p className="tnum mt-0.5 text-[10px] text-dim">
            {hovered.sessions} sessions · {titleCase(hovered.archetype)}
          </p>
        </div>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-1">
        <span className="flex items-center gap-1.5 text-[10.5px] text-dim">
          <span className="h-[2px] w-4 bg-gold" />
          engagement arc → Chennai
        </span>
        <span className="flex items-center gap-1.5 text-[10.5px] text-dim">
          <span className="size-[6px] border border-ink" />
          attacker egress
        </span>
        <span className="flex items-center gap-1.5 text-[10.5px] text-dim">
          <span className="size-[5px] bg-accent" />
          decoy sensor
        </span>
        <span className="tnum ml-auto text-[10px] text-dim">
          {nodes.reduce((a, n) => a + n.sessions, 0)} sessions plotted
        </span>
      </div>
    </div>
  );
}
