import React from "react";

/** Fixed faded green-and-black Hero studio atmosphere shared seamlessly across all sections and pages. */
export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#061405]"
    >
      {/* Lush Green Studio Center Glow fading into Deep Black-Green Edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(139, 217, 36, 0.92) 0%, rgba(92, 166, 22, 0.88) 36%, rgba(36, 82, 10, 0.95) 68%, rgba(6, 20, 5, 1) 100%)",
        }}
      />

      {/* Soft Studio Horizon Glow */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44%]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(114, 194, 30, 0) 0%, rgba(88, 164, 20, 0.24) 42%, rgba(7, 22, 5, 0.72) 100%)",
        }}
      />

      {/* Faded Black-Green Atmospheric Scrims matching Hero */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#061405]/50 via-transparent to-[#061405]/78" />
      <div className="absolute inset-y-0 left-0 w-full md:w-1/2 bg-gradient-to-r from-[#061405]/45 via-[#091d07]/14 to-transparent" />

      {/* Subtle Floating Lime Bokeh Accents */}
      <span className="animate-pulse-glow absolute left-[16%] top-[22%] h-24 w-24 rounded-full bg-[#d2ff00]/16 blur-2xl" />
      <span className="animate-float-slow absolute right-[18%] top-[18%] h-28 w-28 rounded-full bg-[#b8f527]/16 blur-2xl" />
      <span className="animate-pulse-glow absolute left-[34%] top-[14%] h-10 w-10 rounded-full bg-[#e6ff8a]/22 blur-md" />
      <span className="animate-float-slow absolute right-[30%] bottom-[30%] h-16 w-16 rounded-full bg-[#d2ff00]/16 blur-xl" />
      <span className="animate-pulse-glow absolute left-[24%] bottom-[26%] h-12 w-12 rounded-full bg-[#c9ff4d]/18 blur-lg" />
    </div>
  );
}
