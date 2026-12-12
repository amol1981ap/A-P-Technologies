import Link from "next/link";
import { Flame, ShieldCheck, FileCheck2, ArrowRight } from "lucide-react";
import { gfrpConfig } from "@/config/gfrp";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export function FireResistantSection() {
  const { fireResistantConfig } = gfrpConfig;

  return (
    <section
      id="fire-resistant-gfrp"
      className="py-28 bg-brand-steel border-b border-brand-border relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <SpotlightCard
          spotlightColor="rgba(245, 158, 11, 0.08)"
          borderColor="rgba(245, 158, 11, 0.35)"
          className="border border-brand-border bg-brand-graphite p-8 sm:p-12 lg:p-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7">
              <RevealAnimation>
                <div className="inline-flex items-center gap-2.5 px-3 py-1.5 border border-brand-amber/40 bg-brand-amber/10 text-brand-amber font-mono text-[11px] font-bold uppercase tracking-widest mb-8">
                  <Flame className="h-4 w-4" />
                  <span>Specialized GFRP Development</span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.95] mb-6">
                  {fireResistantConfig.headline}
                </h2>

                <p className="text-lg text-brand-offwhite/90 font-medium leading-relaxed mb-6">
                  {fireResistantConfig.fireClaimApproved
                    ? fireResistantConfig.companyPositioningClaim
                    : "Fire-resistant GFRP technology — technical validation and product details available on request."}
                </p>

                <p className="text-base text-brand-gray font-medium leading-relaxed mb-8">
                  {fireResistantConfig.conservativePublicSummary}
                </p>

                <div className="border-l-2 border-brand-amber pl-5 py-1 text-sm text-brand-gray font-medium">
                  <strong className="text-brand-offwhite uppercase font-mono text-xs tracking-wider block mb-1">
                    Documented Baseline Consideration
                  </strong>
                  {fireResistantConfig.verifiedLimitationsFromPdf}
                </div>
              </RevealAnimation>
            </div>

            {/* Right Technical Validation & Submittal Box */}
            <div className="lg:col-span-5 space-y-6">
              <div className="border border-brand-border bg-brand-steel p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-brand-border pb-4 mb-6">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite">
                    <FileCheck2 className="h-4 w-4 text-brand-amber" />
                    <span>Submittal & Fire Validation Scope</span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-brand-amber font-bold">
                    On Request
                  </span>
                </div>

                <ul className="space-y-4 text-sm text-brand-gray font-medium">
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                    <span>Applicable fire-test standard and third-party test report</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                    <span>Tested exposure temperature curve and duration thresholds</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                    <span>Flame-retardant additive & surface protection specifications</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                    <span>Required concrete cover & structural stability detailing</span>
                  </li>
                </ul>

                <div className="mt-8 pt-6 border-t border-brand-border">
                  <Link
                    href="/contact?product=fire-resistant-gfrp"
                    className="group w-full flex items-center justify-between bg-brand-amber px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
                  >
                    <span>Request Fire-Test Documentation</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
