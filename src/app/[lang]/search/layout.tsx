import type { ReactNode } from "react";
import { ScriptureFont } from "@/components/layout/scripture-font";

export default function ScriptureLayout({ children }: { children: ReactNode }) {
  return <ScriptureFont>{children}</ScriptureFont>;
}
