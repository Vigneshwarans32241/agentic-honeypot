"use client";

import { useMemo, useState } from "react";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldTopo from "world-atlas/countries-110m.json";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { ARCHETYPE_LABEL } from "@/data/attacks";
import type { WorldThreat } from "@/lib/types";
import { SENSOR_NODES } from "@/data/geo";
import { cn } from "@/lib/utils";

const W = 960;
const H = 460;

const PROJ = geoNaturalEarth1().translate([W / 2, H / 2]).scale(148);

function project(lat: number, lng: number): [number, number] {
  const p = PROJ([lng, lat]);
  return p ? [p[0], p[1]] : [0, 0];
}

export function WorldMap({
  threats,
  className,
  onSelect,
  compact = false,
}: {
  threats: WorldThreat[];
  className?: string;
  onSelect?: (t: WorldThreat) => void;
  compact?: boolean;
}) {
  const [hovered, setHovered] = useState<WorldThreat | null>(null);

  const { paths, graticule } = useMemo(() => {
    const topo = worldTopo as unknown as Topology;
    const geo = feature(
      topo,
      topo.objects.countries as GeometryCollection,
    );
    const proj = geoNaturalEarth1().translate([W / 2, H / 2]).scale(148);
    const path = geoPath(proj);
    const shapes = geo.features.map((f) => ({ id: f.id, d: path(f) ?? "" }));
    const grat: string[] = [];
    const meridian = geoPath(proj)({
      type: "MultiLineString",
      coordinates: Array.from({ length: 13 }, (_, i) => {
        const lng = -180 + i * 30;
        return Array.from({ length: 61 }, (_, j) => [lng, -90 + j * 3] as [number, number]);
      }),
    } as never);
    const parallel = geoPath(proj)({
      type: "MultiLineString",
      coordinates: Array.from({ length: 7 }, (_, i) => {
        const lat = -60 + i * 20;
        return Array.from({ length: 121 }, (_, j) => [-180 + j * 3, lat] as [number, number]);
      }),
    } as never);
    if (meridian) grat.push(meridian);
    if (parallel) grat.push(parallel);
    return { paths: shapes, graticule: grat };
  }, []);

  const sensors = SENSOR_NODES.map((s) => ({
    ...s,
    xy: project(s.geo.lat, s.geo.lng),
  }));

  const nodes = threats.slice(0, compact ? 14 : 40).map((t) => ({
    ...t,
    xy: project(t.lat, t.lng),
  }));

  return (
    <div className={cn("relative", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Global attacker egress and sensor map">
        <defs>
          <radialGradient id="threatGlow">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#fb7185" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {graticule.map((d, i) => (
          <path key={`g${i}`} d={d} fill="none" stroke="rgba(148,163,184,0.09)" strokeWidth="0.5" />
        ))}

        {paths.map((p) => (
          <path
            key={String(p.id)}
            d={p.d}
            fill="rgba(30,41,59,0.55)"
            stroke="rgba(71,85,105,0.55)"
            strokeWidth="0.45"
          />
        ))}

        {/* attack arcs from threat node to nearest sensor */}
        {nodes.map((n, i) => {
          const sensor = sensors[i % sensors.length];
          const [x1, y1] = n.xy;
          const [x2, y2] = sensor.xy;
          const mx = (x1 + x2) / 2;
          const my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.16 - 20;
          return (
            <path
              key={`arc-${i}`}
              d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`}
              fill="none"
              stroke="url(#arcGrad)"
              strokeWidth="0.7"
              strokeDasharray="3 4"
              opacity={0.6}
            >
              <animate
                attributeName="stroke-dashoffset"
                from="14"
                to="0"
                dur={`${1.6 + (i % 5) * 0.4}s`}
                repeatCount="indefinite"
              />
            </path>
          );
        })}

        {/* threat nodes */}
        {nodes.map((n) => {
          const [x, y] = n.xy;
          const r = 3 + Math.min(5, n.sessions * 1.3);
          return (
            <g
              key={n.id}
              onMouseEnter={() => setHovered(n)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect?.(n)}
              className={cn(onSelect && "cursor-pointer")}
            >
              <circle cx={x} cy={y} r={r * 4} fill="url(#threatGlow)" opacity={0.5} pointerEvents="none" />
              <circle cx={x} cy={y} r={r} fill="#fb7185" opacity="0.9">
                <animate attributeName="r" values={`${r};${r + 1.6};${r}`} dur="2.6s" repeatCount="indefinite" />
              </circle>
              <circle cx={x} cy={y} r={r * 2.6} fill="none" stroke="#fb7185" strokeWidth="0.6" opacity="0.35" />
            </g>
          );
        })}

        {/* sensor nodes */}
        {sensors.map((s, i) => (
          <g key={`s${i}`}>
            <circle cx={s.xy[0]} cy={s.xy[1]} r="2.4" fill="#22d3ee" />
            <circle cx={s.xy[0]} cy={s.xy[1]} r="6" fill="none" stroke="#22d3ee" strokeWidth="0.7" opacity="0.5">
              <animate attributeName="r" from="3" to="11" dur="2.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.6" to="0" dur="2.8s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </svg>

      {hovered ? (
        <div className="panel-inset pointer-events-none absolute left-3 top-3 px-2.5 py-1.5 backdrop-blur">
          <p className="text-[11px] font-semibold text-ink">{hovered.city}, {hovered.country}</p>
          <p className="mono text-[10px] text-dim">
            {hovered.sessions} sessions · {ARCHETYPE_LABEL[hovered.archetype]}
          </p>
        </div>
      ) : null}

      <div className="absolute bottom-2 left-3 flex items-center gap-3 text-[9.5px] text-dim">
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-rose-400" />attacker egress</span>
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-accent" />decoy sensor</span>
      </div>
    </div>
  );
}
