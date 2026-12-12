import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ShieldAlert,
  FileText,
  ArrowRight,
  ArrowLeft,
  Shield,
  Feather,
  Activity,
  ZapOff,
  FlaskConical,
  Shapes,
  Landmark,
} from "lucide-react";
import { gfrpConfig } from "@/config/gfrp";
import { applicationsConfig } from "@/config/applications";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";
import { GfrpSurfaceGallery } from "@/components/sections/GfrpSurfaceGallery";
import { FireResistantSection } from "@/components/sections/FireResistantSection";
import { VerticalBuildingSection } from "@/components/sections/VerticalBuildingSection";

export const metadata: Metadata = {
  title: "GFRP Rebars — Concrete Reinforcement Systems",
  description: gfrpConfig.description,
};

const characteristicIcons = {
  shield: Shield,
  feather: Feather,
  strength: Activity,
  zapOff: ZapOff,
  beaker: FlaskConical,
  shapes: Shapes,
  building: Landmark,
};

export default function GfrpRebarsPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HEADER WITH REAL AP TECHNOLOGIES 2-WAY SLAB GFRP INSTALLATION */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/site-maharashtra-slab.jpg"
            alt="AP Technologies GFRP 2-way slab distribution reinforcement in Maharashtra"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-95 dark:brightness-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/75 to-[#F8F9FA]/35 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/75 to-[#08090B]/35" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                {"Main Division I // Category A — GFRP Rebars"}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono font-bold uppercase tracking-widest">
              <Link
                href="/gfrp"
                className="inline-flex items-center gap-1.5 text-brand-gray hover:text-brand-offwhite transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> GFRP Division
              </Link>
              <span className="text-brand-border-strong">|</span>
              <Link
                href="/gfrp/profiles"
                className="text-brand-green hover:underline"
              >
                View GFRP Profiles →
              </Link>
            </div>
          </div>

          <div className="max-w-4xl">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              GFRP Rebars
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-green font-semibold tracking-tight mb-6">
              {gfrpConfig.subtitle}
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-2xl font-medium leading-relaxed">
              {gfrpConfig.description}
            </p>
          </div>
        </div>
      </section>

      {/* KEY ICON CHARACTERISTICS */}
      <section className="py-24 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {gfrpConfig.characteristics.map((char) => {
              const Icon = characteristicIcons[char.icon];
              return (
                <SpotlightCard
                  key={char.id}
                  className="border border-brand-border bg-brand-graphite p-6"
                >
                  <div className="h-11 w-11 border border-brand-green/40 bg-brand-green/10 flex items-center justify-center text-brand-green mb-5">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-1">
                    {char.metric}
                  </div>
                  <h2 className="text-base font-black uppercase tracking-wider text-brand-offwhite mb-2">
                    {char.title}
                  </h2>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    {char.description}
                  </p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* PROBLEM & ADVANTAGES WITH REAL PHOTOS */}
      <section className="py-32 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
            <RevealAnimation>
              <div>
                <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-8 border-b border-brand-border pb-6">
                  The Problem with Steel
                </h2>
                <div className="text-brand-gray font-medium leading-relaxed space-y-4 text-lg mb-10">
                  <p>
                    Corrosion of steel is one of the primary deteriorating mechanisms degrading traditionally reinforced concrete elements and shortening infrastructure service life.
                  </p>
                  <p>
                    In chloride-rich, coastal, and chemically aggressive environments, steel oxidation causes internal expansion, concrete cover spalling, and recurring maintenance expenditure. Non-corrosive FRP reinforcement offers an alternative for qualifying concrete elements.
                  </p>
                </div>

                <SpotlightCard
                  spotlightColor="rgba(245, 158, 11, 0.1)"
                  borderColor="rgba(245, 158, 11, 0.4)"
                  className="relative aspect-[16/9] w-full border border-brand-border overflow-hidden"
                >
                  <Image
                    src="/images/ap/steel-corrosion-beam.jpg"
                    alt="Severe steel reinforcement corrosion and spalling concrete beam"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 text-[10px] font-mono uppercase tracking-widest text-brand-amber font-bold">
                    Problem: Concrete Spalling from Corroded Steel Rebars
                  </div>
                </SpotlightCard>
              </div>
            </RevealAnimation>

            <RevealAnimation delay={0.15}>
              <SpotlightCard className="bg-brand-steel border border-brand-border p-10 lg:p-12 shadow-2xl">
                <div className="flex items-center justify-between border-b border-brand-border-strong pb-6 mb-8">
                  <h2 className="text-3xl font-black uppercase tracking-tight text-brand-green">
                    GFRP Rebar Advantages
                  </h2>
                  <span className="font-mono text-xs uppercase tracking-widest text-brand-gray font-bold">
                    Composite Bars
                  </span>
                </div>
                <ul className="space-y-4 mb-10">
                  {gfrpConfig.advantages.map((adv, idx) => (
                    <li key={idx} className="flex items-start">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-brand-green mr-3.5" />
                      <span className="text-brand-offwhite font-medium text-base leading-snug">
                        {adv}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="relative aspect-[21/9] w-full border border-brand-border-strong overflow-hidden group">
                  <Image
                    src="/images/ap/gfrp-sand-coated.jpg"
                    alt="AP Technologies GFRP Composite Rebars"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 text-[10px] font-mono uppercase tracking-widest text-brand-green font-bold">
                    Solution: Non-Corrosive GFRP Concrete Rebars
                  </div>
                </div>
              </SpotlightCard>
            </RevealAnimation>
          </div>
        </div>
      </section>

      {/* ENGINEERED SURFACE OPTIONS */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <GfrpSurfaceGallery />
        </div>
      </section>

      {/* PRODUCT FORMS GALLERY */}
      <section className="py-28 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-12">
            Supplied Rebar Forms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {gfrpConfig.productForms.map((form, i) => (
              <SpotlightCard
                key={form.id}
                className="border border-brand-border bg-brand-steel flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[4/3] border-b border-brand-border-subtle overflow-hidden">
                  <Image
                    src={form.image}
                    alt={form.title}
                    fill
                    className="object-cover object-center"
                  />
                </div>
                <div className="p-5 flex-1">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-1">
                    0{i + 1} • {form.specification}
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-brand-offwhite mb-2">
                    {form.title}
                  </h3>
                  <p className="text-xs text-brand-gray font-medium leading-relaxed">
                    {form.description}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* SPECIAL SECTIONS: FIRE-RESISTANT GFRP & VERTICAL BUILDINGS */}
      <FireResistantSection />
      <VerticalBuildingSection />

      {/* TECHNICAL COMPARISON TABLE */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealAnimation>
            <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-8">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-px w-8 bg-brand-green" />
                  <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                    Centralized Technical Data
                  </span>
                </div>
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                  Steel vs GFRP Rebars
                </h2>
              </div>
            </div>
          </RevealAnimation>

          <SpotlightCard className="overflow-x-auto border border-brand-border bg-brand-graphite">
            <table className="w-full text-left text-brand-offwhite">
              <thead className="bg-brand-steel border-b border-brand-border text-[10px] sm:text-xs font-bold font-mono uppercase tracking-normal sm:tracking-widest">
                <tr>
                  {gfrpConfig.technicalComparison.headers.map((h, i) => (
                    <th
                      key={i}
                      className={`px-2.5 py-5 sm:px-6 ${i > 0 ? "border-l border-brand-border-subtle" : ""}`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle font-mono text-xs sm:text-sm break-words">
                {gfrpConfig.technicalComparison.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-brand-subtle transition-colors">
                    <td className="px-2.5 py-5 sm:px-6 font-bold uppercase tracking-wider text-xs font-sans">
                      {row.property}
                    </td>
                    <td className="px-2.5 py-5 sm:px-6 text-brand-gray font-medium border-l border-brand-border-subtle">
                      {row.steel}
                    </td>
                    <td className="px-2.5 py-5 sm:px-6 text-brand-green font-bold border-l border-brand-border-subtle bg-brand-green/5">
                      {row.gfrp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SpotlightCard>
          <p className="mt-4 text-xs font-mono text-brand-amber leading-relaxed">
            {gfrpConfig.technicalComparison.verificationNote}
          </p>
        </div>
      </section>

      {/* TARGET APPLICATIONS */}
      <section className="py-32 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-16">
            GFRP Rebar Application Sectors
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {applicationsConfig.divisions.map((div) => (
              <SpotlightCard
                key={div.id}
                className="border border-brand-border bg-brand-steel p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-[10px] font-bold tracking-widest text-brand-green mb-3">
                    {`${div.code} // SECTOR`}
                  </div>
                  <h3 className="text-2xl font-black uppercase tracking-wider text-brand-offwhite mb-4 border-b border-brand-border pb-4">
                    {div.title}
                  </h3>
                  <p className="text-sm text-brand-offwhite/90 font-medium mb-6 leading-relaxed">
                    {div.gfrpRole}
                  </p>
                </div>
                <ul className="space-y-2 border-t border-brand-border-subtle pt-4">
                  {div.environments.map((env, i) => (
                    <li key={i} className="text-xs text-brand-gray font-medium flex items-start">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-green mt-1.5 mr-3 shrink-0" />
                      <span>{env}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* LIMITATIONS & STANDARDS */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
            <div>
              <div className="flex items-center gap-4 mb-10 border-b border-brand-border pb-6">
                <ShieldAlert className="h-8 w-8 text-brand-amber shrink-0" />
                <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                  Design Limitations & Considerations
                </h2>
              </div>
              <ul className="space-y-6">
                {gfrpConfig.limitations.map((limit, idx) => (
                  <li
                    key={idx}
                    className="flex items-start bg-brand-graphite p-6 border border-brand-border-subtle border-l-2 border-l-brand-amber"
                  >
                    <span className="text-brand-offwhite font-medium leading-relaxed">{limit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="flex items-center gap-4 mb-10 border-b border-brand-border pb-6">
                <FileText className="h-8 w-8 text-brand-green shrink-0" />
                <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                  Referenced Guidelines & Standards
                </h2>
              </div>
              <ul className="space-y-4">
                {gfrpConfig.standards.map((standard, idx) => (
                  <li
                    key={idx}
                    className="text-brand-gray font-medium border border-brand-border-subtle p-6 flex items-center bg-brand-graphite/60"
                  >
                    <div className="w-2 h-2 bg-brand-green mr-6 shrink-0" />
                    <span className="text-brand-offwhite text-sm">{standard}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-28 bg-brand-graphite text-center">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-10">
            Ready to specify GFRP Rebars <br /> for your concrete structure?
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact?product=gfrp"
              className="group inline-flex items-center justify-center bg-brand-green px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-offwhite shadow-xl"
            >
              <span>Enquire About GFRP Rebars</span>
              <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/gfrp/profiles"
              className="inline-flex items-center justify-center border border-brand-border-strong px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green transition-colors"
            >
              Explore GFRP Profiles
            </Link>
            <Link
              href="/technical"
              className="inline-flex items-center justify-center border border-brand-border-strong px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green transition-colors"
            >
              Preview Datasheets
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
