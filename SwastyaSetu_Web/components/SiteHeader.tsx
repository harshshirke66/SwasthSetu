"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/#demo", label: "Try demo" },
  { href: "/#apps", label: "Apps" },
  { href: "/#admin", label: "Admin" },
  { href: "/#how", label: "How it works" },
  { href: "/paper", label: "Paper" },
  { href: "/privacy-policy", label: "Privacy" },
];

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-2 rounded-full border border-slate-200/85 bg-white/95 px-3 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.1)] backdrop-blur-md sm:gap-6 sm:px-6 sm:py-2">
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex shrink-0 items-center gap-2 pl-0.5 transition hover:opacity-90"
          >
            <Image
              src="/logo.png"
              alt="SwasthSetu logo"
              width={38}
              height={42}
              className="h-7 w-auto object-contain sm:h-9"
              priority
            />
            <span
              className="text-[0.95rem] font-bold tracking-tight text-[#0a4f45] sm:text-[1.12rem]"
              style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
            >
              SwasthSetu
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-1.5 text-[0.88rem] font-medium text-slate-700 transition hover:bg-[#f0fdfa] hover:text-[#0a4f45]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/#demo"
              onClick={() => setMenuOpen(false)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0a4f45] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#063832] active:scale-95 sm:px-5 sm:py-2 sm:text-sm"
            >
              Explore
              <span aria-hidden className="text-sm leading-none sm:text-base">
                →
              </span>
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#0a4f45] transition hover:bg-[#f0fdfa] md:hidden cursor-pointer"
            >
              {menuOpen ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="mt-2 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 p-2.5 shadow-xl backdrop-blur-md md:hidden"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-[#f0fdfa] hover:text-[#0a4f45]"
              >
                <span>{link.label}</span>
                <span aria-hidden className="text-[#0d9488]">
                  →
                </span>
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
