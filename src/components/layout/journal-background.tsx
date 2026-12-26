"use client";

import { usePathname } from "next/navigation";
import { IntroAtmosphere } from "@/components/intro/intro-atmosphere";
import { Iridescence } from "./iridescence";

export function JournalBackground() {
  const today = usePathname() === "/";
  return (
    <div
      className="ambient"
      data-background={today ? "intro" : "iridescence"}
      data-motion-profile="compositor"
      aria-hidden="true"
    >
      {today && <IntroAtmosphere ambient />}
      <div className="ambient-iridescence">
        <Iridescence />
        <div className="ambient-mauve-overlay" data-background-layer="mauve-glaze" />
      </div>
    </div>
  );
}
