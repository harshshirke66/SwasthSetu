"use client";

import type { ReactNode } from "react";

export default function PhoneFrame({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--primary-mid)]">
        {label}
      </p>
      <div className="scale-[0.88] sm:scale-[0.90] origin-top">
        <div className="phone-shell">
          <div className="phone-notch" aria-hidden />
          <div className="phone-screen">{children}</div>
          <div className="phone-home-bar" aria-hidden />
        </div>
      </div>
    </div>
  );
}
