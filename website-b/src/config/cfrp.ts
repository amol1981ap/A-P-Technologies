export interface CfrpProductItem {
  id: string;
  name: string;
  category: "Reinforcement Bar" | "Sheet & Fabric" | "Laminate & Plate";
  summary: string;
  useContext: string;
  image: string;
}

export interface CfrpProcessStep {
  step: number;
  title: string;
  description: string;
  image: string;
}

export const cfrpConfig = {
  divisionId: "division-c-cfrp",
  eyebrow: "Division 03 • Carbon Fibre Composite Systems",
  headline: "STRENGTHENING STRUCTURES WITHOUT REBUILDING THEM.",
  title: "CFRP Reinforcement & Structural Strengthening",
  subtitle: "Carbon Fibre Reinforced Polymer Systems (SP 149:2026 Referenced)",
  description:
    "AP Technologies supplies and engineers high-strength Carbon Fibre Reinforced Polymer (CFRP) reinforcement products alongside external CFRP wrapping and retrofitting systems for existing concrete structures.",
  engineeringDisclaimer:
    "CFRP is not automatically suitable for every structural defect. Selection between CFRP rebars (new construction/replacement) and CFRP external strengthening (existing structures) requires formal structural audit, non-destructive testing, and qualified structural engineer design.",

  // Subcategory A: Distinct CFRP Material & Reinforcement Products
  reinforcementProducts: [
    {
      id: "cfrp-rebars",
      name: "CFRP Rebars",
      category: "Reinforcement Bar",
      summary:
        "High-modulus carbon fibre reinforced polymer bars engineered for ultra-high tensile performance and zero metallic corrosion in demanding structural concrete.",
      useContext:
        "Specialized internal reinforcement or near-surface mounted (NSM) structural strengthening where high stiffness and non-corrosive capacity are required.",
      image: "/images/ap/cfrp-rebars.jpg",
    },
    {
      id: "cfrp-sheets",
      name: "CFRP Sheets",
      category: "Sheet & Fabric",
      summary:
        "Unidirectional high-tensile carbon fibre sheets saturated with structural epoxy resin for wrapping columns, piers, and shear zones.",
      useContext:
        "External confinement of weak or axially/seismically deficient RCC columns without increasing column cross-section.",
      image: "/images/ap/cfrp-sheet-column.jpg",
    },
    {
      id: "cfrp-fabrics",
      name: "CFRP Woven Fabrics",
      category: "Sheet & Fabric",
      summary:
        "Technical unidirectional and bidirectional carbon fabrics tailored for structural shear wall retrofitting and complex geometries.",
      useContext:
        "Wet-layup shear and confinement strengthening on shear walls, beam-column junctions, and masonry/RCC members.",
      image: "/images/ap/cfrp-step4-sheet.jpg",
    },
    {
      id: "cfrp-laminates",
      name: "CFRP Laminates",
      category: "Laminate & Plate",
      summary:
        "Precured pultruded carbon fibre strips bonded externally with high-strength structural epoxy adhesive to soffits and tension zones.",
      useContext:
        "Flexural strengthening of sagging slabs, beams, and bridge girders experiencing increased live loads.",
      image: "/images/ap/cfrp-laminates-soffit.jpg",
    },
    {
      id: "cfrp-plates",
      name: "CFRP Carbon Plates",
      category: "Laminate & Plate",
      summary:
        "High-stiffness carbon composite structural plates installed across wide-span commercial slabs and heavy-load floor systems.",
      useContext:
        "Commercial mall slabs, industrial floors, and roof decks carrying additional equipment or MEP loads.",
      image: "/images/ap/cfrp-pune-slab.jpg",
    },
    {
      id: "cfrp-grooved-laminates",
      name: "CFRP Grooved Laminates",
      category: "Laminate & Plate",
      summary:
        "Surface-grooved / near-surface mounted (NSM) laminate profiles embedded inside precision-cut concrete slots with structural epoxy.",
      useContext:
        "Protected strengthening where fire-cover, abrasion resistance, or flush architectural finishes are critical.",
      image: "/images/ap/cfrp-grooved-laminate.jpg",
    },
  ] as CfrpProductItem[],

  // Subcategory B: External Structural Strengthening Benefits
  whyItIsUsed: [
    {
      title: "Increases Load-Bearing Capacity",
      description:
        "Enhances axial, shear, and flexural capacity when designed for additional floors, renovations, heavy machinery, or change in building usage.",
    },
    {
      title: "Strengthens Weak or Damaged Members",
      description:
        "Restores structural integrity in columns, beams, and shear walls affected by reinforcement corrosion, cracks, or concrete deterioration.",
    },
    {
      title: "Seismic & Earthquake Retrofitting",
      description:
        "Improves confinement ductility, lateral strength, and shear resistance in earthquake-prone zones without full demolition.",
    },
    {
      title: "Minimal Structural Alteration",
      description:
        "Unlike thick concrete or steel jacketing, thin CFRP wraps preserve original column dimensions and usable floor space.",
    },
    {
      title: "High Strength-to-Weight Ratio",
      description:
        "Lightweight composite strengthening adds negligible dead load to foundations while delivering high tensile capacity.",
    },
    {
      title: "Reduced Downtime & Demolition",
      description:
        "Faster installation in suitable circumstances minimizes disruption to occupied residential, commercial, and hospital buildings.",
    },
  ],

  targetMembersAndSectors: [
    "Weak or damaged RCC columns & beam-column junctions",
    "Deficient beams, sagging slabs & shear walls",
    "Residential & commercial buildings",
    "Industrial plants & multi-level parking structures",
    "Bridges, girders & civil infrastructure",
    "Seismic retrofitting & load-upgrade rehabilitations",
  ],

  // 5-Step Process using authentic CFRP presentation images
  processSteps: [
    {
      step: 1,
      title: "Structural Inspection",
      description:
        "Engineers assess cracks, corrosion distress, load conditions, and structural deficiencies to establish retrofit requirements.",
      image: "/images/ap/cfrp-step1-inspection.jpg",
    },
    {
      step: 2,
      title: "Surface Preparation",
      description:
        "Loose/spalled concrete is chipped, corroded steel is treated, polymer-modified mortar and putty remove undulations, and concrete is ground smooth.",
      image: "/images/ap/cfrp-step2-prep.jpg",
    },
    {
      step: 3,
      title: "Epoxy Application",
      description:
        "Structural epoxy primer and saturant bonding resin are applied to ensure high-integrity adhesion between concrete and carbon fibre.",
      image: "/images/ap/cfrp-step3-epoxy.jpg",
    },
    {
      step: 4,
      title: "Carbon Fibre Sheet Installation",
      description:
        "CFRP sheets, fabrics, or laminates are wrapped or bonded in engineered fibre orientations and specified layer counts.",
      image: "/images/ap/cfrp-step4-sheet.jpg",
    },
    {
      step: 5,
      title: "Final Protective Coating",
      description:
        "A protective topcoat / UV- and moisture-resistant finish seals the composite jacket for long-term environmental durability.",
      image: "/images/ap/cfrp-step5-coating.png",
    },
  ] as CfrpProcessStep[],

  associatedMethods: [
    "Reinforced Concrete (RC) Jacketing",
    "Steel Jacketing",
    "Externally Bonded Steel Plates",
    "External Post Tensioning",
    "Polymer Modified Mortar & Epoxy Injection Grouting",
  ],

  associatedAgenciesNote:
    "In major structural rehabilitation projects, AP Technologies collaborates across an ecosystem of structural design consultants (including academic/engineering institutes and specialist consultants), certified material manufacturers, and certified execution agencies.",
};
