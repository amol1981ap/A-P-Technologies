export const siteConfig = {
  name: "AP Technologies",
  tagline: "Technology & Innovations",
  description:
    "Engineering-focused manufacturer and technical solutions provider across GFRP reinforcement, Basalt fibre rebars, CFRP structural strengthening, and RCC rehabilitation.",
  url: "https://aptechnologies.in", // REVIEW_REQUIRED: Confirm live domain
  founder: {
    name: "Amol Patil",
    credentials: "B.E. Textiles (VJTI Mumbai), Composite Product Expert & Technical Director",
  },
  contact: {
    phone: "+91 8180821364",
    secondaryPhone: "+91 9011095915",
    whatsapp: "918180821364",
    email: "support@aptechno.biz",
    secondaryEmail: "amolp3727@gmail.com",
    gst: "27APNPP5286R1ZN",
    address: "A/p. Mangaon, Tal - Hatkanangale, Dist - Kolhapur 416118, Maharashtra, India",
    locations: [
      "Kolhapur",
      "Pune",
      "Belgaum",
      "Karnataka",
      "Lucknow",
      "Dehradun",
      "Varanasi",
      "Chandauli",
      "Sullurpeta (AP)",
    ],
  },
  social: {
    facebook: "", // REVIEW_REQUIRED: Add official AP Technologies Facebook page URL when confirmed
    instagram: "", // REVIEW_REQUIRED
    linkedin: "", // REVIEW_REQUIRED
  },
  seo: {
    keywords: [
      "GFRP Rebars",
      "Basalt Fibre Rebars",
      "BFRP Reinforcement",
      "CFRP Rebars",
      "CFRP Structural Strengthening",
      "Fire Resistant GFRP",
      "Sand Coated GFRP Rebar",
      "Structural Rehabilitation",
      "RCC Strengthening India",
      "AP Technologies Kolhapur",
    ],
  },
  settings: {
    // Set to true only after explicit written permission from client organizations
    publicApproved: false,
  },
};

/**
 * Public site address used for canonical URLs, the sitemap and social previews.
 * Set NEXT_PUBLIC_SITE_URL in the deployment environment; the config value above is only a fallback.
 */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (fromEnv || siteConfig.url).replace(/\/+$/, "");
}
