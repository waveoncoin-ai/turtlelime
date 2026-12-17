"use client";

import React from "react";
import Link, { type LinkProps } from "next/link";
import { GlassButton, type GlassButtonProps } from "@/components/liquid-glass";

interface GlassLinkButtonProps
  extends Omit<GlassButtonProps, "asChild" | "children"> {
  href: LinkProps["href"];
  children: React.ReactNode;
  ariaLabel?: string;
}

/** Client-side bridge so Server Components can safely render GlassButton with Next.js Link. */
export function GlassLinkButton({
  href,
  children,
  ariaLabel,
  ...glassProps
}: GlassLinkButtonProps) {
  return (
    <GlassButton asChild {...glassProps}>
      <Link href={href} aria-label={ariaLabel}>
        {children}
      </Link>
    </GlassButton>
  );
}
