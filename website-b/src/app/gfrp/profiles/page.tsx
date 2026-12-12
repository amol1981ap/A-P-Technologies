import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { gfrpProfilesConfig } from "@/config/profiles";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export const metadata: Metadata = {
  title: "GFRP Profiles — Pultruded Structural Sections & Systems",
  description: gfrpProfilesConfig.description,
};

export default function GfrpProfilesPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HERO WITH AUTHENTIC FRP STRUCTURAL GREENHOUSE PROFILE PHOTOGRAPH */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/profile-greenhouse.jpg"
            alt="AP Technologies pultruded Glass FRP structural greenhouse framework"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-95 dark:brightness-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/80 to-[#F8F9FA]/40 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/40" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                {"Main Division I // Category B — GFRP Profiles"}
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
                href="/gfrp/rebars"
                className="text-brand-green hover:underline"
              >
                View GFRP Rebars →
              </Link>
            </div>
          </div>

          <div className="max-w-4xl">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              {gfrpProfilesConfig.divisionTitle}
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-green font-semibold tracking-tight mb-6">
              {gfrpProfilesConfig.subtitle}
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-3xl font-medium leading-relaxed">
              {gfrpProfilesConfig.description}
            </p>
          </div>
        </div>
      </section>

      {/* DOCUMENTED PROPERTIES STRIP */}
      <section className="py-24 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-3">
              {"Verified Source Properties // Mild Steel Replacement"}
            </div>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
              Documented FRP Profile Characteristics
            </h2>
            <p className="text-brand-gray font-medium leading-relaxed">
              {gfrpProfilesConfig.verifiedCapabilitiesSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {gfrpProfilesConfig.documentedProperties.map((prop, idx) => (
              <SpotlightCard
                key={idx}
                className="border border-brand-border bg-brand-graphite p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-gray mb-2">
                    0{idx + 1} • {prop.label}
                  </div>
                  <div className="text-xl font-black uppercase tracking-tight text-brand-green mb-4">
                    {prop.value}
                  </div>
                </div>
                <p className="text-xs text-brand-gray font-medium leading-relaxed border-t border-brand-border-subtle pt-4">
                  {prop.note}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* PROFILE PRODUCT CATEGORIES & ENGINEERING VISUALS */}
      <section className="py-32 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealAnimation>
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-4">
                <Layers className="h-5 w-5 text-brand-green" />
                <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                  Profile Product Lineup
                </span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
                Structural Sections & Fabricated Systems
              </h2>
            </div>
          </RevealAnimation>

          <div className="space-y-12">
            {gfrpProfilesConfig.profileTypes.map((profile, idx) => (
              <SpotlightCard
                key={profile.id}
                className="border border-brand-border bg-brand-steel overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-[360px] border-b lg:border-b-0 lg:border-r border-brand-border bg-brand-graphite">
                    {profile.image && (
                      <Image
                        src={profile.image}
                        alt={profile.imageCaption || profile.name}
                        fill
                        className="object-cover object-center"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none" />
                    {profile.imageCaption && (
                      <div className="absolute bottom-3 left-4 right-4 text-[10px] font-mono uppercase tracking-widest text-brand-green font-bold">
                        {profile.imageCaption}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-4 border-b border-brand-border-subtle pb-4 mb-6">
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green">
                          0{idx + 1} • {profile.category}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-brand-gray border border-brand-border px-2.5 py-1">
                          Glass FRP Pultrusion
                        </span>
                      </div>
                      <h3 className="text-2xl lg:text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                        {profile.name}
                      </h3>
                      <p className="text-brand-gray font-medium leading-relaxed mb-8">
                        {profile.description}
                      </p>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-offwhite mb-3">
                        Documented Applications
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {profile.applications.map((app, i) => (
                          <li key={i} className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                            <Check className="h-4 w-4 text-brand-green mt-0.5 mr-2.5 shrink-0" />
                            <span>{app}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>

          {/* ADDITIONAL VERIFIED FIELD GALLERY */}
          <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <SpotlightCard className="lg:col-span-7 border border-brand-border bg-brand-steel overflow-hidden">
              <div className="relative aspect-[16/9]">
                <Image
                  src="/images/ap/profile-frp-scaffolding-wide.jpg"
                  alt="Full-scale modular non-conductive FRP scaffolding facade setup"
                  fill
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 text-[10px] font-mono uppercase tracking-widest text-brand-green font-bold">
                  Full-Height Modular Non-Conductive FRP Scaffolding Deployment
                </div>
              </div>
            </SpotlightCard>

            <SpotlightCard className="lg:col-span-5 border border-brand-border bg-brand-steel p-8 flex flex-col justify-between">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-3">
                  {"Structural Profiles // Distinct from Rebars"}
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                  FRP vs Conventional Mild Steel (MS)
                </h3>
                <p className="text-sm text-brand-gray font-medium leading-relaxed mb-6">
                  Where GFRP Rebars reinforce poured concrete internally, GFRP Profiles act directly as above-ground primary or secondary structural framing members—eliminating rust, painting cycles, and electrical conduction hazards.
                </p>
              </div>
              <Link
                href="/gfrp/rebars"
                className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:underline"
              >
                Compare with Concrete GFRP Rebars <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Link>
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
                  Engineering Data
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight text-brand-offwhite">
                  Profile Section Data — Available on Request
                </h2>
                <p className="text-sm text-brand-gray font-medium mt-2">
                  Detailed section data for each profile is issued by the AP Technologies engineering desk against a project enquiry. Request any of the following:
                </p>
              </div>
            </div>

            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {gfrpProfilesConfig.missingSpecificationsDisclosure.map((item, i) => (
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
            Specify Pultruded GFRP Profiles <br /> for Your Facility or Shed
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact?product=gfrp-profiles"
              className="group inline-flex items-center justify-center bg-brand-green px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-offwhite shadow-xl"
            >
              <span>Enquire About GFRP Profiles</span>
              <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/technical"
              className="inline-flex items-center justify-center border border-brand-border-strong px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green transition-colors"
            >
              View Profile Presentation PDF
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
