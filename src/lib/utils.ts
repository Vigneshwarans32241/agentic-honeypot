import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now()
    .toString(36)
    .slice(-4)}`;
}

export function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

export function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, n));
}

export function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function sample<T>(arr: readonly T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
}

export function pct(n: number, digits = 0) {
  return `${n.toFixed(digits)}%`;
}

export function timeAgo(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/**
 * The console reasons in IST (Asia/Kolkata). IST is a fixed +05:30 with no
 * daylight saving, so shifting the timestamp keeps server and client output
 * identical and avoids any locale/timezone hydration mismatch.
 */
const IST_OFFSET_MS = 330 * 60_000;

function istDate(ts: number): Date {
  return new Date(ts + IST_OFFSET_MS);
}

/** HH:MM:SS in IST. */
export function clock(ts: number): string {
  return istDate(ts).toISOString().slice(11, 19);
}

/** HH:MM in IST. */
export function hhmm(ts: number): string {
  return istDate(ts).toISOString().slice(11, 16);
}

/** 2-digit IST hour, 0–23, for hour-of-day analysis. */
export function istHour(ts: number): number {
  return Number(istDate(ts).toISOString().slice(11, 13));
}

/** e.g. "29 Nov 2026, 14:05 IST" */
export function dateTime(ts: number): string {
  const d = istDate(ts);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = d.toISOString().slice(8, 10);
  const month = months[Number(d.toISOString().slice(5, 7)) - 1];
  const year = d.toISOString().slice(0, 4);
  return `${day} ${month} ${year}, ${d.toISOString().slice(11, 16)} IST`;
}

/** Short IST date, e.g. "29 Nov". */
export function shortDate(ts: number): string {
  const d = istDate(ts);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.toISOString().slice(8, 10)} ${months[Number(d.toISOString().slice(5, 7)) - 1]}`;
}

export function hashString(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function shortHash(str: string, len = 12): string {
  let out = "";
  let salt = 0;
  while (out.length < len) {
    out += hashString(`${str}:${salt++}`);
  }
  return out.slice(0, len);
}

export function severityColor(sev: string): string {
  switch (sev) {
    case "critical":
      return "text-crit";
    case "high":
      return "text-high";
    case "medium":
      return "text-med";
    default:
      return "text-low";
  }
}

export function titleCase(s: string): string {
  return s
    .split(/[-_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
