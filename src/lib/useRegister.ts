import { useEffect, useState } from "react";

export type Register = "light" | "dark";
const KEY = "hno-theme";

/** Applies the register to <html>, persists it, and keeps every consumer in sync. */
export function applyRegister(next: Register) {
  document.documentElement.dataset.theme = next;
  window.localStorage.setItem(KEY, next);
  window.dispatchEvent(new CustomEvent<Register>("hno-theme-change", { detail: next }));
}

export function useRegister() {
  const [register, setRegister] = useState<Register>("light");

  useEffect(() => {
    const stored = (window.localStorage.getItem(KEY) as Register | null) ?? "light";
    setRegister(stored);
    document.documentElement.dataset.theme = stored;

    const onChange = (e: Event) => setRegister((e as CustomEvent<Register>).detail);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && (e.newValue === "light" || e.newValue === "dark")) {
        document.documentElement.dataset.theme = e.newValue;
        setRegister(e.newValue);
      }
    };
    window.addEventListener("hno-theme-change", onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("hno-theme-change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const set = (next: Register) => {
    applyRegister(next);
    setRegister(next);
  };

  return { register, set, toggle: () => set(register === "light" ? "dark" : "light") };
}
