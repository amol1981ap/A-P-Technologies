/**
 * Inputs for the Steel vs GFRP weight calculator.
 * Methodology and figures are carried over unchanged from the original AP Technologies website:
 *  - Steel weight per metre = d² / 162 (the standard rule for steel bar, d in mm).
 *  - GFRP weight per metre comes from AP Technologies' bar weight table (plain ribbed bar).
 *  - Sand-coated bars are 0.010 kg/m heavier than the plain bar. The comparison uses the sand-coated
 *    (heavier) figure, so the saving shown is not overstated.
 * Weights are nominal; the page tells visitors to confirm against the current batch datasheet.
 */
export const calculatorConfig = {
  diameters: [8, 10, 12, 16, 18, 20, 22, 24],
  defaultDiameter: 12,
  defaultTonnes: 10,
  maxTonnes: 100000,
  steelDivisor: 162,
  /** Plain (ribbed) GFRP bar weight, kg per metre, by nominal diameter in mm. */
  gfrpKgPerM: {
    8: 0.105,
    10: 0.158,
    12: 0.23,
    16: 0.41,
    18: 0.506,
    20: 0.625,
    22: 0.756,
    24: 0.9,
  } as Record<number, number>,
  sandCoatedExtraKgPerM: 0.01,
};

export const steelKgPerM = (d: number) => (d * d) / calculatorConfig.steelDivisor;
export const ribbedGfrpKgPerM = (d: number) => calculatorConfig.gfrpKgPerM[d];
export const sandCoatedGfrpKgPerM = (d: number) =>
  calculatorConfig.gfrpKgPerM[d] + calculatorConfig.sandCoatedExtraKgPerM;

export type CalculatorResult = {
  metres: number;
  gfrpTonnes: number;
  savedTonnes: number;
  savedPercent: number;
};

/** Same-diameter, same-length comparison. Not a structural design equivalence. */
export function compareSteelWithGfrp(diameterMm: number, steelTonnes: number): CalculatorResult {
  const metres = (steelTonnes * 1000) / steelKgPerM(diameterMm);
  const gfrpTonnes = (metres * sandCoatedGfrpKgPerM(diameterMm)) / 1000;
  return {
    metres,
    gfrpTonnes,
    savedTonnes: steelTonnes - gfrpTonnes,
    savedPercent: Math.round((1 - gfrpTonnes / steelTonnes) * 100),
  };
}
