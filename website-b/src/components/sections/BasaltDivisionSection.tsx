import Link from "next/link";
import { ArrowRight, Mountain, Sparkles, CameraOff } from "lucide-react";
import { basaltConfig } from "@/config/basalt";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export function BasaltDivisionSection() {
  return (
    <section
      id="basalt"
      className="py-32 bg-brand-graphite border-b border-brand-border relative overflow-hidden"
    >
      {/* Subtle Volcanic / Mineral Texture Accent */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-brand-amber/5 to-transparent pointer-events-none" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Division Header */}
        <RevealAnimation>
          <div className="max-w-4xl mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-8 bg-brand-amber" />
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-amber">
                {basaltConfig.eyebrow}
              </span>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-brand-offwhite leading-[0.95] mb-6">
              Another Fibre. <br />
              <span className="text-brand-amber">Another Engineering Possibility.</span>
            </h2>
            <p className="text-xl text-brand-gray font-medium leading-relaxed max-w-3xl">
              {basaltConfig.description}
            </p>
          </div>
        </RevealAnimation>

        {/* Main Division Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch mb-16">
          {/* Left: Honest Mineral Asset Card (Not Substituting GFRP Photo) */}
          <div className="lg:col-span-5 flex flex-col">
            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.08)"
              borderColor="rgba(245, 158, 11, 0.35)"
              className="flex-1 border border-brand-border bg-brand-steel p-8 sm:p-10 flex flex-col justify-between min-h-[380px]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-brand-border pb-4 mb-8">
                  <div className="flex items-center gap-2 text-brand-amber font-mono text-xs font-bold uppercase tracking-widest">
                    <Mountain className="h-4 w-4" />
                    <span>BFRP Mineral Profile</span>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-brand-gray">
                    SEPARATE LINE
                  </span>
                </div>

                {/* Architectural Vector / Blueprint Representation */}
                <div className="border border-dashed border-brand-amber/40 bg-brand-graphite/80 p-8 text-center space-y-4 my-4">
                  <div className="mx-auto w-14 h-14 border border-brand-amber/40 bg-brand-amber/10 flex items-center justify-center text-brand-amber">
                    <CameraOff className="h-6 w-6" />
                  </div>
                  <div className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                    Basalt Rebar Photography
                  </div>
                  <p className="text-xs text-brand-gray leading-relaxed max-w-xs mx-auto font-mono">
                    {basaltConfig.missingAssetNotice}
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-brand-border flex items-center justify-between text-xs font-mono text-brand-gray">
                <span>Feedstock: Natural Basalt Rock</span>
                <span className="text-brand-amber font-bold">Dark Volcanic Fibre</span>
              </div>
            </SpotlightCard>
          </div>

          {/* Right: Characteristics & Applications */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {basaltConfig.materialCharacteristics.map((char, idx) => (
                <SpotlightCard
                  key={idx}
                  spotlightColor="rgba(245, 158, 11, 0.08)"
                  borderColor="rgba(245, 158, 11, 0.35)"
                  className="border border-brand-border bg-brand-steel p-6"
                >
                  <div className="font-mono text-[10px] font-bold text-brand-amber mb-3">
                    {`0${idx + 1} // BFRP PROPERTY`}
                  </div>
                  <h3 className="text-base font-black uppercase tracking-wider text-brand-offwhite mb-2">
                    {char.title}
                  </h3>
                  <p className="text-sm text-brand-gray font-medium leading-relaxed">
                    {char.description}
                  </p>
                </SpotlightCard>
              ))}
            </div>

            <div className="border border-brand-border bg-brand-steel p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-brand-offwhite mb-2">
                  <Sparkles className="h-4 w-4 text-brand-amber" />
                  <span>Target Basalt Applications</span>
                </div>
                <p className="text-sm text-brand-gray font-medium">
                  {basaltConfig.suitableApplications.join(" • ")}
                </p>
              </div>
              <Link
                href="/contact?product=basalt"
                className="shrink-0 group inline-flex items-center justify-center bg-brand-amber px-6 py-4 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors"
              >
                <span>{basaltConfig.ctaText}</span>
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>

        {/* GFRP vs BFRP Architectural Comparison Table */}
        <SpotlightCard className="border border-brand-border bg-brand-steel overflow-hidden">
          <div className="px-8 py-6 border-b border-brand-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-brand-graphite/40">
            <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite">
              Material Distinction: GFRP vs BFRP
            </h3>
            <span className="font-mono text-[11px] uppercase tracking-widest text-brand-amber">
              BFRP Specs On Request
            </span>
          </div>
          {/* Phones: one card per parameter instead of a three-column table that needs sideways scrolling */}
          <dl className="sm:hidden divide-y divide-brand-border-subtle">
            {basaltConfig.gfrpVsBfrpComparison.map((row, i) => (
              <div key={i} className="px-6 py-5 space-y-3">
                <dt className="text-sm font-bold text-brand-offwhite">{row.dimension}</dt>
                <dd className="text-sm font-medium">
                  <span className="block text-[10px] font-mono uppercase tracking-widest text-brand-green mb-1">
                    GFRP (Glass Fibre)
                  </span>
                  <span className="text-brand-gray">{row.gfrp}</span>
                </dd>
                <dd className="text-sm font-medium">
                  <span className="block text-[10px] font-mono uppercase tracking-widest text-brand-amber mb-1">
                    BFRP (Basalt Fibre)
                  </span>
                  <span className="text-brand-offwhite">{row.bfrp}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-brand-border text-[11px] font-mono uppercase tracking-widest text-brand-gray bg-brand-graphite/20">
                <tr>
                  <th className="px-6 py-4">Comparison Parameter</th>
                  <th className="px-6 py-4 border-l border-brand-border-subtle text-brand-green">
                    GFRP (Glass Fibre)
                  </th>
                  <th className="px-6 py-4 border-l border-brand-border-subtle text-brand-amber">
                    BFRP (Basalt Fibre)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle text-sm">
                {basaltConfig.gfrpVsBfrpComparison.map((row, i) => (
                  <tr key={i} className="hover:bg-brand-subtle transition-colors">
                    <td className="px-6 py-5 font-bold text-brand-offwhite">{row.dimension}</td>
                    <td className="px-6 py-5 text-brand-gray border-l border-brand-border-subtle font-medium">
                      {row.gfrp}
                    </td>
                    <td className="px-6 py-5 text-brand-offwhite border-l border-brand-border-subtle font-medium">
                      {row.bfrp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
