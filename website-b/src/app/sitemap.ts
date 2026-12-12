import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/site";

// /cfrp is intentionally left out: it now permanently redirects to /strengthening (see next.config.ts).
const routes: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/gfrp", priority: 0.9 },
  { path: "/gfrp/rebars", priority: 0.9 },
  { path: "/gfrp/profiles", priority: 0.8 },
  { path: "/strengthening", priority: 0.9 },
  { path: "/strengthening/cfrp-rebars", priority: 0.8 },
  { path: "/strengthening/services", priority: 0.8 },
  { path: "/projects", priority: 0.7 },
  { path: "/technical", priority: 0.7 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.8 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const lastModified = new Date();
  return routes.map(({ path, priority }) => ({
    url: `${base}${path === "/" ? "" : path}`,
    lastModified,
    changeFrequency: "monthly",
    priority,
  }));
}
