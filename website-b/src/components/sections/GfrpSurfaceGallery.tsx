"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, Layers } from "lucide-react";
import { gfrpConfig } from "@/config/gfrp";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

export function GfrpSurfaceGallery() {
  const [selectedId, setSelectedId] = useState(gfrpConfig.surfaceOptions[0].id);
  const selected =
    gfrpConfig.surfaceOptions.find((s) => s.id === selectedId) ||
    gfrpConfig.surfaceOptions[0];

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green">
              Bond & Interlock Engineering
            </span>
          </div>
          <h3 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite">
            Engineered Surface Options
          </h3>
          <p className="mt-4 text-brand-gray max-w-2xl font-medium leading-relaxed">
            Surface geometry and coating dictate concrete-to-composite bond strength. Select a surface finish below to inspect the bar profile and bonding mechanism.
          </p>
        </div>

        {/* Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {gfrpConfig.surfaceOptions.map((opt, index) => {
            const active = opt.id === selected.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedId(opt.id)}
                className={`px-4 py-3 text-xs font-mono font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  active
                    ? "bg-brand-green text-brand-graphite border-brand-green shadow-md"
                    : "bg-brand-steel text-brand-gray border-brand-border hover:border-brand-border-strong hover:text-brand-offwhite"
                }`}
              >
                0{index + 1} / {opt.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Side-by-Side Showcase */}
      <SpotlightCard className="border border-brand-border bg-brand-steel">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Close-up Authentic Photograph */}
          <div className="lg:col-span-7 relative min-h-[340px] sm:min-h-[440px] bg-brand-graphite border-b lg:border-b-0 lg:border-r border-brand-border overflow-hidden">
            <Image
              key={selected.image}
              src={selected.image}
              alt={selected.name}
              fill
              className="object-cover object-center transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 pointer-events-none" />
            <div className="absolute top-4 left-4 bg-brand-graphite/90 backdrop-blur-md border border-brand-border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-green flex items-center gap-2">
              <Layers className="h-3.5 w-3.5" />
              <span>{selected.tag}</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-white/85 uppercase tracking-wider">
              <span>AP Technologies — Real Bar Profile Reference</span>
              {selected.specStatus === "VERIFIED_PHOTO" && (
                <span className="flex items-center gap-1 text-brand-green font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Documented Profile
                </span>
              )}
            </div>
          </div>

          {/* Technical Explanation Panel */}
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green mb-3">
                Surface Finish Detail
              </div>
              <h4 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-6">
                {selected.name}
              </h4>
              <p className="text-brand-gray font-medium leading-relaxed mb-8">
                {selected.summary}
              </p>

              <div className="space-y-5 border-t border-brand-border pt-6">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-brand-gray mb-1">
                    Concrete Bonding Mechanism
                  </span>
                  <p className="text-sm font-medium text-brand-offwhite">
                    {selected.bondingMechanism}
                  </p>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-brand-gray mb-1">
                    Application Context
                  </span>
                  <p className="text-sm font-medium text-brand-offwhite">
                    {selected.applicationNote}
                  </p>
                </div>

                {selected.specNote && (
                  <div className="p-4 border border-brand-amber/40 bg-brand-amber/10 flex items-start gap-3">
                    <Info className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                    <p className="text-xs font-mono text-brand-offwhite leading-relaxed">
                      Technical Specification Note: Exact braiding pattern geometry and pullout bond values are confirmed directly with AP Technologies engineering prior to project production.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-brand-border">
              <Link
                href="/contact"
                className="group inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
              >
                <span>Enquire About Surface Profiles</span>
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
