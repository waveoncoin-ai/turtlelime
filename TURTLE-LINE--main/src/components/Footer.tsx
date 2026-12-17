import React from "react";
import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { BRAND } from "@/data/agency";
import { GlassLinkButton } from "./GlassLinkButton";
import { BrandLogo } from "./BrandMark";

export function Footer({ isSubpage = false }: { isSubpage?: boolean }) {
  const resolveHref = (hash: string) => (isSubpage ? `/${hash}` : hash);

  return (
    <footer className="text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <Link href={isSubpage ? "/" : "#hero"} aria-label="Turtlelime Home">
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#cfe3b2]">
              {BRAND.heroIntro}
            </p>
            <GlassLinkButton
              href={resolveHref("#contact")}
              size="sm"
              tempo="quick"
              pull={false}
              className="mt-5 border-white/25 bg-white/10 px-5 text-xs font-bold text-white"
            >
              <span>Start a Conversation</span>
              <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            </GlassLinkButton>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d2ff00]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#dcecc2]">
              <li>
                <Link href={resolveHref("#hero")} className="hover:text-[#d2ff00]">
                  Home
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#expertise")} className="hover:text-[#d2ff00]">
                  Expertise
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#works")} className="hover:text-[#d2ff00]">
                  Works
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#about")} className="hover:text-[#d2ff00]">
                  About
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#process")} className="hover:text-[#d2ff00]">
                  Process
                </Link>
              </li>
            </ul>
          </div>

          {/* Disciplines & Contact */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d2ff00]">
              Disciplines &amp; Contact
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#dcecc2]">
              <li>
                <Link href={resolveHref("#expertise")} className="hover:text-[#d2ff00]">
                  Web Development &amp; UI/UX Design
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#expertise")} className="hover:text-[#d2ff00]">
                  Brand Identity &amp; Packaging
                </Link>
              </li>
              <li>
                <Link href={resolveHref("#works")} className="hover:text-[#d2ff00]">
                  Selected Brand Case Studies
                </Link>
              </li>
            </ul>

            <div className="mt-5 border-t border-white/10 pt-4">
              {BRAND.contactEmail ? (
                <a
                  href={`mailto:${BRAND.contactEmail}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#d2ff00] hover:underline"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{BRAND.contactEmail}</span>
                </a>
              ) : (
                <Link
                  href={resolveHref("#contact")}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#d2ff00] hover:underline"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Send an Inquiry via Let&apos;s Talk</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#b5cc96] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Turtlelime. All rights reserved.</p>
          <p>First an idea. Crafted with strategy, design, and purpose.</p>
        </div>
      </div>
    </footer>
  );
}
