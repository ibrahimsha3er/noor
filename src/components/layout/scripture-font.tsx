import type { ReactNode } from "react";
import { amiriQuran, scriptureFontStyle } from "@/lib/fonts";

/** Scopes the Amiri Quran font (and the --font-quran override) to the subtree that needs it. */
export function ScriptureFont({ children }: { children: ReactNode }) {
  return (
    <div className={amiriQuran.variable} style={scriptureFontStyle}>
      {children}
    </div>
  );
}
