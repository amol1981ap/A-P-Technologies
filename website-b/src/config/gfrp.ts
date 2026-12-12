export interface GfrpCharacteristic {
  id: string;
  icon: "shield" | "feather" | "strength" | "zapOff" | "beaker" | "shapes" | "building";
  title: string;
  metric: string;
  description: string;
}

export interface GfrpSurfaceOption {
  id: string;
  name: string;
  tag: string;
  summary: string;
  bondingMechanism: string;
  applicationNote: string;
  image: string;
  specStatus: "VERIFIED_PHOTO" | "PROJECT_SPECIFIC";
  specNote?: string;
}

export interface GfrpProductForm {
  id: string;
  title: string;
  specification: string;
  description: string;
  image: string;
}

export const gfrpConfig = {
  title: "GFRP Reinforcement Systems",
  subtitle: "A Green Solution for Reinforcement",
  description:
    "Glass Fibre Reinforced Polymer (GFRP) composite bars, mesh, coils, and bent elements engineered from continuous glass fibres in a polymer resin matrix for corrosion-critical concrete structures.",
  heroMetrics: [
    { label: "Weight vs Steel", value: "~1/4", note: "Density 1.9–2.6 g/cm³" },
    { label: "Tensile Strength", value: "900–1200 MPa", note: "Diameter-dependent" },
    { label: "Coiled Supply", value: "50–100 m", note: "Continuous coil lengths" },
    { label: "Corrosion Risk", value: "Non-Corrosive", note: "Impervious to chlorides" },
  ],
  characteristics: [
    {
      id: "corrosion",
      icon: "shield",
      title: "Corrosion Resistant",
      metric: "Zero Rust",
      description:
        "High-quality corrosion resistance prevents expansive oxidation, increasing the service lifespan of concrete structures in chloride-rich environments.",
    },
    {
      id: "lightweight",
      icon: "feather",
      title: "Lightweight",
      metric: "1/4 Weight of Steel",
      description:
        "Approximately one-quarter the density of conventional steel (1.9–2.6 g/cm³ vs 7.0–8.0 g/cm³), lowering transportation and on-site handling effort.",
    },
    {
      id: "strength",
      icon: "strength",
      title: "High Tensile Strength",
      metric: "800–1200 MPa",
      description:
        "Fibre-dominated axial tensile strength significantly higher than mild/TMT steel grades (the exact tensile value varies by bar diameter).",
    },
    {
      id: "non-conductive",
      icon: "zapOff",
      title: "Non-Conductive",
      metric: "Zero Conductivity",
      description:
        "Electrically and thermally non-conductive, transparent to electromagnetic fields—suited for MRI suites, substations, and RF-sensitive installations.",
    },
    {
      id: "chemical",
      icon: "beaker",
      title: "Chemical Resistance",
      metric: "Alkali & Acid Guard",
      description:
        "Resistant to chloride ions, salts, wastewater chemistry, and harsh industrial exposure where conventional steel corrodes rapidly.",
    },
    {
      id: "custom-forms",
      icon: "shapes",
      title: "Customizable Forms",
      metric: "Coils, Mesh & Bends",
      description:
        "Produced in straight rods, cut-to-length bars, 50–100 m continuous coils, coiled mesh, and factory-preformed stirrups or bends.",
    },
    {
      id: "infrastructure",
      icon: "building",
      title: "Infrastructure Ready",
      metric: "IRC 137:2022",
      description:
        "Referenced in IRC 137:2022, BIS IS 18256:2023, ACI 440, ASTM D7957, and MoRTH guidelines for qualifying civil and highway components.",
    },
  ] as GfrpCharacteristic[],

  surfaceOptions: [
    {
      id: "sand-coated",
      name: "Sand-Coated Surface",
      tag: "AGGREGATE BOND PROFILE",
      summary:
        "Silica/quartz sand particles bonded onto the composite bar exterior to increase mechanical friction and concrete-to-bar pullout anchorage.",
      bondingMechanism: "High-friction micro-aggregate interlock with surrounding concrete paste.",
      applicationNote:
        "Used where enhanced concrete bond performance and reduced slip are prioritized in structural slabs, marine walls, and precast elements.",
      image: "/images/ap/gfrp-sand-coated.jpg",
      specStatus: "VERIFIED_PHOTO",
    },
    {
      id: "standard-ribbed",
      name: "Standard Helical Ribbed Profile",
      tag: "SPIRAL WOUND DEFORMATION",
      summary:
        "Continuous helical winding over the pultruded glass-fibre core creating consistent external ribs along the length of the bar.",
      bondingMechanism: "Mechanical rib bearing against concrete matrix along spiral pitch.",
      applicationNote:
        "Standard profile for RCC roads, gutters, industrial floorings, pavements, and general reinforcement schedules.",
      image: "/images/ap/gfrp-surface-profiles.jpg",
      specStatus: "VERIFIED_PHOTO",
    },
    {
      id: "customized-braiding",
      name: "Customized Surface & Braiding Patterns",
      tag: "PROJECT-SPECIFIC SURFACE",
      summary:
        "Customized surface braiding and grip geometries engineered to project-specific bond and structural anchorage requirements.",
      bondingMechanism: "Tailored surface deformation / helical wrap pattern subject to manufacturing specification.",
      applicationNote:
        "Available on technical consultation; braiding pattern and rib geometry are specified per project requirements.",
      image: "/images/ap/gfrp-surface-profiles.jpg",
      specStatus: "PROJECT_SPECIFIC",
    },
  ] as GfrpSurfaceOption[],

  productForms: [
    {
      id: "straight-long",
      title: "Straight Long Rod Form",
      specification: "Standard & Project Lengths",
      description: "Pultruded straight reinforcement bars supplied bundled for roadways, bridge decks, and structural members.",
      image: "/images/ap/gfrp-straight-rods.jpg",
    },
    {
      id: "cut-length",
      title: "Custom Cut-Length Rods",
      specification: "Factory Cut to Schedule",
      description: "Precision factory-cut bars delivered ready to place according to bar-bending schedules, minimizing site waste.",
      image: "/images/ap/gfrp-cut-length.jpg",
    },
    {
      id: "coiled-mesh",
      title: "GFRP Coiled Mesh Form",
      specification: "Pre-assembled Grid Rolls",
      description: "Supplied in continuous coiled mesh rolls for rapid deployment in industrial slabs, pavements, and flatwork.",
      image: "/images/ap/gfrp-coiled-mesh.jpg",
    },
    {
      id: "continuous-coils",
      title: "Continuous Coiled Rebar",
      specification: "50m to 100m Long Coils",
      description: "Lightweight small-diameter rebars supplied in 50–100 meter coils for long continuous runs with minimal lap splices.",
      image: "/images/ap/gfrp-coils-50-100m.jpg",
    },
    {
      id: "custom-bends",
      title: "Factory-Bent Elements & Stirrups",
      specification: "Pre-formed Shapes",
      description: "Because cured GFRP is thermoset and cannot be field-bent on site, closed stirrups, L-bars, and cages are formed during manufacturing.",
      image: "/images/ap/gfrp-bent-elements.jpg",
    },
  ] as GfrpProductForm[],

  // Exact 8-stage process from GFRP REBARS PPT AP.pptx Slide 9 & PDF
  manufacturingProcess: [
    { step: "01", title: "Creeling", detail: "Continuous glass fibre rovings tensioned on precision creel racks." },
    { step: "02", title: "Condensing", detail: "Aligning and condensing parallel glass filaments prior to resin saturation." },
    { step: "03", title: "Chemical Bath / Impregnation", detail: "Full matrix saturation inside the engineered polymer resin bath." },
    { step: "04", title: "Forming & Sizing", detail: "Die-to-size shaping with helical winding and optional sand/surface application." },
    { step: "05", title: "Polymerization", detail: "Controlled thermal curing inside multi-zone heated oven tunnels." },
    { step: "06", title: "Cooling", detail: "Dimensional stabilization through the inline cooling section." },
    { step: "07", title: "Pulling", detail: "Continuous caterpillar puller drive maintaining steady line tension." },
    { step: "08", title: "Cutting / Coiling / Packaging", detail: "Automated cutting to length or winding into 50–100m coils for dispatch." },
  ],

  fireResistantConfig: {
    // Publication toggle: company confirmed this claim as verified; set false to fall back to the neutral summary
    fireClaimApproved: true,
    headline: "RETHINKING FIRE PERFORMANCE IN COMPOSITE REINFORCEMENT.",
    companyPositioningClaim:
      "AP Technologies is the only company making 100% fire-resistant GFRP reinforcement.",
    conservativePublicSummary:
      "Standard polymer composites exhibit lower bare-bar fire resistance than steel and typically depend on concrete cover and additive formulation. AP Technologies develops fire-resistant GFRP formulations using flame-retardant resin additives and surface enhancements—full fire-test reports and technical validation parameters are provided on engineering request.",
    verifiedLimitationsFromPdf:
      "Source documentation notes that standard GFRP fire resistance is slightly lower than steel rebars and can be improved through fire-proof additives, surface enhancements, and protective concrete cover.",
  },

  verticalBuildingConfig: {
    // Publication toggle: company confirmed this claim as verified; set false to fall back to the neutral summary
    verticalExclusivityApproved: true,
    headline: "ENGINEERING THE NEXT VERTICAL FRONTIER.",
    companyPositioningClaim:
      "AP Technologies offers exclusive GFRP capabilities tailored for vertical building structures.",
    verifiedBaselineFromPdf:
      "Documented GFRP source guidance states that GFRP can currently be used in load-bearing building structures up to Ground + 3 floors with a fixed framework in consultation with a structural engineer, while broader BIS design code provisions for high-rise RCC housing are still evolving. Low ductility requires additional structural calculations, safety factors, or hybrid steel-GFRP detailing.",
    engineeringConsiderations: [
      "Structural Engineer Consultation & Design Basis Verification",
      "Ductility, Elastic Modulus & Deflection Control Calculations",
      "Hybrid Steel-GFRP Detailing Options Where Ductility Is Required",
      "Factory Pre-Formed Stirrups, Shear Links & Anchorage Geometry",
    ],
  },

  advantages: [
    "High-quality corrosion resistance increases the lifespan of concrete structures",
    "Approximately 1/4 the weight of steel with ~2x tensile strength (diameter-dependent)",
    "Non-conductive to electricity and heat (ideal for substations, power plants, and MRI rooms)",
    "Resistant to chloride ions, salts, and harsh chemical elements",
    "Cost-effective compared with epoxy-coated or stainless steel over lifecycle",
    "Easy to cut on-site; lightweight handling lowers labour and transport cost",
    "Maintenance-free performance avoiding future concrete spalling rehabilitation",
    "Lower production energy consumption and CO2 emissions compared to traditional steel",
  ],

  limitations: [
    "Low ductility and elastic modulus compared to steel require dedicated structural calculations and safety factors.",
    "Source documentation notes suitability in load-bearing buildings up to Ground + 3 floors with fixed framework in consultation with a structural engineer (awaiting broader BIS code design inclusions).",
    "Standard GFRP fire resistance differs from steel; adequate concrete cover or fire-retardant additives must be engineered per project.",
    "Thermoset brittle matrix means bars cannot be field-bent or welded on site—all bends and stirrups must be factory-ordered.",
  ],

  technicalComparison: {
    headers: ["Properties", "Steel Rebars", "GFRP Rebars"],
    // NOTE: Ranges combine the AP Technologies reference documents; exact values depend on bar diameter and profile.
    rows: [
      { property: "Tensile Strength (MPa)", steel: "360–400 (Fe500: 500)", gfrp: "800–1200 (Dia. dependent)*" },
      { property: "Elastic Modulus (GPa)", steel: "160–200", gfrp: "40–65*" },
      { property: "Tensile Strain (%)", steel: "14–15", gfrp: "1.5–2.1" },
      { property: "Transverse Shear Strength (MPa)", steel: "130–300*", gfrp: "160–200*" },
      { property: "Density (g/cm³)", steel: "7.0–8.0", gfrp: "1.9–2.6" },
      { property: "Compressive Strength (MPa)", steel: "250–400*", gfrp: "250–500*" },
      { property: "Bond Strength (MPa)", steel: "7–12*", gfrp: "7–20 (Profile dependent)*" },
      { property: "Thermal Expansion (10⁻⁶ /K)", steel: "13–15", gfrp: "9–12" },
      { property: "Corrosion Resistance", steel: "Low / Susceptible", gfrp: "High / Non-Corrosive" },
      { property: "Chemical Resistance", steel: "No", gfrp: "Yes" },
      { property: "Thermal & Electric Conductivity", steel: "Yes", gfrp: "No (Non-Conductive)" },
      { property: "Electromagnetic Sensitivity", steel: "Yes", gfrp: "No (RF Transparent)" },
      { property: "Working Temp. Range (°C)", steel: "-70 to +50 (listed)*", gfrp: "-70 to +150 (listed)*" },
      { property: "Reference Life Expectancy", steel: "30–40 Yrs", gfrp: "> 80–100 Yrs*" },
    ],
    verificationNote:
      "* Ranges depend on bar diameter and surface profile. Refer to the product datasheet for project submittal values.",
  },

  standards: [
    "IS 18256:2023 — BIS Specification for Solid Round Glass Fibre Reinforced Polymer (GFRP) Bars for Concrete Reinforcement",
    "IRC 137:2022 — Guidelines for Use of GFRP Rebar in Highway and Infrastructure Projects (Approach slabs, bridge decks, CRCP, retaining walls, box culverts, crash barriers, drainage)",
    "ASTM D7957 (2017) — Standard Specification for Solid Round Glass Fiber Reinforced Polymer Bars for Concrete Reinforcement",
    "ACI 440.1R-15 / ACI 440.5-18 — Guide for the Design and Construction of Structural Concrete Reinforced with FRP Bars",
    "AASHTO LRFD Bridge Design Guide Specifications for GFRP-Reinforced Concrete",
    "Central Govt. MoRTH Circular (Aug 2022) — Value Engineering Practices permitting FRP rebar in non-load bearing / minor CD structures",
  ],
};
