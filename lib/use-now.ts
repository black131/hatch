"use client";

import { useEffect, useState } from "react";

/** The current time, refreshed every 20 s, so an open page notices when an interview ends. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
