import Image from "next/image";

const pillars = [
  {
    title: "Worker onboarding",
    body: "Approve ASHA profiles, issue official SS-W-XXXX IDs, and send email credentials automatically.",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
        <path d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
      </svg>
    ),
  },
  {
    title: "Case allocation",
    body: "Assign household visit requests to workers by ward or service area, with email and push notifications.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        <line x1="9" y1="12" x2="15" y2="12" />
        <line x1="9" y1="16" x2="15" y2="16" />
        <line x1="9" y1="8" x2="11" y2="8" />
      </svg>
    ),
  },
  {
    title: "Visit audit",
    body: "Review GPS-verified visits, incentives, malnutrition and referral flags, and photo proof.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
        <circle cx="12" cy="10" r="2.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: "Nutrition queue",
    body: "Track under-five growth risk, follow-up due dates, and PHC referral status across the district.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="18" y1="20" x2="18" y2="10" strokeWidth="2.5" />
        <line x1="12" y1="20" x2="12" y2="4" strokeWidth="2.5" />
        <line x1="6" y1="20" x2="6" y2="14" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    title: "API engine",
    body: "Powers both apps through /api/user/* and /api/mobile/* endpoints.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    title: "ML assist",
    body: "Optional disease and maternal-risk inference from the FastAPI ML service for triage hints.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04Z" />
        <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.04Z" />
      </svg>
    ),
  },
];

export default function AdminShowcase() {
  return (
    <section id="admin" className="relative w-full overflow-hidden py-16 sm:py-24">
      {/* Background Graphic - Crystal clear admin_bg.png */}
      <Image
        src="/admin_bg.png"
        alt="Admin portal command center background"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center select-none pointer-events-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 text-white">
        {/* Section Header */}
        <div className="reveal-on-scroll max-w-2xl">
          <div className="inline-flex flex-col">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#5eead4]">
              District command center
            </span>
            <span className="mt-1.5 h-0.5 w-9 rounded-full bg-[#2dd4bf]" aria-hidden />
          </div>

          <h2
            className="mt-3 text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold tracking-tight text-white leading-[1.08]"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            Admin Portal
          </h2>

          <p className="mt-4 text-sm sm:text-base leading-relaxed text-teal-50/90 max-w-xl">
            The command center for approvals, assignments, incentives,
            nutrition oversight, and the APIs powering both mobile apps.
          </p>
        </div>

        {/* 6 Grid Pillar Cards */}
        <div className="mt-10 sm:mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((item) => (
            <div
              key={item.title}
              className="group reveal-on-scroll relative overflow-hidden rounded-[24px] border border-teal-500/25 bg-[#063b34]/65 backdrop-blur-md p-6 shadow-[0_12px_32px_rgba(0,0,0,0.22)] transition-all duration-300 ease-out hover:bg-[#07473f]/85 hover:border-teal-400/50 hover:-translate-y-2 hover:shadow-[0_20px_45px_rgba(0,0,0,0.35)]"
            >
              {/* Header: Icon + Title + Chevron Arrow */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-teal-400/30 bg-[#0d554a]/90 text-[#2dd4bf] shadow-inner transition-transform duration-300 group-hover:scale-110 group-hover:border-teal-300/60">
                  {item.icon}
                </div>

                <h3
                  className="text-base sm:text-[17px] font-bold text-white tracking-tight"
                  style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
                >
                  {item.title}
                </h3>

                <span className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-teal-500/30 bg-teal-900/60 text-teal-300 transition-all duration-300 group-hover:bg-[#2dd4bf] group-hover:text-[#042f2e] group-hover:translate-x-1 group-hover:shadow-[0_0_12px_rgba(45,212,191,0.5)]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-3.5 w-3.5"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </span>
              </div>

              {/* Body Text */}
              <p className="mt-4 text-xs sm:text-[13px] leading-relaxed text-teal-100/75">
                {item.body}
              </p>

              {/* Bottom-left subtle wave gradient accent */}
              <div
                className="pointer-events-none absolute -bottom-6 -left-6 h-20 w-20 rounded-full bg-teal-400/10 blur-xl transition group-hover:bg-teal-300/15"
                aria-hidden
              />
              <svg
                viewBox="0 0 100 40"
                className="pointer-events-none absolute bottom-0 left-0 h-10 w-24 text-teal-400/10"
                fill="currentColor"
                aria-hidden
              >
                <path d="M0 40 C 20 20 45 25 70 32 C 85 36 95 32 100 24 L 100 40 Z" />
              </svg>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
