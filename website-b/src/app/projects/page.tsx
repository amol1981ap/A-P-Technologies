import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { ProjectsPortfolioClient } from "@/components/sections/ProjectsPortfolioClient";

export const metadata: Metadata = {
  title: "Projects & Case Studies",
  description:
    "Explore documented GFRP reinforcement and CFRP structural strengthening projects across residential, commercial, industrial, healthcare, and infrastructure sectors.",
};

export default function ProjectsPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HEADER */}
      <section className="relative pt-40 pb-20 lg:pt-52 lg:pb-28 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 bg-brand-steel z-0" />
        <div className="absolute inset-0 bg-grid opacity-30 z-10 pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-mono uppercase tracking-widest text-brand-green font-bold">
                Documented Portfolio & Case Studies
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              Built <br /> Environments
            </h1>
            <p className="text-xl lg:text-2xl text-brand-gray max-w-3xl font-medium leading-relaxed mb-8">
              Recorded applications across GFRP infrastructure installations and CFRP structural strengthening works, organized by sector.
            </p>
            <div className="p-4 border border-brand-border bg-brand-graphite/80 inline-flex items-start gap-3 max-w-3xl">
              <Info className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
              <p className="text-xs font-mono text-brand-gray leading-relaxed">
                Portfolio Disclosure: Listed projects include works documented with associated structural consultants, material manufacturers, and execution agencies. Specific AP Technologies scope vs partner involvement is available on request.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE FILTERABLE PORTFOLIO */}
      <ProjectsPortfolioClient />

      {/* CONVERSION CTA */}
      <section className="py-24 bg-brand-steel border-t border-brand-border text-center">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-6">
            Planning a Composite Reinforcement or Retrofit Project?
          </h2>
          <p className="text-brand-gray font-medium mb-10">
            Consult our technical team with structural drawings, loading requirements, or site photographs.
          </p>
          <Link
            href="/contact"
            className="group inline-flex items-center justify-center bg-brand-green px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
          >
            <span>Talk to an Engineer</span>
            <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </div>
  );
}
