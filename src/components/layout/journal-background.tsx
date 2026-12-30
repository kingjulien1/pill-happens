"use client";

import { usePathname } from "next/navigation";
import { IntroAtmosphere } from "@/components/intro/intro-atmosphere";
import { TodayHorizons } from "./tracking-horizon";
import { Iridescence, IridescencePaint } from "./iridescence";

export function JournalBackground({ intro = false }: { intro?: boolean }) {
  const today = usePathname() === "/";
  return (
    <>
      <div
        className="ambient"
        data-background={today ? "intro" : "iridescence"}
        data-motion-profile="compositor"
        aria-hidden="true"
      >
        {today && <IntroAtmosphere />}
        <div className="ambient-iridescence">
          {intro ? <IridescencePaint scope="intro" /> : <Iridescence />}
          <div
            className="ambient-mauve-overlay"
            data-background-layer="mauve-glaze"
          />
        </div>
      </div>
      {today && !intro && <TodayHorizons />}
    </>
  );
}
