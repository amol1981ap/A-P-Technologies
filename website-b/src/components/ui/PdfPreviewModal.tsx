"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  FileText,
  Monitor,
} from "lucide-react";
import { TechnicalDocument } from "@/config/documents";

interface PdfPreviewModalProps {
  document: TechnicalDocument | null;
  onClose: () => void;
}

export function PdfPreviewModal({ document: doc, onClose }: PdfPreviewModalProps) {
  const [page, setPage] = useState(1);
  const [zoomMode, setZoomMode] = useState<"FitH" | "Fit" | "100" | "125" | "150">("FitH");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!doc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [doc, onClose]);

  if (!doc || !doc.fileUrl) return null;

  const totalPages = doc.pages || 1;
  const zoomParam =
    zoomMode === "FitH" || zoomMode === "Fit" ? `view=${zoomMode}` : `zoom=${zoomMode}`;
  const pdfSrc = `${doc.fileUrl}#page=${page}&${zoomParam}&toolbar=1&navpanes=0`;

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {
        setIsFullscreen((prev) => !prev);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleZoomOut = () => {
    if (zoomMode === "150") setZoomMode("125");
    else if (zoomMode === "125") setZoomMode("100");
    else if (zoomMode === "100") setZoomMode("FitH");
    else setZoomMode("Fit");
  };

  const handleZoomIn = () => {
    if (zoomMode === "Fit" || zoomMode === "FitH") setZoomMode("100");
    else if (zoomMode === "100") setZoomMode("125");
    else setZoomMode("150");
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${doc.title}`}
    >
      <div
        ref={containerRef}
        className={`relative flex flex-col w-full bg-brand-graphite border border-brand-border-strong shadow-2xl overflow-hidden transition-all ${
          isFullscreen ? "h-full max-w-none" : "h-[92vh] max-w-6xl"
        }`}
      >
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-brand-steel border-b border-brand-border shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 bg-brand-graphite border border-brand-border-strong flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 text-brand-green" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-brand-green truncate">
                {doc.category} {doc.fileSize ? `• ${doc.fileSize}` : ""}
              </div>
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-brand-offwhite truncate">
                {doc.title}
              </h3>
            </div>
          </div>

          {/* Interactive Reader Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Page Stepper */}
            <div className="flex items-center border border-brand-border bg-brand-graphite px-1 py-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous Page"
                className="p-1 text-brand-gray hover:text-brand-offwhite disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-brand-offwhite font-bold select-none">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Next Page"
                className="p-1 text-brand-gray hover:text-brand-offwhite disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Zoom & Fit Controls */}
            <div className="hidden sm:flex items-center border border-brand-border bg-brand-graphite px-1 py-1 text-[11px] font-mono">
              <button
                type="button"
                onClick={handleZoomOut}
                title="Zoom Out"
                className="p-1 text-brand-gray hover:text-brand-offwhite cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomMode("FitH")}
                className={`px-2 py-0.5 uppercase transition-colors cursor-pointer ${
                  zoomMode === "FitH" ? "text-brand-green font-bold" : "text-brand-gray hover:text-brand-offwhite"
                }`}
              >
                Fit Width
              </button>
              <button
                type="button"
                onClick={() => setZoomMode("Fit")}
                className={`px-2 py-0.5 uppercase transition-colors cursor-pointer ${
                  zoomMode === "Fit" ? "text-brand-green font-bold" : "text-brand-gray hover:text-brand-offwhite"
                }`}
              >
                Fit Page
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                title="Zoom In"
                className="p-1 text-brand-gray hover:text-brand-offwhite cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              className="hidden md:flex items-center justify-center h-8 w-8 border border-brand-border bg-brand-graphite text-brand-gray hover:text-brand-offwhite hover:border-brand-border-strong transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            {/* Open in new tab */}
            <a
              href={doc.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open PDF in New Browser Tab"
              className="flex items-center gap-1.5 h-8 px-3 border border-brand-border bg-brand-graphite text-[11px] font-mono uppercase tracking-wider text-brand-offwhite hover:border-brand-green hover:text-brand-green transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Tab</span>
            </a>

            {/* Secondary Download Action */}
            <a
              href={doc.fileUrl}
              download
              className="flex items-center gap-1.5 h-8 px-3 bg-brand-green text-brand-graphite text-[11px] font-mono font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </a>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex items-center justify-center h-8 w-8 border border-brand-border-strong bg-brand-graphite text-brand-offwhite hover:bg-brand-amber hover:text-brand-graphite hover:border-brand-amber transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Embedded PDF Viewer Canvas */}
        <div className="relative flex-1 w-full bg-[#1a1d22] overflow-hidden">
          <iframe
            key={`${doc.id}-${page}-${zoomMode}`}
            src={pdfSrc}
            title={doc.title}
            className="w-full h-full border-0"
          />

          {/* Mobile Friendly Reader Fallback Bar */}
          <div className="sm:hidden absolute bottom-3 left-3 right-3 bg-brand-steel/95 backdrop-blur-md border border-brand-border-strong p-3 flex items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-2 text-[11px] font-mono text-brand-gray">
              <Monitor className="h-4 w-4 text-brand-green shrink-0" />
              <span>Tap Open Reader if mobile inline scroll is restricted.</span>
            </div>
            <a
              href={doc.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 px-3 py-1.5 bg-brand-green text-brand-graphite text-[10px] font-mono font-bold uppercase tracking-wider"
            >
              Open Reader
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
