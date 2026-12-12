interface TechnicalStatProps {
  value: string;
  label: string;
  sublabel?: string;
  accentColor?: "green" | "amber" | "offwhite";
}

export function TechnicalStat({ value, label, sublabel, accentColor = "offwhite" }: TechnicalStatProps) {
  const colorMap = {
    green: "text-brand-green",
    amber: "text-brand-amber",
    offwhite: "text-brand-offwhite",
  };
  
  return (
    <div className="flex flex-col border-l border-brand-border-strong pl-6">
      <div className={`text-4xl md:text-5xl font-light tracking-tighter ${colorMap[accentColor]} mb-2`}>
        {value}
      </div>
      <div className="text-sm font-bold uppercase tracking-widest text-brand-offwhite">
        {label}
      </div>
      {sublabel && (
        <div className="mt-1 text-xs text-brand-gray">
          {sublabel}
        </div>
      )}
    </div>
  );
}
