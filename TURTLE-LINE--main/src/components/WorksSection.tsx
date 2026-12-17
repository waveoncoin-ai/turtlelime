"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Grid2X2,
  Layers3,
  X,
} from "lucide-react";
import { PROJECTS, type ProjectItem } from "@/data/agency";
import { GlassButton } from "@/components/liquid-glass";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useReveal } from "@/hooks/useReveal";

type FilterOption = "All" | "Branding" | "Web Development" | "Packaging";

const FILTER_OPTIONS: FilterOption[] = [
  "All",
  "Branding",
  "Web Development",
  "Packaging",
];

const WORKS_DESKTOP_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 224, scale: 0.87, zIndex: 26, opacity: 0.96 },
  { x: 406, scale: 0.76, zIndex: 21, opacity: 0.9 },
  { x: 556, scale: 0.66, zIndex: 16, opacity: 0.82 },
  { x: 680, scale: 0.57, zIndex: 11, opacity: 0.74 },
  { x: 782, scale: 0.5, zIndex: 4, opacity: 0.65 },
] as const;

const WORKS_TABLET_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 186, scale: 0.85, zIndex: 26, opacity: 0.95 },
  { x: 326, scale: 0.74, zIndex: 21, opacity: 0.88 },
  { x: 438, scale: 0.64, zIndex: 16, opacity: 0.78 },
  { x: 526, scale: 0.56, zIndex: 11, opacity: 0.66 },
  { x: 596, scale: 0.49, zIndex: 4, opacity: 0.52 },
] as const;

const WORKS_MOBILE_SLOTS = [
  { x: 0, scale: 1, zIndex: 32, opacity: 1 },
  { x: 140, scale: 0.84, zIndex: 26, opacity: 0.94 },
  { x: 212, scale: 0.72, zIndex: 21, opacity: 0.82 },
  { x: 266, scale: 0.62, zIndex: 16, opacity: 0.68 },
  { x: 304, scale: 0.54, zIndex: 11, opacity: 0.5 },
  { x: 332, scale: 0.48, zIndex: 4, opacity: 0.35 },
] as const;

interface WorksSectionProps {
  onStartSimilarProject: (projectTitle: string) => void;
}

