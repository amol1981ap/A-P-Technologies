"use client";

import { useEffect } from "react";

/** Remembers utm_source / utm_campaign from an ad or post link, so the enquiry form can send them later. */
export function UtmCapture() {
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      for (const k of ["utm_source", "utm_campaign"]) {
        const v = q.get(k);
        if (v) sessionStorage.setItem(`ap_${k}`, v.slice(0, 80));
      }
    } catch {
      /* storage can be blocked; attribution is optional */
    }
  }, []);
  return null;
}
