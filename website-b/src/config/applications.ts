export interface ApplicationDivision {
  id: string;
  code: string;
  icon: "bridge" | "droplet" | "road" | "ship" | "building";
  title: string;
  subtitle: string;
  environments: string[];
  gfrpRole: string;
  cfrpRole: string;
  standardReference?: string;
  primaryImage: string;
  primaryImageCaption: string;
  secondaryImage: string;
  secondaryImageCaption: string;
  /** Badge shown on the images. Defaults: "GFRP" on the primary image, "APPLICATION / CFRP" on the secondary. */
  primaryImageTag?: string;
  secondaryImageTag?: string;
}

export const applicationsConfig = {
  eyebrow: "Application Architecture • GFRP vs CFRP Differentiation",
  headline: "ENGINEERED FOR INFRASTRUCTURE. DESIGNED FOR STRUCTURAL PERFORMANCE.",
  intro:
    "GFRP and CFRP serve fundamentally different engineering roles. GFRP serves primarily as internal non-corrosive reinforcement in new concrete construction, while CFRP serves both specialized high-modulus reinforcement and external structural strengthening/rehabilitation of existing distressed RCC structures.",
  divisions: [
    {
      id: "infrastructure",
      code: "01",
      icon: "bridge",
      title: "Infrastructure",
      subtitle: "Bridges, Precast RCC & Industrial Civil Works",
      environments: [
        "RCC infrastructure & industrial floorings",
        "Bridge deck slabs & enclosures",
        "Precast RCC components (pipes, compound walls)",
        "Substations, transformers & TBM soft-eye openings",
      ],
      gfrpRole:
        "Internal corrosion-free reinforcement for new industrial slabs, precast elements, bridge decks, and non-conductive RF/high-voltage zones.",
      cfrpRole:
        "External strengthening and flexural/shear rehabilitation of existing bridge girders, piers, power-plant RCC structures, and industrial floors.",
      primaryImage: "/images/ap/app-industrial-floor.jpg",
      primaryImageCaption: "GFRP Reinforcement Grid — Industrial Flooring",
      secondaryImage: "/images/ap/cfrp-bridge-girder.jpg",
      secondaryImageCaption: "CFRP Sheet & Rod Strengthening — Bridge Girder",
    },
    {
      id: "drainage-water",
      code: "02",
      icon: "droplet",
      title: "Drainage & Water Management",
      subtitle: "Gutters, Treatment Plants, Canals & Acid Ponds",
      environments: [
        "RCC roadside gutters & drainage channels",
        "Water & sewage treatment facilities",
        "RCC water tanks & swimming pools",
        "Chemical plants, acid ponds & canal structures",
      ],
      gfrpRole:
        "Non-corrosive, chemically resistant reinforcement for moisture-saturated gutters, clarifier tanks, chemical bunds, and canal linings.",
      cfrpRole:
        "Structural repair, crack injection, and external wrapping of existing deteriorated water tanks, treatment basins, and pipeline piers.",
      primaryImage: "/images/ap/site-nipani-gutter-1.jpg",
      primaryImageCaption: "AP Technologies GFRP Installation — RCC Gutters (Nipani, Karnataka)",
      secondaryImage: "/images/ap/site-nipani-drain-cage.jpg",
      secondaryImageCaption: "GFRP Rebar Cages — Roadside RCC Drain Under Construction (Nipani, Karnataka)",
      secondaryImageTag: "GFRP",
    },
    {
      id: "highways-roads",
      code: "03",
      icon: "road",
      title: "Highways & Roads",
      subtitle: "Pavements, Approach Slabs, Toll Plazas & Crash Barriers",
      environments: [
        "Highway construction & RCC roads",
        "Continuously Reinforced Concrete Pavements (CRCP)",
        "Bridge decks, box culverts & crash barriers",
        "Toll plaza infrastructure & roadside drains",
      ],
      gfrpRole:
        "Reinforcement in permitted new road and highway concrete components per IRC 137:2022 and MoRTH value-engineering circulars.",
      cfrpRole:
        "External strengthening and structural rehabilitation of existing highway bridge girders, deck soffits, and heavily loaded approach slabs.",
      standardReference: "IRC 137:2022 & Central Govt. MoRTH Circular",
      primaryImage: "/images/ap/site-gokak-roadside-gutter.jpg",
      primaryImageCaption: "GFRP Mesh Reinforcement — Highway-Side RCC Gutter (Gokak, Karnataka)",
      secondaryImage: "/images/ap/site-nipani-gutter-2.jpg",
      secondaryImageCaption: "Roadside Concrete Pour over GFRP Reinforcement Cage",
      secondaryImageTag: "GFRP",
    },
    {
      id: "ports-marine",
      code: "04",
      icon: "ship",
      title: "Ports, Marine & Import/Export Infrastructure",
      subtitle: "Coastal Defenses, Seawalls & Chloride-Rich Terminals",
      environments: [
        "Port infrastructure & waterfront import/export concrete yards",
        "Coastal seawalls, bulkheads & wave-exposed concrete",
        "Floating marine docks & splash-zone structures",
        "Salt-exposed waterfront buildings & jetties",
      ],
      gfrpRole:
        "Internal reinforcement for corrosion-vulnerable coastal concrete components, seawalls, and waterfront slabs exposed to high salinity—applied within structural engineering scope (does not replace all port materials).",
      cfrpRole:
        "External strengthening and chloride-damage rehabilitation of existing marine concrete beams, pile caps, and waterfront structural members.",
      primaryImage: "/images/ap/app-seashore-wall.jpg",
      primaryImageCaption: "GFRP Cage Reinforcement — Seashore Retaining Wall",
      secondaryImage: "/images/ap/app-coastal-wall.jpg",
      secondaryImageTag: "SITE PHOTO",
      secondaryImageCaption: "Coastal Concrete Wall Reinforcement Against Salt Spray",
    },
    {
      id: "buildings-vertical",
      code: "05",
      icon: "building",
      title: "Buildings & Vertical Structures",
      subtitle: "New-Build Composite Detailing vs Existing RCC Retrofits",
      environments: [
        "Residential & commercial buildings",
        "Multi-level car parking structures",
        "Compound walls, industrial sheds & 2-way slabs",
        "Seismic & load-capacity retrofitting of existing RCC towers",
      ],
      gfrpRole:
        "New-build reinforcement in permitted applications (compound walls, industrial flooring, 2-way slabs, and load-bearing frameworks up to Ground + 3 floors with structural engineer consultation per source guidelines).",
      cfrpRole:
        "External structural strengthening of existing residential, commercial, and hospital buildings—upgrading columns, beams, slabs, and shear walls for extra floors, MEP loads, or seismic resilience.",
      primaryImage: "/images/ap/site-maharashtra-slab.jpg",
      primaryImageCaption: "New Construction — GFRP 2-Way Slab Distribution Reinforcement (Maharashtra)",
      secondaryImage: "/images/ap/cfrp-mumbai-beam.jpg",
      secondaryImageCaption: "Existing Building — CFRP Beam & Slab External Strengthening (Mumbai)",
    },
  ] as ApplicationDivision[],
};