export function WorksSection({ onStartSimilarProject }: WorksSectionProps) {
  const { ref, visible } = useReveal();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isTablet = useMediaQuery("(max-width: 1140px)");
  const [filter, setFilter] = useState<FilterOption>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAllGrid, setShowAllGrid] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const filteredProjects = useMemo(() => {
    if (filter === "All") return PROJECTS;
    if (filter === "Branding") {
      return PROJECTS.filter((p) => p.category.includes("Branding"));
    }
    if (filter === "Web Development") {
      return PROJECTS.filter(
        (p) =>
          p.filterGroup === "Web Development" || p.category.includes("Web")
      );
    }
    return PROJECTS.filter(
      (p) =>
        p.filterGroup === "Packaging" || p.scopeTags.includes("Packaging")
    );
  }, [filter]);

  const safeActiveIndex =
    activeIndex >= filteredProjects.length ? 0 : activeIndex;

  const handleFilterChange = (nextFilter: FilterOption) => {
    setFilter(nextFilter);
    setActiveIndex(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProject(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = selectedProject ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedProject]);

  const handlePrev = () => {
    setActiveIndex((prev) => {
      const cur = prev >= filteredProjects.length ? 0 : prev;
      return cur === 0 ? filteredProjects.length - 1 : cur - 1;
    });
  };

  const handleNext = () => {
    setActiveIndex((prev) => {
      const cur = prev >= filteredProjects.length ? 0 : prev;
      return cur === filteredProjects.length - 1 ? 0 : cur + 1;
    });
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
    ? WORKS_MOBILE_SLOTS
    : isTablet
    ? WORKS_TABLET_SLOTS
    : WORKS_DESKTOP_SLOTS;
  const lastSlot =
    slots[Math.min(filteredProjects.length - 1, slots.length - 1)] ?? slots[0];
  const baseCardWidth = isMobile ? 204 : 256;
  const stageWidth = isMobile
    ? Math.min(312, Math.round(lastSlot.x + baseCardWidth * lastSlot.scale))
    : Math.round(lastSlot.x + baseCardWidth * lastSlot.scale);

  return (
    <section
      id="works"
      ref={ref}
      className="relative overflow-hidden py-20 sm:py-28"
    >

      <div
        className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal-base ${
          visible ? "reveal-visible" : ""
        }`}
      >
        {/* Top Header + Studio Vignette */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#e4f7c5]">
              <span>OUR WORKS</span>
              <span className="h-[2px] w-7 bg-[#d2ff00]" aria-hidden="true" />
            </div>

            <h2 className="mt-5 text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight leading-[1.02]">
              <span className="block text-white">Ideas Turned</span>
              <span className="block text-white">
                Into <span className="text-[#d2ff00]">Real Brands.</span>
              </span>
            </h2>

            <p className="mt-4 max-w-md text-base sm:text-lg leading-relaxed text-[#eaf6d8]">
              A curated collection of our branding and web development projects,
              crafted with strategy, design and purpose.
            </p>

            <div
              role="group"
              aria-label="Filter projects by discipline"
              className="mt-6 flex flex-wrap gap-2"
            >
              {FILTER_OPTIONS.map((option) => {
                const isSelected = filter === option;
                return (
                  <GlassButton
                    key={option}
                    material={isSelected ? "tinted" : "clear"}
                    tint={0.18}
                    size="sm"
                    tempo="quick"
                    pull={false}
                    onClick={() => handleFilterChange(option)}
                    aria-pressed={isSelected}
                    className={`text-xs sm:text-sm font-bold ${
                      isSelected
                        ? "bg-[#d2ff00] text-[#091d07] shadow-md"
                        : "border-white/25 bg-[#0e2a08]/55 text-white [--glass-tint:#0c2606]"
                    }`}
                  >
                    {option}
                  </GlassButton>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[500px] animate-float-slow">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(210, 255, 0, 0.22) 0%, transparent 70%)",
                }}
              />
              <div className="relative overflow-hidden rounded-[2.25rem] border border-[#d2ff00]/35 bg-[#194b0a]/55 shadow-[0_28px_60px_rgba(6,20,4,0.55)]">
                <Image
                  src="/media/mascot/turtle-works-studio.webp"
                  alt="Turtlelime mascot reviewing creative brand works on laptop"
                  width={785}
                  height={398}
                  sizes="(max-width: 1024px) 100vw, 500px"
                  className="h-60 sm:h-72 w-full object-cover object-center"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#123309]/80 to-transparent" />
              </div>
            </div>
          </div>
        </div>

        {!showAllGrid ? (
          /* Fixed-DOM GPU ease-in-out Stepped Cascade Project Deck */
          <div
            className="mt-8 sm:mt-10"
            onKeyDown={handleDeckKeyDown}
            aria-roledescription="carousel"
            aria-label="Featured projects deck"
          >
            <div className="flex items-center justify-center gap-3 md:gap-5">
              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={handlePrev}
                aria-label="Highlight previous project"
                className="relative z-40 hidden md:inline-flex h-11 w-11 shrink-0 !px-0 border-white/55 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </GlassButton>

              <div className="relative z-10 flex min-w-0 flex-1 justify-center overflow-hidden py-8">
                <div
                  className="relative h-[296px] md:h-[340px] shrink-0 max-w-full"
                  style={{ width: `${stageWidth}px` }}
                >
                  {filteredProjects.map((project, idx) => {
                    const count = filteredProjects.length;
                    const offset = (idx - safeActiveIndex + count) % count;
                    const isFront = offset === 0;
                    const slot = slots[Math.min(offset, slots.length - 1)];

                    return (
                      <article
                        key={project.slug}
                        onClick={() => {
                          if (isFront) {
                            setSelectedProject(project);
                          } else {
                            setActiveIndex(idx);
                          }
                        }}
                        style={{
                          transform: `translate3d(${slot.x}px, 0, 0) scale(${slot.scale})`,
                          zIndex: slot.zIndex,
                          opacity: slot.opacity,
                          transformOrigin: "left center",
                          transition:
                            "transform 540ms cubic-bezier(0.42, 0, 0.58, 1), opacity 460ms ease-in-out",
                        }}
                        className={`group absolute left-0 top-0 flex h-[284px] w-[204px] md:h-[328px] md:w-[256px] flex-col justify-between overflow-hidden rounded-[1.85rem] border p-3.5 text-left cursor-pointer will-change-transform ${
                          isFront
                            ? "border-[#e5ff8a] shadow-[0_28px_56px_-10px_rgba(210,255,0,0.42)]"
                            : "border-[#d2ff00]/40 bg-gradient-to-b from-[#2f6e12]/92 via-[#1f500a]/95 to-[#123309]/98 shadow-[0_20px_40px_rgba(4,15,3,0.65)] hover:border-[#d2ff00]/75"
                        }`}
                      >
                        {/* Smooth crossfading luminous light-lime card surface */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 rounded-[1.85rem] transition-opacity duration-500 ease-in-out ${
                            isFront ? "opacity-100" : "opacity-0"
                          }`}
                          style={{
                            background:
                              "linear-gradient(180deg, #ecf7d6 0%, #dceec0 55%, #cbe4a4 100%)",
                          }}
                        />

                        {/* Artwork + Number */}
                        <div className="relative z-10 aspect-[4/3] w-full overflow-hidden rounded-[1.25rem] bg-[#091d07]">
                          <Image
                            src={project.image}
                            alt={`${project.title} — ${project.category} showcase`}
                            width={640}
                            height={480}
                            sizes="300px"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="absolute left-2.5 top-2.5 rounded-lg bg-[#091d07]/75 px-2 py-0.5 font-[family-name:var(--font-space)] text-sm font-extrabold text-white backdrop-blur-sm">
                            {project.number}
                          </span>
                        </div>

                        {/* Metadata & Action */}
                        <div className="relative z-10 mt-3 px-1 pb-1">
                          <span className="inline-block rounded-full bg-[#d2ff00] px-2.5 py-0.5 text-[11px] font-extrabold text-[#091d07]">
                            {project.category}
                          </span>

                          <div className="mt-2 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <h3
                                className={`truncate font-extrabold transition-colors duration-400 ease-in-out ${
                                  isFront
                                    ? "text-lg md:text-xl text-[#091d07]"
                                    : "text-base md:text-lg text-white"
                                }`}
                              >
                                {project.title}
                              </h3>
                              <p
                                className={`mt-1 line-clamp-2 text-[11px] leading-snug transition-colors duration-400 ease-in-out ${
                                  isFront
                                    ? "font-medium text-[#1b460a]"
                                    : "text-[#d5e8bb]"
                                }`}
                              >
                                {project.scopeTags.join(" • ")}
                              </p>
                            </div>

                            <span
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-400 ease-in-out group-hover:translate-x-0.5 ${
                                isFront
                                  ? "border-[#091d07] bg-transparent text-[#091d07]"
                                  : "border-white/60 bg-black/20 text-white"
                              }`}
                            >
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </article>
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
                aria-label="Highlight next project"
                className="relative z-40 hidden md:inline-flex h-11 w-11 shrink-0 !px-0 border-white/55 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </GlassButton>
            </div>

            {/* Bottom Controls + View All Projects Grid Toggle */}
            <div className="mt-2 flex flex-col items-center gap-4">
              <div className="flex items-center justify-center gap-4">
                <GlassButton
                  material="clear"
                  tint={0.18}
                  size="md"
                  tempo="quick"
                  pull={false}
                  onClick={handlePrev}
                  aria-label="Highlight previous project"
                  className="relative z-40 inline-flex md:hidden w-10 !px-0 border-white/45 bg-[#0d2708]/55 text-white [--glass-tint:#0c2606]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </GlassButton>

                <div className="flex items-center gap-2">
                  {filteredProjects.map((project, idx) => (
                    <button
                      key={project.slug}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Highlight ${project.title}`}
                      className={`h-2.5 rounded-full transition-[width,background-color] duration-300 ease-in-out cursor-pointer ${
                        idx === safeActiveIndex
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
                  aria-label="Highlight next project"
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
                <span>View All Projects</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlassButton>
            </div>
          </div>
        ) : (
          /* Full Portfolio Grid View */
          <div className="mt-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm font-medium text-[#d8ebb9]">
                Showing {filteredProjects.length}{" "}
                {filteredProjects.length === 1 ? "project" : "projects"}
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

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project, idx) => {
                const isHighlighted = idx === safeActiveIndex;
                return (
                  <article
                    key={project.slug}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`group relative flex flex-col overflow-hidden rounded-[1.75rem] border transition-[transform,border-color,box-shadow] duration-300 ease-in-out ${
                      isHighlighted
                        ? "border-[#d2ff00] bg-gradient-to-b from-[#2f7510]/85 to-[#123309]/95 shadow-[0_24px_48px_-12px_rgba(210,255,0,0.22)] -translate-y-1"
                        : "border-white/20 glass-dark-card hover:-translate-y-1 hover:border-[#d2ff00]/65"
                    }`}
                  >
                    <div className="relative p-3 pb-0">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.25rem] border border-white/15 bg-[#091d07]">
                        <Image
                          src={project.image}
                          alt={`${project.title} — ${project.category} showcase`}
                          width={640}
                          height={480}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-3 top-3 rounded-xl bg-[#091d07]/75 px-2.5 py-1 font-[family-name:var(--font-space)] text-sm font-bold text-white backdrop-blur-md border border-white/20">
                          {project.number}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <span className="inline-block rounded-full bg-[#d2ff00] px-3 py-1 text-xs font-extrabold text-[#091d07]">
                          {project.category}
                        </span>
                        <h3 className="mt-3 text-xl sm:text-2xl font-extrabold text-white">
                          {project.title}
                        </h3>
                        <p className="mt-1.5 text-xs font-medium tracking-wide text-[#d5e8bb]">
                          {project.scopeTags.join(" • ")}
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-white/85">
                          {project.summary}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                        <GlassButton
                          material="clear"
                          tint={0.18}
                          size="sm"
                          tempo="quick"
                          pull={false}
                          onClick={() => setSelectedProject(project)}
                          className="border-white/20 bg-white/10 text-sm font-bold text-[#d2ff00] [--glass-tint:#0c2606]"
                        >
                          <span>Project Overview</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </GlassButton>

                        <GlassButton
                          asChild
                          material="clear"
                          tint={0.18}
                          size="sm"
                          tempo="quick"
                          className="h-9 w-9 !px-0 border-white/30 bg-white/10 text-white [--glass-tint:#0c2606]"
                        >
                          <Link
                            href={`/works/${project.slug}`}
                            aria-label={`Open full case study page for ${project.title}`}
                          >
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </GlassButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Case Study Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setSelectedProject(null)}
        >
          <div
            data-lenis-prevent
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-[#d2ff00]/35 bg-[#0d2609] p-5 pt-14 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute right-4 top-4 sm:right-5 sm:top-5 z-10">
              <GlassButton
                material="clear"
                tint={0.18}
                size="md"
                tempo="quick"
                pull={false}
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="w-10 !px-0 border-white/25 bg-white/10 text-white [--glass-tint:#0c2606]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </GlassButton>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
              <div className="md:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#091d07]">
                  <Image
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    width={640}
                    height={480}
                    sizes="(max-width: 768px) 100vw, 400px"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>

              <div className="md:col-span-6 pr-4">
                <div className="flex items-center gap-2">
                  <span className="font-[family-name:var(--font-space)] text-sm font-bold text-[#d2ff00]">
                    {selectedProject.number}
                  </span>
                  <span className="rounded-full bg-[#d2ff00] px-3 py-0.5 text-xs font-extrabold text-[#091d07]">
                    {selectedProject.category}
                  </span>
                </div>

                <h3
                  id="project-modal-title"
                  className="mt-3 text-2xl sm:text-3xl font-extrabold text-white"
                >
                  {selectedProject.title}
                </h3>

                {selectedProject.tagline && (
                  <p className="mt-1 text-sm font-semibold italic text-[#d2ff00]">
                    &ldquo;{selectedProject.tagline}&rdquo;
                  </p>
                )}

                <p className="mt-3 text-sm leading-relaxed text-[#e1f1c8]">
                  {selectedProject.summary}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedProject.scopeTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-white/90"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-white/15 pt-5">
              <h4 className="text-xs font-bold uppercase tracking-widest text-[#d2ff00]">
                Project Scope &amp; Visual Highlights
              </h4>
              <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {selectedProject.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 rounded-2xl bg-white/5 p-3 text-xs leading-relaxed text-white/90 border border-white/10"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#d2ff00]"
                      aria-hidden="true"
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3">
                <GlassButton
                  asChild
                  material="clear"
                  tint={0.18}
                  size="md"
                  tempo="quick"
                  pull={false}
                  className="w-full sm:w-auto border-white/35 bg-white/10 text-sm font-semibold text-white [--glass-tint:#0c2606]"
                >
                  <Link href={`/works/${selectedProject.slug}`}>
                    <span>Dedicated Project Page</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </GlassButton>

                <GlassButton
                  material="tinted"
                  size="md"
                  tempo="quick"
                  pull={false}
                  onClick={() => {
                    const title = selectedProject.title;
                    setSelectedProject(null);
                    onStartSimilarProject(title);
                  }}
                  className="w-full sm:w-auto bg-[#d2ff00] px-6 text-sm font-bold text-[#091d07]"
                >
                  <span>Start a Similar Project</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                </GlassButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
