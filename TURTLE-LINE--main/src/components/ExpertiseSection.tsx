"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Grid2X2,
  Layers3,
} from "lucide-react";
import {
  SERVICE_CATEGORIES,
  SERVICES,
  type ServiceCategoryId,
  type ServiceItem,
} from "@/data/agency";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReveal } from "@/hooks/useReveal";
import { GlassButton } from "@/components/liquid-glass";
import { ServiceIcon } from "./ServiceIcon";

interface ExpertiseSectionProps {
  activeCategory: ServiceCategoryId;
  onCategoryChange: (category: ServiceCategoryId) => void;
  onInquireService: (serviceTitle: string) => void;
}

const DESKTOP_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 200, scale: 0.88, zIndex: 26, opacity: 0.96 },
  { x: 364, scale: 0.78, zIndex: 21, opacity: 0.9 },
  { x: 504, scale: 0.69, zIndex: 16, opacity: 0.82 },
  { x: 626, scale: 0.61, zIndex: 11, opacity: 0.74 },
  { x: 728, scale: 0.54, zIndex: 4, opacity: 0.65 },
] as const;

const TABLET_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 174, scale: 0.85, zIndex: 26, opacity: 0.95 },
  { x: 304, scale: 0.74, zIndex: 21, opacity: 0.88 },
  { x: 408, scale: 0.64, zIndex: 16, opacity: 0.78 },
  { x: 492, scale: 0.56, zIndex: 11, opacity: 0.66 },
  { x: 560, scale: 0.49, zIndex: 4, opacity: 0.52 },
] as const;

const MOBILE_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 124, scale: 0.84, zIndex: 26, opacity: 0.94 },
  { x: 194, scale: 0.72, zIndex: 21, opacity: 0.84 },
  { x: 248, scale: 0.62, zIndex: 16, opacity: 0.72 },
  { x: 288, scale: 0.54, zIndex: 11, opacity: 0.52 },
  { x: 316, scale: 0.48, zIndex: 4, opacity: 0.32 },
] as const;

