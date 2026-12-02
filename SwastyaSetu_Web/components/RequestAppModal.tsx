"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

interface RequestAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROLES = [
  "Hackathon Judge / Tech Evaluator",
  "Healthcare Administrator / CMO",
  "ASHA / Community Health Worker",
  "Researcher / NGO Partner",
  "General User / Citizen",
];

const APP_CHOICES = [
  "Both Apps (Citizen + ASHA Worker)",
  "Citizen App",
  "ASHA Worker App",
];

export default function RequestAppModal({ isOpen, onClose }: RequestAppModalProps) {
  const [mounted, setMounted] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [roleOpen, setRoleOpen] = useState(false);
  const [appChoice, setAppChoice] = useState(APP_CHOICES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (roleOpen) {
          setRoleOpen(false);
        } else {
          onClose();
        }
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setRoleOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose, roleOpen]);

  if (!mounted || !isOpen) return null;

  const handleMobileChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
    setMobile(digitsOnly);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/request-app", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobile,
          role,
          appChoice,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to submit request. Please try again.");
        return;
      }

      setSuccessMessage(
        data.message ||
          "Request submitted! We will send the test build link to your email shortly."
      );
      setFullName("");
      setEmail("");
      setMobile("");
    } catch {
      setError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setError(null);
    setSuccessMessage(null);
    setRoleOpen(false);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-app-title"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[490px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#0a4f45] via-[#0d9488] to-[#14b8a6]" />

        {/* Fixed Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 px-5 pt-4 pb-3 sm:px-6 sm:pt-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0d9488] text-white shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <rect x="6" y="2" width="12" height="20" rx="2.5" />
                <path d="M12 18h.01" />
              </svg>
            </div>
            <div>
              <h3
                id="request-app-title"
                className="font-display text-lg font-extrabold leading-tight text-slate-900"
              >
                SwasthSetu Mobile Apps
              </h3>
              <p className="font-mono text-[11px] text-slate-500">
                Request Early Testing Build
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
          >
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
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6">
          {/* Pre-Launch Callout */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#ccfbf1] bg-[#f0fdfa] p-3">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M10 2v7.31" />
              <path d="M14 9.3V1.99" />
              <path d="M8.5 2h7" />
              <path d="M14 9.3a6.5 6.5 0 1 1-4 0" />
              <path d="M5.52 16h12.96" />
            </svg>
            <div>
              <p className="text-xs font-bold text-slate-900">
                Pre-Launch Evaluation Phase
              </p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                Our platform is currently in pilot testing. Enter your contact
                details below to receive the direct test build on your email
                address.
              </p>
            </div>
          </div>

          {successMessage ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-6 w-6"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <h4 className="mt-3 text-base font-bold text-slate-900">
                Request Sent Successfully!
              </h4>
              <p className="mt-1.5 text-sm text-slate-600">{successMessage}</p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#0a4f45] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#063832] cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
              {/* App Selection */}
              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-700">
                  Select App Build <span className="text-[#0d9488]">*</span>
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {APP_CHOICES.map((choice) => {
                    const active = appChoice === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setAppChoice(choice)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "border-[#0d9488] bg-[#f0fdfa] text-[#0a4f45] ring-1 ring-[#0d9488]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {choice === "Both Apps (Citizen + ASHA Worker)"
                          ? "Both Apps"
                          : choice}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="req-fullname"
                  className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-700"
                >
                  Full Name <span className="text-[#0d9488]">*</span>
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </span>
                  <input
                    id="req-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label
                  htmlFor="req-email"
                  className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-700"
                >
                  Email Address (Where You Will Receive Test Updates){" "}
                  <span className="text-[#0d9488]">*</span>
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <input
                    id="req-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20"
                  />
                </div>
              </div>

              {/* Mobile Number */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="req-mobile"
                    className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-700"
                  >
                    Mobile Number <span className="text-[#0d9488]">*</span>
                  </label>
                  <span className="font-mono text-[11px] text-slate-400">
                    {mobile.length}/10 digits
                  </span>
                </div>
                <div className="relative mt-1 flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-[#0d9488] focus-within:ring-2 focus-within:ring-[#0d9488]/20">
                  <span className="flex items-center gap-1.5 border-r border-slate-200 pl-3.5 pr-3 text-sm font-semibold text-slate-700">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4 text-slate-400"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    +91
                  </span>
                  <input
                    id="req-mobile"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={mobile}
                    onChange={(e) => handleMobileChange(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-transparent py-2 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Custom Organization / Evaluation Role Dropdown (Opens Upward) */}
              <div ref={roleRef} className="relative">
                <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-700">
                  Your Organization / Evaluation Role
                </label>
                <button
                  type="button"
                  onClick={() => setRoleOpen((prev) => !prev)}
                  aria-expanded={roleOpen}
                  className="mt-1 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-3.5 text-left text-sm font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-[#0d9488] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4 shrink-0 text-slate-400"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="4" y="2" width="16" height="20" rx="2" />
                      <path d="M9 22v-4h6v4" />
                      <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
                    </svg>
                    <span className="truncate">{role}</span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                      roleOpen ? "rotate-180" : ""
                    }`}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {roleOpen && (
                  <div className="absolute bottom-full left-0 z-20 mb-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
                    {ROLES.map((r) => {
                      const selected = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setRole(r);
                            setRoleOpen(false);
                          }}
                          className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                            selected
                              ? "bg-[#f0fdfa] font-semibold text-[#0a4f45]"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{r}</span>
                          {selected && (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              className="h-4 w-4 text-[#0d9488]"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a4f45] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#0a4f45]/20 transition-all hover:bg-[#063832] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Sending Request...
                  </>
                ) : (
                  <>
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
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                    Submit Request for App Link
                  </>
                )}
              </button>

              <p className="pt-1 text-center text-[11px] text-slate-500">
                SwasthSetu — Designed &amp; Engineered by{" "}
                <a
                  href="https://harshshirke.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#0a4f45] underline decoration-[#0a4f45]/40 underline-offset-2 hover:text-[#0d9488]"
                >
                  Harsh Shirke
                </a>{" "}
                ·{" "}
                <Link
                  href="/privacy-policy"
                  onClick={handleClose}
                  className="font-semibold text-[#0d9488] underline underline-offset-2"
                >
                  Privacy Policy &amp; IP Notice
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
