"use client";

import { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const coordsRef = useRef({ x: -100, y: -100, interactive: false });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };

    updateEnabled();
    finePointer.addEventListener("change", updateEnabled);
    reducedMotion.addEventListener("change", updateEnabled);

    return () => {
      finePointer.removeEventListener("change", updateEnabled);
      reducedMotion.removeEventListener("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const flush = () => {
      rafRef.current = null;
      const el = cursorRef.current;
      if (!el) return;
      const { x, y, interactive } = coordsRef.current;
      el.style.transform = `translate3d(${x - 16}px, ${y - 16}px, 0) scale(${
        interactive ? 1.45 : 1
      })`;
    };

    const onMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      coordsRef.current = {
        x: e.clientX,
        y: e.clientY,
        interactive: Boolean(
          target?.closest("button, a, input, [role='button']")
        ),
      };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flush);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 h-8 w-8 rounded-full border border-white/30 transition-[box-shadow] duration-150 ease-out"
      style={{
        transform: "translate3d(-100px, -100px, 0)",
        boxShadow: "0 0 18px var(--accent-energy-glow)",
      }}
    />
  );
}
