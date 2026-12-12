import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCheck, ShieldCheck } from "lucide-react";
import { strengtheningConfig } from "@/config/strengthening";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export const metadata: Metadata = {
  title: "Main Division II — Strengthening (CFRP Rebars & Repair Services)",
  description: strengtheningConfig.divisionDescription,
};

export default function StrengtheningDivisionPage() {
  const { cfrpRebars, buildingServices } = strengtheningConfig;

  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* DIVISION HERO */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/cfrp-bridge-girder.jpg"
            alt="AP Technologies Carbon Fibre Strengthening and Structural Rehabilitation Division"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-90 dark:brightness-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/75 to-[#F8F9FA]/35 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/75 to-[#08090B]/35" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-8">
              <div className="h-px w-8 bg-brand-amber" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-amber">
                {"Main Division II // Structural Strengthening & Rehabilitation"}
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              Strengthening Division
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-amber font-semibold tracking-tight mb-6">
              {strengtheningConfig.divisionSubtitle}
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-2xl font-medium leading-relaxed mb-10">
              {strengtheningConfig.divisionDescription}
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/strengthening/cfrp-rebars"
                className="group inline-flex items-center justify-center bg-brand-amber px-8 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-all shadow-lg"
              >
                <span>Explore CFRP Rebars</span>
                <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/strengthening/services"
                className="group inline-flex items-center justify-center border border-brand-amber/60 bg-brand-graphite/85 px-8 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-amber transition-all"
              >
                <span>Repairing &amp; Strengthening Services</span>
                <ArrowRight className="ml-3 h-4 w-4 text-brand-amber transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TWO CLEAR OFFERINGS: CFRP REBARS vs BUILDING REPAIRING & STRENGTHENING SERVICES */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealAnimation>
            <div className="max-w-3xl mb-16">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber mb-3">
                Select Offering
              </div>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                Products &amp; Turnkey Engineering Services
              </h2>
            </div>
          </RevealAnimation>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* OFFERING A — CFRP REBARS */}
            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              borderColor="rgba(245, 158, 11, 0.35)"
              className="border border-brand-border bg-brand-graphite flex flex-col justify-between overflow-hidden group"
            >
              <div>
                <div className="relative aspect-[16/10] border-b border-brand-border overflow-hidden">
                  <Image
                    src={cfrpRebars.image}
                    alt={cfrpRebars.imageCaption}
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 bg-brand-graphite/90 border border-brand-amber/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber">
                    Category A • Composite Bar Product
                  </div>
                </div>

                <div className="p-8 lg:p-10">
                  <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {cfrpRebars.title}
                  </h3>
                  <p className="text-brand-gray font-medium leading-relaxed mb-6">
                    {cfrpRebars.summary}
                  </p>

                  <ul className="space-y-3 border-t border-brand-border-subtle pt-6">
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>Carbon-fibre reinforcing bars kept strictly distinct from Glass FRP (GFRP) rebars</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>Suitable for specialized concrete reinforcement &amp; Near-Surface Mounted (NSM) strengthening</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>Separate from CFRP sheets, wrapping fabrics, and surface plates</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="px-8 lg:px-10 pb-8 lg:pb-10 pt-2">
                <Link
                  href="/strengthening/cfrp-rebars"
                  className="inline-flex w-full items-center justify-center bg-brand-amber px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
                >
                  <span>Explore CFRP Rebars</span>
                  <ArrowRight className="ml-3 h-4 w-4" />
                </Link>
              </div>
            </SpotlightCard>

            {/* OFFERING B — BUILDING REPAIRING & STRENGTHENING SERVICES */}
            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              borderColor="rgba(245, 158, 11, 0.35)"
              className="border border-brand-border bg-brand-graphite flex flex-col justify-between overflow-hidden group"
            >
              <div>
                <div className="relative aspect-[16/10] border-b border-brand-border overflow-hidden">
                  <Image
                    src="/images/ap/cfrp-sheet-column.jpg"
                    alt="CFRP structural column wrapping and turnkey building strengthening services"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 bg-brand-graphite/90 border border-brand-amber/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber">
                    Category B • Turnkey Engineering Service
                  </div>
                </div>

                <div className="p-8 lg:p-10">
                  <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {buildingServices.title}
                  </h3>
                  <p className="text-brand-gray font-medium leading-relaxed mb-6">
                    {buildingServices.description}
                  </p>

                  <ul className="space-y-3 border-t border-brand-border-subtle pt-6">
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>NDT Testing, Structural Audits &amp; Retrofit Design Consultancy</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>Substrate Repair (PMM, epoxy injection, rust passivation) &amp; CFRP Wrapping / Laminates</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                      <span>Complete turnkey delivery with RC/steel jacketing &amp; statutory approval support</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="px-8 lg:px-10 pb-8 lg:pb-10 pt-2">
                <Link
                  href="/strengthening/services"
                  className="inline-flex w-full items-center justify-center border border-brand-amber bg-brand-amber/10 px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:bg-brand-amber hover:text-brand-graphite transition-colors"
                >
                  <span>Explore Repair &amp; Strengthening Services</span>
                  <ArrowRight className="ml-3 h-4 w-4" />
                </Link>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* 5-STAGE SERVICE WORKFLOW PREVIEW */}
      <section className="py-24 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between flex-wrap gap-4 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <ClipboardCheck className="h-5 w-5 text-brand-amber" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                  End-to-End Service Architecture
                </span>
              </div>
              <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                5-Stage Rehabilitation Workflow
              </h2>
            </div>
            <Link
              href="/strengthening/services"
              className="text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:underline"
            >
              Inspect Full 5-Stage Breakdown →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {buildingServices.stages.map((stage) => (
              <Link
                key={stage.id}
                href={`/strengthening/services#${stage.id}`}
                className="border border-brand-border bg-brand-steel p-6 hover:border-brand-amber transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-2">
                    Stage {stage.stageNumber}
                  </div>
                  <h3 className="text-base font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {stage.shortTitle}
                  </h3>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed line-clamp-4">
                    {stage.summary}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-brand-border-subtle font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber">
                  View Stage →
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 border border-brand-border bg-brand-steel p-8 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <ShieldCheck className="h-6 w-6 text-brand-amber shrink-0 mt-1" />
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                  Need a Structural Condition Audit?
                </div>
                <p className="text-sm font-medium text-brand-offwhite">
                  Connect directly with our Kolkata/Kolhapur strengthening engineering desk to arrange site inspection, structural consultancy, or CFRP rebar supply.
                </p>
              </div>
            </div>
            <Link
              href="/contact?product=ndt-audit-services"
              className="inline-flex items-center bg-brand-amber px-8 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
            >
              <span>Schedule Audit Consultation</span>
              <ArrowRight className="ml-3 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
