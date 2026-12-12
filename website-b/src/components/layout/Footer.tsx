import { siteConfig } from "@/config/site";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
    "Hello AP Technologies, I would like to discuss GFRP Rebars, GFRP Profiles, CFRP Rebars, or Building Repairing & Strengthening Services."
  )}`;

  return (
    <footer className="bg-brand-steel text-brand-gray border-t border-brand-border py-20 transition-colors">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          <div className="lg:col-span-4 space-y-5">
            <h3 className="text-2xl font-black text-brand-offwhite uppercase tracking-tighter">
              {siteConfig.name}
            </h3>
            <p className="max-w-xs text-sm font-medium leading-relaxed text-brand-gray">
              {siteConfig.description}
            </p>
            <div className="text-xs font-mono leading-relaxed text-brand-gray-muted">
              {siteConfig.contact.address}
            </div>
            <div className="pt-1 flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-brand-green">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-green" />
              GFRP · Structural Strengthening
            </div>
          </div>

          <div className="lg:col-span-3 lg:col-start-5">
            <h4 className="text-brand-offwhite text-xs font-mono font-bold uppercase tracking-widest mb-6 border-b border-brand-border-subtle pb-3">
              Divisions & Offerings
            </h4>
            <ul className="space-y-3 font-mono text-xs">
              <li>
                <Link href="/gfrp" className="text-brand-green hover:underline transition-colors font-bold">
                  Division I — GFRP Overview
                </Link>
              </li>
              <li>
                <Link href="/gfrp/rebars" className="text-brand-gray hover:text-brand-green transition-colors">
                  • GFRP Rebars
                </Link>
              </li>
              <li>
                <Link href="/gfrp/profiles" className="text-brand-gray hover:text-brand-green transition-colors">
                  • GFRP Profiles
                </Link>
              </li>
              <li className="pt-2">
                <Link href="/strengthening" className="text-brand-amber hover:underline transition-colors font-bold">
                  Division II — Strengthening Overview
                </Link>
              </li>
              <li>
                <Link href="/strengthening/cfrp-rebars" className="text-brand-gray hover:text-brand-amber transition-colors">
                  • CFRP Rebars
                </Link>
              </li>
              <li>
                <Link href="/strengthening/services" className="text-brand-gray hover:text-brand-amber transition-colors">
                  • Building Repairing & Strengthening
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-brand-offwhite text-xs font-mono font-bold uppercase tracking-widest mb-6 border-b border-brand-border-subtle pb-3">
              Resources
            </h4>
            <ul className="space-y-3 font-mono text-xs">
              <li>
                <Link href="/projects" className="text-brand-gray hover:text-brand-offwhite transition-colors">
                  Project Portfolio
                </Link>
              </li>
              <li>
                <Link href="/technical" className="text-brand-gray hover:text-brand-offwhite transition-colors">
                  Datasheet Previews
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-brand-gray hover:text-brand-offwhite transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-brand-gray hover:text-brand-offwhite transition-colors">
                  Contact Engineering
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-brand-offwhite text-xs font-mono font-bold uppercase tracking-widest mb-6 border-b border-brand-border-subtle pb-3">
              Direct Contact
            </h4>
            <ul className="space-y-3 font-mono text-xs">
              <li>
                <a
                  href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`}
                  className="hover:text-brand-offwhite transition-colors flex items-center justify-between group"
                >
                  <span>Call: {siteConfig.contact.phone}</span>
                  <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-brand-green" />
                </a>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand-green transition-colors flex items-center justify-between group text-brand-green"
                >
                  <span>WhatsApp Technical Desk</span>
                  <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="hover:text-brand-offwhite transition-colors flex items-center justify-between group"
                >
                  <span>{siteConfig.contact.email}</span>
                  <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-20 pt-8 border-t border-brand-border-subtle flex flex-col md:flex-row items-center justify-between text-xs font-mono tracking-widest text-brand-gray/60">
          <p>&copy; {new Date().getFullYear()} {siteConfig.name.toUpperCase()} • GSTIN {siteConfig.contact.gst}</p>
          <p className="mt-2 md:mt-0 text-brand-gray/40">GFRP REINFORCEMENT & STRUCTURAL STRENGTHENING</p>
        </div>
      </div>
    </footer>
  );
}
