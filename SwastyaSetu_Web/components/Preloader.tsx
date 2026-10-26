"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";

export default function Preloader() {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const finishLoading = useCallback(() => {
    setProgress(100);
    setTimeout(() => {
      setIsExiting(true);
      setTimeout(() => {
        setIsLoaded(true);
        if (typeof document !== "undefined") {
          document.body.style.overflow = "unset";
        }
      }, 650);
    }, 280);
  }, []);

  useEffect(() => {
    // Lock body scroll while loader is active
    if (typeof document !== "undefined") {
      document.body.style.overflow = "hidden";
    }

    const startTime = Date.now();
    const duration = 1800; // Fast, crisp ~1.8 seconds

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const rawProgress = Math.min(100, Math.floor((elapsed / duration) * 100));
      // Smooth ease-out cubic
      const eased = Math.round(100 * (1 - Math.pow(1 - rawProgress / 100, 2.5)));

      if (eased >= 100) {
        clearInterval(interval);
        finishLoading();
      } else {
        setProgress(eased);
      }
    }, 24);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearInterval(interval);
        finishLoading();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", handleKeyDown);
      if (typeof document !== "undefined") {
        document.body.style.overflow = "unset";
      }
    };
  }, [finishLoading]);

  if (isLoaded) return null;

  return (
    <aside
      aria-label="Loading SwasthSetu"
      className={`fixed inset-0 z-[999999] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#f0fdfa] via-[#ffffff] to-[#f8fafc] select-none transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isExiting
          ? "opacity-0 scale-[1.03] pointer-events-none blur-sm"
          : "opacity-100 scale-100"
      }`}
    >
      {/* Luminous Ambient Background Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Soft radial grid */}
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage: `radial-gradient(rgba(13, 148, 136, 0.12) 1.5px, transparent 1.5px)`,
            backgroundSize: "28px 28px",
          }}
        />

        {/* Central Mint Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-teal-200/50 via-emerald-100/60 to-transparent blur-[100px] pointer-events-none animate-pulse-soft" />

        {/* Top-Right Soft Amber Warm Glow */}
        <div className="absolute top-10 right-10 w-[320px] h-[320px] rounded-full bg-amber-200/35 blur-[90px] pointer-events-none" />

        {/* Bottom-Left Soft Cyan Glow */}
        <div className="absolute bottom-10 left-10 w-[360px] h-[360px] rounded-full bg-cyan-200/40 blur-[90px] pointer-events-none" />
      </div>


      {/* Centerpiece Hero Container */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-sm w-full">
        {/* Logo Card with Concentric Heartbeat Waves */}
        <div className="relative flex items-center justify-center w-36 h-36 sm:w-40 sm:h-40 mb-6">
          {/* Heartbeat Pulse Wave 1 */}
          <div className="absolute inset-0 rounded-full border-2 border-teal-400/30 animate-preloader-wave-1 pointer-events-none" />
          {/* Heartbeat Pulse Wave 2 */}
          <div className="absolute inset-0 rounded-full border-2 border-emerald-400/25 animate-preloader-wave-2 pointer-events-none" />

          {/* Orbiting Rotating Dashed Halo Ring */}
          <svg
            className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] animate-preloader-spin pointer-events-none"
            viewBox="0 0 100 100"
          >
            <circle
              cx="50"
              cy="50"
              r="47"
              fill="none"
              stroke="#0d9488"
              strokeWidth="1.5"
              strokeDasharray="8 8"
              strokeOpacity="0.4"
            />
          </svg>

          {/* Orbiting Counter Accent Ring */}
          <svg
            className="absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] animate-preloader-spin-rev pointer-events-none"
            viewBox="0 0 100 100"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#14b8a6"
              strokeWidth="1"
              strokeDasharray="3 14"
              strokeOpacity="0.6"
            />
          </svg>

          {/* Premium White Glassmorphic Floating Logo Card */}
          <div className="relative z-10 flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-white border border-teal-100/90 shadow-[0_16px_40px_-10px_rgba(13,148,136,0.28),0_0_0_1px_rgba(255,255,255,0.8)_inset] transition-transform duration-300">
            <Image
              src="/logo.png"
              alt="SwasthSetu Logo"
              width={70}
              height={76}
              priority
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_4px_12px_rgba(10,79,69,0.18)]"
            />
          </div>
        </div>

        {/* Dynamic Animated Medical ECG Heartbeat Wave */}
        <div className="relative w-56 sm:w-64 h-8 mb-3 flex items-center justify-center overflow-hidden">
          <svg
            className="w-full h-full"
            viewBox="0 0 280 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="ecgLightGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0d9488" stopOpacity="0.1" />
                <stop offset="30%" stopColor="#0d9488" stopOpacity="0.8" />
                <stop offset="60%" stopColor="#047857" stopOpacity="1" />
                <stop offset="100%" stopColor="#0d9488" stopOpacity="0.1" />
              </linearGradient>
            </defs>

            {/* Faint Background Track */}
            <path
              d="M 0 16 L 70 16 L 80 14 L 86 18 L 92 16 L 102 16 L 108 5 L 115 28 L 122 2 L 128 22 L 133 16 L 145 16 L 153 11 L 161 19 L 169 16 L 280 16"
              stroke="#ccfbf1"
              strokeWidth="1.8"
            />

            {/* Active Glowing ECG Line */}
            <path
              d="M 0 16 L 70 16 L 80 14 L 86 18 L 92 16 L 102 16 L 108 5 L 115 28 L 122 2 L 128 22 L 133 16 L 145 16 L 153 11 L 161 19 L 169 16 L 280 16"
              stroke="url(#ecgLightGrad)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-preloader-ecg"
            />
          </svg>
        </div>

        {/* Brand Name Typography */}
        <h1
          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#042f2e] mb-1"
          style={{ fontFamily: "var(--font-syne), sans-serif" }}
        >
          SwasthSetu
        </h1>

        <p className="text-xs sm:text-sm font-medium text-slate-500 mb-6 tracking-normal">
          Connecting Frontline Healthcare to Every Doorstep
        </p>

        {/* Clean Sleek Progress Bar & Percentage */}
        <div className="w-full flex flex-col items-center gap-2">
          {/* Progress Track */}
          <div className="relative w-56 sm:w-64 h-2 rounded-full bg-slate-100 border border-slate-200/80 p-0.5 overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0d9488] via-[#14b8a6] to-[#059669] transition-all duration-100 ease-out relative shadow-[0_0_10px_rgba(13,148,136,0.4)]"
              style={{ width: `${progress}%` }}
            >
              {/* Glowing Leading Head */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_6px_#0d9488]" />
            </div>
          </div>

          {/* Simple Clean Percentage Display */}
          <div className="text-xs font-bold text-teal-800 tracking-wider font-mono">
            {progress}%
          </div>
        </div>
      </div>
    </aside>
  );
}
