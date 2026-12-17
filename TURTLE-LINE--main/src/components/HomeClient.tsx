"use client";

import React, { useRef, useState } from "react";
import type { ServiceCategoryId } from "@/data/agency";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { ExpertiseSection } from "./ExpertiseSection";
import { WorksSection } from "./WorksSection";
import { AboutSection } from "./AboutSection";
import { ProcessSection } from "./ProcessSection";
import { ContactSection, type ContactSectionHandle } from "./ContactSection";
import { Footer } from "./Footer";
import { HeroBackdrop } from "./HeroBackdrop";
import { smoothScrollTo } from "./SmoothScrollProvider";

export function HomeClient() {
  const [expertiseCategory, setExpertiseCategory] =
    useState<ServiceCategoryId>("web-development");
  const contactRef = useRef<ContactSectionHandle | null>(null);

  const handleInquireTopic = (topic: string) => {
    contactRef.current?.prefillTopic(topic);
    smoothScrollTo("#contact");
    setTimeout(() => {
      document.getElementById("contact-name")?.focus({ preventScroll: true });
    }, 650);
  };

  return (
    <div className="relative min-h-screen">
      <HeroBackdrop />
      <Navbar />
      <main id="main-content" className="relative z-10">
        <HeroSection onSelectExpertise={setExpertiseCategory} />
        <ExpertiseSection
          activeCategory={expertiseCategory}
          onCategoryChange={setExpertiseCategory}
          onInquireService={handleInquireTopic}
        />
        <WorksSection onStartSimilarProject={handleInquireTopic} />
        <AboutSection />
        <ProcessSection />
        <ContactSection ref={contactRef} />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
}
