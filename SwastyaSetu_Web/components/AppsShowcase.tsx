import Image from "next/image";

interface FeatureItem {
  title: string;
  desc: string;
  icon: React.ReactNode;
}

const citizenFeatures: FeatureItem[] = [
  {
    title: "Family roster",
    desc: "Add members, newborn care & growth tracking",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    title: "Vaccination & records",
    desc: "Track vaccines, health records and visit history",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m18 2 4 4" />
        <path d="m17 7 3-3" />
        <path d="M19 9 8.7 19.3c-.4.4-1 .4-1.4 0l-2.6-2.6c-.4-.4-.4-1 0-1.4L15 5" />
        <path d="m9 11 4 4" />
        <path d="m5 19-3 3" />
        <path d="m14 4 6 6" />
      </svg>
    ),
  },
  {
    title: "Book doorstep visits",
    desc: "Schedule ASHA visits with preferred time slots",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    title: "AI health assistant",
    desc: "Get quick guidance in regional languages",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <circle cx="8.5" cy="10" r="1" fill="currentColor" />
        <circle cx="12" cy="10" r="1" fill="currentColor" />
        <circle cx="15.5" cy="10" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "ABHA health card",
    desc: "Generate and link Universal ABHA card",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="2" y1="10" x2="22" y2="10" />
        <circle cx="6" cy="14.5" r="1.5" fill="currentColor" />
        <line x1="11" y1="13.5" x2="18" y2="13.5" strokeWidth="1.8" />
        <line x1="11" y1="16" x2="15" y2="16" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    title: "Smart alerts",
    desc: "Notifications for assigned visits and follow-ups",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
];

const workerFeatures: FeatureItem[] = [
  {
    title: "Assigned cases queue",
    desc: "View and manage allotted households",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <line x1="3" y1="6" x2="3.01" y2="6" strokeWidth="3" />
        <line x1="3" y1="12" x2="3.01" y2="12" strokeWidth="3" />
        <line x1="3" y1="18" x2="3.01" y2="18" strokeWidth="3" />
      </svg>
    ),
  },
  {
    title: "GPS-verified visits",
    desc: "Auto-capture location and timestamps",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z" />
        <circle cx="12" cy="10" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "Offline-first data capture",
    desc: "Works without internet, syncs automatically",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M5 12.5a10 10 0 0 1 5.17-2.39" />
        <path d="M19 12.55a10 10 0 0 0-2.28-1.5" />
        <path d="M10.7 5.05A16 16 0 0 1 22.58 9" />
        <path d="M1.42 9a15.9 15.9 0 0 1 4.7-2.88" />
      </svg>
    ),
  },
  {
    title: "Voice-assisted forms",
    desc: "Fill forms in Hindi, Marathi or English",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
        <line x1="8" y1="22" x2="16" y2="22" />
      </svg>
    ),
  },
  {
    title: "Vitals & nutrition tracking",
    desc: "Record weight, height, MUAC and referrals",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="18" y1="20" x2="18" y2="10" strokeWidth="2.5" />
        <line x1="12" y1="20" x2="12" y2="4" strokeWidth="2.5" />
        <line x1="6" y1="20" x2="6" y2="14" strokeWidth="2.5" />
      </svg>
    ),
  },
  {
    title: "Auto follow-ups",
    desc: "Next visits assigned automatically",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21.5 2v6h-6" />
        <path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-1.19" />
      </svg>
    ),
  },
];

