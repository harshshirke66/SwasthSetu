import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { CREATOR_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "IEEE Research Paper",
  description:
    "Read and download the IEEE conference paper on SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital Healthcare Ecosystem, authored by Harsh Shirke.",
  alternates: {
    canonical: "/paper",
  },
  openGraph: {
    title: "IEEE Research Paper | SwasthSetu",
    description:
      "SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital Healthcare Ecosystem for Frontline ASHA Workers and Rural Communities — by Harsh Shirke.",
    url: "/paper",
  },
};

export default function PaperPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#e8f4f1] pt-28 pb-10 sm:pt-34 sm:pb-12 border-b border-teal-900/10">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#0d9488]/25 bg-white/85 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0a4f45]">
                  IEEE Format Technical Publication
                </span>
                <a
                  href="https://doi.org/10.5281/zenodo.24755121"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-50 px-3.5 py-1 font-mono text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                >
                  DOI: 10.5281/zenodo.24755121 ↗
                </a>
              </div>
              <h1
                className="mt-3 text-2xl font-extrabold tracking-tight text-[#0a4f45] sm:text-4xl"
                style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
              >
                SwasthSetu Research Paper
              </h1>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-600">
                <em>
                  SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital
                  Healthcare Ecosystem for Frontline ASHA Workers and Rural
                  Communities
                </em>{" "}
                — Authored by{" "}
                <a
                  href={CREATOR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#0a4f45] underline decoration-[#0d9488]/50 underline-offset-2 hover:text-[#0d9488]"
                >
                  Harsh Shirke
                </a>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/SwasthSetu.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#0a4f45] bg-white px-5 py-2.5 text-sm font-bold text-[#0a4f45] transition hover:bg-[#f0fdfa]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
                Open in New Tab
              </a>
              <a
                href="/SwasthSetu.pdf"
                download="SwasthSetu_IEEE_Paper.pdf"
                className="inline-flex items-center gap-2 rounded-full bg-[#0a4f45] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#0a4f45]/20 transition hover:bg-[#063832]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download PDF
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 sm:px-8 py-8 sm:py-10">
        {/* Official Zenodo Citation & DOI Bar */}
        <div className="mb-4 rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] px-5 py-4 text-xs sm:text-sm text-slate-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="font-bold text-[#0a4f45]">
              Published &amp; Indexed on Zenodo (CERN) · OpenAIRE
            </span>
            <a
              href="https://doi.org/10.5281/zenodo.24755121"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs font-bold text-[#0d9488] underline underline-offset-2 hover:text-[#0a4f45]"
            >
              https://doi.org/10.5281/zenodo.24755121
            </a>
          </div>
          <p className="mt-1.5 font-mono text-[11px] sm:text-xs text-slate-600">
            Citation: Shirke, H. (2026). SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital Healthcare Ecosystem for Frontline ASHA Workers and Rural Communities (Version 1.0.0). https://doi.org/10.5281/zenodo.24755121
          </p>
        </div>

        {/* Embedded PDF Viewer */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <span className="font-mono font-semibold text-[#0a4f45]">
              SwasthSetu.pdf (IEEEtran · 5 Pages)
            </span>
            <Link
              href="/"
              className="font-semibold text-[#0d9488] hover:underline"
            >
              ← Back to Platform Overview
            </Link>
          </div>
          <iframe
            src="/SwasthSetu.pdf#view=FitH"
            title="SwasthSetu IEEE Research Paper PDF"
            className="h-[72vh] min-h-[520px] w-full border-0"
          />
        </div>

        {/* Mobile / Browser Fallback Helper */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] px-5 py-3.5 text-xs sm:text-sm text-slate-700">
          <p>
            On mobile browsers where inline PDF preview is restricted, tap{" "}
            <strong>Open in New Tab</strong> or <strong>Download PDF</strong> above
            to read the full 5-page IEEE paper.
          </p>
          <a
            href="/SwasthSetu.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 font-bold text-[#0a4f45] underline underline-offset-2 hover:text-[#0d9488]"
          >
            Direct PDF Link →
          </a>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
