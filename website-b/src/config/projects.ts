export type ProjectCategory =
  | "Residential"
  | "Commercial"
  | "Healthcare & Hospitality"
  | "Infrastructure"
  | "Industrial"
  | "Repair & Strengthening";

export type Project = {
  id: string;
  name: string;
  location: string;
  category: ProjectCategory;
  client: string;
  scope: string;
  structuralSolution: string;
  consultant?: string;
  contractor?: string;
  status: "Completed" | "Ongoing";
  configuration?: string;
  image?: string; // Only populated when an actual project photograph exists in source material
  sourceDivision: "GFRP" | "CFRP & Rehabilitation";
  involvementNote: string;
};

export const projectsConfig: Project[] = [
  // RESIDENTIAL
  {
    id: "atmosphere-serene",
    name: "Atmosphere Serene",
    location: "Surat, Gujarat",
    category: "Residential",
    client: "Siddhi Vinayak Enterprise",
    configuration: "2 Basement + Ground + 18 Floors, Residential",
    scope: "Structural retrofit design, approval from local authority (SVNIT), and retrofit execution services.",
    structuralSolution: "Engineered structural retrofit & strengthening design",
    consultant: "CBM Engineers",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; associated consultant CBM Engineers.",
  },
  {
    id: "sahara-dreamland",
    name: "Sahara Dreamland",
    location: "Kalyan, Maharashtra",
    category: "Residential",
    client: "Sahara Elite",
    configuration: "Ground + 13 Floors, Residential",
    scope: "Structural rehabilitation design and execution of deficit columns using CFRP wrapping.",
    structuralSolution: "CFRP Column Wrapping",
    consultant: "Associated Structural Consultants",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant Associated Structural Consultants.",
  },
  {
    id: "amar-galaxy",
    name: "Amar Galaxy",
    location: "Dombivali, Maharashtra",
    category: "Residential",
    client: "Amar Realty Builders and Developers",
    configuration: "Ground + 15 Floors, Residential",
    scope: "Structural rehabilitation of deficit beams using carbon fibre wrapping.",
    structuralSolution: "CFRP Beam Wrapping",
    consultant: "Associated Structural Consultants",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant Associated Structural Consultants.",
  },
  {
    id: "gold-crest",
    name: "Gold Crest",
    location: "Dombivali, Maharashtra",
    category: "Residential",
    client: "Sonawane Group",
    configuration: "Ground + 12 Floors, Residential",
    scope: "Structural retrofit of deficit shear wall using glass fibre wrapping, reinforced concrete jacketing, and steel plate.",
    structuralSolution: "GFRP Wrapping, RC Jacketing & Steel Plate",
    consultant: "Infinity Grow Structural Consultant",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant Infinity Grow Structural Consultant.",
  },
  {
    id: "metro-luxuria",
    name: "Metro Luxuria",
    location: "Dombivali, Maharashtra",
    category: "Residential",
    client: "Nivara Engineers",
    configuration: "Ground + 24 Floors, Residential",
    scope: "Design and execution of structural strengthening of deficit shear walls using carbon fibre reinforced polymer, externally bonded steel plate, and reinforced concrete jacketing.",
    structuralSolution: "CFRP Shear Wall Strengthening, Steel Plate & RC Jacketing",
    consultant: "STS Consultants LLP",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant STS Consultants LLP.",
  },
  {
    id: "kripa-elite",
    name: "Kripa Elite Bliss",
    location: "Vikhroli, Mumbai",
    category: "Residential",
    client: "Kripa Elite",
    configuration: "Ground + 22 Floors, Residential",
    scope: "Design and execution of structural strengthening of deficit shear walls using externally bonded steel plate.",
    structuralSolution: "Externally Bonded Steel Plate",
    consultant: "Associated Structural Consultants",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant Associated Structural Consultants.",
  },

  // COMMERCIAL
  {
    id: "capital-mall",
    name: "The Capital Mall",
    location: "Vasai, Maharashtra",
    category: "Commercial",
    client: "Lakeshore India Private Limited / Achole Developers Private Limited",
    configuration: "Commercial Mall",
    scope: "Structural retrofit design for degraded columns and structural strengthening using carbon fibre wrapping and reinforced concrete (RC) jacketing.",
    structuralSolution: "CFRP Column Wrapping & RC Jacketing",
    consultant: "J+W Consultants",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; structural consultant J+W Consultants.",
  },
  {
    id: "kopa-pune",
    name: "The KOPA",
    location: "Pune, Maharashtra",
    category: "Commercial",
    client: "Lakeshore India Private Limited / Torna Developers Private Limited",
    configuration: "Commercial Mall",
    scope: "Structural modification using RC jacketing shear walls.",
    structuralSolution: "RC Jacketing Shear Walls",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio.",
  },
  {
    id: "mlcp-hyderabad",
    name: "Multi Level Car Parking",
    location: "Hyderabad, Telangana",
    category: "Commercial",
    client: "US Based MNC",
    configuration: "Ground + 3 Floors, Commercial MLCP",
    scope: "Structural Audit, Retrofit consultancy, and execution of structural strengthening for addition of Hydro panels at Roof.",
    structuralSolution: "Structural Audit & Load-Upgrade Retrofit",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio.",
  },

  // INDUSTRIAL
  {
    id: "pidilite",
    name: "Pidilite Industries – Dr Cipy",
    location: "Pune, Maharashtra",
    category: "Industrial",
    client: "Pidilite Industries",
    configuration: "Ground + 3 Floors, Industrial / Commercial",
    scope: "Structural Retrofit of Ground floor beams, columns, and slabs.",
    structuralSolution: "Beam, Column & Slab Structural Retrofit",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio.",
  },
  {
    id: "ntpc",
    name: "NTPC Nabinagar Super Thermal Power Project",
    location: "Nabinagar, Bihar",
    category: "Industrial",
    client: "NTPC Limited",
    configuration: "Power Plant / Industrial Infrastructure",
    scope: "Structural retrofit and rehabilitation of RCC structures.",
    structuralSolution: "RCC Structural Retrofit & Rehabilitation",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio.",
  },

  // HEALTHCARE & HOSPITALITY
  {
    id: "hotel-galaxy",
    name: "Hotel Galaxy",
    location: "Santacruz, Mumbai",
    category: "Healthcare & Hospitality",
    client: "Galaxy Interlink Private Limited",
    configuration: "Ground + 4 Floors, Hotel",
    scope: "Design and execution of structural strengthening of deficit shear walls using CFRP.",
    structuralSolution: "CFRP Shear Wall Strengthening",
    consultant: "Infinity Grow Structural Consultant",
    status: "Completed",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio; consultant Infinity Grow Structural Consultant.",
  },
  {
    id: "aiims-hyderabad",
    name: "AIIMS, BibiNagar",
    location: "Hyderabad, Telangana",
    category: "Healthcare & Hospitality",
    client: "NCC Limited",
    configuration: "Ground + 4 Floors, Hospital",
    scope: "Structural repair of distressed structural members using repair mortar, RCC Jacketing, and Injection Grouting.",
    structuralSolution: "Repair Mortar, RCC Jacketing & Injection Grouting",
    status: "Ongoing",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio (Status: Ongoing).",
  },
  {
    id: "hospital-kudal",
    name: "Kartavya Sadhana Hospital",
    location: "Kudal, Maharashtra",
    category: "Healthcare & Hospitality",
    client: "Kartavya Sadhana Hospital",
    configuration: "Hospital Building",
    scope: "Structural repair and external CFRP strengthening of beams, columns, and beam-column junctions.",
    structuralSolution: "CFRP Column & Junction Wrapping",
    contractor: "MSK Enterprises, Mumbai",
    status: "Completed",
    image: "/images/ap/proj-kudal-after.jpg",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Site photography documented in CFRP presentation; Contractor: MSK Enterprises Mumbai.",
  },

  // INFRASTRUCTURE (GFRP & CFRP)
  {
    id: "nipani-gokak-gutters",
    name: "RCC Roadside Gutters & Drainage",
    location: "Nipani & Gokak, Karnataka",
    category: "Infrastructure",
    client: "Ashoka Buildcon Site / Highway Drainage",
    configuration: "Highway RCC Drainage Gutters",
    scope: "Supply and on-site installation of corrosion-resistant GFRP rebar cages for roadside RCC drainage gutters.",
    structuralSolution: "GFRP Rebar Cages & Distribution Reinforcement",
    status: "Completed",
    image: "/images/ap/site-nipani-drain-cage.jpg",
    sourceDivision: "GFRP",
    involvementNote: "Direct GFRP installation documented in AP Technologies GFRP PDF & PPTX.",
  },
  {
    id: "water-pipeline",
    name: "Water Pipeline Structural Repair",
    location: "Navi Mumbai, Maharashtra",
    category: "Infrastructure",
    client: "NMMC",
    configuration: "Municipal Water Infrastructure",
    scope: "Structural repair of piers, chairs, and thrust block of water pipeline in Navi Mumbai.",
    structuralSolution: "Pier, Chair & Thrust Block Rehabilitation",
    status: "Ongoing",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Recorded in CFRP Strengthening Portfolio (Status: Ongoing).",
  },

  // REPAIR & STRENGTHENING
  {
    id: "dr-samant",
    name: "Dr Samant Residence Strengthening",
    location: "Vengurla, Maharashtra",
    category: "Repair & Strengthening",
    client: "Dr Samant",
    configuration: "Residential Structure",
    scope: "Column rehabilitation and external carbon fibre fabric wrapping for distressed residential columns.",
    structuralSolution: "External CFRP Sheet Wrapping",
    status: "Completed",
    image: "/images/ap/proj-vengurla-samant.jpg",
    sourceDivision: "CFRP & Rehabilitation",
    involvementNote: "Before/after column wrapping photographs documented in CFRP presentation.",
  },
];