export default function AppsShowcase() {
  return (
    <section id="apps" className="relative w-full overflow-hidden py-16 sm:py-24">
      {/* Background Graphic - Crystal clear mobile_bg.png */}
      <Image
        src="/mobile_bg.png"
        alt="Mobile apps background"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center select-none pointer-events-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="reveal-on-scroll max-w-2xl">
          <div className="inline-flex flex-col">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#0d9488]">
              Mobile apps
            </span>
            <span className="mt-1 h-0.5 w-9 rounded-full bg-[#0a4f45]" aria-hidden />
          </div>

          <h2
            className="mt-3 text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-[#0a4f45] leading-[1.08]"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            Two apps.{" "}
            <span className="relative inline-block whitespace-nowrap text-[#0d9488]">
              One care loop.
              <svg
                viewBox="0 0 140 10"
                className="absolute -bottom-1.5 left-0 w-full text-[#0d9488]"
                fill="none"
                aria-hidden
              >
                <path
                  d="M2 6.5 Q 70 1.5 138 5.5"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>

          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 max-w-xl">
            Citizens request and track care at home. ASHA workers deliver
            verified doorstep visits — even offline — then sync to the district
            portal.
          </p>
        </div>

        {/* Two Showcase Cards */}
        <div className="mt-10 sm:mt-12 grid gap-6 lg:grid-cols-2">
          {/* Card 1: Citizen & Family / User App */}
          <article className="group reveal-on-scroll relative overflow-hidden rounded-[28px] border border-white/70 bg-white/85 backdrop-blur-md p-6 sm:p-8 shadow-[0_15px_40px_rgba(10,79,69,0.07)] transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_25px_50px_rgba(10,79,69,0.15)]">
            {/* Header: Icon + Titles */}
            <div className="flex items-start gap-4">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#dcf5ec] text-[#0a4f45] shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:rotate-1">
                {/* 3 People Icon */}
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden>
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                  <path d="M18 10c1.66 0 3-1.34 3-3s-1.34-3-3-3c-.3 0-.58.05-.85.13C17.68 4.79 18 5.86 18 7c0 1.14-.32 2.21-.85 2.87.27.08.55.13.85.13zm0 2c-.67 0-1.3.11-1.9.29 1.15.86 1.9 2.08 1.9 3.71v2H22v-2c0-2.21-3.58-4-4-4z" opacity="0.65" />
                  <path d="M6 10c1.66 0 3-1.34 3-3S7.66 4 6 4c-.3 0-.58.05-.85.13C5.68 4.79 6 5.86 6 7c0 1.14-.32 2.21-.85 2.87.27.08.55.13.85.13zm0 2c-.67 0-1.3.11-1.9.29 1.15.86 1.9 2.08 1.9 3.71v2H2v-2c0-2.21 3.58-4 4-4z" opacity="0.65" />
                </svg>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#0d9488]">
                  Citizen & Family
                </p>
                <h3
                  className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0a4f45]"
                  style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
                >
                  User App
                </h3>
              </div>
            </div>

            <p className="mt-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-600">
              Household health companion for booking visits, managing family
              members, ABHA cards, vaccines, and child nutrition records.
            </p>

            {/* 6 Feature Items (2 Columns) */}
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4.5 sm:grid-cols-2">
              {citizenFeatures.map((feat) => (
                <div key={feat.title} className="group/item flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors duration-200 hover:bg-[#dcf5ec]/40">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d6f0e6] text-[#0d9488] shadow-xs transition-transform duration-200 group-hover/item:scale-110">
                    {feat.icon}
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-[13px] font-bold text-slate-800 leading-snug">
                      {feat.title}
                    </h4>
                    <p className="text-[11px] leading-snug text-slate-500 mt-0.5">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom-left Decorative Curve */}
            <div
              className="pointer-events-none absolute -bottom-4 -left-4 h-24 w-32 rounded-full bg-gradient-to-tr from-teal-500/15 via-emerald-400/10 to-transparent blur-lg"
              aria-hidden
            />
            <svg
              viewBox="0 0 120 50"
              className="pointer-events-none absolute bottom-0 left-0 h-12 w-28 text-teal-600/15"
              fill="currentColor"
              aria-hidden
            >
              <path d="M0 50 C 20 30 50 35 80 42 C 100 46 115 42 120 32 L 120 50 Z" />
            </svg>
          </article>

          {/* Card 2: ASHA / ANM Field / Worker App */}
          <article className="group reveal-on-scroll relative overflow-hidden rounded-[28px] border border-amber-100/70 bg-[#fffcf7]/90 backdrop-blur-md p-6 sm:p-8 shadow-[0_15px_40px_rgba(180,83,9,0.06)] transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_25px_50px_rgba(180,83,9,0.14)]">
            {/* Header: Icon + Titles */}
            <div className="flex items-start gap-4">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#ffedd5] text-[#ea580c] shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:rotate-1">
                {/* Female Health Worker Icon */}
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden>
                  <circle cx="12" cy="7.5" r="4" />
                  <circle cx="12" cy="6" r="0.75" fill="#fff" />
                  <path d="M12 14c-4.42 0-8 1.79-8 4v2h16v-2c0-2.21-3.58-4-8-4z" />
                  <path d="M7.5 14.8c1.3-1.2 2.8-1.8 4.5-1.8s3.2.6 4.5 1.8" stroke="#fff" strokeWidth="1.2" fill="none" />
                </svg>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ea580c]">
                  ASHA / ANM Field
                </p>
                <h3
                  className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0a4f45]"
                  style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
                >
                  Worker App
                </h3>
              </div>
            </div>

            <p className="mt-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-600">
              Field toolkit for assigned cases, GPS proof-of-visit, clinical
              vitals, newborn nutrition capture, and incentive-ready sync.
            </p>

            {/* 6 Feature Items (2 Columns) */}
            <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-4.5 sm:grid-cols-2">
              {workerFeatures.map((feat) => (
                <div key={feat.title} className="group/item flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors duration-200 hover:bg-[#ffedd5]/40">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ffedd5] text-[#ea580c] shadow-xs transition-transform duration-200 group-hover/item:scale-110">
                    {feat.icon}
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-[13px] font-bold text-slate-800 leading-snug">
                      {feat.title}
                    </h4>
                    <p className="text-[11px] leading-snug text-slate-500 mt-0.5">
                      {feat.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom-right Decorative Leaves Accent */}
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute bottom-0 right-0 h-22 w-22 text-amber-500/35"
              fill="currentColor"
              aria-hidden
            >
              <path d="M90 90 C 80 60 50 50 30 55 C 45 70 65 85 90 90 Z" />
              <path d="M95 75 C 80 50 60 40 40 42 C 55 58 75 70 95 75 Z" opacity="0.65" />
              <path d="M75 95 C 65 75 45 70 25 72 C 40 85 58 92 75 95 Z" opacity="0.55" />
            </svg>
          </article>
        </div>
      </div>
    </section>
  );
}
