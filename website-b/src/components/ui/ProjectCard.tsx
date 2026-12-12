import Image from "next/image";
import { MapPin, Building2, CameraOff, Briefcase } from "lucide-react";
import { Project } from "@/config/projects";
import { siteConfig } from "@/config/site";
import { SpotlightCard } from "./SpotlightCard";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const isCompleted = project.status === "Completed";
  const isGfrp = project.sourceDivision === "GFRP";

  return (
    <SpotlightCard
      spotlightColor={isGfrp ? "rgba(196, 232, 52, 0.06)" : "rgba(245, 158, 11, 0.06)"}
      borderColor={isGfrp ? "rgba(196, 232, 52, 0.3)" : "rgba(245, 158, 11, 0.3)"}
      className="border border-brand-border bg-brand-steel transition-all duration-300 hover:border-brand-border-strong flex flex-col"
    >
      {/* Real Site Photograph OR Honest Architectural Record Header (No Fake Stock Photos) */}
      {project.image ? (
        <div className="h-64 w-full bg-brand-graphite border-b border-brand-border-subtle relative overflow-hidden">
          <Image
            src={project.image}
            alt={`${project.name} — ${project.location}`}
            fill
            className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

          <div className="absolute top-4 right-4 bg-brand-graphite/90 backdrop-blur-sm px-3 py-1 text-[10px] font-bold font-mono uppercase tracking-widest text-brand-green border border-brand-border z-20">
            {project.category}
          </div>
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-white/85 z-20">
            <span>Verified Site Photo</span>
            <span>{project.sourceDivision}</span>
          </div>
        </div>
      ) : (
        <div className="h-44 w-full bg-brand-graphite bg-grid-dense border-b border-brand-border-subtle relative overflow-hidden p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-1 bg-brand-steel border border-brand-border text-[10px] font-mono font-bold uppercase tracking-widest text-brand-amber">
              {project.category}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-brand-gray">
              {project.sourceDivision}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-brand-gray">
            <CameraOff className="h-4 w-4 text-brand-gray/70 shrink-0" />
            <span>Site photographs available on request</span>
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col p-8">
        <h3 className="mb-4 text-2xl font-black uppercase tracking-wider text-brand-offwhite leading-tight">
          {project.name}
        </h3>

        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-gray font-medium">
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-brand-green shrink-0" />
            <span>{project.location}</span>
          </div>
          {project.configuration && (
            <div className="flex items-center gap-2">
              <Building2 size={14} className="text-brand-green shrink-0" />
              <span>{project.configuration}</span>
            </div>
          )}
        </div>

        <div className="mb-6 flex-1 space-y-3">
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-brand-gray mb-1">
              Scope of Work
            </span>
            <p className="text-sm text-brand-offwhite/90 leading-relaxed">{project.scope}</p>
          </div>
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-brand-gray mb-1">
              Structural Solution
            </span>
            <p className="text-xs font-mono font-bold text-brand-green">{project.structuralSolution}</p>
          </div>
        </div>

        <div className="space-y-3 text-xs uppercase tracking-widest text-brand-gray font-mono border-t border-brand-border-subtle pt-5">
          {siteConfig.settings.publicApproved && project.client && (
            <div className="flex justify-between items-start gap-4">
              <span className="text-brand-gray/60 shrink-0">Client</span>
              <span className="text-right text-brand-offwhite font-bold">{project.client}</span>
            </div>
          )}

          {project.consultant && (
            <div className="flex justify-between items-start gap-4">
              <span className="text-brand-gray/60 shrink-0">Consultant</span>
              <span className="text-right text-brand-offwhite font-bold">{project.consultant}</span>
            </div>
          )}

          {project.contractor && (
            <div className="flex justify-between items-start gap-4">
              <span className="text-brand-gray/60 shrink-0">Contractor</span>
              <span className="text-right text-brand-offwhite font-bold">{project.contractor}</span>
            </div>
          )}

          <div className="flex justify-between items-start gap-4">
            <span className="text-brand-gray/60 shrink-0">Status</span>
            <span
              className={`text-right font-bold flex items-center gap-1.5 ${
                isCompleted ? "text-brand-green" : "text-brand-amber"
              }`}
            >
              <span
                className={`inline-block w-1.5 h-1.5 rounded-full ${
                  isCompleted ? "bg-brand-green" : "bg-brand-amber animate-pulse"
                }`}
              />
              {project.status}
            </span>
          </div>

          <div className="pt-2 border-t border-brand-border-subtle flex items-start gap-2 text-[10px] normal-case tracking-normal text-brand-gray/80">
            <Briefcase className="h-3.5 w-3.5 shrink-0 mt-0.5 text-brand-gray" />
            <span>{project.involvementNote}</span>
          </div>
        </div>
      </div>

      <div
        className={`absolute bottom-0 left-0 h-0.5 w-0 transition-all duration-500 group-hover:w-full ${
          isGfrp ? "bg-brand-green" : "bg-brand-amber"
        }`}
      />
    </SpotlightCard>
  );
}
