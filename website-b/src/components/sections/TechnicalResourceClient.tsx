"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileSearch,
  Download,
  ShieldCheck,
  Clock,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import {
  technicalDocumentsConfig,
  TechnicalDocument,
  DocumentCategory,
} from "@/config/documents";
import { gfrpConfig } from "@/config/gfrp";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { PdfPreviewModal } from "@/components/ui/PdfPreviewModal";

const orderedCategories: DocumentCategory[] = [
  "PRODUCT DATASHEETS",
  "GFRP TECHNICAL DOCUMENTATION",
  "APPLICATION DOCUMENTATION",
  "CFRP TECHNICAL DOCUMENTATION",
  "STANDARDS & GUIDELINES",
  "GOVERNMENT CIRCULARS & RATE SCHEDULES",
];

export function TechnicalResourceClient() {
  const [previewDoc, setPreviewDoc] = useState<TechnicalDocument | null>(null);
  const [activeCat, setActiveCat] = useState<"ALL" | DocumentCategory>("ALL");

  const visibleCategories =
    activeCat === "ALL" ? orderedCategories : [activeCat];

  return (
    <>
      <div className="space-y-20">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pb-6 border-b border-brand-border">
          <button
            type="button"
            onClick={() => setActiveCat("ALL")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
              activeCat === "ALL"
                ? "bg-brand-green text-brand-graphite border-brand-green"
                : "bg-brand-steel text-brand-gray border-brand-border hover:text-brand-offwhite"
            }`}
          >
            All Documents
          </button>
          {orderedCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                activeCat === cat
                  ? "bg-brand-green text-brand-graphite border-brand-green"
                  : "bg-brand-steel text-brand-gray border-brand-border hover:text-brand-offwhite"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Organized Document Sections */}
        <div className="space-y-16">
          {visibleCategories.map((category) => {
            const docs = technicalDocumentsConfig.filter(
              (d) => d.category === category
            );
            if (docs.length === 0) return null;

            return (
              <div key={category} className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-px w-8 bg-brand-green" />
                  <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-brand-green">
                    {category}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {docs.map((doc) => (
                    <SpotlightCard
                      key={doc.id}
                      className="border border-brand-border bg-brand-steel p-6 sm:p-8 lg:p-10"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="max-w-3xl space-y-2">
                          <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-widest">
                            <span className="px-2 py-0.5 border border-brand-border bg-brand-graphite text-brand-offwhite font-bold">
                              {doc.category}
                            </span>
                            {doc.pages && (
                              <span className="text-brand-gray">
                                {doc.pages} Pages • {doc.fileSize}
                              </span>
                            )}
                            {doc.standardRef && (
                              <span className="text-brand-amber font-bold">
                                Ref: {doc.standardRef}
                              </span>
                            )}
                          </div>

                          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-brand-offwhite">
                            {doc.title}
                          </h3>
                          <p className="text-sm text-brand-gray font-medium leading-relaxed">
                            {doc.description}
                          </p>
                        </div>

                        {/* Actions: PREVIEW + DOWNLOAD (Only when PDF actually exists!) */}
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          {doc.status === "AVAILABLE" && doc.fileUrl ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="inline-flex items-center gap-2 bg-brand-green px-6 py-3.5 text-xs font-mono font-bold uppercase tracking-widest text-brand-graphite hover:bg-brand-offwhite transition-colors cursor-pointer shadow-md"
                              >
                                <FileSearch className="h-4 w-4" />
                                <span>Preview</span>
                              </button>
                              <a
                                href={doc.fileUrl}
                                download
                                className="inline-flex items-center gap-2 border border-brand-border-strong bg-brand-graphite px-5 py-3.5 text-xs font-mono font-bold uppercase tracking-widest text-brand-offwhite hover:border-brand-green hover:text-brand-green transition-colors"
                              >
                                <Download className="h-4 w-4" />
                                <span>Download</span>
                              </a>
                            </>
                          ) : doc.status === "PENDING_PDF" ? (
                            <Link
                              href="/contact?product=cfrp-datasheet"
                              className="inline-flex items-center gap-2 border border-brand-amber/50 bg-brand-amber/10 px-5 py-3.5 text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:bg-brand-amber hover:text-brand-graphite transition-colors"
                            >
                              <Clock className="h-4 w-4" />
                              <span>Request PDF Submittal</span>
                            </Link>
                          ) : (
                            <span className="inline-flex items-center gap-2 border border-brand-border bg-brand-graphite px-4 py-3 text-[11px] font-mono uppercase tracking-wider text-brand-gray">
                              <BookOpen className="h-3.5 w-3.5 text-brand-green" />
                              <span>Referenced Standard</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </SpotlightCard>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Technical Comparison Table */}
        <div className="pt-8 border-t border-brand-border">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="h-4 w-4 text-brand-green" />
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-brand-green">
              Centralized Material Comparison
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-brand-offwhite mb-8">
            Steel vs GFRP — Reference Specification Ranges
          </h2>

          <SpotlightCard className="overflow-x-auto border border-brand-border bg-brand-steel">
            <table className="w-full text-left text-brand-offwhite">
              <thead className="bg-brand-graphite border-b border-brand-border text-[10px] sm:text-xs font-bold font-mono uppercase tracking-normal sm:tracking-widest">
                <tr>
                  {gfrpConfig.technicalComparison.headers.map((h, i) => (
                    <th
                      key={i}
                      className={`px-2.5 py-4 sm:px-6 sm:py-5 ${
                        i > 0 ? "border-l border-brand-border-subtle" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border-subtle font-mono text-xs sm:text-sm break-words">
                {gfrpConfig.technicalComparison.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-brand-subtle transition-colors">
                    <td className="px-2.5 py-3 sm:px-6 sm:py-4 font-bold uppercase tracking-wider text-xs font-sans">
                      {row.property}
                    </td>
                    <td className="px-2.5 py-3 sm:px-6 sm:py-4 text-brand-gray font-medium border-l border-brand-border-subtle">
                      {row.steel}
                    </td>
                    <td className="px-2.5 py-3 sm:px-6 sm:py-4 text-brand-green font-bold border-l border-brand-border-subtle bg-brand-green/5">
                      {row.gfrp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SpotlightCard>

          <div className="mt-6 p-6 border border-brand-amber/30 bg-brand-steel flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <p className="text-xs font-mono text-brand-gray leading-relaxed max-w-3xl">
              {gfrpConfig.technicalComparison.verificationNote}
            </p>
            <Link
              href="/contact"
              className="shrink-0 group inline-flex items-center text-xs font-mono font-bold uppercase tracking-widest text-brand-amber hover:text-brand-offwhite transition-colors"
            >
              <span>Request Project Submittal</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      {/* Embedded Full-Screen Browser PDF Preview Modal */}
      <PdfPreviewModal
        key={previewDoc?.id ?? "closed"}
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </>
  );
}
