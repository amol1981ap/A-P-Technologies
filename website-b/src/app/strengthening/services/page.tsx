import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  AlertTriangle,
  Settings,
  Layers,
  Building2,
  ClipboardCheck,
} from "lucide-react";
import { strengtheningConfig } from "@/config/strengthening";
import { cfrpConfig } from "@/config/cfrp";
import { projectsConfig } from "@/config/projects";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

const services = strengtheningConfig.buildingServices;
const externalCfrpSystems = cfrpConfig.reinforcementProducts.filter(
  (item) => item.id !== "cfrp-rebars"
);
const featuredStrengtheningProjects = projectsConfig
  .filter((p) => p.sourceDivision === "CFRP & Rehabilitation" && p.image)
  .slice(0, 4);

export const metadata: Metadata = {
  title: "Building Repairing & Structural Strengthening Services",
  description: services.description,
};

export default function StrengtheningServicesPage() {
  return (
    <div className="flex flex-col w-full bg-brand-graphite">
      {/* HERO WITH AUTHENTIC CFRP SITE STRENGTHENING PHOTO */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ap/cfrp-mumbai-beam.jpg"
            alt="AP Technologies CFRP structural building repair and beam strengthening execution"
            fill
            priority
            className="object-cover object-center opacity-100 brightness-90 dark:brightness-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/80 to-[#F8F9FA]/40 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#08090B] via-[#08090B]/80 to-[#08090B]/40" />
        </div>
        <div className="absolute inset-0 bg-grid opacity-25 z-10 pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-brand-amber" />
              <span className="text-xs font-bold font-mono uppercase tracking-widest text-brand-amber">
                {"Main Division II // Category B — Engineering & Execution Services"}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono font-bold uppercase tracking-widest">
              <Link
                href="/strengthening"
                className="inline-flex items-center gap-1.5 text-brand-gray hover:text-brand-offwhite transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Strengthening Division
              </Link>
              <span className="text-brand-border-strong">|</span>
              <Link
                href="/strengthening/cfrp-rebars"
                className="text-brand-amber hover:underline"
              >
                View CFRP Rebars →
              </Link>
            </div>
          </div>

          <div className="max-w-4xl">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              {services.title}
            </h1>
            <p className="text-2xl lg:text-3xl text-brand-amber font-semibold tracking-tight mb-6">
              {services.subtitle}
            </p>
            <p className="text-lg lg:text-xl text-brand-offwhite/90 max-w-3xl font-medium leading-relaxed mb-10">
              {services.description}
            </p>

            {/* VISUAL 5-STAGE WORKFLOW RIBBON */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {services.stages.map((stage) => (
                <a
                  key={stage.id}
                  href={`#${stage.id}`}
                  className="border border-brand-border bg-brand-graphite/85 backdrop-blur-sm p-3.5 hover:border-brand-amber transition-colors"
                >
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                    Stage {stage.stageNumber}
                  </div>
                  <div className="text-xs font-black uppercase tracking-tight text-brand-offwhite">
                    {stage.shortTitle}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* COMPLETE 5-STAGE END-TO-END PROCESS */}
      <section className="py-32 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealAnimation>
            <div className="max-w-3xl mb-16">
              <div className="flex items-center gap-3 mb-4">
                <ClipboardCheck className="h-5 w-5 text-brand-amber" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                  End-to-End Turnkey Rehabilitation Lifecycle
                </span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                From NDT Diagnosis to Complete Strengthening
              </h2>
              <p className="text-brand-gray font-medium leading-relaxed">
                AP Technologies executes structural repair as a continuous engineering discipline—uniting field condition testing, formal structural audits, retrofit consultancy, substrate rehabilitation, and composite strengthening.
              </p>
            </div>
          </RevealAnimation>

          <div className="space-y-10">
            {services.stages.map((stage) => (
              <SpotlightCard
                key={stage.id}
                spotlightColor="rgba(245, 158, 11, 0.08)"
                borderColor="rgba(245, 158, 11, 0.35)"
                className="border border-brand-border bg-brand-graphite overflow-hidden"
              >
                <div id={stage.id} className="grid grid-cols-1 lg:grid-cols-12 scroll-mt-28">
                  <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[340px] border-b lg:border-b-0 lg:border-r border-brand-border">
                    <Image
                      src={stage.image}
                      alt={stage.imageCaption}
                      fill
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute top-4 left-4 bg-brand-graphite/90 border border-brand-amber/40 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber">
                      Stage {stage.stageNumber}
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 text-[10px] font-mono uppercase tracking-widest text-white/90 font-bold">
                      {stage.imageCaption}
                    </div>
                  </div>

                  <div className="lg:col-span-7 p-8 lg:p-12 flex flex-col justify-between">
                    <div>
                      <h3 className="text-2xl lg:text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                        {stage.title}
                      </h3>
                      <p className="text-brand-gray font-medium leading-relaxed mb-6">
                        {stage.summary}
                      </p>

                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-3">
                        Key Engineering Deliverables
                      </div>
                      <ul className="space-y-3 mb-6">
                        {stage.deliverables.map((deliv, i) => (
                          <li key={i} className="flex items-start text-sm text-brand-offwhite/90 font-medium leading-relaxed">
                            <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                            <span>{deliv}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {stage.verificationNote && (
                      <div className="border border-brand-amber/40 bg-brand-amber/10 p-4 flex items-start gap-3">
                        <AlertTriangle className="h-4 w-4 text-brand-amber shrink-0 mt-0.5" />
                        <p className="text-xs font-mono text-brand-offwhite/90 leading-relaxed">
                          {stage.verificationNote}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* SUBSTRATE REPAIR & FIELD EXECUTION GALLERY */}
      <section className="py-28 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <div className="flex items-center gap-3 mb-4">
              <Settings className="h-5 w-5 text-brand-amber" />
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                Site Rehabilitation Methods
              </span>
            </div>
            <h2 className="text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
              Surface Treatment, Grouting, Jacketing &amp; Wrapping
            </h2>
            <p className="text-brand-gray font-medium leading-relaxed">
              Verified field execution stages documented across AP Technologies rehabilitation works—ensuring sound concrete substrate recovery before applying composite reinforcement.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.executionGallery.map((photo, idx) => (
              <SpotlightCard
                key={idx}
                spotlightColor="rgba(245, 158, 11, 0.08)"
                borderColor="rgba(245, 158, 11, 0.35)"
                className="border border-brand-border bg-brand-steel overflow-hidden group"
              >
                <div className="relative aspect-[4/3] border-b border-brand-border-subtle overflow-hidden">
                  <Image
                    src={photo.src}
                    alt={photo.label}
                    fill
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                    0{idx + 1} • Field Operation
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-offwhite">
                    {photo.label}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* EXTERNAL STRENGTHENING COMPOSITE SYSTEMS (SEPARATE FROM CFRP REBARS) */}
      <section className="py-28 bg-brand-steel border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-4">
                <Layers className="h-5 w-5 text-brand-amber" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                  External Strengthening Materials Applied
                </span>
              </div>
              <h2 className="text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-3">
                CFRP Sheets, Fabrics, Laminates &amp; Plates
              </h2>
              <p className="text-brand-gray font-medium leading-relaxed">
                Externally bonded carbon composite wrapping and NSM strip systems applied during Stage 04 rehabilitation. Distinct from internal/bar-form{" "}
                <Link href="/strengthening/cfrp-rebars" className="text-brand-amber hover:underline font-semibold">
                  CFRP Rebars
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {externalCfrpSystems.map((sys) => (
              <SpotlightCard
                key={sys.id}
                spotlightColor="rgba(245, 158, 11, 0.08)"
                borderColor="rgba(245, 158, 11, 0.35)"
                className="border border-brand-border bg-brand-graphite flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] border-b border-brand-border-subtle">
                  <Image
                    src={sys.image}
                    alt={sys.name}
                    fill
                    className="object-cover object-center"
                  />
                  <span className="absolute top-3 right-3 px-2.5 py-1 bg-brand-graphite/90 border border-brand-border font-mono text-[9px] font-bold uppercase tracking-widest text-brand-amber">
                    {sys.category}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-2">
                      {sys.name}
                    </h3>
                    <p className="text-xs text-brand-gray font-medium leading-relaxed mb-4">
                      {sys.summary}
                    </p>
                  </div>
                  <div className="border-t border-brand-border-subtle pt-3 text-xs font-mono text-brand-offwhite/90">
                    <span className="text-brand-amber font-bold uppercase">Application: </span>
                    {sys.useContext}
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>

          {/* COMPLEMENTARY CONVENTIONAL METHODS & COLLABORATION */}
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="border border-brand-border bg-brand-graphite p-8">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-3">
                Complementary Strengthening Techniques
              </div>
              <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                Hybrid Structural Retrofit Methods
              </h3>
              <ul className="space-y-2.5">
                {cfrpConfig.associatedMethods.map((m, i) => (
                  <li key={i} className="flex items-start text-sm text-brand-offwhite/90 font-medium">
                    <Check className="h-4 w-4 text-brand-amber mt-0.5 mr-3 shrink-0" />
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-brand-border bg-brand-graphite p-8 flex flex-col justify-between">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-3">
                  Engineering &amp; Consultant Ecosystem
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
                  Collaborative Audit &amp; Design Delivery
                </h3>
                <p className="text-sm text-brand-gray font-medium leading-relaxed mb-6">
                  {cfrpConfig.associatedAgenciesNote}
                </p>
              </div>
              <p className="text-xs font-mono text-brand-amber border-t border-brand-border-subtle pt-4">
                {cfrpConfig.engineeringDisclaimer}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED REHABILITATION PORTFOLIO */}
      <section className="py-28 bg-brand-graphite border-b border-brand-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Building2 className="h-5 w-5 text-brand-amber" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-amber">
                  Verified Rehabilitation Case Studies
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-brand-offwhite">
                Documented Building Strengthening Projects
              </h2>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:underline"
            >
              View Full Project Portfolio <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredStrengtheningProjects.map((proj) => (
              <SpotlightCard
                key={proj.id}
                spotlightColor="rgba(245, 158, 11, 0.08)"
                borderColor="rgba(245, 158, 11, 0.35)"
                className="border border-brand-border bg-brand-steel overflow-hidden flex flex-col"
              >
                {proj.image && (
                  <div className="relative aspect-[4/3] border-b border-brand-border-subtle">
                    <Image
                      src={proj.image}
                      alt={proj.name}
                      fill
                      className="object-cover object-center"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand-amber mb-1">
                      {proj.category} • {proj.location}
                    </div>
                    <h3 className="text-base font-black uppercase tracking-tight text-brand-offwhite mb-2">
                      {proj.name}
                    </h3>
                    <p className="text-xs text-brand-gray font-medium leading-relaxed mb-4">
                      {proj.structuralSolution}
                    </p>
                  </div>
                  <div className="text-[10px] font-mono text-brand-offwhite/80 border-t border-brand-border-subtle pt-3">
                    Client: {proj.client}
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-28 bg-brand-steel text-center">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-brand-offwhite mb-10">
            Schedule an NDT Assessment <br /> &amp; Structural Audit Consultation
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/contact?product=ndt-audit-services"
              className="group inline-flex items-center justify-center bg-brand-amber px-10 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite transition-all hover:bg-brand-offwhite shadow-xl"
            >
              <span>Request Structural Audit / Service</span>
              <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/strengthening/cfrp-rebars"
              className="inline-flex items-center justify-center border border-brand-border-strong px-8 py-5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-amber transition-colors"
            >
              Explore CFRP Rebars
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
