"use client";

import UserAppPhone from "@/components/phones/UserAppPhone";
import WorkerAppPhone from "@/components/phones/WorkerAppPhone";

export default function PhoneShowcase() {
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
      </div>
    </section>
  );
}
