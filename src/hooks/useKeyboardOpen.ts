"use client";

import { useEffect, useState } from "react";

export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;

    const vv = window.visualViewport;
    const baselineHeight = window.innerHeight;

    const handleResize = () => {
      // Heuristic: virtual keyboard reduces visualViewport height by > 150px
      const diff = baselineHeight - vv.height;
      setKeyboardOpen(diff > 150);
    };

    vv.addEventListener("resize", handleResize);
    return () => vv.removeEventListener("resize", handleResize);
  }, []);

  return keyboardOpen;
}

