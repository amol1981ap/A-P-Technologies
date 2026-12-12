"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Droplets,
  Route,
  Anchor,
  Building2,
  Landmark,
  ArrowRight,
  Shield,
  Layers,
} from "lucide-react";
import { applicationsConfig, ApplicationDivision } from "@/config/applications";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

const iconMap = {
  bridge: Landmark,
  droplet: Droplets,
  road: Route,
  ship: Anchor,
  building: Building2,
};

export function ApplicationDivisionsSection() {
  const [activeId, setActiveId] = useState<string>(applicationsConfig.divisions[0].id);

  const activeDivision: ApplicationDivision =
    applicationsConfig.divisions.find((d) => d.id === activeId) ||
    applicationsConfig.divisions[0];

  const ActiveIcon = iconMap[activeDivision.icon];

  return (
    <section className="py-32 bg-brand-steel border-b border-brand-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="max-w-4xl mb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-px w-8 bg-brand-green" />
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green">
              {applicationsConfig.eyebrow}
            </span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.95] mb-6">
            Engineered For Infrastructure. <br />
            <span className="text-brand-gray">Designed For Structural Performance.</span>
          </h2>
          <p className="text-lg text-brand-gray font-medium leading-relaxed max-w-3xl">
            {applicationsConfig.intro}
          </p>
        </div>

        {/* Category Selector Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-12">
          {applicationsConfig.divisions.map((div) => {
            const Icon = iconMap[div.icon];
            const isActive = div.id === activeDivision.id;
            return (
              <button
                key={div.id}
                type="button"
                onClick={() => setActiveId(div.id)}
                className={`group text-left p-5 border transition-all cursor-pointer flex flex-col justify-between min-h-[120px] ${
                  isActive
                    ? "bg-brand-graphite border-brand-green shadow-lg"
                    : "bg-brand-graphite/40 border-brand-border hover:border-brand-border-strong hover:bg-brand-graphite/80"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <Icon
                    className={`h-5 w-5 ${
                      isActive ? "text-brand-green" : "text-brand-gray group-hover:text-brand-offwhite"
                    }`}
                  />
                  <span className="font-mono text-[10px] font-bold tracking-widest text-brand-gray">
                    {div.code}
                  </span>
                </div>
                <div
                  className={`text-xs font-black uppercase tracking-wider leading-tight ${
                    isActive ? "text-brand-offwhite" : "text-brand-gray group-hover:text-brand-offwhite"
                  }`}
                >
                  {div.title}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Division Detail Panel */}
        <SpotlightCard className="border border-brand-border bg-brand-graphite p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Info & Dual Role Comparison */}
            <div className="lg:col-span-6 space-y-8">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <ActiveIcon className="h-6 w-6 text-brand-green" />
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green">
                    {`Sector ${activeDivision.code} // Application Scope`}
                  </span>
                </div>
                <h3 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-2">
                  {activeDivision.title}
                </h3>
                <p className="text-brand-gray font-medium">{activeDivision.subtitle}</p>
              </div>

              {/* Environments List */}
              <div className="border-t border-b border-brand-border py-6">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-gray mb-4">
                  Targeted Structural Elements
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeDivision.environments.map((env, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-sm font-medium text-brand-offwhite"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-green mt-1.5 shrink-0" />
                      <span>{env}</span>
                    </li>
                  ))}
                </ul>
                {activeDivision.standardReference && (
                  <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 border border-brand-green/40 bg-brand-green/10 text-[11px] font-mono font-bold uppercase tracking-wider text-brand-green">
                    Referenced Standard: {activeDivision.standardReference}
                  </div>
                )}
              </div>

              {/* Clear Differentiation: GFRP vs CFRP */}
              <div className="grid grid-cols-1 gap-4">
                <div className="p-6 border border-brand-green/30 bg-brand-steel">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-4 w-4 text-brand-green" />
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-green">
                      GFRP Role — New Construction Reinforcement
                    </span>
                  </div>
                  <p className="text-sm text-brand-offwhite/90 font-medium leading-relaxed">
                    {activeDivision.gfrpRole}
                  </p>
                </div>

                <div className="p-6 border border-brand-amber/30 bg-brand-steel">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="h-4 w-4 text-brand-amber" />
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                      CFRP Role — Existing Structure Strengthening
                    </span>
                  </div>
                  <p className="text-sm text-brand-offwhite/90 font-medium leading-relaxed">
                    {activeDivision.cfrpRole}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/gfrp"
                  className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
                >
                  <span>Explore GFRP Systems</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  href="/strengthening"
                  className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:text-brand-offwhite transition-colors"
                >
                  <span>Explore CFRP Strengthening</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right Dual Authentic Photographs */}
            <div className="lg:col-span-6 grid grid-cols-1 gap-6">
              <div className="relative aspect-[16/10] border border-brand-border overflow-hidden bg-brand-steel group">
                <Image
                  key={activeDivision.primaryImage}
                  src={activeDivision.primaryImage}
                  alt={activeDivision.primaryImageCaption}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                    {activeDivision.primaryImageCaption}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 bg-brand-green text-brand-graphite text-[9px] font-mono font-bold uppercase">
                    {activeDivision.primaryImageTag ?? "GFRP"}
                  </span>
                </div>
              </div>

              <div className="relative aspect-[16/10] border border-brand-border overflow-hidden bg-brand-steel group">
                <Image
                  key={activeDivision.secondaryImage}
                  src={activeDivision.secondaryImage}
                  alt={activeDivision.secondaryImageCaption}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                    {activeDivision.secondaryImageCaption}
                  </span>
                  <span
                    className={`shrink-0 px-2 py-0.5 text-brand-graphite text-[9px] font-mono font-bold uppercase ${
                      activeDivision.secondaryImageTag?.startsWith("GFRP") ? "bg-brand-green" : "bg-brand-amber"
                    }`}
                  >
                    {activeDivision.secondaryImageTag ?? "APPLICATION / CFRP"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
