"use client";

import { useState } from "react";
import { projectsConfig, Project, ProjectCategory } from "@/config/projects";
import { ProjectCard } from "@/components/ui/ProjectCard";

const categories: ("All Projects" | ProjectCategory)[] = [
  "All Projects",
  "Residential",
  "Commercial",
  "Industrial",
  "Healthcare & Hospitality",
  "Infrastructure",
  "Repair & Strengthening",
];

export function ProjectsPortfolioClient() {
  const [activeCategory, setActiveCategory] = useState<"All Projects" | ProjectCategory>(
    "All Projects"
  );

  const visibleCategories: ProjectCategory[] =
    activeCategory === "All Projects"
      ? [
          "Residential",
          "Commercial",
          "Industrial",
          "Healthcare & Hospitality",
          "Infrastructure",
          "Repair & Strengthening",
        ]
      : [activeCategory];

  return (
    <>
      {/* Interactive Filter Bar (Desktop & Mobile Horizontal Scroll) */}
      <section className="bg-brand-steel/90 backdrop-blur-md border-b border-brand-border sticky top-[68px] z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-6 sm:space-x-8 overflow-x-auto hide-scrollbar text-xs font-bold font-mono uppercase tracking-widest">
            {categories.map((tab) => {
              const isActive = activeCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "border-brand-green text-brand-green"
                      : "border-transparent text-brand-gray hover:text-brand-offwhite"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Portfolio Sections */}
      <section className="py-20 sm:py-24 bg-brand-graphite transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-24">
          {visibleCategories.map((cat) => {
            const list = projectsConfig.filter((p: Project) => p.category === cat);
            if (list.length === 0) return null;
            return (
              <div key={cat}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10 border-b border-brand-border pb-6">
                  <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-brand-offwhite">
                    {cat}
                  </h2>
                  <span className="font-mono text-xs font-bold text-brand-green bg-brand-steel px-3 py-1.5 border border-brand-border self-start sm:self-auto">
                    {list.length} {list.length === 1 ? "Project Record" : "Project Records"}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {list.map((project: Project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
