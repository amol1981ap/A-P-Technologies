"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { siteConfig } from "@/config/site";
import { Menu, X, ArrowUpRight, ChevronDown } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface NavDropdownItem {
  label: string;
  sublabel: string;
  href: string;
}

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"gfrp" | "strengthening" | null>(null);
  const [mobileSection, setMobileSection] = useState<"gfrp" | "strengthening" | null>("gfrp");

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const gfrpMenu: NavDropdownItem[] = [
    { label: "GFRP Division Overview", sublabel: "Explore Main Division I", href: "/gfrp" },
    { label: "GFRP Rebars", sublabel: "Composite Concrete Reinforcement", href: "/gfrp/rebars" },
    { label: "GFRP Profiles", sublabel: "Angles, Channels, Beams, Sheds & Pallets", href: "/gfrp/profiles" },
  ];

  const strengtheningMenu: NavDropdownItem[] = [
    { label: "Strengthening Overview", sublabel: "Explore Main Division II", href: "/strengthening" },
    { label: "CFRP Rebars", sublabel: "Carbon Fibre Reinforcement Bars", href: "/strengthening/cfrp-rebars" },
    { label: "Building Repairing & Strengthening", sublabel: "NDT → Audits → Design → Application", href: "/strengthening/services" },
  ];

  const isGfrpActive = pathname.startsWith("/gfrp");
  const isStrengtheningActive = pathname.startsWith("/strengthening") || pathname.startsWith("/cfrp");

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "bg-brand-graphite/92 backdrop-blur-xl border-b border-brand-border py-3.5 shadow-sm"
          : "bg-brand-graphite/60 backdrop-blur-md py-4 border-b border-brand-border/40"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo with Status Pulse */}
        <div className="flex-shrink-0 flex items-center gap-3">
          <Link href="/" className="group flex flex-col">
            <span className="text-lg font-black tracking-widest text-brand-offwhite uppercase transition-colors group-hover:text-brand-green">
              {siteConfig.name}
            </span>
            <span className="text-[9px] font-mono tracking-widest text-brand-gray uppercase flex items-center gap-1.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-green animate-status-pulse" />
              GFRP · Structural Strengthening
            </span>
          </Link>
        </div>

        {/* Desktop Centered Pill Menu with Clean Division Submenus */}
        <div className="hidden lg:flex items-center space-x-1 bg-brand-steel/80 backdrop-blur-md border border-brand-border px-2.5 py-1.5 rounded-full shadow-inner">
          {/* GFRP Division Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("gfrp")}
            onMouseLeave={() => setOpenDropdown(null)}
            onFocus={() => setOpenDropdown("gfrp")}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenDropdown(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenDropdown(null);
            }}
          >
            <Link
              href="/gfrp"
              aria-haspopup="true"
              aria-expanded={openDropdown === "gfrp"}
              onClick={() => setOpenDropdown(null)}
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 text-xs tracking-wider uppercase font-mono transition-all rounded-full ${
                isGfrpActive
                  ? "bg-brand-offwhite text-brand-graphite font-bold shadow-sm"
                  : "text-brand-gray hover:text-brand-offwhite hover:bg-brand-subtle-hover"
              }`}
            >
              <span>GFRP</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </Link>

            {openDropdown === "gfrp" && (
              <div className="absolute left-0 top-full pt-2 w-80 z-50">
                <div className="bg-brand-graphite border border-brand-border-strong shadow-2xl p-2 space-y-1">
                  {gfrpMenu.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className={`block p-3 border transition-colors ${
                        pathname === item.href
                          ? "bg-brand-steel border-brand-green text-brand-green"
                          : "border-transparent hover:bg-brand-steel hover:border-brand-border text-brand-offwhite"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold uppercase tracking-wider">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-brand-gray mt-0.5">{item.sublabel}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Strengthening Division Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("strengthening")}
            onMouseLeave={() => setOpenDropdown(null)}
            onFocus={() => setOpenDropdown("strengthening")}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenDropdown(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpenDropdown(null);
            }}
          >
            <Link
              href="/strengthening"
              aria-haspopup="true"
              aria-expanded={openDropdown === "strengthening"}
              onClick={() => setOpenDropdown(null)}
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 text-xs tracking-wider uppercase font-mono transition-all rounded-full ${
                isStrengtheningActive
                  ? "bg-brand-offwhite text-brand-graphite font-bold shadow-sm"
                  : "text-brand-gray hover:text-brand-offwhite hover:bg-brand-subtle-hover"
              }`}
            >
              <span>Strengthening</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </Link>

            {openDropdown === "strengthening" && (
              <div className="absolute left-0 top-full pt-2 w-84 z-50">
                <div className="bg-brand-graphite border border-brand-border-strong shadow-2xl p-2 space-y-1">
                  {strengtheningMenu.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className={`block p-3 border transition-colors ${
                        pathname === item.href
                          ? "bg-brand-steel border-brand-amber text-brand-amber"
                          : "border-transparent hover:bg-brand-steel hover:border-brand-border text-brand-offwhite"
                      }`}
                    >
                      <div className="text-xs font-mono font-bold uppercase tracking-wider">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-brand-gray mt-0.5">{item.sublabel}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {[
            { name: "Projects", href: "/projects" },
            { name: "Technical", href: "/technical" },
            { name: "About", href: "/about" },
          ].map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={`relative px-3.5 py-1.5 text-xs tracking-wider uppercase font-mono transition-all rounded-full ${
                  isActive
                    ? "bg-brand-offwhite text-brand-graphite font-bold shadow-sm"
                    : "text-brand-gray hover:text-brand-offwhite hover:bg-brand-subtle-hover"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* Right Action & Theme Toggle */}
        <div className="hidden lg:flex items-center space-x-3">
          <ThemeToggle className="rounded-full !border-brand-border" />
          <Link
            href="/contact"
            className="group relative inline-flex items-center gap-2 px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider text-brand-offwhite bg-brand-steel border border-brand-border-strong hover:border-brand-green hover:text-brand-green transition-all duration-300 shadow-sm"
          >
            <span>Talk to an Engineer</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-brand-green" />
          </Link>
        </div>

        {/* Mobile Menu Button & Theme Toggle */}
        <div className="lg:hidden flex items-center gap-3">
          <ThemeToggle className="rounded-full" />
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            className="text-brand-offwhite p-2 border border-brand-border bg-brand-steel rounded-md cursor-pointer"
          >
            {isOpen ? <X size={20} strokeWidth={2} /> : <Menu size={20} strokeWidth={2} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {isOpen && (
        <div id="mobile-navigation" className="lg:hidden absolute top-full left-0 w-full border-t border-brand-border bg-brand-graphite/98 backdrop-blur-2xl px-5 pt-4 pb-8 space-y-2 shadow-2xl max-h-[82vh] overflow-y-auto">
          {/* Mobile Division I: GFRP */}
          <div className="border-b border-brand-border-subtle pb-2">
            <button
              type="button"
              onClick={() => setMobileSection(mobileSection === "gfrp" ? null : "gfrp")}
              className="w-full flex items-center justify-between px-3 py-3 text-xs font-mono font-bold uppercase tracking-widest text-brand-green"
            >
              <span>Main Division I — GFRP</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  mobileSection === "gfrp" ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobileSection === "gfrp" && (
              <div className="pl-4 space-y-1 pb-2">
                {gfrpMenu.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`block px-3 py-2.5 text-xs font-mono uppercase tracking-wider ${
                      pathname === item.href ? "text-brand-green font-bold" : "text-brand-offwhite"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Division II: Strengthening */}
          <div className="border-b border-brand-border-subtle pb-2">
            <button
              type="button"
              onClick={() =>
                setMobileSection(mobileSection === "strengthening" ? null : "strengthening")
              }
              className="w-full flex items-center justify-between px-3 py-3 text-xs font-mono font-bold uppercase tracking-widest text-brand-amber"
            >
              <span>Main Division II — Strengthening</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  mobileSection === "strengthening" ? "rotate-180" : ""
                }`}
              />
            </button>
            {mobileSection === "strengthening" && (
              <div className="pl-4 space-y-1 pb-2">
                {strengtheningMenu.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`block px-3 py-2.5 text-xs font-mono uppercase tracking-wider ${
                      pathname === item.href ? "text-brand-amber font-bold" : "text-brand-offwhite"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {[
            { name: "Projects", href: "/projects" },
            { name: "Technical", href: "/technical" },
            { name: "About", href: "/about" },
          ].map((link) => (
            <Link
              key={link.name}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-3.5 text-xs font-mono font-bold uppercase tracking-widest border-b border-brand-border-subtle transition-colors ${
                pathname === link.href ? "text-brand-green bg-brand-subtle" : "text-brand-gray hover:text-brand-offwhite"
              }`}
            >
              {link.name}
            </Link>
          ))}
          <div className="pt-4">
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full px-6 py-4 bg-brand-green text-brand-graphite text-xs font-mono font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
            >
              <span>Talk to an Engineer</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
