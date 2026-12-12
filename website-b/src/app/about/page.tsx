import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building, Award, Shield, MapPin, UserCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export const metadata: Metadata = {
  title: "About Us — Advanced Composite & Structural Solutions",
  description:
    "Led by Amol Patil (VJTI Mumbai), AP Technologies manufactures GFRP & Basalt composite reinforcement and provides CFRP structural strengthening solutions.",
};

export default function AboutPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HEADER */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 bg-brand-steel z-0" />
        <div className="absolute inset-0 bg-grid opacity-30 z-10 pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-mono uppercase tracking-widest text-brand-green font-bold">
                Company Overview & Leadership
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              Engineering <br /> The Future.
            </h1>
            <p className="text-xl lg:text-2xl text-brand-gray max-w-3xl font-medium leading-relaxed">
              Operating across advanced composite reinforcement (GFRP & Basalt) and structural strengthening / rehabilitation systems (CFRP).
            </p>
          </div>
        </div>
      </section>

      {/* CORE IDENTITY */}
      <section className="py-28 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            <RevealAnimation className="lg:col-span-7">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="h-px w-8 bg-brand-green" />
                  <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                    Corporate & Technical Identity
                  </span>
                </div>
                <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-8">
                  {siteConfig.name}
                </h2>
                <div className="text-brand-gray font-medium leading-relaxed space-y-5 text-lg">
                  <p>{siteConfig.description}</p>
                  <p>
                    Headquartered in Kolhapur, Maharashtra, AP Technologies operates at the intersection of technical composite textiles and civil structural engineering—manufacturing Glass Fibre Reinforced Polymer (GFRP) and Basalt Fibre Reinforced Polymer (BFRP) rebars, while delivering CFRP reinforcement products and external structural strengthening methodologies.
                  </p>
                  <p>
                    Our technical product specifications reference Indian and international standards including BIS IS 18256:2023, IRC 137:2022, ASTM D7957, ACI 440, and SP 149:2026 guidelines.
                  </p>
                </div>
              </div>
            </RevealAnimation>

            <div className="lg:col-span-5 space-y-6">
              <SpotlightCard className="bg-brand-steel p-8 border border-brand-border">
                <div className="flex items-center gap-3 text-brand-green font-mono text-xs font-bold uppercase tracking-widest mb-4">
                  <UserCheck className="h-4 w-4" />
                  <span>Technical Leadership</span>
                </div>
                <div className="text-2xl font-black uppercase tracking-tight text-brand-offwhite mb-1">
                  {siteConfig.founder.name}
                </div>
                <p className="text-sm text-brand-gray font-medium leading-relaxed">
                  {siteConfig.founder.credentials}
                </p>
              </SpotlightCard>

              <SpotlightCard className="bg-brand-steel p-8 border border-brand-border">
                <div className="flex items-center gap-3 text-brand-green font-mono text-xs font-bold uppercase tracking-widest mb-4">
                  <Building className="h-4 w-4" />
                  <span>Manufacturing & Corporate HQ</span>
                </div>
                <p className="text-sm font-bold text-brand-offwhite leading-relaxed mb-4">
                  {siteConfig.contact.address}
                </p>
                <div className="text-xs font-mono text-brand-gray pt-3 border-t border-brand-border">
                  GSTIN: {siteConfig.contact.gst}
                </div>
              </SpotlightCard>

              <SpotlightCard className="bg-brand-steel p-8 border border-brand-border">
                <div className="flex items-center gap-3 text-brand-amber font-mono text-xs font-bold uppercase tracking-widest mb-4">
                  <MapPin className="h-4 w-4" />
                  <span>Operational Presence</span>
                </div>
                <p className="text-sm font-bold text-brand-offwhite leading-relaxed">
                  {siteConfig.contact.locations.join(" • ")}
                </p>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>

      {/* VISION & MISSION */}
      <section className="py-28 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <SpotlightCard
              spotlightColor="rgba(196, 232, 52, 0.08)"
              className="p-10 lg:p-14 border border-brand-border bg-brand-graphite"
            >
              <div className="flex items-center gap-3 mb-6">
                <Award className="h-6 w-6 text-brand-green" />
                <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                  Engineering Focus
                </h3>
              </div>
              <div className="h-px w-full bg-brand-border-strong mb-8" />
              <p className="text-brand-gray text-lg font-medium leading-relaxed">
                To advance corrosion-resistant composite reinforcement (GFRP & Basalt) for new civil infrastructure while engineering reliable external CFRP strengthening interventions that extend the service life of existing structures without unnecessary demolition.
              </p>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              className="p-10 lg:p-14 border border-brand-border bg-brand-graphite"
            >
              <div className="flex items-center gap-3 mb-6">
                <Shield className="h-6 w-6 text-brand-amber" />
                <h3 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite">
                  Technical Integrity
                </h3>
              </div>
              <div className="h-px w-full bg-brand-border-strong mb-8" />
              <p className="text-brand-gray text-lg font-medium leading-relaxed">
                Composite systems differ structurally from mild steel in stiffness, ductility, and site fabrication. Every project requires accurate material selection, structural engineer review, and verified test documentation.
              </p>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-28 bg-brand-graphite text-center">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-10">
            Consult with our engineering team
          </h2>
          <Link
            href="/contact"
            className="group inline-flex items-center justify-center bg-brand-offwhite px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-green shadow-xl"
          >
            <span>Talk to an Engineer</span>
            <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </div>
  );
}
