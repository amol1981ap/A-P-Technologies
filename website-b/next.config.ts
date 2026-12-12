import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // All site imagery is served from /public, so no remote image hosts are allowed.
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    // /cfrp was a duplicate of the Strengthening section; keep old links and bookmarks working.
    return [{ source: "/cfrp", destination: "/strengthening", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // SAMEORIGIN (not DENY): the Technical Center previews PDFs in a same-origin iframe.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
