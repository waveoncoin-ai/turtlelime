"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass";
import { BrandLogo } from "./BrandMark";

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "hero", label: "Home", href: "#hero" },
  { id: "expertise", label: "Expertise", href: "#expertise" },
  { id: "works", label: "Works", href: "#works" },
  { id: "about", label: "About", href: "#about" },
  { id: "process", label: "Process", href: "#process" },
];

export function Navbar({ isSubpage = false }: { isSubpage?: boolean }) {
  const [activeId, setActiveId] = useState<string>("hero");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (isSubpage) return;
    const sectionIds = [...NAV_ITEMS.map((i) => i.id), "contact"];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0.1, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isSubpage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const resolveHref = (hashHref: string) =>
    isSubpage ? `/${hashHref}` : hashHref;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-gradient-to-b from-[#091d07]/70 via-[#091d07]/25 to-transparent py-3"
          : "bg-transparent py-4 sm:py-5"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-10 xl:gap-14">
          <Link
            href={isSubpage ? "/" : "#hero"}
            className="group min-w-0 shrink-0 rounded-xl focus-visible:outline-none"
            aria-label="Turtlelime Home"
          >
            <BrandLogo />
          </Link>

          {/* Desktop Liquid Glass Navigation — positioned beside logo like reference */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center">
            <GlassButtonGroup
              aria-label="Primary navigation"
              material="clear"
              tint={0.08}
              size="lg"
              tempo="quick"
              className="border-white/25 bg-white/10 text-white shadow-[0_14px_34px_rgba(4,16,3,0.35)]"
            >
              {NAV_ITEMS.map((item, idx) => {
                const isActive = !isSubpage && activeId === item.id;
                return (
                  <React.Fragment key={item.id}>
                    <GlassButtonGroupItem
                      asChild
                      className={`px-4 xl:px-5 text-sm font-semibold transition-colors duration-200 ${
                        isActive
                          ? "bg-white/18 text-[#d2ff00] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_2px_10px_rgba(0,0,0,0.2)]"
                          : "text-white/90 hover:text-white"
                      }`}
                    >
                      <Link
                        href={resolveHref(item.href)}
                        onClick={() => setActiveId(item.id)}
                        aria-current={isActive ? "page" : undefined}
                      >
                        {item.label}
                      </Link>
                    </GlassButtonGroupItem>
                    {idx === 0 && (
                      <GlassButtonGroupSeparator className="bg-white/30" />
                    )}
                  </React.Fragment>
                );
              })}
            </GlassButtonGroup>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <GlassButton
            asChild
            size="md"
            tempo="quick"
            pull={false}
            className="!h-9 sm:!h-10 border-white/25 bg-white/10 px-3.5 sm:px-5 text-xs sm:text-sm font-bold text-white"
          >
            <Link href={resolveHref("#contact")}>
              <span>Let&apos;s Talk</span>
              <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" aria-hidden="true" />
            </Link>
          </GlassButton>

          <GlassButton
            size="md"
            tempo="quick"
            pull={false}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="!h-9 w-9 sm:!h-10 sm:w-10 !px-0 border-white/25 bg-white/10 text-white lg:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </GlassButton>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          data-lenis-prevent
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-x-0 top-[68px] z-40 mx-4 rounded-3xl border border-[#d2ff00]/25 bg-[#0b2208]/95 p-5 backdrop-blur-2xl shadow-2xl lg:hidden"
        >
          <nav className="flex flex-col gap-2" aria-label="Mobile links">
            {NAV_ITEMS.map((item) => {
              const isActive = !isSubpage && activeId === item.id;
              return (
                <Link
                  key={item.id}
                  href={resolveHref(item.href)}
                  onClick={() => {
                    setActiveId(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-base font-semibold transition ${
                    isActive
                      ? "bg-[#d2ff00] text-[#091d07]"
                      : "bg-white/5 text-white hover:bg-white/10"
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-4 w-4 opacity-75" aria-hidden="true" />
                </Link>
              );
            })}
            <GlassButton
              asChild
              size="lg"
              tempo="quick"
              pull={false}
              className="mt-2 w-full rounded-2xl border-white/25 bg-white/10 !h-auto min-h-12 py-3 px-4 whitespace-normal text-center text-sm sm:text-base font-bold text-white"
            >
              <Link
                href={resolveHref("#contact")}
                onClick={() => setMobileOpen(false)}
              >
                <span>Start a Project — Let&apos;s Talk</span>
                <ArrowUpRight className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              </Link>
            </GlassButton>
          </nav>
        </div>
      )}
    </header>
  );
}
