import { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { MapPin, Phone, Mail, ArrowUpRight, MessageSquare, Share2 } from "lucide-react";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { RevealAnimation } from "@/components/ui/RevealAnimation";

export const metadata: Metadata = {
  title: "Contact Engineering Team",
  description:
    "Contact AP Technologies in Kolhapur, Maharashtra for GFRP reinforcement, Basalt fibre rebars, and CFRP structural strengthening.",
};

export default function ContactPage() {
  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(
    "Hello AP Technologies, I have a project enquiry regarding GFRP / Basalt / CFRP composite systems."
  )}`;

  return (
    <div className="flex flex-col w-full min-h-screen bg-brand-graphite">
      {/* HEADER */}
      <section className="relative pt-40 pb-24 lg:pt-52 lg:pb-32 overflow-hidden border-b border-brand-border">
        <div className="absolute inset-0 bg-brand-steel z-0" />
        <div className="absolute inset-0 bg-grid opacity-30 z-10 pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-20">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-8 bg-brand-green" />
              <span className="text-xs font-mono uppercase tracking-widest text-brand-green font-bold">
                Technical Consultation Desk
              </span>
            </div>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black uppercase tracking-tighter text-brand-offwhite mb-6 leading-[0.9]">
              Let&apos;s Talk <br /> Engineering.
            </h1>
            <p className="text-xl lg:text-2xl text-brand-gray max-w-2xl font-medium leading-relaxed">
              Connect directly with our technical team to discuss GFRP, Basalt, or CFRP specifications, bar schedules, and structural strengthening requirements.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 bg-brand-graphite transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-20">
            <div className="lg:col-span-5">
              <RevealAnimation>
                <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-10 border-b border-brand-border pb-6">
                  Direct Engineering Desk
                </h2>

                <div className="space-y-10">
                  <div className="flex items-start">
                    <div className="mt-1 mr-5 h-12 w-12 bg-brand-steel border border-brand-border-strong flex items-center justify-center shrink-0">
                      <MapPin className="h-5 w-5 text-brand-green" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-1">
                        Manufacturing & Corporate HQ
                      </h3>
                      <p className="text-brand-offwhite text-base font-medium leading-relaxed">
                        {siteConfig.contact.address}
                      </p>
                      <span className="block mt-1 text-xs font-mono text-brand-gray">
                        GSTIN: {siteConfig.contact.gst}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="mt-1 mr-5 h-12 w-12 bg-brand-steel border border-brand-border-strong flex items-center justify-center shrink-0">
                      <Phone className="h-5 w-5 text-brand-green" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-1">
                        Direct Technical Phone Lines
                      </h3>
                      <div>
                        <a
                          href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`}
                          className="text-brand-offwhite text-lg font-mono font-bold hover:text-brand-green transition-colors block"
                        >
                          {siteConfig.contact.phone}
                        </a>
                        <a
                          href={`tel:${siteConfig.contact.secondaryPhone.replace(/\s+/g, "")}`}
                          className="text-brand-gray text-base font-mono font-medium hover:text-brand-green transition-colors block"
                        >
                          {siteConfig.contact.secondaryPhone}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="mt-1 mr-5 h-12 w-12 bg-brand-steel border border-brand-border-strong flex items-center justify-center shrink-0">
                      <Mail className="h-5 w-5 text-brand-green" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-1">
                        Engineering & Sales Email
                      </h3>
                      <a
                        href={`mailto:${siteConfig.contact.email}`}
                        className="text-brand-offwhite text-lg font-mono font-bold hover:text-brand-green transition-colors block"
                      >
                        {siteConfig.contact.email}
                      </a>
                      <a
                        href={`mailto:${siteConfig.contact.secondaryEmail}`}
                        className="text-brand-gray text-sm font-mono font-medium hover:text-brand-green transition-colors block"
                      >
                        {siteConfig.contact.secondaryEmail}
                      </a>
                    </div>
                  </div>

                  {siteConfig.social.facebook && (
                    <div className="flex items-start">
                      <div className="mt-1 mr-5 h-12 w-12 bg-brand-steel border border-brand-border-strong flex items-center justify-center shrink-0">
                        <Share2 className="h-5 w-5 text-brand-green" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-gray mb-1">
                          Social Channel
                        </h3>
                        <a
                          href={siteConfig.social.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand-offwhite text-sm font-mono font-bold hover:text-brand-green transition-colors inline-flex items-center gap-1"
                        >
                          <span>Facebook Official Page</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </RevealAnimation>

              <RevealAnimation delay={0.15}>
                <SpotlightCard
                  spotlightColor="rgba(196, 232, 52, 0.1)"
                  borderColor="rgba(196, 232, 52, 0.4)"
                  className="mt-12 p-8 bg-brand-steel border border-brand-border"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-brand-green animate-status-pulse" />
                    <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-brand-green">
                      Immediate WhatsApp Support
                    </h3>
                  </div>
                  <p className="text-brand-offwhite font-medium mb-6 text-sm leading-relaxed">
                    Share site photographs, bar bending schedules, or strengthening requirements directly with our technical team.
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center bg-brand-green px-6 py-3.5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors gap-2"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>WhatsApp Our Engineers</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </SpotlightCard>
              </RevealAnimation>
            </div>

            <div className="lg:col-span-7">
              <RevealAnimation delay={0.1}>
                <SpotlightCard className="bg-brand-steel border border-brand-border p-8 md:p-12 shadow-xl">
                  <h2 className="text-3xl font-black uppercase tracking-tight text-brand-offwhite mb-10 border-b border-brand-border-strong pb-6">
                    Project Enquiry
                  </h2>
                  <EnquiryForm />
                </SpotlightCard>
              </RevealAnimation>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
