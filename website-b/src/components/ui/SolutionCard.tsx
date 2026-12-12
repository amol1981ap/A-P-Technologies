import { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SpotlightCard } from "./SpotlightCard";

interface SolutionCardProps {
  title: string;
  description: string;
  href: string;
  icon: ReactNode;
  accentColor: "green" | "amber";
}

export function SolutionCard({ title, description, href, icon, accentColor }: SolutionCardProps) {
  const isGreen = accentColor === "green";
  const spotlightColor = isGreen
    ? "rgba(196, 232, 52, 0.08)"
    : "rgba(245, 158, 11, 0.08)";
  const borderColor = isGreen
    ? "rgba(196, 232, 52, 0.35)"
    : "rgba(245, 158, 11, 0.35)";
  
  return (
    <SpotlightCard
      spotlightColor={spotlightColor}
      borderColor={borderColor}
      className={`border border-brand-border bg-brand-steel p-10 lg:p-14 hover:bg-brand-steel-hover transition-all duration-300 ${
        isGreen ? "hover:border-brand-green/40" : "hover:border-brand-amber/40"
      }`}
    >
      <div className="relative flex flex-col h-full">
        {/* Technical Corner Crosshair Marker */}
        <span className="absolute -top-6 -right-6 font-mono text-[11px] text-brand-gray/30 select-none">
          +
        </span>

        <div className="flex items-center justify-between mb-12">
          <div
            className={`inline-flex h-16 w-16 items-center justify-center border border-brand-border-strong bg-brand-graphite transition-transform duration-300 group-hover:scale-105 ${
              isGreen ? "text-brand-green" : "text-brand-amber"
            }`}
          >
            {icon}
          </div>
          <div className="font-mono text-xs font-bold tracking-widest text-brand-gray">
            {isGreen ? "SYS // 01" : "SYS // 02"}
          </div>
        </div>
        
        <h3 className="mb-6 text-3xl md:text-4xl font-black uppercase tracking-tight text-brand-offwhite leading-none">
          {title}
        </h3>
        
        <p className="mb-12 flex-1 text-brand-gray font-medium leading-relaxed text-lg">
          {description}
        </p>
        
        <Link 
          href={href}
          className={`inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest transition-colors ${
            isGreen ? "text-brand-green hover:text-brand-offwhite" : "text-brand-amber hover:text-brand-offwhite"
          }`}
        >
          <span>Explore Technology</span>
          <ArrowRight className="ml-3 h-4 w-4 transition-transform group-hover:translate-x-2" />
        </Link>
        
        {/* Decorative Top Accent Border */}
        <div
          className={`absolute -top-10 -left-10 -right-10 h-0.5 w-0 transition-all duration-500 group-hover:w-[calc(100%+5rem)] ${
            isGreen ? "bg-brand-green" : "bg-brand-amber"
          }`}
        />
      </div>
    </SpotlightCard>
  );
}
