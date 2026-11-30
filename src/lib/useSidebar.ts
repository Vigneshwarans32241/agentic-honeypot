"use client";

import { useEffect, useState } from "react";

const KEY = "hno-sidebar";
const EVT = "hno-sidebar-change";

/** Sidebar collapsed state, shared between the rail and the reveal control. */
export function useSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(KEY) === "collapsed";
    setCollapsed(stored);

    const onChange = (e: Event) => setCollapsed((e as CustomEvent<boolean>).detail);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setCollapsed(e.newValue === "collapsed");
    };
    window.addEventListener(EVT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const apply = (next: boolean) => {
    setCollapsed(next);
    try {
      window.localStorage.setItem(KEY, next ? "collapsed" : "open");
    } catch {
      /* storage can be blocked; the in-memory state still works */
    }
    window.dispatchEvent(new CustomEvent<boolean>(EVT, { detail: next }));
  };

  return { collapsed, setCollapsed: apply, toggle: () => apply(!collapsed) };
}
