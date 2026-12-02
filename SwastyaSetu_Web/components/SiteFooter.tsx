import Image from "next/image";
import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="relative border-t border-teal-900/50 bg-[#052822] text-slate-300">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <a href="#top" className="inline-flex items-center gap-3 transition hover:opacity-90">
              <Image
                src="/logo.png"
                alt="SwasthSetu logo"
                width={40}
                height={40}
                className="h-10 w-auto object-contain"
              />
              <span
                className="text-2xl font-bold tracking-tight text-white"
                style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
              >
                SwasthSetu
              </span>
            </a>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-teal-100/70">
              Connecting rural citizens, frontline ASHA field workers, and district health administrators on one unified, offline-first digital stack.
            </p>
            <p className="mt-3 text-xs font-semibold text-[#2dd4bf]">
              Designed &amp; Engineered by{" "}
              <a
                href="https://harshshirke.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#2dd4bf]/50 underline-offset-2 transition-colors hover:text-white"
              >
                Harsh Shirke
              </a>{" "}
              — ideation, architecture, development &amp; testing.
            </p>
          </div>

          {/* Mobile Apps Column */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">
              Mobile Apps
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-teal-100/70">
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  User App (Citizen & Family)
                </a>
              </li>
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Worker App (ASHA & ANM)
                </a>
              </li>
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Offline-First SQLite Sync
                </a>
              </li>
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  ABHA Health ID Linking
                </a>
              </li>
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Voice-Assisted Forms
                </a>
              </li>
            </ul>
          </div>

          {/* Command Center Column */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">
              Command Center
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-teal-100/70">
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  District Portal Overview
                </a>
              </li>
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  ASHA Worker Onboarding
                </a>
              </li>
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  GPS-Verified Visit Audits
                </a>
              </li>
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Child Nutrition Risk Queue
                </a>
              </li>
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  FastAPI ML Triage Service
                </a>
              </li>
            </ul>
          </div>

          {/* Quick Platform Navigation */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#2dd4bf]">
              Platform
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-teal-100/70">
              <li>
                <a href="#top" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Home
                </a>
              </li>
              <li>
                <a href="#demo" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Interactive Demo
                </a>
              </li>
              <li>
                <a href="#apps" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Mobile Apps
                </a>
              </li>
              <li>
                <a href="#admin" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Admin Portal
                </a>
              </li>
              <li>
                <Link href="/#how" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/paper" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Research Paper (IEEE)
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="inline-block transition-all duration-200 hover:text-white hover:translate-x-1">
                  Privacy Policy &amp; IP Notice
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-teal-900/60 pt-8 text-xs text-teal-200/50 sm:flex-row">
          <p>
            © {new Date().getFullYear()} SwasthSetu. Conceived &amp; Engineered by{" "}
            <a
              href="https://harshshirke.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-teal-200/80 underline decoration-teal-200/40 underline-offset-2 transition-colors hover:text-white"
            >
              Harsh Shirke
            </a>
            . All rights reserved.
          </p>

          <div className="flex items-center gap-5">
            <Link
              href="/paper"
              className="text-teal-200/70 transition-colors hover:text-white underline underline-offset-4"
            >
              IEEE Paper
            </Link>
            <Link
              href="/privacy-policy"
              className="text-teal-200/70 transition-colors hover:text-white underline underline-offset-4"
            >
              Privacy Policy
            </Link>
            <a
              href="#top"
              className="group inline-flex items-center gap-1.5 text-teal-200/70 transition-all duration-200 hover:text-white hover:-translate-y-0.5"
            >
              Back to top
              <span aria-hidden className="transition-transform duration-200 group-hover:-translate-y-0.5">↑</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
