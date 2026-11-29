"use client";

import { useEffect } from "react";
import { useHoneypot } from "@/lib/store";

/**
 * Mounts the simulation on the client: generates the seeded dataset once,
 * then drives the live tick loop. Uses setTimeout recursion so speed changes
 * take effect on the next tick.
 */
export function SimEngine() {
  const hydrated = useHoneypot((s) => s.hydrated);
  const hydrate = useHoneypot((s) => s.hydrate);
  const tick = useHoneypot((s) => s.tick);
  const paused = useHoneypot((s) => s.settings.paused);
  const speed = useHoneypot((s) => s.settings.speed);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated || paused) return;
    let cancelled = false;
    let handle: ReturnType<typeof setTimeout>;

    const loop = () => {
      if (cancelled) return;
      tick();
      handle = setTimeout(loop, 3200 / speed);
    };
    handle = setTimeout(loop, 1600);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [tick, paused, speed, hydrated]);

  return null;
}
