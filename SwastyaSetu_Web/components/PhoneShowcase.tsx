"use client";

import { useState } from "react";
import UserAppPhone from "@/components/phones/UserAppPhone";
import WorkerAppPhone from "@/components/phones/WorkerAppPhone";
import RequestAppModal from "@/components/RequestAppModal";

export default function PhoneShowcase() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section id="demo" className="section-pad bg-[var(--bg)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="reveal-on-scroll mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--primary-mid)]">
            Live UI preview
          </p>
          <h2 className="font-display mt-3 text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
            Same screens. Tap around.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--ink-soft)] sm:text-[15px]">
            Demo and the real product are different — the real apps have far more
            features and live field data. This is just to give you a quick vision
            of how SwasthSetu looks and feels.
          </p>
        </div>

        <div className="reveal-on-scroll mt-10 flex flex-col items-center justify-center gap-12 lg:flex-row lg:items-center lg:gap-10">
          <div>
            <UserAppPhone />
          </div>
          <div
            className="hidden select-none items-center justify-center lg:flex"
            aria-hidden
          >
            <span className="font-display text-2xl font-extrabold uppercase tracking-[0.65em] text-[var(--primary)] [writing-mode:vertical-rl] rotate-180 sm:text-3xl">
              Demo
            </span>
          </div>
          <div>
            <WorkerAppPhone />
          </div>
        </div>

        {/* Try Mobile Apps CTA */}
        <div className="reveal-on-scroll mt-12 flex flex-col items-center text-center">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="group inline-flex items-center gap-2.5 rounded-full bg-[#0a4f45] px-8 py-3.5 text-sm sm:text-[15px] font-bold text-white shadow-[0_10px_25px_rgba(10,79,69,0.25)] transition-all duration-200 hover:bg-[#063832] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(10,79,69,0.35)] active:scale-95 cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <rect x="6" y="2" width="12" height="20" rx="2.5" />
              <path d="M12 18h.01" />
            </svg>
            Try Mobile Apps
            <span
              aria-hidden
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </button>
          <p className="mt-2.5 text-xs text-[var(--ink-soft)]">
            Request early-access Android APK builds for Citizen &amp; ASHA Worker apps
          </p>
        </div>
      </div>

      <RequestAppModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </section>
  );
}
