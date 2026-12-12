"use client";

import { siteConfig } from "@/config/site";
import { Phone, MessageSquare, Mail } from "lucide-react";
import Link from "next/link";

export function StickyContact() {
  const whatsappMsg = "Hello AP Technologies, I have a project requirement for [GFRP/CFRP/Structural Repair]. Project location: ____. Project type: ____. Please contact me for a technical discussion.";
  const whatsappUrl = `https://wa.me/${siteConfig.contact.whatsapp}?text=${encodeURIComponent(whatsappMsg)}`;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex h-16 w-full border-t border-brand-border bg-brand-graphite/90 backdrop-blur-xl lg:hidden transition-colors">
      <a 
        href={`tel:${siteConfig.contact.phone.replace(/\s+/g, "")}`} 
        className="flex flex-1 flex-col items-center justify-center border-r border-brand-border text-[10px] font-bold font-mono uppercase tracking-widest text-brand-offwhite hover:bg-brand-subtle active:bg-brand-subtle-hover transition-colors"
      >
        <Phone className="mb-1.5 h-4 w-4" />
        Call
      </a>
      
      <a 
        href={whatsappUrl} 
        target="_blank" 
        rel="noopener noreferrer"
        className="flex flex-1 flex-col items-center justify-center border-r border-brand-border text-[10px] font-bold font-mono uppercase tracking-widest text-brand-green bg-brand-green/5 hover:bg-brand-green/10 active:bg-brand-green/20 transition-colors"
      >
        <MessageSquare className="mb-1.5 h-4 w-4" />
        WhatsApp
      </a>
      
      <Link 
        href="/contact" 
        className="flex flex-1 flex-col items-center justify-center text-[10px] font-bold font-mono uppercase tracking-widest text-brand-offwhite hover:bg-brand-subtle active:bg-brand-subtle-hover transition-colors"
      >
        <Mail className="mb-1.5 h-4 w-4" />
        Enquire
      </Link>
    </div>
  );
}
