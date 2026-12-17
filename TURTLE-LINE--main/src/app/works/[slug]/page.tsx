import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { PROJECTS } from "@/data/agency";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { GlassLinkButton } from "@/components/GlassLinkButton";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) {
    return { title: "Project Not Found" };
  }

  return {
    title: `${project.title} — ${project.category}`,
    description: project.summary,
    openGraph: {
      title: `${project.title} | Turtlelime®`,
      description: project.summary,
      images: [{ url: project.image, alt: project.title }],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const idx = PROJECTS.findIndex((p) => p.slug === slug);
  if (idx === -1) notFound();

  const project = PROJECTS[idx];
  const prevProject = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const nextProject = PROJECTS[(idx + 1) % PROJECTS.length];

  return (
    <div className="relative min-h-screen">
      <HeroBackdrop />
      <Navbar isSubpage />
      <main id="main-content" className="relative z-10 min-h-screen pt-28 pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <GlassLinkButton
            href="/#works"
            material="clear"
            tint={0.18}
            size="md"
            tempo="quick"
            className="border-white/25 bg-[#0d2609]/65 text-xs sm:text-sm font-semibold text-white [--glass-tint:#0c2606]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to All Works</span>
          </GlassLinkButton>

          <div className="mt-8 rounded-[2.25rem] glass-dark-card p-6 sm:p-10 border border-[#d2ff00]/30">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-6">
                <div className="flex items-center gap-3">
                  <span className="font-[family-name:var(--font-space)] text-lg font-bold text-[#d2ff00]">
                    {project.number}
                  </span>
                  <span className="rounded-full bg-[#d2ff00] px-3.5 py-1 text-xs font-extrabold text-[#091d07]">
                    {project.category}
                  </span>
                </div>

                <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                  {project.title}
                </h1>

                {project.tagline && (
                  <p className="mt-2 text-base font-semibold italic text-[#d2ff00]">
                    &ldquo;{project.tagline}&rdquo;
                  </p>
                )}

                <p className="mt-4 text-base leading-relaxed text-[#e4f5ca]">
                  {project.summary}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {project.scopeTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/20 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-3xl border border-white/20 bg-[#091d07] shadow-2xl">
                  <Image
                    src={project.image}
                    alt={`${project.title} brand and digital visual`}
                    width={640}
                    height={480}
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="mt-10 border-t border-white/15 pt-8">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#d2ff00]">
                Verified Deliverables &amp; Craft Highlights
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {project.highlights.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 rounded-2xl bg-white/5 p-4 border border-white/10 text-sm text-white/90"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#d2ff00]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-4">
                <GlassLinkButton
                  href="/#contact"
                  material="tinted"
                  size="lg"
                  tempo="quick"
                  pull={false}
                  className="w-full sm:w-auto bg-[#d2ff00] text-sm font-bold text-[#091d07]"
                >
                  <span>Start a Similar Project</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                </GlassLinkButton>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <GlassLinkButton
                    href={`/works/${prevProject.slug}`}
                    material="clear"
                    tint={0.18}
                    size="sm"
                    tempo="quick"
                    pull={false}
                    className="flex-1 sm:flex-initial border-white/25 bg-white/10 text-xs font-semibold text-white [--glass-tint:#0c2606]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{prevProject.title}</span>
                  </GlassLinkButton>
                  <GlassLinkButton
                    href={`/works/${nextProject.slug}`}
                    material="clear"
                    tint={0.18}
                    size="sm"
                    tempo="quick"
                    pull={false}
                    className="flex-1 sm:flex-initial border-white/25 bg-white/10 text-xs font-semibold text-white [--glass-tint:#0c2606]"
                  >
                    <span className="truncate">{nextProject.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </GlassLinkButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <div className="relative z-10">
        <Footer isSubpage />
      </div>
    </div>
  );
}
