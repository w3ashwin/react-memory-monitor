import { useEffect, useState } from "react";
import type { Snapshot } from "@react-memory-monitor/core";

function getChannel() {
  return typeof window !== "undefined" ? window.__REACT_MEMORY_MONITOR__ : undefined;
}

export function useSnapshot(): Snapshot | null {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => {
    const ch = getChannel();
    return ch ? ch.getSnapshot() : null;
  });

  useEffect(() => {
    const ch = getChannel();
    if (!ch) return setSnapshot(null);
    setSnapshot(ch.getSnapshot());
    const unsub = ch.subscribe((next) => {
      setSnapshot(next);
    });
    return unsub;
  }, []);

  return snapshot;
}
