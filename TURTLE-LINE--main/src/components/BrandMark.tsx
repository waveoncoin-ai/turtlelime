import React from "react";
import Image from "next/image";

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

export function TurtleEmblem({
  className = "h-9 w-9 sm:h-10 sm:w-10",
}: {
  className?: string;
}) {
  return (
    <Image
      src="/media/turtlelime-mark.png"
      alt=""
      width={64}
      height={64}
      priority
      className={`object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function BrandLogo({ className = "", compact = false }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <TurtleEmblem className="h-8 w-8 sm:h-10 sm:w-10 lg:h-11 lg:w-11 shrink-0 transition-transform duration-300 group-hover:scale-105" />
      <span className="flex flex-col leading-none">
        <span className="text-base sm:text-lg lg:text-xl font-extrabold tracking-tight">
          <span className="text-white">Turtle</span>
          <span className="text-[#d2ff00]">lime</span>
          <sup className="ml-0.5 text-[9px] sm:text-[10px] font-bold text-[#d2ff00]">®</sup>
        </span>
        {!compact && (
          <span className="hidden sm:block mt-0.5 text-[8px] lg:text-[9px] font-medium tracking-[0.11em] text-[#c9e6a4]/90 whitespace-nowrap">
            — Where Turtle Meets Lime —
          </span>
        )}
      </span>
    </span>
  );
}
