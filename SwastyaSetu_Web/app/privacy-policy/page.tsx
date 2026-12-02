import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy & Intellectual Property",
  description:
    "Official Privacy Policy, Intellectual Property, and Authorship Declaration for the SwasthSetu platform, designed and engineered by Harsh Shirke.",
  alternates: {
    canonical: "/privacy-policy",
  },
  openGraph: {
    title: "Privacy Policy & Intellectual Property | SwasthSetu",
    description:
      "Official Privacy Policy, Intellectual Property, and Authorship Declaration for SwasthSetu by Harsh Shirke.",
    url: "/privacy-policy",
  },
};

const PORTFOLIO_URL = "https://harshshirke.vercel.app";

function CreatorLink({ className = "font-bold text-[#0a4f45] underline decoration-[#0d9488]/50 underline-offset-2 hover:text-[#0d9488]" }: { className?: string }) {
  return (
    <a
      href={PORTFOLIO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      Harsh Shirke
    </a>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">
      <SiteHeader />

      <section className="relative overflow-hidden bg-[#e8f4f1] pt-28 pb-14 sm:pt-36 sm:pb-16 border-b border-teal-900/10">
        <div className="mx-auto max-w-4xl px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#0d9488]/25 bg-white/80 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0a4f45]">
            Official Legal &amp; IP Notice
          </div>
          <h1
            className="mt-4 text-3xl font-extrabold tracking-tight text-[#0a4f45] sm:text-5xl"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            Privacy Policy &amp; Ownership
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600">
            SwasthSetu is an independent healthcare platform conceived, designed, and engineered by{" "}
            <CreatorLink />.
            Read our strict intellectual property protection notice, authorship declaration,
            and data privacy commitments below.
          </p>
          <p className="mt-2 font-mono text-xs text-slate-500">
            Last Updated: December 2026 · Sole Creator &amp; Owner:{" "}
            <CreatorLink className="font-semibold text-[#0a4f45] underline underline-offset-2 hover:text-[#0d9488]" />
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-12 sm:py-16 space-y-8">
        {/* Authorship & Complete Ownership */}
        <div className="rounded-3xl border border-[#ccfbf1] bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d9488] text-white font-bold">
              01
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0a4f45]">
              Project Authorship &amp; Sole Creation
            </h2>
          </div>
          <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-700">
            <strong>SwasthSetu is designed, engineered, and built by <CreatorLink />.</strong> Every component of the{" "}
            <strong>SwasthSetu</strong> platform—including{" "}
            <strong>
              ideation, problem research, system architecture, UI/UX design, full-stack
              development, offline-first SQLite engineering, voice AI integration, testing,
              and deployment
            </strong>
            —has been independently conceptualized, designed, built, and verified by{" "}
            <CreatorLink />.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              "Ideation & System Architecture",
              "UI/UX Design & Prototyping",
              "Mobile Apps & Web Development",
              "End-to-End Testing & Deployment",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0a4f45]"
              >
                <span className="h-2 w-2 rounded-full bg-[#0d9488]" />
                <span>
                  {item} — <CreatorLink />
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Strict Anti-Theft / Intellectual Property Warning */}
        <div className="rounded-3xl border-2 border-red-200 bg-red-50/60 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white font-bold">
              02
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-red-900">
              Strict Anti-Theft &amp; Intellectual Property Protection
            </h2>
          </div>
          <p className="mt-4 text-sm sm:text-[15px] font-semibold leading-relaxed text-red-950">
            STRICT NOTICE: No person, team, organization, or third party is permitted to
            steal, copy, clone, plagiarize, rebrand, redistribute, or claim ownership of
            this platform or any part of it.
          </p>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-red-900/90 list-disc pl-5">
            <li>
              All source code, UI designs, mobile application flows (Citizen App &amp; ASHA
              Worker App), admin command portal, ML workflows, documentation, and branding
              belong exclusively to <CreatorLink className="font-bold text-red-950 underline decoration-red-400 underline-offset-2 hover:text-red-700" />.
            </li>
            <li>
              Unauthorized reproduction, submission of this work in hackathons, competitions,
              academic evaluations, or commercial products by anyone other than{" "}
              <CreatorLink className="font-bold text-red-950 underline decoration-red-400 underline-offset-2 hover:text-red-700" /> without explicit prior written consent is strictly
              prohibited and constitutes intellectual property infringement.
            </li>
            <li>
              All timestamps, commit histories, deployment logs, and the officially
              published Zenodo record (
              <a
                href="https://doi.org/10.5281/zenodo.24755121"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs font-bold text-red-950 underline decoration-red-400 underline-offset-2 hover:text-red-700"
              >
                DOI: 10.5281/zenodo.24755121
              </a>
              ) serve as verifiable proof of original creation by{" "}
              <CreatorLink className="font-bold text-red-950 underline decoration-red-400 underline-offset-2 hover:text-red-700" />
              .
            </li>
          </ul>
        </div>

        {/* Data Collection & Privacy */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a4f45] text-white font-bold">
              03
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              Data Collection &amp; Privacy Commitment
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-sm sm:text-[15px] leading-relaxed text-slate-600">
            <p>
              When you submit the <strong>&ldquo;Try Mobile Apps&rdquo;</strong> request form
              on this website, we collect your Full Name, Email Address, Mobile Number, and
              Organization/Evaluation Role solely to evaluate your request and share early
              testing builds.
            </p>
            <p>
              We do <strong>not</strong> sell, rent, or distribute your personal contact
              details to third-party marketers or external brokers. Data submitted through the
              request form is delivered securely via encrypted SMTP directly to the platform
              creator (<CreatorLink />) at{" "}
              <span className="font-mono text-xs font-semibold text-[#0a4f45]">
                shirkeharsh6@gmail.com
              </span>
              .
            </p>
            <p>
              Within the SwasthSetu healthcare ecosystem, patient and child health records are
              designed around privacy-by-design principles aligned with India&apos;s Digital
              Personal Data Protection (DPDP) Act, 2023.
            </p>
          </div>
        </div>

        {/* Contact */}
        <div className="rounded-3xl border border-[#ccfbf1] bg-[#f0fdfa] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#0a4f45]">
              Questions or Official Inquiries?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              SwasthSetu — Designed &amp; Engineered by <CreatorLink /> · Contact:{" "}
              <a
                href="mailto:shirkeharsh6@gmail.com"
                className="font-semibold text-[#0d9488] underline underline-offset-2"
              >
                shirkeharsh6@gmail.com
              </a>
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0a4f45] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#063832]"
          >
            ← Back to Home
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
