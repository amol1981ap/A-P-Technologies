export interface GfrpProfileType {
  id: string;
  name: string;
  category: "Structural Section" | "Architectural / Utility" | "Industrial & Site Systems";
  description: string;
  applications: string[];
  image?: string;
  imageCaption?: string;
}

export const gfrpProfilesConfig = {
  divisionTitle: "GFRP Profiles",
  subtitle: "Pultruded Glass Fibre Structural Members & Utility Systems",
  description:
    "AP Technologies manufactures pultruded Glass Fibre Reinforced Polymer (GFRP) structural profiles engineered as a corrosion-resistant, lightweight, non-conductive alternative to Mild Steel (MS) structural members.",
  verifiedCapabilitiesSummary:
    "Company documentation specifies Glass Fibre FRP profiles including angles, channels, beams, light poles, canopies, greenhouse/industrial shed frameworks, 100% glass-fibre transportation pallets, and FRP scaffolding systems.",

  documentedProperties: [
    {
      label: "Stated Tensile Strength",
      value: "Up to 500 MPa",
      note: "Tensile strength for glass fibre FRP structural profiles; varies by profile section and wall thickness.",
    },
    {
      label: "Shear, Compression & Flexure",
      value: "Structural Grade",
      note: "Documented as having good shear strength, compressive strength, and bending modulus capable of withstanding roofing and air-pressure loads.",
    },
    {
      label: "Corrosion & Rust Behavior",
      value: "Non-Corrosive",
      note: "Non-rusting, impervious to moisture and corrosive agricultural or industrial atmospheres compared to Mild Steel (MS).",
    },
    {
      label: "Electrical Insulation",
      value: "Non-Conductive",
      note: "Electrically non-conductive structural sections and scaffolding—improving safety near electrical lines.",
    },
    {
      label: "Weight & Economics",
      value: "25–30% Saving (MS Sheds)",
      note: "Source notes FRP shed structures as 25–30% more economical than comparable MS structures, with FRP scaffolding ~4x lighter than metal.",
    },
  ],

  profileTypes: [
    {
      id: "angles-channels-beams",
      name: "GFRP Angles, Channels & Beams",
      category: "Structural Section",
      description:
        "Pultruded structural Glass FRP angles, channels, and beam sections designed to replace conventional Mild Steel (MS) members in domestic, agricultural, and industrial structures.",
      applications: [
        "Industrial sheds & fabricated structural trusses",
        "Roofing support frames withstanding wind/air pressure",
        "Corrosive chemical-plant walkways and framing",
      ],
      image: "/images/ap/profile-shed-diagram.jpg",
      imageCaption: "FRP Structural Shed Engineering Views (Top, Front & Side Sections)",
    },
    {
      id: "greenhouses-canopies",
      name: "Agricultural Greenhouses, Polyhouses & Canopies",
      category: "Architectural / Utility",
      description:
        "Complete corrosion-free Glass FRP structural frameworks for agricultural greenhouses, polyhouses, and light poles/canopies exposed to high humidity and fertilizers.",
      applications: [
        "Agricultural greenhouses & polyhouse structures",
        "Outdoor canopies & utility light poles",
        "Coastal & high-humidity agricultural shelters",
      ],
      image: "/images/ap/profile-greenhouse.jpg",
      imageCaption: "Installed FRP Structural Member Greenhouse Framework",
    },
    {
      id: "frp-pallets",
      name: "100% Glass Fibre FRP Pallets",
      category: "Industrial & Site Systems",
      description:
        "Lightweight, foldable full-box and transportation pallets manufactured from pultruded glass-fibre composite profiles for automotive component logistics.",
      applications: [
        "Automotive parts transportation",
        "Foldable & reusable factory box pallets",
        "Moisture-proof industrial material handling",
      ],
      image: "/images/ap/profile-frp-pallet.jpg",
      imageCaption: "100% Glass Fibre Structural Profile Box Pallet",
    },
    {
      id: "frp-scaffolding",
      name: "Non-Conductive FRP Scaffolding",
      category: "Industrial & Site Systems",
      description:
        "Foldable composite scaffolding towers (~4x lighter than metal scaffolding) built for safer multi-storey construction, maintenance, and electrical-zone access.",
      applications: [
        "Multi-storey building facade & maintenance work",
        "Substations & electrical hazard environments",
        "Foldable portable construction access towers",
      ],
      image: "/images/ap/profile-frp-scaffolding.jpg",
      imageCaption: "FRP Non-Conductive Modular Tower Scaffolding",
    },
  ] as GfrpProfileType[],

  missingSpecificationsDisclosure: [
    "Standard cross-sectional dimensions (leg widths, web heights, wall thicknesses in mm) for Angles, Channels, I-Beams, and Tubes",
    "Section properties (area, moment of inertia Ixx/Iyy, section modulus, weight per meter)",
    "Allowable span / load-deflection tables and connection bolting guidelines",
    "Applicable structural profile standards/certifications (e.g., ASTM D3917 / EN 13706 / IS profile codes)",
    "Dedicated close-up studio photographs of individual Angle, Channel, and Beam cross-sections",
  ],
};