export function ExpertiseSection({
  activeCategory,
  onCategoryChange,
  onInquireService,
}: ExpertiseSectionProps) {
  const { ref, visible } = useReveal();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isTablet = useMediaQuery("(max-width: 1140px)");
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [showAllGrid, setShowAllGrid] = useState(false);

  const categoryMeta = SERVICE_CATEGORIES[activeCategory];

  const categoryServices = useMemo(
    () => SERVICES.filter((s) => s.category === activeCategory),
    [activeCategory]
  );

  const activeService: ServiceItem =
    categoryServices[activeCardIndex] ?? categoryServices[0];

  const handleCategorySwitch = (cat: ServiceCategoryId) => {
    onCategoryChange(cat);
    setActiveCardIndex(0);
  };

  const handlePrev = () => {
    setActiveCardIndex((prev) =>
      prev === 0 ? categoryServices.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setActiveCardIndex((prev) =>
      prev === categoryServices.length - 1 ? 0 : prev + 1
    );
  };

  const handleDeckKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    }
  };

  const slots = isMobile
    ? MOBILE_SLOTS
    : isTablet
    ? TABLET_SLOTS
    : DESKTOP_SLOTS;
  const stageWidth = isMobile ? 308 : isTablet ? 680 : 856;

  return (
    <section
      id="expertise"
      ref={ref}
      className="relative overflow-hidden py-20 sm:py-28"
    >

      <div
        className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal-base ${
          visible ? "reveal-visible" : ""
        }`}
      >
        {/* Top Row: Heading + Category Tabs + Soft-Blended Mascot */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#e4f7c5]">
              <span>OUR EXPERTISE</span>
              <span className="h-[2px] w-7 bg-[#d2ff00]" aria-hidden="true" />
            </div>

            <div
              role="tablist"
              aria-label="Service categories"
              className="mt-5 inline-flex flex-wrap gap-2 rounded-full border border-white/20 bg-[#0d2708]/55 p-1.5 backdrop-blur-md"
            >
              {(Object.keys(SERVICE_CATEGORIES) as ServiceCategoryId[]).map(
                (catId) => {
                  const selected = catId === activeCategory;
                  return (
                    <GlassButton
                      key={catId}
                      material={selected ? "tinted" : "clear"}
                      tint={0.16}
                      size="sm"
                      tempo="quick"
                      pull={false}
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleCategorySwitch(catId)}
                      className={`text-xs sm:text-sm font-bold ${
                        selected
                          ? "bg-[#d2ff00] text-[#091d07] shadow-md"
                          : "border-white/15 bg-white/5 text-white/85 [--glass-tint:#0c2606]"
                      }`}
                    >
                      {SERVICE_CATEGORIES[catId].tabLabel}
                    </GlassButton>
                  );
                }
              )}
            </div>

            <h2 className="mt-6 text-4xl sm:text-5xl lg:text-[4rem] font-extrabold tracking-tight leading-[1.0]">
              <span className="block text-white">{categoryMeta.titleTop}</span>
              <span className="block text-[#d2ff00]">
                {categoryMeta.titleAccent}
              </span>
            </h2>

            <p className="mt-4 max-w-md text-base sm:text-lg leading-relaxed text-[#eaf6d8]">
              {categoryMeta.description}
            </p>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[500px] animate-float-slow">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(210, 255, 0, 0.24) 0%, transparent 70%)",
                }}
              />
              <div className="relative overflow-hidden rounded-[2.25rem] border border-[#d2ff00]/35 bg-[#194b0a]/55 shadow-[0_28px_60px_rgba(6,20,4,0.55)]">
                <div className="relative h-60 sm:h-76 w-full">
                  {(Object.keys(SERVICE_CATEGORIES) as ServiceCategoryId[]).map(
                    (catId) => {
                      const meta = SERVICE_CATEGORIES[catId];
                      const isCurrent = catId === activeCategory;
                      return (
                        <Image
                          key={meta.mascotImage}
                          src={meta.mascotImage}
                          alt={meta.mascotAlt}
                          width={760}
                          height={445}
                          sizes="(max-width: 1024px) 100vw, 500px"
                          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ease-out ${
                            isCurrent
                              ? "opacity-100"
                              : "opacity-0 pointer-events-none"
                          }`}
                        />
                      );
                    }
                  )}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#143a09]/80 to-transparent" />
              </div>
            </div>
          </div>
        </div>

        {!showAllGrid ? (
          <div
            className="mt-10 sm:mt-12"
            onKeyDown={handleDeckKeyDown}
            aria-roledescription="carousel"
            aria-label={`${categoryMeta.tabLabel} services deck`}
          >
            {/* Fixed-DOM GPU ease-in-out Stepped Cascade Deck */}
            <div className="flex items-center justify-center gap-3 md:gap-5">
              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={handlePrev}
                aria-label="Previous service"
                className="relative z-40 hidden md:inline-flex h-11 w-11 shrink-0 !px-0 border-white/55 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </GlassButton>

              <div className="relative z-10 flex min-w-0 flex-1 justify-center overflow-hidden py-6">
                <div
                  className="relative h-[236px] md:h-[272px] shrink-0 max-w-full"
                  style={{ width: `${stageWidth}px` }}
                >
                  {categoryServices.map((item, idx) => {
                    const count = categoryServices.length;
                    const offset = (idx - activeCardIndex + count) % count;
                    const isFront = offset === 0;
                    const slot = slots[Math.min(offset, slots.length - 1)];

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveCardIndex(idx)}
                        aria-pressed={isFront}
                        style={{
                          transform: `translate3d(${slot.x}px, 0, 0) scale(${slot.scale})`,
                          zIndex: slot.zIndex,
                          opacity: slot.opacity,
                          transformOrigin: "left center",
                          transition:
                            "transform 540ms cubic-bezier(0.42, 0, 0.58, 1), opacity 460ms ease-in-out",
                        }}
                        className="group absolute left-0 top-0 flex h-[222px] w-[184px] md:h-[264px] md:w-[238px] flex-col justify-between overflow-hidden rounded-[1.75rem] p-4 md:p-5 text-left glass-stepped-card cursor-pointer will-change-transform"
                      >
                        {/* Smooth crossfading luminous lime layer for active front card */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 rounded-[1.75rem] glass-lime-card transition-opacity duration-500 ease-in-out ${
                            isFront ? "opacity-100" : "opacity-0"
                          }`}
                        />

                        <div className="relative z-10 flex items-center justify-between">
                          <span
                            className={`font-[family-name:var(--font-space)] font-extrabold transition-all duration-500 ease-in-out ${
                              isFront
                                ? "text-2xl text-white"
                                : "text-xl text-white/85"
                            }`}
                          >
                            {item.number}
                          </span>
                        </div>

                        <div className="relative z-10 flex flex-1 items-center justify-center">
                          <ServiceIcon
                            name={item.iconName}
                            className={`transition-transform duration-500 ease-in-out group-hover:scale-110 ${
                              isFront
                                ? "h-14 w-14 text-[#e0ff66]"
                                : "h-12 w-12 text-[#d2ff00]/90"
                            }`}
                          />
                        </div>

                        <div className="relative z-10 flex items-end justify-between gap-2">
                          <h3
                            className={`font-extrabold leading-tight text-white transition-all duration-500 ease-in-out ${
                              isFront
                                ? "text-lg md:text-[1.3rem]"
                                : "text-base md:text-lg"
                            }`}
                          >
                            {item.title}
                          </h3>
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/75 bg-black/15 text-white transition-opacity duration-400 ease-in-out ${
                              isFront ? "opacity-100" : "opacity-0"
                            }`}
                          >
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={handleNext}
                aria-label="Next service"
                className="relative z-40 hidden md:inline-flex h-11 w-11 shrink-0 !px-0 border-white/55 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </GlassButton>
            </div>

            {/* Pagination Dots + Mobile Arrows + Explore All Services CTA */}
            <div className="mt-4 flex flex-col items-center gap-4">
              <div className="flex items-center justify-center gap-4">
                <GlassButton
                  material="clear"
                  tint={0.18}
                  size="md"
                  tempo="quick"
                  pull={false}
                  onClick={handlePrev}
                  aria-label="Previous service"
                  className="relative z-40 inline-flex md:hidden w-10 !px-0 border-white/45 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </GlassButton>

                <div className="flex items-center gap-2">
                  {categoryServices.map((service, idx) => (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setActiveCardIndex(idx)}
                      aria-label={`Select ${service.title}`}
                      className={`h-2.5 rounded-full transition-[width,background-color] duration-300 ease-in-out cursor-pointer ${
                        idx === activeCardIndex
                          ? "w-6 bg-[#d2ff00]"
                          : "w-2.5 bg-white/35 hover:bg-white/65"
                      }`}
                    />
                  ))}
                </div>

                <GlassButton
                  material="clear"
                  tint={0.18}
                  size="md"
                  tempo="quick"
                  pull={false}
                  onClick={handleNext}
                  aria-label="Next service"
                  className="relative z-40 inline-flex md:hidden w-10 !px-0 border-white/45 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </GlassButton>
              </div>

              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={() => setShowAllGrid(true)}
                className="border-white/50 bg-[#0d2708]/50 px-5 sm:px-6 text-sm font-semibold text-white [--glass-tint:#0c2606]"
              >
                <Grid2X2 className="h-4 w-4" aria-hidden="true" />
                <span>Explore All Services</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlassButton>
            </div>

            {/* Active Service Deliverable Spotlight */}
            <div className="mt-8 rounded-3xl glass-dark-card p-6 sm:p-7 border border-[#d2ff00]/25">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <span className="rounded-full bg-[#d2ff00]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#d2ff00] border border-[#d2ff00]/30">
                    {activeService.categoryLabel} • {activeService.number}
                  </span>
                  <h3 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
                    {activeService.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#d9ecc0]">
                    {activeService.shortDesc}
                  </p>
                  <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {activeService.deliverables.map((del) => (
                      <li
                        key={del}
                        className="flex items-start gap-2 text-xs sm:text-sm text-white/90"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#d2ff00]"
                          aria-hidden="true"
                        />
                        <span>{del}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="w-full lg:w-auto shrink-0">
                  <GlassButton
                    material="tinted"
                    size="lg"
                    tempo="quick"
                    pull={false}
                    onClick={() => onInquireService(activeService.title)}
                    className="w-full lg:w-auto !h-auto min-h-12 py-3 px-5 whitespace-normal text-center bg-[#d2ff00] text-sm font-bold text-[#091d07] shadow-[0_10px_24px_rgba(210,255,0,0.25)]"
                  >
                    <span>Inquire About {activeService.title}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                  </GlassButton>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Full 12-Service Directory Grid View */
          <div className="mt-10 space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm font-medium text-[#d8ebb9]">
                All 12 studio capabilities across Web Development &amp; Brand Identity.
              </p>
              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={() => setShowAllGrid(false)}
                className="border-white/45 bg-[#0d2708]/55 text-xs sm:text-sm font-semibold text-white [--glass-tint:#0c2606]"
              >
                <Layers3 className="h-4 w-4" aria-hidden="true" />
                <span>Back to Stepped Deck</span>
              </GlassButton>
            </div>

            {(Object.keys(SERVICE_CATEGORIES) as ServiceCategoryId[]).map(
              (catId) => {
                const meta = SERVICE_CATEGORIES[catId];
                const items = SERVICES.filter((s) => s.category === catId);
                return (
                  <div key={catId}>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                        {meta.titleTop}{" "}
                        <span className="text-[#d2ff00]">
                          {meta.titleAccent}
                        </span>
                      </h3>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#d2ff00]/90">
                        {items.length} Services
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((service) => (
                        <div
                          key={service.id}
                          className="flex flex-col justify-between rounded-3xl glass-dark-card p-6 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#d2ff00]/45"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-[family-name:var(--font-space)] text-lg font-bold text-[#d2ff00]">
                                {service.number}
                              </span>
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/15">
                                <ServiceIcon
                                  name={service.iconName}
                                  className="h-5 w-5 text-[#d2ff00]"
                                />
                              </div>
                            </div>
                            <h4 className="mt-4 text-xl font-bold text-white">
                              {service.title}
                            </h4>
                            <p className="mt-2 text-sm leading-relaxed text-[#d7ebb8]">
                              {service.shortDesc}
                            </p>
                            <ul className="mt-4 space-y-1.5">
                              {service.deliverables.map((del) => (
                                <li
                                  key={del}
                                  className="flex items-start gap-2 text-xs text-white/85"
                                >
                                  <CheckCircle2
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d2ff00]"
                                    aria-hidden="true"
                                  />
                                  <span>{del}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <GlassButton
                            material="clear"
                            tint={0.18}
                            size="md"
                            tempo="quick"
                            pull={false}
                            onClick={() => onInquireService(service.title)}
                            className="mt-6 w-full !h-auto min-h-10 py-2.5 px-4 whitespace-normal text-left justify-between rounded-2xl border-white/20 bg-white/10 text-sm font-semibold text-white [--glass-tint:#0c2606]"
                          >
                            <span>Discuss {service.title}</span>
                            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </GlassButton>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}
      </div>
    </section>
  );
}
