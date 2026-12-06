"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { CustomCursor } from "@/components/CustomCursor";

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <CustomCursor />
      {children}
    </MotionConfig>
  );
}
