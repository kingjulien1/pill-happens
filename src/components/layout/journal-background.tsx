"use client";

import { usePathname } from "next/navigation";
import { IntroAtmosphere } from "@/components/intro/intro-atmosphere";
import { Iridescence } from "./iridescence";

/** Today continues the launch atmosphere behind the journal controls. */
export function JournalBackground() {
  if (usePathname() === "/") {
    return (
      <div className="ambient" data-background="intro" aria-hidden="true">
        <IntroAtmosphere ambient />
      </div>
    );
  }
  return (
    <div
      className="ambient"
      data-background="iridescence"
      data-motion-profile="compositor"
      aria-hidden="true"
    >
      <Iridescence />
      <div
        className="ambient-mauve-overlay"
        data-background-layer="mauve-glaze"
      />
    </div>
  );
}
