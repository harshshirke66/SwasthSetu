import Image from "next/image";

const steps = [
  {
    n: "01",
    title: "Citizen books care",
    body: "Family opens the User App, picks a member (including newborn), chooses services and a preferred time slot.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden>
        {/* Yellow-green energetic sparks around heads */}
        <path d="M4 6.5L2.5 5.5" stroke="#84cc16" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M4 9.5L2 9.5" stroke="#84cc16" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M17 4L18.5 2.5" stroke="#84cc16" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M19.5 6L21 5" stroke="#84cc16" strokeWidth="1.5" strokeLinecap="round" />

        {/* Second person behind (lime green) */}
        <circle cx="15.5" cy="8" r="2.5" fill="#65a30d" />
        <path
          d="M13 13.8c1-.6 2.2-.8 3.5-.5 1.5.3 2.5 1.4 2.8 2.7l.2 2H14.5z"
          fill="#65a30d"
        />

        {/* Main person in front (dark forest teal) */}
        <circle cx="10" cy="7.5" r="3.2" fill="#044e42" />
        <path
          d="M4 18c0-3.2 2.7-5 6-5s6 1.8 6 5z"
          fill="#044e42"
        />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Admin assigns ASHA",
    body: "District portal allocates the request to a worker in that ward. Worker and household get email + push notification.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
        <path
          d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
          fill="#0d7a66"
        />
        <path d="M14 2v5h5" fill="#085446" />
        <line x1="8" y1="10" x2="13" y2="10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="8" y1="13.5" x2="13" y2="13.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="8" y1="17" x2="11" y2="17" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="17.5" cy="17.5" r="4" fill="#a3e635" />
        <path d="M17.5 15.5v4M15.5 17.5h4" stroke="#044e42" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Doorstep visit",
    body: "Worker opens the case, checks in with GPS, records vitals / child nutrition, and captures live visit proof.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
        <path
          d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.5Z"
          stroke="#044e42"
          strokeWidth="2"
          strokeLinejoin="round"
          fill="#fff"
        />
        <path
          d="M12 8a3 3 0 0 0-3 3c0 2.2 3 5 3 5s3-2.8 3-5a3 3 0 0 0-3-3z"
          fill="#65a30d"
        />
        <circle cx="12" cy="11" r="1.1" fill="#fff" />
      </svg>
    ),
  },
  {
    n: "04",
    title: "Sync & follow-up",
    body: "Data syncs automatically. If a follow-up date is set, the same worker is auto-assigned — visible in both apps.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="#044e42" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
        <path d="M21 3v5h-5" />
        <path d="M3 21v-5h5" />
        <path d="M20.5 13a8.5 8.5 0 0 1-14.7 4.5L3 16" />
        <path d="M3.5 11a8.5 8.5 0 0 1 14.7-4.5L21 8" />
      </svg>
    ),
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="relative w-full overflow-hidden py-16 sm:py-24">
      {/* Background Graphic - Crystal clear flow_bg.png */}
      <Image
        src="/flow_bg.png"
        alt="How SwasthSetu works background"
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
              End-to-end flow
            </span>
            <span className="mt-1.5 h-0.5 w-9 rounded-full bg-[#0a4f45]" aria-hidden />
          </div>

          <h2
            className="mt-3 text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-[#0a4f45] leading-[1.08]"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            How SwasthSetu{" "}
            <span className="relative inline-block text-[#0d9488]">
              works
              <svg
                viewBox="0 0 100 10"
                className="absolute -bottom-1.5 left-0 w-full text-[#0d9488]"
                fill="none"
                aria-hidden
              >
                <path
                  d="M2 6.5 Q 50 1.5 98 5.5"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>

          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-600 max-w-xl">
            From a family&apos;s request to a verified doorstep visit and real-time
            follow-up — all in one connected system across the district.
          </p>
        </div>

        {/* 4 Cards Flow Grid */}
        <div className="mt-16 sm:mt-20 grid gap-12 sm:gap-6 lg:gap-6 sm:grid-cols-2 lg:grid-cols-4 pt-4">
          {steps.map((step) => (
            <div
              key={step.n}
              className="group reveal-on-scroll relative rounded-[24px] border border-white/80 bg-white/85 backdrop-blur-md p-6 pt-11 shadow-[0_12px_36px_rgba(10,79,69,0.06)] flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-2.5 hover:shadow-[0_22px_45px_rgba(10,79,69,0.12)] hover:border-teal-400/50"
            >
              {/* Floating Circular Badge - Centered over card */}
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-[#d6f0e6] text-[#0a4f45] shadow-md ring-4 ring-[#e8f5f1] z-20 transition-all duration-300 group-hover:scale-110 group-hover:bg-[#bfe6d6] group-hover:shadow-lg">
                {step.icon}
              </div>

              <div>
                <span
                  className="text-2xl sm:text-[1.75rem] font-black tracking-tight text-[#48cbb8] transition-colors duration-300 group-hover:text-[#0d9488]"
                  style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
                >
                  {step.n}
                </span>

                <h3
                  className="mt-1 text-base sm:text-[17px] font-bold text-[#0a4f45] tracking-tight leading-snug"
                  style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
                >
                  {step.title}
                </h3>

                <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-600">
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
