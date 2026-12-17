"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRAND, HERO_PILLARS, type ServiceCategoryId } from "@/data/agency";
import { GlassButton } from "@/components/liquid-glass";
import { smoothScrollTo } from "./SmoothScrollProvider";

interface HeroSectionProps {
  onSelectExpertise?: (tab: ServiceCategoryId) => void;
}

export function HeroSection({ onSelectExpertise }: HeroSectionProps) {
  const [activePillarIndex, setActivePillarIndex] = useState(2);

  const activePillar = HERO_PILLARS[activePillarIndex];

  const handlePillarClick = (index: number) => {
    if (index !== activePillarIndex) {
      setActivePillarIndex(index);
      return;
    }
    const pillar = HERO_PILLARS[index];
    if (pillar.tab && onSelectExpertise) {
      onSelectExpertise(pillar.tab);
    }
    const targetId = pillar.href.replace("#", "");
    smoothScrollTo(`#${targetId}`);
  };

  const renderPillarDeck = (align: "end" | "center") => (
    <div className="w-full max-w-[270px] sm:max-w-[300px]">
      <div className="relative h-[164px] sm:h-[184px] w-full select-none">
        {HERO_PILLARS.map((pillar, idx) => {
          const count = HERO_PILLARS.length;
          const offset = (idx - activePillarIndex + count) % count;
          const isActive = offset === 0;
          // Fan trailing cards strictly leftward inside the container so they never overflow off-screen
          const translateX =
            align === "end"
              ? -offset * 46
              : (offset === 0 ? 0 : offset === 1 ? -34 : -68);
          const scale = isActive ? 1 : 0.92 - offset * 0.04;
          const zIndex = 30 - offset * 10;

          return (
            <button
              key={pillar.number}
              type="button"
              onClick={() => handlePillarClick(idx)}
              aria-label={`${pillar.number} ${pillar.title}: ${pillar.subtitle}`}
              style={{
                transform: `translate3d(${translateX}px, 0, 0) scale(${scale})`,
                zIndex,
              }}
              className={`absolute right-0 top-0 flex h-[154px] w-[172px] sm:h-[176px] sm:w-[196px] flex-col justify-between rounded-[1.5rem] p-3.5 sm:p-4 text-left transition-[transform,border-color,box-shadow] duration-400 ease-[cubic-bezier(0.42,0,0.58,1)] cursor-pointer will-change-transform ${isActive
                  ? "bg-gradient-to-br from-[#2b6810]/90 via-[#1c4a0a]/92 to-[#0f2c06]/95 border border-[#d2ff00]/75 shadow-[0_22px_44px_rgba(0,0,0,0.6)] backdrop-blur-md"
                  : "bg-gradient-to-br from-[#5aa816]/85 to-[#2e6f10]/90 border border-[#d2ff00]/40 shadow-lg hover:brightness-110 backdrop-blur-sm"
                }`}
            >
              <span className="font-[family-name:var(--font-space)] text-lg font-bold text-white">
                {pillar.number}
              </span>
              <div
                className={`flex items-end justify-between gap-2 transition-opacity duration-200 ${isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
              >
                <div>
                  <p className="text-sm font-bold leading-tight text-white">
                    {pillar.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#e8f8cf]/90">
                    {pillar.subtitle}
                  </p>
                </div>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/60 bg-black/25 text-white">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className={`mt-2.5 flex items-center gap-2 ${align === "end" ? "justify-end pr-1" : "justify-center"
          }`}
      >
        {HERO_PILLARS.map((pillar, idx) => (
          <button
            key={pillar.number}
            type="button"
            onClick={() => setActivePillarIndex(idx)}
            aria-label={`Select ${pillar.title}`}
            className={`h-2 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${idx === activePillarIndex
                ? "w-6 bg-[#d2ff00]"
                : "w-2 bg-white/45 hover:bg-white/75"
              }`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <section
      id="hero"
      className="relative min-h-[100svh] w-full overflow-hidden pt-20 pb-6 sm:pt-24 sm:pb-10 flex flex-col justify-between"
    >
      {/* Turtle Mascot Layer — above HeroBackdrop, below text & card layers, right-of-center on desktop like reference */}
      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden px-4 pt-20 pb-28 md:items-end md:pt-20 md:pb-4 lg:pb-6">
        <div className="relative flex items-center justify-center md:translate-x-[10%] lg:translate-x-[12%] xl:translate-x-[11%]">
          <div
            className="pointer-events-none absolute inset-x-[-14%] top-[8%] bottom-[12%] rounded-full opacity-80 blur-2xl"
            style={{
              background:
                "radial-gradient(circle at 50% 42%, rgba(210, 255, 0, 0.24) 0%, rgba(125, 224, 14, 0.1) 42%, transparent 72%)",
            }}
          />
          <div
            className="pointer-events-none absolute bottom-[1%] h-[10%] w-[86%] rounded-full blur-md"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(4, 14, 3, 0.72) 0%, rgba(6, 20, 5, 0.35) 50%, transparent 78%)",
            }}
          />
          <Image
            src="/media/hero-turtle.png"
            alt="Turtlelime creative studio mascot wearing a lime hoodie and green headphones"
            width={765}
            height={759}
            priority
            className="relative h-auto max-h-[43svh] w-[min(76vw,330px)] select-none object-contain drop-shadow-[0_24px_38px_rgba(3,12,2,0.58)] sm:max-h-[48svh] sm:w-[min(62vw,390px)] md:max-h-[80svh] md:w-[min(58vw,620px)] lg:max-h-[83svh] lg:w-[min(54vw,720px)] xl:w-[min(52vw,780px)]"
          />
        </div>
      </div>

      {/* Foreground Content Layer */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 sm:px-6 lg:px-8">
        {/* Middle Band: Headline (Left) and Lower-Right Stepped Pillar Deck (Right) */}
        <div className="mt-2 sm:mt-6 lg:mt-10 grid grid-cols-1 items-start gap-6 md:grid-cols-12 md:items-center">
          <div className="pointer-events-auto flex flex-col items-center md:items-start md:col-span-7 lg:col-span-6 md:mt-6 lg:mt-8">
            <div className="glass-hero-bubble inline-block rounded-[1.75rem] sm:rounded-[2.25rem] rounded-br-[0.75rem] px-7 py-5 sm:px-10 sm:py-8 lg:px-12 lg:py-9 text-center md:text-left transition-transform duration-300 hover:scale-[1.01]">
              <h1 className="text-[2.75rem] sm:text-6xl md:text-[4.8rem] lg:text-[6.2rem] xl:text-[6.8rem] font-extrabold tracking-[-0.04em] leading-[0.94]">
                <span className="block text-white">{BRAND.headlineTop}</span>
                <span className="block text-[#d2ff00]">{BRAND.headlineAccent}</span>
              </h1>
            </div>
          </div>

          {/* Desktop/Laptop Right Stepped Pillar Deck — positioned over lower-right of turtle */}
          <div className="pointer-events-auto hidden md:flex md:col-span-5 lg:col-span-4 lg:col-start-9 flex-col items-end justify-end md:mt-44 lg:mt-56 xl:mt-64">
            {renderPillarDeck("end")}
          </div>
        </div>

        {/* Clear vertical window on mobile so turtle stays centered */}
        <div className="h-56 sm:h-64 md:hidden" aria-hidden="true" />

        {/* Bottom Row: Mobile Deck + Studio Intro (Bottom-Left) + View All Projects CTA (Bottom-Right) */}
        <div className="mt-auto flex flex-col gap-4 sm:gap-5">
          <div className="pointer-events-auto flex justify-center md:hidden">
            {renderPillarDeck("center")}
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <p className="pointer-events-auto max-w-md text-xs sm:text-sm md:text-[15px] font-medium leading-relaxed text-[#f2f9e8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
              {BRAND.heroIntro}
            </p>

            <div className="pointer-events-auto flex items-center justify-start md:justify-end pb-1">
              <GlassButton
                asChild
                size="lg"
                tempo="quick"
                pull={false}
                className="!h-11 sm:!h-12 border-white/25 bg-white/10 px-6 text-sm sm:text-base font-semibold text-white"
              >
                <Link href="#works">
                  <span>View All Projects</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </GlassButton>
            </div>
          </div>
        </div>
      </div>

      <span className="sr-only">
        Highlighted studio capability: {activePillar.title}
      </span>
    </section>
  );
}
