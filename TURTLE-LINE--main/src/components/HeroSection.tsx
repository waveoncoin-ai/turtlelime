"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BRAND, HERO_PILLARS, type ServiceCategoryId } from "@/data/agency";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { GlassButton } from "@/components/liquid-glass";
import { HeroAnimatedTurtle } from "./HeroAnimatedTurtle";
import { smoothScrollTo } from "./SmoothScrollProvider";

interface HeroSectionProps {
  onSelectExpertise?: (tab: ServiceCategoryId) => void;
}

export function HeroSection({ onSelectExpertise }: HeroSectionProps) {
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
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
    <div className="w-full max-w-[260px] sm:max-w-[280px]">
      <div className="relative h-[160px] sm:h-[168px] w-full select-none">
        {HERO_PILLARS.map((pillar, idx) => {
          const count = HERO_PILLARS.length;
          const offset = (idx - activePillarIndex + count) % count;
          const isActive = offset === 0;
          // Fan trailing cards strictly leftward inside the container so they never overflow off-screen
          const translateX =
            align === "end"
              ? -offset * 42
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
              className={`absolute right-0 top-0 flex h-[148px] w-[166px] sm:h-[156px] sm:w-[176px] flex-col justify-between rounded-[1.5rem] p-3.5 sm:p-4 text-left transition-[transform,border-color,box-shadow] duration-400 ease-[cubic-bezier(0.42,0,0.58,1)] cursor-pointer will-change-transform ${
                isActive
                  ? "bg-gradient-to-br from-[#2b6810] via-[#1c4a0a] to-[#0f2c06] border border-[#d2ff00]/75 shadow-[0_22px_44px_rgba(0,0,0,0.6)]"
                  : "bg-gradient-to-br from-[#5aa816]/90 to-[#2e6f10]/95 border border-[#d2ff00]/40 shadow-lg hover:brightness-110"
              }`}
            >
              <span className="font-[family-name:var(--font-space)] text-lg font-bold text-white">
                {pillar.number}
              </span>
              <div
                className={`flex items-end justify-between gap-2 transition-opacity duration-200 ${
                  isActive ? "opacity-100" : "opacity-0 pointer-events-none"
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
        className={`mt-2.5 flex items-center gap-2 ${
          align === "end" ? "justify-end pr-1" : "justify-center"
        }`}
      >
        {HERO_PILLARS.map((pillar, idx) => (
          <button
            key={pillar.number}
            type="button"
            onClick={() => setActivePillarIndex(idx)}
            aria-label={`Select ${pillar.title}`}
            className={`h-2 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
              idx === activePillarIndex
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
      className="relative min-h-[100svh] w-full overflow-hidden pt-24 pb-8 sm:pt-28 sm:pb-12 flex flex-col justify-between"
    >
      {/* Animated Rhythm Turtle Canvas centered over shared seamless HeroBackdrop */}
      <div className="absolute inset-0 z-0">
        <HeroAnimatedTurtle
          compactMeshUrl="/models/turtle-animated-mobile.tmesh"
          hdMeshUrl="/models/turtle-animated-hd.tmesh"
          fallbackMeshUrl="/models/turtle-animated.bin"
          compactTextureUrl="/models/turtle-animated-albedo-1k.jpg"
          hdTextureUrl="/models/turtle-animated-albedo-2k.jpg"
          prefersReducedMotion={Boolean(prefersReducedMotion)}
        />
      </div>

      {/* Foreground Content Layer */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 sm:px-6 lg:px-8">
        {/* Top Row: Speech-Bubble Headline (Left) + Stepped Pillar Cards (Right) */}
        <div className="mt-2 sm:mt-8 lg:mt-12 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="pointer-events-auto flex justify-center md:block md:col-span-6 lg:col-span-5">
            <div className="glass-hero-bubble inline-block rounded-[1.75rem] sm:rounded-[2.25rem] rounded-br-[0.75rem] px-6 py-4 sm:px-9 sm:py-8 text-center md:text-left transition-transform duration-300 hover:scale-[1.01]">
              <h1 className="text-[2.6rem] sm:text-6xl lg:text-[4.5rem] xl:text-[4.8rem] font-extrabold tracking-[-0.035em] leading-[0.94]">
                <span className="block text-white">{BRAND.headlineTop}</span>
                <span className="block text-[#d2ff00]">{BRAND.headlineAccent}</span>
              </h1>
            </div>
          </div>

          {/* Desktop/Laptop Right Stepped Pillar Deck */}
          <div className="pointer-events-auto hidden md:flex md:col-span-6 lg:col-span-4 lg:col-start-9 flex-col items-end justify-center md:mt-8 lg:mt-14">
            {renderPillarDeck("end")}
          </div>
        </div>

        {/* Clear vertical window on mobile so turtle stays centered */}
        <div className="h-52 sm:h-60 md:hidden" aria-hidden="true" />

        {/* Bottom Row: Mobile Deck + Studio Intro + Liquid Glass CTAs */}
        <div className="mt-auto flex flex-col gap-4 sm:gap-5">
          <div className="pointer-events-auto flex justify-center md:hidden">
            {renderPillarDeck("center")}
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <p className="pointer-events-auto max-w-md text-xs sm:text-base font-medium leading-relaxed text-[#f2f9e8] drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
              {BRAND.heroIntro}
            </p>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 sm:gap-3 pb-1">
              <GlassButton
                asChild
                material="tinted"
                size="lg"
                tempo="quick"
                pull={false}
                className="!h-11 sm:!h-12 bg-[#d2ff00] px-5 sm:px-6 text-sm sm:text-base font-bold text-[#091d07] shadow-[0_12px_30px_rgba(210,255,0,0.3)]"
              >
                <Link href="#contact">
                  <span>Let&apos;s Talk</span>
                  <ArrowUpRight className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                </Link>
              </GlassButton>

              <GlassButton
                asChild
                material="clear"
                tint={0.18}
                size="lg"
                tempo="quick"
                pull={false}
                className="!h-11 sm:!h-12 border-white/55 bg-[#0c2708]/55 px-5 sm:px-6 text-sm sm:text-base font-semibold text-white [--glass-tint:#0c2606]"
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
