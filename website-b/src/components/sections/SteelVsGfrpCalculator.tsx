"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator, Info } from "lucide-react";
import {
  calculatorConfig as cfg,
  compareSteelWithGfrp,
  ribbedGfrpKgPerM,
  sandCoatedGfrpKgPerM,
  steelKgPerM,
} from "@/config/calculator";
import { SpotlightCard } from "@/components/ui/SpotlightCard";

const fmt = (n: number, dp: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export function SteelVsGfrpCalculator() {
  const [diameter, setDiameter] = useState<number>(cfg.defaultDiameter);
  const [tonnesText, setTonnesText] = useState<string>(String(cfg.defaultTonnes));

  const trimmed = tonnesText.trim();
  const tonnes = Number(trimmed);
  let problem: string | null = null;
  if (trimmed === "") problem = "Enter the steel quantity in tonnes.";
  else if (!Number.isFinite(tonnes)) problem = "Enter a number, for example 10 or 2.5.";
  else if (tonnes <= 0) problem = "Quantity must be greater than zero.";
  else if (tonnes > cfg.maxTonnes) problem = `Quantity must be ${fmt(cfg.maxTonnes, 0)} tonnes or less.`;

  const result = problem ? null : compareSteelWithGfrp(diameter, tonnes);

  return (
    <div id="calculator" className="pt-8 border-t border-brand-border scroll-mt-28">
      <div className="flex items-center gap-3 mb-4">
        <Calculator className="h-4 w-4 text-brand-green" />
        <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green">
          Indicative Weight Comparison Tool
        </span>
      </div>
      <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-4">
        Steel vs GFRP — Weight Calculator
      </h2>
      <p className="text-brand-gray font-medium leading-relaxed max-w-3xl mb-8">
        Enter the steel you would use. The tool shows the same length of bar in sand-coated GFRP at the
        same diameter, and how much lighter it is.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SpotlightCard className="border border-brand-border bg-brand-steel p-6 sm:p-8">
          <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-8">
            <div>
              <label
                htmlFor="calc-dia"
                className="block text-[10px] font-bold font-mono uppercase tracking-widest text-brand-gray mb-3"
              >
                Bar diameter
              </label>
              <select
                id="calc-dia"
                value={diameter}
                onChange={(e) => setDiameter(Number(e.target.value))}
                className="w-full border-b border-brand-border-strong bg-transparent px-0 py-3 text-lg font-medium text-brand-offwhite focus:border-brand-green focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                {cfg.diameters.map((d) => (
                  <option key={d} value={d} className="bg-brand-steel">
                    {d} mm
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="calc-qty"
                className="block text-[10px] font-bold font-mono uppercase tracking-widest text-brand-gray mb-3"
              >
                Steel quantity (tonnes)
              </label>
              <input
                id="calc-qty"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={tonnesText}
                onChange={(e) => setTonnesText(e.target.value)}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? "calc-qty-error" : undefined}
                className="w-full border-b border-brand-border-strong bg-transparent px-0 py-3 text-lg font-medium text-brand-offwhite placeholder:text-brand-gray/40 focus:border-brand-green focus:outline-none transition-colors"
                placeholder="e.g. 10"
              />
              {problem && (
                <p id="calc-qty-error" role="alert" className="mt-2 text-xs font-mono text-brand-amber">
                  {problem}
                </p>
              )}
            </div>
          </form>
        </SpotlightCard>

        <SpotlightCard className="border border-brand-border bg-brand-steel p-6 sm:p-8">
          <div aria-live="polite" className="space-y-5 font-mono">
            <div className="flex items-baseline justify-between gap-4 border-b border-brand-border-subtle pb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gray">
                Total bar length
              </span>
              <strong className="text-xl text-brand-offwhite">
                {result ? `${fmt(Math.round(result.metres), 0)} m` : "—"}
              </strong>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-brand-border-subtle pb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gray">
                Same length in GFRP weighs
              </span>
              <strong className="text-xl text-brand-offwhite">
                {result ? `${fmt(result.gfrpTonnes, 2)} tonnes` : "—"}
              </strong>
            </div>
            <div className="flex items-baseline justify-between gap-4 bg-brand-green/10 border border-brand-green/40 p-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-brand-green">
                Weight saved
              </span>
              <strong className="text-xl text-brand-green">
                {result ? `${fmt(result.savedTonnes, 2)} tonnes (${result.savedPercent}%)` : "—"}
              </strong>
            </div>
            <Link
              href="/contact?product=gfrp-rebars"
              className="group inline-flex items-center text-xs font-bold uppercase tracking-widest text-brand-green hover:text-brand-offwhite transition-colors"
            >
              <span>Request a priced comparison</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </SpotlightCard>
      </div>

      <div className="mt-6 p-6 border border-brand-amber/30 bg-brand-steel">
        <div className="flex items-start gap-3">
          <Info className="h-4 w-4 text-brand-amber mt-0.5 shrink-0" />
          <div className="space-y-3 text-xs font-mono text-brand-gray leading-relaxed">
            <p className="text-brand-offwhite font-bold uppercase tracking-wider">
              Indicative only. Not a structural design.
            </p>
            <p>
              This is a same-diameter, same-length weight comparison. GFRP has a different stiffness from
              steel and cannot replace it bar for bar: the bar size and spacing for a real structure must be
              designed by the project&apos;s structural engineer to the applicable FRP design codes and
              approved by the project consultant or authority.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Steel weight per metre = diameter² ÷ {cfg.steelDivisor} (diameter in mm).
              </li>
              <li>
                Bar length = steel quantity × 1,000 ÷ steel weight per metre.
              </li>
              <li>
                GFRP weight uses the sand-coated bar, which is {cfg.sandCoatedExtraKgPerM.toFixed(3)} kg/m
                heavier than the plain ribbed bar, so the saving is not overstated.
              </li>
              <li>GFRP weights are nominal and approximate; confirm against the current batch datasheet.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green mb-3">
          Weight per metre used in this tool (kg/m)
        </h3>
        <div className="overflow-x-auto border border-brand-border bg-brand-steel">
          <table className="w-full text-left text-brand-offwhite">
            <caption className="sr-only">
              Nominal weight per metre of ribbed GFRP, sand-coated GFRP and steel bar by diameter
            </caption>
            <thead className="bg-brand-graphite border-b border-brand-border text-[11px] font-bold font-mono uppercase tracking-widest">
              <tr>
                <th scope="col" className="px-2.5 py-3 sm:px-5 sm:py-4">Diameter</th>
                <th scope="col" className="px-2.5 py-3 sm:px-5 sm:py-4 border-l border-brand-border-subtle">Ribbed GFRP</th>
                <th scope="col" className="px-2.5 py-3 sm:px-5 sm:py-4 border-l border-brand-border-subtle">Sand-coated GFRP</th>
                <th scope="col" className="px-2.5 py-3 sm:px-5 sm:py-4 border-l border-brand-border-subtle">Steel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border-subtle font-mono text-sm">
              {cfg.diameters.map((d) => (
                <tr key={d} className={d === diameter ? "bg-brand-green/5" : undefined}>
                  <th scope="row" className="px-2.5 py-2.5 sm:px-5 sm:py-3 font-bold">{d} mm</th>
                  <td className="px-2.5 py-2.5 sm:px-5 sm:py-3 text-brand-gray border-l border-brand-border-subtle">
                    {fmt(ribbedGfrpKgPerM(d), 3)}
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-5 sm:py-3 text-brand-green border-l border-brand-border-subtle">
                    {fmt(sandCoatedGfrpKgPerM(d), 3)}
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-5 sm:py-3 text-brand-gray border-l border-brand-border-subtle">
                    {fmt(steelKgPerM(d), 3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
