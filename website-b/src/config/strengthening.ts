export interface StrengtheningServiceStage {
  stageNumber: string;
  id: string;
  title: string;
  shortTitle: string;
  summary: string;
  deliverables: string[];
  verificationNote?: string;
  image: string;
  imageCaption: string;
}

export const strengtheningConfig = {
  divisionTitle: "Structural Strengthening & Repair",
  divisionSubtitle: "CFRP Rebars & End-to-End Building Rehabilitation Engineering",
  divisionDescription:
    "Main Division II encompasses specialized Carbon Fibre Reinforced Polymer (CFRP) rebar products alongside complete turnkey building repairing and structural strengthening services—from NDT testing and structural audits through retrofit design and site execution.",

  cfrpRebars: {
    title: "CFRP Rebars",
    subtitle: "Carbon Fibre Reinforced Polymer Reinforcement Bars",
    summary:
      "CFRP Rebars are solid composite reinforcing bars manufactured from continuous carbon fibres in a polymer resin matrix—engineered separately from Glass FRP (GFRP) rebars and distinct from external CFRP sheets, fabrics, laminates, plates, or wrapping systems.",
    image: "/images/ap/cfrp-rebars.jpg",
    imageCaption: "CFRP Ribbed Carbon Fibre Reinforcement Bars",
    distinctions: [
      {
        label: "CFRP Rebars vs GFRP Rebars",
        detail:
          "CFRP rebars use high-modulus carbon fibres (dark carbon composite), whereas GFRP rebars use glass fibres (amber-green composite). Do not substitute one for the other without structural design confirmation.",
      },
      {
        label: "CFRP Rebars vs External CFRP Wrapping / Laminates",
        detail:
          "CFRP Rebars serve as internal concrete reinforcement or near-surface mounted (NSM) bar reinforcement—whereas CFRP sheets, fabrics, laminates, and plates are externally bonded systems for retrofitting existing members.",
      },
    ],
    documentedUseContexts: [
      "Internal non-corrosive composite reinforcement in specialized structural concrete",
      "Near-Surface Mounted (NSM) flexural and shear strengthening when grooved into concrete cover",
      "High-stiffness composite bar applications where corrosion resistance and carbon-fibre modulus are specified",
      "Bridge piers, girders, and demanding civil infrastructure subject to structural engineer design",
    ],
    referencedStandardsInSource: [
      "ACI 440.6M-08 (2017) — Specification for Carbon and Glass Fiber-Reinforced Polymer Bar Materials for Concrete Reinforcement (referenced in source PDF)",
      "SP 149:2026 — Guidelines referenced in AP Technologies CFRP Strengthening Presentation",
    ],
    missingSpecificationsDisclosure: [
      "Available CFRP Rebar diameter lineup (mm) and standard supply lengths/coils",
      "Verified axial tensile strength (MPa), elastic modulus (GPa), and ultimate strain (%) values per diameter",
      "Density (g/cm³), concrete bond strength (MPa), and thermal properties",
      "Product-specific CFRP Rebar test reports and downloadable PDF technical datasheet",
    ],
  },

  buildingServices: {
    title: "Building Repairing & Strengthening Services",
    subtitle: "End-to-End Structural Rehabilitation — SP 149:2026 Referenced",
    description:
      "AP Technologies delivers a complete, integrated building repair and structural strengthening workflow for distressed residential, commercial, industrial, hospital, and infrastructure RCC structures—guiding projects from initial non-destructive diagnosis through final protective execution.",
    stages: [
      {
        stageNumber: "01",
        id: "ndt-testing",
        title: "NDT Testing (Non-Destructive Testing)",
        shortTitle: "NDT Testing",
        summary:
          "On-site structural condition assessment and non-destructive evaluation of distressed RCC members to diagnose concrete quality, cracking, delamination, and reinforcement corrosion prior to intervention.",
        deliverables: [
          "Inspection of structural cracks, spalling, water damage, and corroded steel reinforcement",
          "Assessment of concrete deterioration and distressed load zones",
          "Coordination with specialized inspection and underwater inspection agencies where required",
        ],
        image: "/images/ap/repair-chipping.jpg",
        imageCaption: "Field Structural Condition Inspection & Distressed Concrete Exposure",
      },
      {
        stageNumber: "02",
        id: "structural-audits",
        title: "Structural Audits",
        shortTitle: "Structural Audits",
        summary:
          "Comprehensive engineering evaluation of existing building structures to identify axial, flexural, and shear deficiencies—whether from ageing, corrosion, construction quality gaps, or increased operational loads.",
        deliverables: [
          "Full-building evaluation of columns, beams, slabs, and shear walls",
          "Evaluation for additional floors, heavy machinery installation, or change in building usage",
          "Prioritized deficiency mapping (as executed in projects such as Multi-Level Car Parking, Hyderabad)",
        ],
        image: "/images/ap/cfrp-step1-inspection.jpg",
        imageCaption: "Structural Column Evaluation & Surface Assessment Prior to Retrofit",
      },
      {
        stageNumber: "03",
        id: "design-consultancy",
        title: "Design Consultancy for Repair & Strengthening",
        shortTitle: "Design Consultancy",
        summary:
          "Engineering analysis, retrofit system selection, structural calculations, and statutory/authority approval support tailored to the building's exact structural deficiency.",
        deliverables: [
          "Structural retrofit design for deficit columns, beams, slabs, and shear walls",
          "Specification of optimal intervention (CFRP wrapping, laminates, NSM grooved bars, RC/steel jacketing, or external post-tensioning)",
          "Collaboration across specialist structural consultants & academic institutes (IIT Hyderabad, IIT Mumbai, VJTI Mumbai, SVNIT approvals, Associated / Renuka / CBM / J+W / STS / Infinity Grow Consultants)",
        ],
        image: "/images/ap/cfrp-bridge-girder.jpg",
        imageCaption: "Engineered Composite Strengthening & External Rod Design Integration",
      },
      {
        stageNumber: "04",
        id: "repair-application",
        title: "Repair & Strengthening Application",
        shortTitle: "Application & Execution",
        summary:
          "Skilled field execution covering concrete substrate rehabilitation, corrosion passivation, structural epoxy bonding, CFRP installation, and complementary conventional jacketing where engineered.",
        deliverables: [
          "Substrate Repair: Loose concrete chipping, rust removal & anti-rust coating, anode fixing, polymer-modified mortar (PMM), and epoxy injection grouting",
          "CFRP Strengthening Execution: Surface grinding, putty leveling, epoxy primer/saturant, CFRP sheet wrapping, CFRP laminates/plates, and NSM grooved laminates",
          "Complementary Methods & Finishing: RC jacketing, steel jacketing, externally bonded steel plates, terrace/wall waterproofing, and UV/moisture protective topcoats",
        ],
        image: "/images/ap/cfrp-sheet-column.jpg",
        imageCaption: "On-Site CFRP Structural Column Wrapping Execution",
      },
      {
        stageNumber: "05",
        id: "complete-solutions",
        title: "Complete Turnkey Strengthening Solutions",
        shortTitle: "Turnkey Solutions",
        summary:
          "An integrated single-window solution uniting initial structural testing, engineering audit, retrofit design, certified composite materials, and site execution—restoring building safety without full demolition.",
        deliverables: [
          "Single-point accountability from diagnosis to final protective curing",
          "Minimal demolition, negligible increase in column dimensions, and reduced downtime for occupied buildings",
          "Proven across residential towers (G+12 to G+24), commercial malls, hospitals, power plants, and municipal pipelines",
        ],
        image: "/images/ap/proj-kudal-after.jpg",
        imageCaption: "Completed Hospital Column & Beam-Junction Strengthening (Kartavya Sadhana Hospital, Kudal)",
      },
    ] as StrengtheningServiceStage[],

    executionGallery: [
      {
        src: "/images/ap/repair-antirust.jpg",
        label: "Rust Removal & Rebar Passivation",
      },
      {
        src: "/images/ap/repair-pmm.jpg",
        label: "Polymer-Modified Mortar (PMM) Application",
      },
      {
        src: "/images/ap/repair-grouting.jpg",
        label: "Epoxy Crack Injection Grouting",
      },
      {
        src: "/images/ap/cfrp-step3-epoxy.jpg",
        label: "Epoxy Primer & Bonding Coat",
      },
      {
        src: "/images/ap/cfrp-step4-sheet.jpg",
        label: "Shear Wall CFRP Fabric Wrapping",
      },
      {
        src: "/images/ap/cfrp-pune-slab.jpg",
        label: "Commercial Slab Carbon Laminate Bonding (Pune)",
      },
      {
        src: "/images/ap/repair-rcc-jacketing.jpg",
        label: "Reinforced Concrete (RC) Jacketing Works",
      },
      {
        src: "/images/ap/proj-vengurla-samant.jpg",
        label: "Completed Column Wrapping (Vengurla)",
      },
    ],
  },
};
