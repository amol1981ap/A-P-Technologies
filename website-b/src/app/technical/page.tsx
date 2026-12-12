import { Metadata } from "next";
import { TechnicalResourceClient } from "@/components/sections/TechnicalResourceClient";
import { SteelVsGfrpCalculator } from "@/components/sections/SteelVsGfrpCalculator";

export const metadata: Metadata = {
  title: "Technical Center & Datasheet Previews",
  description:
    "Preview and download AP Technologies GFRP brochures, technical profiles, design standards (IS 18256, IRC 137, ASTM D7957, SP 149), and material comparisons.",
};

export default function TechnicalPage() {
  return (
    <div className="flex flex-col w-full min-h-screen bg-brand-graphite">
      {/* HEADER */}
      <section className="relative pt-40 pb-20 lg:pt-52 lg:pb-28 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 bg-brand-steel z-0" />
        <div className="absolute inset-0 bg-grid opacity-30 z-10 pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-mono uppercase tracking-widest text-brand-green font-bold">
                Standards, Datasheets & In-Browser PDF Reader
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              Technical Center
            </h1>
            <p className="text-xl lg:text-2xl text-brand-gray max-w-3xl font-medium leading-relaxed">
              Read AP Technologies datasheets and technical presentations directly in your browser using the <span className="text-brand-green font-bold">Preview</span> reader, or download documents for engineering submittal.
            </p>
          </div>
        </div>
      </section>

      {/* INTERACTIVE DOCUMENT PREVIEW + DATASHEET LIBRARY */}
      <section className="py-20 sm:py-24 bg-brand-graphite flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <TechnicalResourceClient />
          <div className="mt-20">
            <SteelVsGfrpCalculator />
          </div>
        </div>
      </section>
    </div>
  );
}
