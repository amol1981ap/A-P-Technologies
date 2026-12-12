import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers, ShieldAlert } from "lucide-react";
import { cfrpConfig } from "@/config/cfrp";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export function CfrpShowcaseSection() {
  return (
    <section
      id="cfrp-division"
      className="py-32 bg-brand-steel border-b border-brand-border relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Division Header */}
        <RevealAnimation>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16">
            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-px w-8 bg-brand-amber" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-amber">
                  {cfrpConfig.eyebrow}
                </span>
              </div>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.94] mb-6">
                Strengthening Structures <br />
                <span className="text-brand-amber">Without Rebuilding Them.</span>
              </h2>
              <p className="text-xl text-brand-gray font-medium leading-relaxed max-w-3xl">
                {cfrpConfig.description}
              </p>
            </div>

            <Link
              href="/strengthening"
              className="shrink-0 group inline-flex items-center justify-center border border-brand-amber text-brand-amber px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest hover:bg-brand-amber hover:text-brand-graphite transition-all"
            >
              <span>Explore Strengthening Division</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </RevealAnimation>

        {/* Subcategory A: CFRP Reinforcement Products (Distinct from Wrapping Systems) */}
        <div className="mb-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-4 mb-10">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-brand-offwhite">
              <Layers className="h-4 w-4 text-brand-amber" />
              <span>Subcategory A // CFRP Reinforcement Products (Rebars, Sheets, Laminates & Plates)</span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-brand-gray">
              6 Product Configurations
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cfrpConfig.reinforcementProducts.map((prod) => (
              <SpotlightCard
                key={prod.id}
                spotlightColor="rgba(245, 158, 11, 0.08)"
                borderColor="rgba(245, 158, 11, 0.35)"
                className="border border-brand-border bg-brand-graphite flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] w-full bg-brand-steel border-b border-brand-border-subtle overflow-hidden">
                  <Image
                    src={prod.image}
                    alt={prod.name}
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute top-3 right-3 px-2.5 py-1 bg-brand-graphite/90 border border-brand-border font-mono text-[9px] font-bold uppercase tracking-widest text-brand-amber">
                    {prod.category}
                  </span>
                </div>

                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                      {prod.name}
                    </h3>
                    <p className="text-sm text-brand-gray font-medium leading-relaxed mb-4">
                      {prod.summary}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-brand-border-subtle text-xs font-mono text-brand-offwhite/85">
                    <span className="text-brand-amber font-bold uppercase">Application: </span>
                    {prod.useContext}
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>

        {/* Subcategory B: 5-Step External Strengthening Wrapping Process */}
        <div className="border border-brand-border bg-brand-graphite p-8 sm:p-10 lg:p-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 border-b border-brand-border pb-6">
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber mb-2">
                Subcategory B // External Strengthening Methodology
              </div>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                5-Stage Carbon Fibre Wrapping Process
              </h3>
            </div>
            <Link
              href="/strengthening/services"
              className="shrink-0 group inline-flex items-center bg-brand-amber px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
            >
              <span>Explore Turnkey Services</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {cfrpConfig.processSteps.map((step) => (
              <div
                key={step.step}
                className="group border border-brand-border bg-brand-steel flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[4/3] w-full bg-brand-graphite overflow-hidden border-b border-brand-border-subtle">
                  <Image
                    src={step.image}
                    alt={step.title}
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-brand-graphite/95 border border-brand-amber/50 px-2.5 py-1 font-mono text-xs font-bold text-brand-amber">
                    0{step.step}
                  </div>
                </div>
                <div className="p-5 flex-1">
                  <h4 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                    {step.title}
                  </h4>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Engineering Assessment Disclaimer */}
          <div className="mt-10 p-5 border border-brand-amber/30 bg-brand-amber/5 flex items-start gap-4">
            <ShieldAlert className="h-5 w-5 text-brand-amber shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-brand-gray font-medium leading-relaxed">
              <strong className="text-brand-offwhite uppercase font-mono text-xs tracking-wider mr-2">
                Structural Engineering Requirement:
              </strong>
              {cfrpConfig.engineeringDisclaimer}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
