import Image from "next/image";
import Link from "next/link";
import { Building2, ArrowRight, Compass, CheckCircle2 } from "lucide-react";
import { gfrpConfig } from "@/config/gfrp";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export function VerticalBuildingSection() {
  const { verticalBuildingConfig } = gfrpConfig;

  return (
    <section
      id="vertical-buildings"
      className="py-32 bg-brand-graphite border-b border-brand-border relative overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          {/* Left Content */}
          <div className="lg:col-span-6">
            <RevealAnimation>
              <div className="flex items-center gap-3 mb-6">
                <div className="h-px w-8 bg-brand-green" />
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Vertical Structural Applications</span>
                </span>
              </div>

              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.92] mb-8">
                {verticalBuildingConfig.headline}
              </h2>

              <p className="text-lg text-brand-offwhite/90 font-medium leading-relaxed mb-6">
                {verticalBuildingConfig.verticalExclusivityApproved
                  ? verticalBuildingConfig.companyPositioningClaim
                  : "AP Technologies engineers specialized GFRP reinforcement frameworks for permitted vertical building configurations, combining non-corrosive composite detailing with formal structural engineering consultation."}
              </p>

              <p className="text-base text-brand-gray font-medium leading-relaxed mb-8">
                {verticalBuildingConfig.verifiedBaselineFromPdf}
              </p>

              {/* Engineering Parameters */}
              <div className="space-y-3 border-t border-brand-border pt-6 mb-10">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green mb-2">
                  Mandatory Engineering Scope
                </div>
                {verticalBuildingConfig.engineeringConsiderations.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-sm font-medium text-brand-offwhite">
                    <CheckCircle2 className="h-4 w-4 text-brand-green shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4">
                <Link
                  href="/contact?product=vertical-buildings"
                  className="group inline-flex items-center bg-brand-green px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-all shadow-lg"
                >
                  <span>Consult Our Technical Team</span>
                  <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </RevealAnimation>
          </div>

          {/* Right Vertical Architectural Composition using REAL Maharashtra Site Photos */}
          <div className="lg:col-span-6">
            <RevealAnimation delay={0.15}>
              <div className="grid grid-cols-12 gap-4">
                {/* Tall Vertical Column Photo */}
                <SpotlightCard className="col-span-6 relative aspect-[3/5] border border-brand-border bg-brand-steel overflow-hidden">
                  <Image
                    src="/images/ap/site-maharashtra-column.jpg"
                    alt="Vertical RCC column cage combining composite reinforcement in Maharashtra"
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <span className="block font-mono text-[9px] font-bold uppercase tracking-widest text-brand-green mb-1">
                      Maharashtra Site
                    </span>
                    <span className="block text-xs font-bold uppercase tracking-wider text-white">
                      Column Reinforcement Cage
                    </span>
                  </div>
                </SpotlightCard>

                {/* Right Stacked Slab & Engineering Callout */}
                <div className="col-span-6 flex flex-col gap-4">
                  <SpotlightCard className="relative flex-1 min-h-[220px] border border-brand-border bg-brand-steel overflow-hidden">
                    <Image
                      src="/images/ap/site-maharashtra-slab.jpg"
                      alt="2-Way concrete slab distribution GFRP reinforcement in Maharashtra"
                      fill
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <span className="block font-mono text-[9px] font-bold uppercase tracking-widest text-brand-green mb-1">
                        Maharashtra Site
                      </span>
                      <span className="block text-xs font-bold uppercase tracking-wider text-white">
                        2-Way Slab Distribution Mesh
                      </span>
                    </div>
                  </SpotlightCard>

                  <div className="border border-brand-border bg-brand-steel p-6 flex flex-col justify-between">
                    <div className="flex items-center gap-2 text-brand-green font-mono text-xs font-bold uppercase tracking-widest mb-2">
                      <Compass className="h-4 w-4" />
                      <span>Design Scope</span>
                    </div>
                    <div className="text-2xl font-black uppercase tracking-tight text-brand-offwhite mb-1">
                      G + 3 Framework
                    </div>
                    <p className="text-xs text-brand-gray font-medium leading-relaxed">
                      Documented building baseline subject to structural design review, fixed framework calculations, and applicable BIS/ACI guidance.
                    </p>
                  </div>
                </div>
              </div>
            </RevealAnimation>
          </div>
        </div>
      </div>
    </section>
  );
}
