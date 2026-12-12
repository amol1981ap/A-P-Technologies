import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  AlertTriangle,
  ShieldCheck,
  GitCompare,
  FileText,
} from "lucide-react";
import { strengtheningConfig } from "@/config/strengthening";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

const cfrpBars = strengtheningConfig.cfrpRebars;

export const metadata: Metadata = {
  title: "CFRP Rebars — Carbon Fibre Composite Reinforcement Bars",
  description: cfrpBars.summary,
};

export default function CfrpRebarsPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HERO WITH AUTHENTIC CFRP REBAR PHOTO */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src={cfrpBars.image}
            alt={cfrpBars.imageCaption}
            fill
            priority
            className="object-cover object-center opacity-100 brightness-90 dark:brightness-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/80 to-[#F8F9FA]/40 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/40" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-brand-amber" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-amber">
                {"Main Division II // Category A — CFRP Rebars"}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono font-bold uppercase tracking-widest">
              <Link
                href="/strengthening"
                className="inline-flex items-center gap-1.5 text-brand-gray hover:text-brand-offwhite transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Strengthening Division
              </Link>
              <span className="text-brand-border-strong">|</span>
              <Link
                href="/strengthening/services"
                className="text-brand-amber hover:underline"
              >
                Repair &amp; Strengthening Services →
              </Link>
            </div>
          </div>

          <div className="max-w-4xl">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              {cfrpBars.title}
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-amber font-semibold tracking-tight mb-6">
              {cfrpBars.subtitle}
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-3xl font-medium leading-relaxed">
              {cfrpBars.summary}
            </p>
          </div>
        </div>
      </section>

      {/* PRODUCT PHOTO & STRICT ENGINEERING DISTINCTIONS */}
      <section className="py-28 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <RevealAnimation className="lg:col-span-5">
              <SpotlightCard
                spotlightColor="rgba(245, 158, 11, 0.1)"
                borderColor="rgba(245, 158, 11, 0.4)"
                className="border border-brand-border bg-brand-graphite overflow-hidden"
              >
                <div className="relative aspect-[4/3] border-b border-brand-border">
                  <Image
                    src={cfrpBars.image}
                    alt={cfrpBars.imageCaption}
                    fill
                    className="object-cover object-center"
                  />
                </div>
                <div className="p-6">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-2">
                    Verified Carbon Bar Product
                  </div>
                  <h2 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-2">
                    {cfrpBars.imageCaption}
                  </h2>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    Solid carbon-fibre polymer reinforcing bar engineered distinctly from Glass FRP concrete bars and distinctly from external surface-bonded CFRP wrapping sheets and plates.
                  </p>
                </div>
              </SpotlightCard>
            </RevealAnimation>

            <RevealAnimation delay={0.1} className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3 mb-2">
                <GitCompare className="h-5 w-5 text-brand-amber" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                  Critical Engineering Boundaries
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-6">
                Product Separation &amp; Specification Clarity
              </h2>

              {cfrpBars.distinctions.map((item, idx) => (
                <SpotlightCard
                  key={idx}
                  spotlightColor="rgba(245, 158, 11, 0.08)"
                  borderColor="rgba(245, 158, 11, 0.35)"
                  className="border border-brand-border bg-brand-graphite p-8"
                >
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-2">
                    0{idx + 1} • Technical Distinction
                  </div>
                  <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {item.label}
                  </h3>
                  <p className="text-sm text-brand-gray font-medium leading-relaxed">
                    {item.detail}
                  </p>
                </SpotlightCard>
              ))}

              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/gfrp/rebars"
                  className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:underline"
                >
                  Compare with GFRP Rebars (Glass Fibre) →
                </Link>
                <span className="text-brand-border-strong">|</span>
                <Link
                  href="/strengthening/services"
                  className="text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:underline"
                >
                  View External CFRP Sheets &amp; Wrapping →
                </Link>
              </div>
            </RevealAnimation>
          </div>
        </div>
      </section>

      {/* DOCUMENTED USE CONTEXTS & REFERENCED STANDARDS */}
      <section className="py-28 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              borderColor="rgba(245, 158, 11, 0.3)"
              className="border border-brand-border bg-brand-steel p-8 lg:p-10"
            >
              <div className="flex items-center gap-3 mb-6 border-b border-brand-border pb-4">
                <ShieldCheck className="h-6 w-6 text-brand-amber shrink-0" />
                <h2 className="text-2xl font-black uppercase tracking-tight text-brand-offwhite">
                  Documented Use Contexts
                </h2>
              </div>
              <ul className="space-y-4">
                {cfrpBars.documentedUseContexts.map((ctx, idx) => (
                  <li key={idx} className="flex items-start text-sm text-brand-offwhite/90 font-medium leading-relaxed">
                    <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                    <span>{ctx}</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              borderColor="rgba(245, 158, 11, 0.3)"
              className="border border-brand-border bg-brand-steel p-8 lg:p-10"
            >
              <div className="flex items-center gap-3 mb-6 border-b border-brand-border pb-4">
                <FileText className="h-6 w-6 text-brand-amber shrink-0" />
                <h2 className="text-2xl font-black uppercase tracking-tight text-brand-offwhite">
                  Standards Referenced in Company Docs
                </h2>
              </div>
              <ul className="space-y-4">
                {cfrpBars.referencedStandardsInSource.map((std, idx) => (
                  <li
                    key={idx}
                    className="border border-brand-border-subtle bg-brand-graphite p-5 text-sm text-brand-offwhite font-medium leading-relaxed"
                  >
                    {std}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-xs text-brand-gray font-mono leading-relaxed">
                Selection of CFRP bars requires structural engineer design review confirming strain compatibility, bond development length, and project specification compliance.
              </p>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* TRANSPARENT MISSING SPECIFICATIONS DISCLOSURE */}
      <section className="py-24 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="border border-brand-amber/40 bg-brand-graphite p-8 lg:p-10">
            <div className="flex items-start gap-4 mb-6 border-b border-brand-border pb-6">
              <AlertTriangle className="h-6 w-6 text-brand-amber shrink-0 mt-1" />
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                  Technical Datasheet
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight text-brand-offwhite">
                  CFRP Rebar Specifications — Available on Request
                </h2>
                <p className="text-sm text-brand-gray font-medium mt-2">
                  Diameter-by-diameter mechanical data for CFRP rebars is issued by AP Technologies engineering on request. Ask for any of the following:
                </p>
              </div>
            </div>

            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cfrpBars.missingSpecificationsDisclosure.map((item, i) => (
                <li
                  key={i}
                  className="text-xs font-mono text-brand-offwhite/90 border border-brand-border-subtle bg-brand-steel/60 p-4 leading-relaxed"
                >
                  • {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-28 bg-brand-graphite text-center">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-10">
            Request CFRP Rebar Data <br /> &amp; Project Availability
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact?product=cfrp-products"
              className="group inline-flex items-center justify-center bg-brand-amber px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-offwhite shadow-xl"
            >
              <span>Enquire About CFRP Rebars</span>
              <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/strengthening/services"
              className="inline-flex items-center justify-center border border-brand-border-strong px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-amber transition-colors"
            >
              Explore Building Repair Services
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
