"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Compass, Handshake, Layers, Sparkles } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import { useReveal } from "@/hooks/useReveal";

const PILLARS = [
  {
    icon: Sparkles,
    title: "First an Idea",
    body: "Every brand and digital product starts with a clear, memorable concept before visual execution begins.",
  },
  {
    icon: Handshake,
    title: "Collaborative Craft",
    body: "We collaborate closely with artists, interaction designers, and founders to build authentic work.",
  },
  {
    icon: Layers,
    title: "Brand to Code",
    body: "From naming and packaging to custom web applications, strategy and engineering move as one.",
  },
  {
    icon: Compass,
    title: "Purposeful Interaction",
    body: "Motion, typography, and layout serve clarity and brand personality — never visual clutter.",
  },
];

export function AboutSection() {
  const { ref, visible } = useReveal();

  return (
    <section
      id="about"
      ref={ref}
      className="relative overflow-hidden py-20 sm:py-28"
    >

      <div
        className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal-base ${
          visible ? "reveal-visible" : ""
        }`}
      >
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Visual Mascot Collage */}
          <div className="lg:col-span-6 relative sm:pb-8">
            <div className="relative mx-auto max-w-lg">
              {/* Primary Mascot Card */}
              <div className="relative overflow-hidden rounded-[2.25rem] border border-[#d2ff00]/35 bg-[#164209] shadow-2xl">
                <Image
                  src="/media/turtle-music.jpg"
                  alt="Turtlelime mascot enjoying creative flow with headphones"
                  width={1280}
                  height={720}
                  sizes="(max-width: 1024px) 100vw, 512px"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex items-center justify-between bg-[#091d07]/85 px-5 py-3.5 backdrop-blur-md border-t border-white/10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#d2ff00]">
                      Studio Philosophy
                    </p>
                    <p className="text-sm font-semibold text-white">
                      Interactive Design &amp; Brand Building
                    </p>
                  </div>
                  <span className="rounded-full border border-[#d2ff00]/40 bg-[#d2ff00]/10 px-3 py-1 text-xs font-bold text-[#d2ff00]">
                    Turtlelime
                  </span>
                </div>
              </div>

              {/* Overlapping Secondary Mascot Badge */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-8 sm:-right-6 w-full sm:w-56 overflow-hidden rounded-3xl border border-[#d2ff00]/45 bg-[#0d2708] shadow-2xl animate-float-slow">
                <Image
                  src="/media/turtle-chill.jpg"
                  alt="Turtlelime mascot smiling in green studio"
                  width={1280}
                  height={720}
                  sizes="(max-width: 640px) 100vw, 224px"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="px-3.5 py-2.5 text-center bg-[#091d07]/90">
                  <p className="text-xs font-bold text-[#d2ff00]">
                    Strategy • Design • Code
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Narrative & Studio Pillars */}
          <div className="lg:col-span-6 lg:pl-6">
            <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#e4f7c5]">
              <span>ABOUT US</span>
              <span className="h-[2px] w-7 bg-[#d2ff00]" aria-hidden="true" />
            </div>

            <h2 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              <span className="text-white">Crafted With </span>
              <span className="text-[#d2ff00]">Strategy, Design &amp; Purpose.</span>
            </h2>

            <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#e6f5cf]">
              Turtlelime is a creative studio specialized in interactive
              design, brand identity, and modern web development. We partner
              with emerging and established businesses — alongside artists and
              interaction designers — to turn raw ideas into cohesive brands and
              fast digital products.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl glass-dark-card p-4 transition hover:border-[#d2ff00]/45"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#d2ff00]/15 text-[#d2ff00]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="text-base font-bold text-white">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#d4e8b7]">
                      {pillar.body}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <GlassButton
                asChild
                material="tinted"
                size="lg"
                tempo="quick"
                pull={false}
                className="w-full sm:w-auto bg-[#d2ff00] font-bold text-[#091d07]"
              >
                <Link href="#process">
                  <span>See Our Process</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                </Link>
              </GlassButton>
              <GlassButton
                asChild
                material="clear"
                tint={0.18}
                size="lg"
                tempo="quick"
                pull={false}
                className="w-full sm:w-auto border-white/35 bg-white/10 font-semibold text-white [--glass-tint:#0c2606]"
              >
                <Link href="#works">
                  <span>Explore Selected Works</span>
                </Link>
              </GlassButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
