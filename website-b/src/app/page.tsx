import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  MoveRight,
  Shield,
  Feather,
  Activity,
  ZapOff,
  FlaskConical,
  Shapes,
  Landmark,
  AlertTriangle,
  CheckCircle2,
  Factory,
  Phone,
  MessageSquare,
  Mail,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { gfrpConfig } from "@/config/gfrp";
import { HeroShaderCanvas } from "@/components/ui/HeroShaderCanvas";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { RevealAnimation } from "@/components/ui/RevealAnimation";
import { GfrpSurfaceGallery } from "@/components/sections/GfrpSurfaceGallery";
import { FireResistantSection } from "@/components/sections/FireResistantSection";
import { BasaltDivisionSection } from "@/components/sections/BasaltDivisionSection";
import { CfrpShowcaseSection } from "@/components/sections/CfrpShowcaseSection";
import { ApplicationDivisionsSection } from "@/components/sections/ApplicationDivisionsSection";
import { VerticalBuildingSection } from "@/components/sections/VerticalBuildingSection";

const characteristicIcons = {
  shield: Shield,
  feather: Feather,
  strength: Activity,
  zapOff: ZapOff,
  beaker: FlaskConical,
  shapes: Shapes,
  building: Landmark,
};

export default function Home() {
  const corrosionImages = [
    {
      src: "/images/ap/steel-corrosion-beam.jpg",
      alt: "Severe steel reinforcement corrosion and spalling concrete beam",
      caption: "Beam Spalling & Oxidation",
      code: "FIG 01",
    },
    {
      src: "/images/ap/steel-corrosion-slab.jpg",
      alt: "Deteriorated RCC slab soffit from steel rust expansion",
      caption: "Slab Cover Delamination",
      code: "FIG 02",
    },
    {
      src: "/images/corrosion-1.jpg",
      alt: "Exposed rusted steel bars in chloride-affected concrete",
      caption: "Chloride Ingress",
      code: "FIG 03",
    },
    {
      src: "/images/corrosion-2.jpg",
      alt: "Radial cracking caused by steel reinforcement expansion",
      caption: "Radial Rust Cracking",
      code: "FIG 04",
    },
  ];

  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
    "Hello AP Technologies, I would like to discuss a requirement for GFRP / Basalt / CFRP composite solutions."
  )}`;

  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* 1. HERO SECTION — BRIGHT, VIVID, VISIBLE COMPOSITE REBAR CENTERPIECE */}
      <section className="relative min-h-[780px] h-[100svh] w-full flex items-end pb-16 sm:pb-24 pt-28 overflow-hidden border-b border-brand-border">
        {/* Real GFRP Composite Rebar Centerpiece Background */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/gfrp-sand-coated.jpg"
            alt="AP Technologies GFRP composite reinforcement bars close-up"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-105 dark:brightness-95 contrast-105"
          />
          {/* Directional Scrim for Light Mode — preserves upper/right visual clarity */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/55 to-transparent dark:hidden z-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F8F9FA]/90 via-[#F8F9FA]/45 to-transparent dark:hidden z-10" />

          {/* Directional Scrim for Dark Mode — keeps headline crisp while bars remain clearly visible */}
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/55 to-transparent z-10" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-[#08090B]/85 via-[#08090B]/40 to-transparent z-10" />
        </div>

        {/* Interactive Lightweight Shader Canvas */}
        <HeroShaderCanvas />

        {/* Subtle Blueprint Grid Overlay */}
        <div className="absolute inset-0 z-20 bg-grid opacity-20 pointer-events-none" />

        <div className="relative z-30 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-4xl">
              <RevealAnimation delay={0.05}>
                <div className="inline-flex items-center gap-3 mb-6 px-3.5 py-1.5 bg-brand-graphite/85 backdrop-blur-md border border-brand-border">
                  <span className="w-2 h-2 rounded-full bg-brand-green animate-status-pulse" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-brand-green font-mono">
                    AP Technologies • GFRP Composites &amp; Structural Strengthening
                  </span>
                </div>
              </RevealAnimation>

              <RevealAnimation delay={0.15}>
                <h1 className="text-5xl sm:text-7xl md:text-8xl lg:text-[7rem] font-black tracking-tighter text-brand-offwhite leading-[0.86] mb-6 uppercase drop-shadow-sm">
                  Engineered <br />
                  To Outlast <br />
                  <span className="text-brand-green">Corrosion.</span>
                </h1>
              </RevealAnimation>

              <RevealAnimation delay={0.25}>
                <p className="text-lg sm:text-xl md:text-2xl text-brand-offwhite/90 max-w-2xl font-semibold leading-snug bg-brand-graphite/40 dark:bg-transparent backdrop-blur-[2px] sm:backdrop-blur-none p-2 sm:p-0 -ml-2 sm:ml-0">
                  {siteConfig.description}
                </p>
              </RevealAnimation>
            </div>

            <RevealAnimation delay={0.35}>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 mb-1">
                <Link
                  href="/contact"
                  className="group flex items-center justify-between w-full sm:w-64 bg-brand-offwhite px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-green shadow-xl"
                >
                  <span>Talk to an Engineer</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between w-full sm:w-64 border border-brand-green bg-brand-graphite/85 backdrop-blur-md px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-green transition-all hover:bg-brand-green hover:text-brand-graphite shadow-lg"
                >
                  <span>WhatsApp Technical Desk</span>
                  <MessageSquare className="h-4 w-4" />
                </a>
                <Link
                  href="/gfrp"
                  className="group flex items-center justify-between w-full sm:w-64 border border-brand-border-strong bg-brand-graphite/80 backdrop-blur-md px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite transition-all hover:border-brand-offwhite"
                >
                  <span>Division I: GFRP</span>
                  <MoveRight className="h-4 w-4 text-brand-green transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/strengthening"
                  className="group flex items-center justify-between w-full sm:w-64 border border-brand-amber/60 bg-brand-graphite/80 backdrop-blur-md px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-amber transition-all hover:border-brand-amber"
                >
                  <span>Division II: Strengthening</span>
                  <MoveRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </RevealAnimation>
          </div>
        </div>
      </section>

      {/* 2. TWO MAIN BUSINESS DIVISIONS: GFRP & STRENGTHENING */}
      <section className="py-24 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-14">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green block mb-2">
                Core Business Architecture
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                Two Engineering Divisions
              </h2>
            </div>
            <p className="text-sm text-brand-gray font-medium max-w-md">
              Structured around GFRP manufacturing (Rebars &amp; Structural Profiles) and Structural Strengthening (CFRP Rebars &amp; End-to-End Rehabilitation Services).
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* MAIN DIVISION I — GFRP */}
            <div className="border border-brand-border bg-brand-graphite p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-brand-border pb-5 mb-6">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-1">
                      {"Main Division I // Glass Fibre Reinforced Polymer"}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                      GFRP Systems
                    </h3>
                  </div>
                  <Link
                    href="/gfrp"
                    className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:underline shrink-0"
                  >
                    Division Overview →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                  {/* Category A: GFRP Rebars */}
                  <SpotlightCard
                    spotlightColor="rgba(196, 232, 52, 0.08)"
                    borderColor="rgba(196, 232, 52, 0.35)"
                    className="border border-brand-border bg-brand-steel flex flex-col justify-between overflow-hidden group"
                  >
                    <div>
                      <div className="relative aspect-[16/10] border-b border-brand-border-subtle overflow-hidden">
                        <Image
                          src="/images/ap/site-maharashtra-slab.jpg"
                          alt="GFRP Rebars concrete slab reinforcement"
                          fill
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-brand-graphite/90 border border-brand-green/40 font-mono text-[9px] font-bold uppercase tracking-widest text-brand-green">
                          Cat A • Concrete Rebar
                        </span>
                      </div>
                      <div className="p-5">
                        <h4 className="text-lg font-black uppercase tracking-tight text-brand-offwhite mb-2">
                          GFRP Rebars
                        </h4>
                        <p className="text-xs text-brand-gray font-medium leading-relaxed">
                          Non-corrosive rebars, coils, meshes, bent stirrups, and specialized fire-resistant concrete reinforcement.
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <Link
                        href="/gfrp/rebars"
                        className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
                      >
                        <span>Explore GFRP Rebars</span>
                        <ArrowRight className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </SpotlightCard>

                  {/* Category B: GFRP Profiles */}
                  <SpotlightCard
                    spotlightColor="rgba(196, 232, 52, 0.08)"
                    borderColor="rgba(196, 232, 52, 0.35)"
                    className="border border-brand-border bg-brand-steel flex flex-col justify-between overflow-hidden group"
                  >
                    <div>
                      <div className="relative aspect-[16/10] border-b border-brand-border-subtle overflow-hidden">
                        <Image
                          src="/images/ap/profile-greenhouse.jpg"
                          alt="Pultruded Glass FRP structural greenhouse and profiles"
                          fill
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-brand-graphite/90 border border-brand-green/40 font-mono text-[9px] font-bold uppercase tracking-widest text-brand-green">
                          Cat B • Structural Sections
                        </span>
                      </div>
                      <div className="p-5">
                        <h4 className="text-lg font-black uppercase tracking-tight text-brand-offwhite mb-2">
                          GFRP Profiles
                        </h4>
                        <p className="text-xs text-brand-gray font-medium leading-relaxed">
                          Pultruded angles, channels, beams, sheds, greenhouses, 100% glass-fibre pallets &amp; non-conductive scaffolding.
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <Link
                        href="/gfrp/profiles"
                        className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
                      >
                        <span>Explore GFRP Profiles</span>
                        <ArrowRight className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </SpotlightCard>
                </div>
              </div>

              <div className="border-t border-brand-border-subtle pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-brand-gray">
                <span>Secondary mineral bar line available:</span>
                <a href="#basalt" className="text-brand-amber font-bold hover:underline">
                  Basalt Fibre (BFRP) Rebars ↓
                </a>
              </div>
            </div>

            {/* MAIN DIVISION II — STRENGTHENING */}
            <div className="border border-brand-border bg-brand-graphite p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-brand-border pb-5 mb-6">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                      {"Main Division II // Carbon & Turnkey Rehabilitation"}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                      Strengthening
                    </h3>
                  </div>
                  <Link
                    href="/strengthening"
                    className="text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:underline shrink-0"
                  >
                    Division Overview →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                  {/* Category A: CFRP Rebars */}
                  <SpotlightCard
                    spotlightColor="rgba(245, 158, 11, 0.08)"
                    borderColor="rgba(245, 158, 11, 0.35)"
                    className="border border-brand-border bg-brand-steel flex flex-col justify-between overflow-hidden group"
                  >
                    <div>
                      <div className="relative aspect-[16/10] border-b border-brand-border-subtle overflow-hidden">
                        <Image
                          src="/images/ap/cfrp-rebars.jpg"
                          alt="CFRP Carbon Fibre Reinforced Polymer Rebars"
                          fill
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-brand-graphite/90 border border-brand-amber/40 font-mono text-[9px] font-bold uppercase tracking-widest text-brand-amber">
                          Cat A • Carbon Bars
                        </span>
                      </div>
                      <div className="p-5">
                        <h4 className="text-lg font-black uppercase tracking-tight text-brand-offwhite mb-2">
                          CFRP Rebars
                        </h4>
                        <p className="text-xs text-brand-gray font-medium leading-relaxed">
                          High-stiffness carbon fibre bars for concrete or NSM strengthening—strictly separate from GFRP bars &amp; sheets.
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <Link
                        href="/strengthening/cfrp-rebars"
                        className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:text-brand-offwhite transition-colors"
                      >
                        <span>Explore CFRP Rebars</span>
                        <ArrowRight className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </SpotlightCard>

                  {/* Category B: Building Repairing & Strengthening Services */}
                  <SpotlightCard
                    spotlightColor="rgba(245, 158, 11, 0.08)"
                    borderColor="rgba(245, 158, 11, 0.35)"
                    className="border border-brand-border bg-brand-steel flex flex-col justify-between overflow-hidden group"
                  >
                    <div>
                      <div className="relative aspect-[16/10] border-b border-brand-border-subtle overflow-hidden">
                        <Image
                          src="/images/ap/cfrp-sheet-column.jpg"
                          alt="Building repairing and CFRP column wrapping execution"
                          fill
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-brand-graphite/90 border border-brand-amber/40 font-mono text-[9px] font-bold uppercase tracking-widest text-brand-amber">
                          Cat B • Turnkey Services
                        </span>
                      </div>
                      <div className="p-5">
                        <h4 className="text-lg font-black uppercase tracking-tight text-brand-offwhite mb-2">
                          Repairing &amp; Strengthening
                        </h4>
                        <p className="text-xs text-brand-gray font-medium leading-relaxed">
                          End-to-end NDT testing, structural audits, design consultancy, substrate repair, and CFRP wrapping execution.
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <Link
                        href="/strengthening/services"
                        className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:text-brand-offwhite transition-colors"
                      >
                        <span>Explore 5-Stage Service</span>
                        <ArrowRight className="ml-2 h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </SpotlightCard>
                </div>
              </div>

              <div className="border-t border-brand-border-subtle pt-4 flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-brand-offwhite/85">
                <span className="text-brand-amber font-bold">Workflow:</span>
                <span>01 NDT Testing</span>
                <span className="text-brand-amber">→</span>
                <span>02 Structural Audits</span>
                <span className="text-brand-amber">→</span>
                <span>03 Consultancy</span>
                <span className="text-brand-amber">→</span>
                <span>04 Application</span>
                <span className="text-brand-amber">→</span>
                <span>05 Turnkey Solution</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STRUCTURAL PROBLEM SECTION — REAL STEEL CORROSION DOCUMENTATION */}
      <section className="py-32 bg-brand-graphite relative border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
            <div className="lg:col-span-6">
              <RevealAnimation>
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="h-4 w-4 text-brand-amber" />
                  <span className="text-xs font-mono uppercase tracking-widest text-brand-amber font-bold">
                    Steel Deterioration Problem
                  </span>
                </div>
                <h2 className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.9] mb-8">
                  Corrosion isn&apos;t <br />
                  just a maintenance <br />
                  problem.
                </h2>
                <div className="h-1 w-24 bg-brand-amber mb-8" />
                <p className="text-lg sm:text-xl text-brand-gray font-medium leading-relaxed max-w-xl mb-6">
                  Corrosion of steel reinforcement is one of the primary mechanisms degrading traditionally reinforced concrete structures. In chloride-rich, coastal, and chemically aggressive environments, steel oxidizes and expands, causing concrete spalling, cracking, and shortened structural service life.
                </p>
                <div className="border-l-2 border-brand-border-strong pl-6 py-2 mt-8 font-mono text-xs uppercase tracking-wider text-brand-gray space-y-2">
                  <div className="flex items-center gap-2 text-brand-offwhite">
                    <span className="w-1.5 h-1.5 bg-brand-amber rounded-full" />
                    Accelerated degradation in coastal & chloride zones
                  </div>
                  <div className="flex items-center gap-2 text-brand-offwhite">
                    <span className="w-1.5 h-1.5 bg-brand-amber rounded-full" />
                    Concrete cover spalling & loss of steel section
                  </div>
                  <div className="flex items-center gap-2 text-brand-offwhite">
                    <span className="w-1.5 h-1.5 bg-brand-amber rounded-full" />
                    Recurring rehabilitation & structural downtime costs
                  </div>
                </div>
              </RevealAnimation>
            </div>

            {/* Real 2x2 Corrosion Collage */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <RevealAnimation delay={0.15}>
                <div className="grid grid-cols-2 gap-3">
                  {corrosionImages.map((img, idx) => (
                    <SpotlightCard
                      key={idx}
                      spotlightColor="rgba(245, 158, 11, 0.1)"
                      borderColor="rgba(245, 158, 11, 0.4)"
                      className="aspect-square bg-brand-steel border border-brand-border"
                    >
                      <div className="relative w-full h-full">
                        <Image
                          src={img.src}
                          alt={img.alt}
                          fill
                          className="object-cover object-center contrast-110 transition-all duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
                        <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
                          <span className="block font-mono text-[9px] uppercase tracking-widest text-brand-amber font-bold">
                            {img.code}
                          </span>
                          <span className="block font-bold text-xs uppercase tracking-wider text-white">
                            {img.caption}
                          </span>
                        </div>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
                <div className="border border-brand-border-strong bg-brand-steel px-4 py-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-brand-gray mt-3">
                  <span>Source Documentation // Conventional Steel Corrosion</span>
                  <span className="text-brand-amber font-bold">Steel Rebar Distress</span>
                </div>
              </RevealAnimation>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHAT IS GFRP? + ICON-FIRST CHARACTERISTICS (PART 4 & PART 10) */}
      <section className="bg-brand-steel border-b border-brand-border">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Real Composite Rebars Image */}
          <div className="lg:col-span-5 min-h-[460px] lg:min-h-[760px] relative bg-brand-graphite border-b lg:border-b-0 lg:border-r border-brand-border overflow-hidden group">
            <Image
              src="/images/ap/gfrp-surface-profiles.jpg"
              alt="AP Technologies GFRP Composite Rebars showing multiple surface profiles"
              fill
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25 pointer-events-none" />

            <div className="absolute top-6 left-6 bg-brand-graphite/90 backdrop-blur-md border border-brand-border px-4 py-2 font-mono text-xs uppercase tracking-widest text-brand-green flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-green animate-status-pulse" />
              Glass Fibre + Polymer Matrix
            </div>

            <div className="absolute bottom-6 left-6 right-6 z-10 border-t border-white/20 pt-4">
              <div className="font-mono text-xs uppercase tracking-widest text-brand-green font-bold">
                GFRP Composite Bars • Non-Corrosive Reinforcement
              </div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-white/80 mt-1">
                Engineered for corrosion-critical civil infrastructure
              </div>
            </div>
          </div>

          {/* Right Icon-Led Product Characteristics */}
          <div className="lg:col-span-7 flex flex-col justify-center px-6 py-20 sm:px-12 lg:px-16 lg:py-24">
            <RevealAnimation>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-px w-8 bg-brand-green" />
                <span className="text-xs font-bold uppercase tracking-widest text-brand-green font-mono">
                  Division 01 // GFRP Product Architecture
                </span>
              </div>

              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-6">
                What is GFRP?
              </h2>

              <p className="text-lg text-brand-gray leading-relaxed mb-12 max-w-2xl font-medium">
                {gfrpConfig.description}
              </p>
            </RevealAnimation>

            {/* Visually Recognizable Icon Grid (PART 4 & PART 10) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
              {gfrpConfig.characteristics.map((item) => {
                const Icon = characteristicIcons[item.icon];
                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-4 p-5 border border-brand-border bg-brand-graphite/60 hover:border-brand-green/50 transition-colors"
                  >
                    <div className="h-11 w-11 shrink-0 border border-brand-green/40 bg-brand-green/10 flex items-center justify-center text-brand-green">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-0.5">
                        {item.metric}
                      </div>
                      <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-brand-gray font-medium leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-brand-border">
              <Link
                href="/contact?product=gfrp"
                className="group inline-flex items-center bg-brand-green px-7 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
              >
                <span>Enquire About GFRP Rebars</span>
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/gfrp/rebars"
                className="inline-flex items-center px-6 py-4 border border-brand-border-strong text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green hover:text-brand-green transition-colors"
              >
                Full GFRP Rebar Specs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. REAL GFRP PRODUCT FORMS + ENGINEERED SURFACE OPTIONS (PART 5) */}
      <section className="py-32 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green block mb-3">
                Manufactured Configurations
              </span>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                GFRP Product Forms
              </h2>
            </div>
            <Link
              href="/gfrp/rebars"
              className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:text-brand-green transition-colors"
            >
              <span>View GFRP Rebar Specs</span>
              <MoveRight className="ml-2 h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-28">
            {gfrpConfig.productForms.map((item, idx) => (
              <SpotlightCard
                key={item.id}
                spotlightColor="rgba(196, 232, 52, 0.08)"
                borderColor="rgba(196, 232, 52, 0.35)"
                className="bg-brand-steel border border-brand-border flex flex-col overflow-hidden"
              >
                <div className="aspect-[4/3] bg-brand-graphite border-b border-brand-border-subtle relative overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-brand-graphite/90 border border-brand-border px-2 py-0.5 text-[10px] font-mono font-bold text-brand-green">
                    0{idx + 1}
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-brand-green mb-1">
                    {item.specification}
                  </p>
                  <h3 className="text-base font-black uppercase tracking-wide text-brand-offwhite mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>

          {/* Subsection: ENGINEERED SURFACE OPTIONS */}
          <GfrpSurfaceGallery />
        </div>
      </section>

      {/* 6. SPECIAL FIRE-RESISTANT GFRP SECTION (PART 6) */}
      <FireResistantSection />

      {/* 7. PRIMARY DIVISION B: BASALT FIBRE REBARS (PART 7) */}
      <BasaltDivisionSection />

      {/* 8. PRIMARY DIVISION C: CFRP REBARS & STRUCTURAL STRENGTHENING (PART 8) */}
      <CfrpShowcaseSection />

      {/* 9. GFRP vs CFRP APPLICATION DIVISIONS (PART 9) */}
      <ApplicationDivisionsSection />

      {/* 10. VERTICAL BUILDINGS SECTION (PART 10) */}
      <VerticalBuildingSection />

      {/* 11. 8-STAGE MANUFACTURING PROCESS + REAL FACTORY PHOTOGRAPHY (PART 13) */}
      <section className="py-32 bg-brand-steel border-b border-brand-border relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <RevealAnimation>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 mb-4">
                  <Factory className="h-4 w-4 text-brand-green" />
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green">
                    Continuous Pultrusion Line
                  </span>
                </div>
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                  8-Stage Manufacturing Process
                </h2>
                <p className="text-lg text-brand-gray font-medium">
                  Controlled automated pultrusion from raw fibre creeling through polymerization, cooling, and custom coiling/cutting.
                </p>
              </div>
              <div className="font-mono text-xs uppercase tracking-widest text-brand-gray">
                Kolhapur & Production Facilities
              </div>
            </div>
          </RevealAnimation>

          {/* 8-Stage Process Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {gfrpConfig.manufacturingProcess.map((stage) => (
              <SpotlightCard
                key={stage.step}
                className="border border-brand-border bg-brand-graphite p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-10 h-10 border border-brand-green/50 bg-brand-green/10 flex items-center justify-center font-mono text-sm font-bold text-brand-green">
                      {stage.step}
                    </span>
                    <div className="h-px flex-1 bg-brand-border ml-4" />
                  </div>
                  <h3 className="text-base font-black uppercase tracking-wider text-brand-offwhite mb-2">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    {stage.detail}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>

          {/* Authentic Factory Photographs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { src: "/images/ap/factory-production.jpg", label: "Inline Pultrusion & Cooling" },
              { src: "/images/ap/factory-coils.jpg", label: "Continuous Rebar Coils" },
              { src: "/images/ap/factory-stirrups.jpg", label: "Factory-Formed Bent Stirrups" },
              { src: "/images/ap/factory-loading.jpg", label: "Dispatch & Site Loading" },
            ].map((photo, i) => (
              <div
                key={i}
                className="group relative aspect-[3/4] border border-brand-border bg-brand-graphite overflow-hidden"
              >
                <Image
                  src={photo.src}
                  alt={photo.label}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-3 right-3 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  {photo.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. TECHNICAL METRICS & QUICK LOOK */}
      <section className="py-32 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <RevealAnimation>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-px w-8 bg-brand-green" />
                  <span className="text-xs font-mono uppercase tracking-widest text-brand-green font-bold">
                    Reference Performance & Datasheets
                  </span>
                </div>
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-12">
                  Engineering <br /> Specifications
                </h2>
              </RevealAnimation>

              <div className="space-y-10">
                <div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <AnimatedCounter
                      value={900}
                      suffix="–1200"
                      className="text-4xl sm:text-5xl font-light tracking-tighter text-brand-offwhite font-mono"
                    />
                    <span className="text-xl font-bold text-brand-gray">MPa</span>
                  </div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-brand-green font-mono">
                    Tensile Strength Range (Diameter Dependent)
                  </h4>
                </div>

                <div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <AnimatedCounter
                      value={1.9}
                      decimals={1}
                      suffix="–2.6"
                      className="text-4xl sm:text-5xl font-light tracking-tighter text-brand-offwhite font-mono"
                    />
                    <span className="text-xl font-bold text-brand-gray">g/cm³</span>
                  </div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-brand-green font-mono">
                    Density (~1/4 Weight vs Steel 7.0–8.0)
                  </h4>
                </div>

                <div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <AnimatedCounter
                      value={20}
                      prefix="Up to "
                      suffix=" MPa"
                      className="text-4xl sm:text-5xl font-light tracking-tighter text-brand-offwhite font-mono"
                    />
                  </div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-brand-green font-mono">
                    Concrete Bond Strength (Profile Dependent)
                  </h4>
                </div>
              </div>

              <div className="mt-12 flex flex-wrap gap-6">
                <Link
                  href="/technical"
                  className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:text-brand-green transition-colors pb-1 border-b border-brand-border-strong hover:border-brand-green"
                >
                  <span>Preview Technical Datasheets</span>
                  <MoveRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  href="/projects"
                  className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:text-brand-offwhite transition-colors pb-1 border-b border-brand-amber/40"
                >
                  <span>Explore Project Portfolio</span>
                  <MoveRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
            </div>

            <SpotlightCard
              spotlightColor="rgba(196, 232, 52, 0.08)"
              borderColor="rgba(196, 232, 52, 0.35)"
              className="bg-brand-steel border border-brand-border p-8"
            >
              <h3 className="text-lg font-bold uppercase tracking-wider text-brand-offwhite mb-6 border-b border-brand-border pb-4 flex items-center justify-between">
                <span>Steel vs GFRP Quick Look</span>
                <span className="text-xs font-mono text-brand-green font-normal">IS 18256 / IRC 137</span>
              </h3>
              <ul className="space-y-6">
                <li className="flex justify-between items-center text-sm font-medium">
                  <span className="text-brand-gray w-1/3">Corrosion</span>
                  <span className="text-brand-amber w-1/3 text-center">Susceptible</span>
                  <span className="text-brand-green font-bold w-1/3 text-right flex items-center justify-end gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Non-Corrosive
                  </span>
                </li>
                <li className="flex justify-between items-center text-sm font-medium">
                  <span className="text-brand-gray w-1/3">Density</span>
                  <span className="text-brand-amber w-1/3 text-center">7.0–8.0 g/cm³</span>
                  <span className="text-brand-green font-bold w-1/3 text-right">1.9–2.6 g/cm³</span>
                </li>
                <li className="flex justify-between items-center text-sm font-medium">
                  <span className="text-brand-gray w-1/3">Conductivity</span>
                  <span className="text-brand-amber w-1/3 text-center">Conductive</span>
                  <span className="text-brand-green font-bold w-1/3 text-right">Insulator</span>
                </li>
                <li className="flex justify-between items-center text-sm font-medium">
                  <span className="text-brand-gray w-1/3">Site Bending</span>
                  <span className="text-brand-amber w-1/3 text-center">Field Bendable</span>
                  <span className="text-brand-offwhite font-bold w-1/3 text-right">Factory Pre-Bent</span>
                </li>
              </ul>
              <p className="mt-6 pt-4 border-t border-brand-border text-[11px] font-mono text-brand-gray leading-relaxed">
                Note: GFRP is not a universal drop-in substitute for every steel member; elastic modulus and ductility differences require project structural design.
              </p>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* 13. COMPANY & VERIFIED CONVERSION DESK (PART 16) */}
      <section className="relative py-32 bg-brand-steel overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
            <RevealAnimation>
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green block mb-4">
                  AP Technologies • {siteConfig.tagline}
                </span>
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-6">
                  Complete Composite Reinforcement & Structural Solutions.
                </h2>
                <p className="text-lg text-brand-gray mb-8 font-medium leading-relaxed">
                  Led by {siteConfig.founder.name} ({siteConfig.founder.credentials}), AP Technologies manufactures GFRP & Basalt composite bars alongside CFRP structural strengthening engineering across India.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-brand-border pt-8">
                  <div>
                    <h4 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-2">
                      Manufacturing HQ
                    </h4>
                    <p className="text-sm font-bold text-brand-offwhite leading-relaxed">
                      {siteConfig.contact.address}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-2">
                      Operational Footprint
                    </h4>
                    <p className="text-sm font-bold text-brand-offwhite leading-relaxed">
                      {siteConfig.contact.locations.join(" · ")}
                    </p>
                  </div>
                </div>
              </div>
            </RevealAnimation>

            <RevealAnimation delay={0.15}>
              <SpotlightCard className="bg-brand-graphite p-8 sm:p-12 border border-brand-border shadow-2xl">
                <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                  Consult Our Technical Team
                </h3>
                <p className="text-brand-gray mb-8 font-medium">
                  Share structural drawings, bar schedules, or rehabilitation requirements with our engineers.
                </p>

                <div className="space-y-3">
                  <a
                    href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`}
                    className="flex items-center justify-between w-full border border-brand-border-strong bg-brand-steel p-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite transition-all hover:border-brand-offwhite"
                  >
                    <span className="flex items-center gap-3">
                      <Phone className="h-4 w-4 text-brand-green" />
                      Call Technical Desk
                    </span>
                    <span className="text-brand-gray">{siteConfig.contact.phone}</span>
                  </a>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full border border-brand-green bg-brand-green/10 p-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-green transition-all hover:bg-brand-green hover:text-brand-graphite"
                  >
                    <span className="flex items-center gap-3">
                      <MessageSquare className="h-4 w-4" />
                      WhatsApp Engineer
                    </span>
                    <MoveRight className="h-4 w-4" />
                  </a>
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="flex items-center justify-between w-full border border-brand-border-strong bg-brand-steel p-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite transition-all hover:border-brand-green"
                  >
                    <span className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-brand-green" />
                      Email Support
                    </span>
                    <span className="text-brand-gray lowercase">{siteConfig.contact.email}</span>
                  </a>
                  <Link
                    href="/contact"
                    className="flex items-center justify-between w-full bg-brand-offwhite p-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-green"
                  >
                    <span>Open Engineering Enquiry Form</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </SpotlightCard>
            </RevealAnimation>
          </div>
        </div>
      </section>
    </div>
  );
}
