import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { getSiteUrl, siteConfig } from "@/config/site";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StickyContact } from "@/components/ui/StickyContact";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { UtmCapture } from "@/components/analytics/UtmCapture";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const ogImage = {
  url: "/og/ap-technologies-og.jpg",
  width: 1200,
  height: 630,
  alt: "AP Technologies: engineered to outlast corrosion. GFRP rebars and profiles, CFRP strengthening.",
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  alternates: { canonical: "./" },
  title: {
    default: `${siteConfig.name} | Advanced Composite & Structural Solutions`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: siteConfig.seo.keywords,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "./",
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [ogImage.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`scroll-smooth dark ${manrope.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('theme');
                  if (saved === 'light') {
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col bg-brand-graphite text-brand-offwhite pb-16 md:pb-0">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-brand-green focus:px-5 focus:py-3 focus:text-xs focus:font-mono focus:font-bold focus:uppercase focus:tracking-widest focus:text-brand-graphite"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <UtmCapture />
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <Footer />
          <StickyContact />
        </ThemeProvider>
      </body>
    </html>
  );
}
