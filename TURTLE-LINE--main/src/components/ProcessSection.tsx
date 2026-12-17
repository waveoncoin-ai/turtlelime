"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PROCESS_STEPS } from "@/data/agency";
import { useReveal } from "@/hooks/useReveal";

export function ProcessSection() {
  const { ref, visible } = useReveal();
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section
      id="process"
      ref={ref}
      className="relative overflow-hidden py-20 sm:py-28"
    >

      <div
        className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal-base ${
          visible ? "reveal-visible" : ""
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#e4f7c5]">
              <span>OUR PROCESS</span>
              <span className="h-[2px] w-7 bg-[#d2ff00]" aria-hidden="true" />
            </div>

            <h2 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
              <span className="text-white">From First Idea </span>
              <span className="text-[#d2ff00]">To Launch.</span>
            </h2>
          </div>

          <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#e6f5cf]">
            A transparent four-stage workflow designed to keep strategy, visual
            design, and web engineering tightly connected.
          </p>
        </div>

        {/* Interactive Stepper Progress Bar (GPU-composited scaleX) */}
        <div className="mt-10 hidden lg:block">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full w-full origin-left rounded-full bg-[#d2ff00] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `scaleX(${(activeStep + 1) / PROCESS_STEPS.length})`,
              }}
            />
          </div>
        </div>

        {/* 4 Process Stage Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step, idx) => {
            const isActive = idx === activeStep;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(idx)}
                onMouseEnter={() => setActiveStep(idx)}
                aria-pressed={isActive}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-[1.75rem] p-6 text-left glass-dark-card transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  isActive
                    ? "-translate-y-1.5 border-[#e0ff87]/55"
                    : "hover:-translate-y-1 hover:border-[#d2ff00]/45"
                }`}
              >
                {/* Smooth GPU opacity-crossfade active lime surface */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-[1.75rem] transition-opacity duration-300 ease-out ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    background:
                      "linear-gradient(145deg, rgba(139, 217, 29, 0.52) 0%, rgba(62, 134, 14, 0.74) 55%, rgba(28, 76, 10, 0.88) 100%)",
                  }}
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-[family-name:var(--font-space)] text-2xl font-extrabold transition-colors duration-300 ${
                        isActive ? "text-[#d2ff00]" : "text-white/75"
                      }`}
                    >
                      {step.number}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                        isActive
                          ? "bg-[#d2ff00] text-[#091d07]"
                          : "bg-white/10 text-white/80"
                      }`}
                    >
                      {step.subtitle}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-extrabold text-white">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#e3f4c9]">
                    {step.description}
                  </p>
                </div>

                <div className="relative z-10 mt-6 border-t border-white/15 pt-4">
                  <ul className="space-y-2">
                    {step.outputs.map((output) => (
                      <li
                        key={output}
                        className="flex items-center gap-2 text-xs font-medium text-white/90"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[#d2ff00]"
                          aria-hidden="true"
                        />
                        <span>{output}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#d2ff00]">
                    <span>Stage {step.number}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

