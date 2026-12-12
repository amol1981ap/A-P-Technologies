import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Layers, Shield, Feather, ZapOff } from "lucide-react";
import { gfrpConfig } from "@/config/gfrp";
import { gfrpProfilesConfig } from "@/config/profiles";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export const metadata: Metadata = {
  title: "Main Division I — GFRP Technology (Rebars & Profiles)",
  description:
    "Explore AP Technologies' Glass Fibre Reinforced Polymer (GFRP) Division: dedicated non-corrosive GFRP Rebars for concrete reinforcement and pultruded GFRP Profiles replacing Mild Steel.",
};

export default function GfrpDivisionPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* DIVISION HERO */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/gfrp-surface-profiles.jpg"
            alt="AP Technologies GFRP Composite Reinforcement & Pultrusion"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-95 dark:brightness-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/75 to-[#F8F9FA]/35 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/75 to-[#08090B]/35" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-8">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                {"Main Division I // Glass Fibre Reinforced Polymer"}
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              GFRP Division
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-green font-semibold tracking-tight mb-6">
              Engineered Glass-Fibre Composites for Concrete & Structural Systems
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-2xl font-medium leading-relaxed mb-10">
              AP Technologies manufactures two distinct Glass Fibre Reinforced Polymer (GFRP) product lines—internal concrete reinforcing bars and pultruded above-ground structural profiles. Select a dedicated category below.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                href="/gfrp/rebars"
                className="group inline-flex items-center justify-center bg-brand-green px-8 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-all shadow-lg"
              >
                <span>Explore GFRP Rebars</span>
                <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/gfrp/profiles"
                className="group inline-flex items-center justify-center border border-brand-green/60 bg-brand-graphite/80 px-8 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green transition-all"
              >
                <span>Explore GFRP Profiles</span>
                <ArrowRight className="ml-3 h-4 w-4 text-brand-green transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TWO CLEAR PRODUCT CATEGORY PATHS */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealAnimation>
            <div className="max-w-3xl mb-16">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green mb-3">
                Select Product Category
              </div>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                Two Distinct GFRP Product Lines
              </h2>
            </div>
          </RevealAnimation>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* CATEGORY A — GFRP REBARS */}
            <SpotlightCard className="border border-brand-border bg-brand-graphite flex flex-col justify-between overflow-hidden group">
              <div>
                <div className="relative aspect-[16/10] border-b border-brand-border overflow-hidden">
                  <Image
                    src="/images/ap/site-maharashtra-slab.jpg"
                    alt="AP Technologies GFRP Rebars installed in reinforced concrete slab"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 bg-brand-graphite/90 border border-brand-green/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green">
                    Category A • Concrete Reinforcement
                  </div>
                </div>

                <div className="p-8 lg:p-10">
                  <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {gfrpConfig.title}
                  </h3>
                  <p className="text-brand-gray font-medium leading-relaxed mb-6">
                    {gfrpConfig.description}
                  </p>

                  <ul className="space-y-3 border-t border-brand-border-subtle pt-6">
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>Straight rebars, bent elements/stirrups, coils, meshes, and dowel bars</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>Sand-coated, helically wrapped, deformed & specialized fire-resistant surfaces</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>Centralized Steel vs GFRP properties & IRC 137 / ACI 440 guideline references</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="px-8 lg:px-10 pb-8 lg:pb-10 pt-2">
                <Link
                  href="/gfrp/rebars"
                  className="inline-flex w-full items-center justify-center bg-brand-green px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
                >
                  <span>Explore GFRP Rebars</span>
                  <ArrowRight className="ml-3 h-4 w-4" />
                </Link>
              </div>
            </SpotlightCard>

            {/* CATEGORY B — GFRP PROFILES */}
            <SpotlightCard className="border border-brand-border bg-brand-graphite flex flex-col justify-between overflow-hidden group">
              <div>
                <div className="relative aspect-[16/10] border-b border-brand-border overflow-hidden">
                  <Image
                    src="/images/ap/profile-greenhouse.jpg"
                    alt="AP Technologies pultruded GFRP structural profiles and greenhouse framework"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute top-4 left-4 bg-brand-graphite/90 border border-brand-green/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green">
                    Category B • Structural Sections & Systems
                  </div>
                </div>

                <div className="p-8 lg:p-10">
                  <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                    {gfrpProfilesConfig.divisionTitle}
                  </h3>
                  <p className="text-brand-gray font-medium leading-relaxed mb-6">
                    {gfrpProfilesConfig.description}
                  </p>

                  <ul className="space-y-3 border-t border-brand-border-subtle pt-6">
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>Pultruded Glass FRP Angles, Channels, Beams, Light Poles & Canopies</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>Industrial sheds (25–30% more economical than MS) & agricultural greenhouses</span>
                    </li>
                    <li className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                      <Check className="h-4 w-4 text-brand-green mt-0.5 mr-3 shrink-0" />
                      <span>100% Glass-Fibre transportation pallets & ~4x lighter non-conductive scaffolding</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="px-8 lg:px-10 pb-8 lg:pb-10 pt-2">
                <Link
                  href="/gfrp/profiles"
                  className="inline-flex w-full items-center justify-center border border-brand-green bg-brand-green/10 px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:bg-brand-green hover:text-brand-graphite transition-colors"
                >
                  <span>Explore GFRP Profiles</span>
                  <ArrowRight className="ml-3 h-4 w-4" />
                </Link>
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* CORE GFRP MATERIAL PRINCIPLES */}
      <section className="py-24 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="border border-brand-border bg-brand-steel p-6">
              <Shield className="h-6 w-6 text-brand-green mb-4" />
              <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                Zero Rust & Corrosion
              </h3>
              <p className="text-xs text-brand-gray leading-relaxed">
                Impervious to chlorides, moisture, and aggressive industrial atmospheres where steel oxidizes.
              </p>
            </div>
            <div className="border border-brand-border bg-brand-steel p-6">
              <Feather className="h-6 w-6 text-brand-green mb-4" />
              <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                High Strength-to-Weight
              </h3>
              <p className="text-xs text-brand-gray leading-relaxed">
                Continuous unidirectional E-Glass rovings deliver high longitudinal strength at ~1/4th steel weight.
              </p>
            </div>
            <div className="border border-brand-border bg-brand-steel p-6">
              <ZapOff className="h-6 w-6 text-brand-green mb-4" />
              <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                Electrically Non-Conductive
              </h3>
              <p className="text-xs text-brand-gray leading-relaxed">
                Non-magnetic and dielectrically insulated for substations, MRI suites, rail corridors, and scaffolding.
              </p>
            </div>
            <div className="border border-brand-border bg-brand-steel p-6">
              <Layers className="h-6 w-6 text-brand-green mb-4" />
              <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                Controlled Pultrusion
              </h3>
              <p className="text-xs text-brand-gray leading-relaxed">
                Manufactured under tensioned resin impregnation and heated die curing for uniform cross-sections.
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border border-brand-border bg-brand-steel p-8">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-1">
                Technical Documentation & Submittals
              </div>
              <p className="text-base font-bold text-brand-offwhite">
                Preview or download AP Technologies GFRP Rebar & Profile company brochures directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/technical"
                className="inline-flex items-center border border-brand-border-strong px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green transition-colors"
              >
                Open Datasheet Library
              </Link>
              <Link
                href="/contact?product=gfrp"
                className="inline-flex items-center bg-brand-green px-6 py-3 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
              >
                Talk to GFRP Desk
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
