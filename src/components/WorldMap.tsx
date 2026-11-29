"use client";

import { useMemo, useState } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import worldTopo from "world-atlas/countries-110m.json";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import type { WorldThreat } from "@/lib/types";
import { SENSOR_NODES } from "@/data/geo";
import { cn, titleCase } from "@/lib/utils";

const W = 980;
const H = 440;

const PROJ = geoNaturalEarth1().translate([W / 2, H / 2 + 8]).scale(150);

function project(lat: number, lng: number): [number, number] {
  const p = PROJ([lng, lat]);
  return p ? [p[0], p[1]] : [0, 0];
}

export function WorldMap({
  threats,
  className,
  onSelect,
  limit = 34,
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

  const sensors = SENSOR_NODES.map((s) => ({ ...s, xy: project(s.geo.lat, s.geo.lng) }));
  const nodes = threats.slice(0, limit).map((t) => ({ ...t, xy: project(t.lat, t.lng) }));

  return (
    <div className={cn("relative", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Attacker egress and sensor atlas">
        {/* graticule */}
        <path d={grid} fill="none" className="stroke-rule" strokeWidth="0.4" opacity="0.65" />

        {/* landmasses: hairline outlines on a tinted plate, no glow */}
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

        {/* engagement lines: engine-thin, dotted, no gradient */}
        {nodes.map((n, i) => {
          const sensor = sensors[i % sensors.length];
          const [x1, y1] = n.xy;
          const [x2, y2] = sensor.xy;
          const mx = (x1 + x2) / 2;
          const my = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.15 - 14;
          return (
            <path
              key={`l-${i}`}
              d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`}
              fill="none"
              className="stroke-ink"
              strokeWidth="0.5"
              strokeDasharray="2 3"
              opacity="0.32"
            />
          );
        })}

        {/* attacker egress: hollow squares — ink, scalable, monochrome-safe */}
        {nodes.map((n) => {
          const [x, y] = n.xy;
          const s = 3 + Math.min(5, n.sessions * 1.2);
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
                x={x - s}
                y={y - s}
                width={s * 2}
                height={s * 2}
                className={hot ? "fill-crit" : "fill-paper stroke-ink"}
                strokeWidth="0.9"
              />
              {hot ? <rect x={x - s - 3} y={y - s - 3} width={s * 2 + 6} height={s * 2 + 6} fill="none" className="stroke-ink" strokeWidth="0.4" /> : null}
            </g>
          );
        })}

        {/* decoy sensors: filled ink circles, small */}
        {sensors.map((s, i) => (
          <g key={`s-${i}`}>
            <circle cx={s.xy[0]} cy={s.xy[1]} r="2.6" className="fill-accent" />
            <circle cx={s.xy[0]} cy={s.xy[1]} r="5.5" fill="none" className="stroke-accent" strokeWidth="0.4" opacity="0.5" />
          </g>
        ))}
      </svg>

      {hovered ? (
        <div className="pointer-events-none absolute left-3 top-3 border border-ink bg-paper px-2 py-1.5">
          <p className="text-[10.5px] font-medium text-ink">
            {hovered.city}, {hovered.country}
          </p>
          <p className="tnum mt-0.5 text-[9px] text-dim">
            {hovered.sessions} sessions / {titleCase(hovered.archetype)}
          </p>
        </div>
      ) : null}

      <div className="mt-1 flex items-center gap-4 border-t border-rule px-1 pt-1.5">
        <span className="flex items-center gap-1.5 text-[9px] text-dim">
          <span className="size-[6px] border border-ink bg-paper" />
          attacker egress
        </span>
        <span className="flex items-center gap-1.5 text-[9px] text-dim">
          <span className="size-[5px] bg-accent" />
          decoy sensor
        </span>
        <span className="ml-auto tnum text-[9px] text-dim">
          {nodes.reduce((a, n) => a + n.sessions, 0)} sessions plotted
        </span>
      </div>
    </div>
  );
}
