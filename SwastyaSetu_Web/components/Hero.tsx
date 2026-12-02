import Image from "next/image";
import Link from "next/link";

const features = [
  {
    lines: ["Household", "Registration"],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M3.5 10.5 12 3.5l8.5 7V20a1.5 1.5 0 0 1-1.5 1.5h-5v-6H10v6H5a1.5 1.5 0 0 1-1.5-1.5v-9.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    lines: ["Visit", "Management"],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <rect
          x="3.5"
          y="5"
          width="17"
          height="15"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M8 3.5v3M16 3.5v3M3.5 10h17"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="8.5" cy="14.5" r="1" fill="currentColor" />
        <circle cx="12" cy="14.5" r="1" fill="currentColor" />
        <circle cx="15.5" cy="14.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    lines: ["Health", "Tracking"],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M12 20.5S4 15 4 9a4.5 4.5 0 0 1 8-2.6A4.5 4.5 0 0 1 20 9c0 6-8 11.5-8 11.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 10.5h2l1-2.5 1.5 5 1-2.5h2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    lines: ["Real-time", "Monitoring"],
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden>
        <path
          d="M3 20h18"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M7 20v-5M12 20V9M17 20V5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

export default function Hero() {
  return (
    <section
      id="top"
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#e8f4f1] text-[#0a4f45] flex flex-col justify-center"
    >
      {/* Background Graphic - Crystal clear with no washing white layers */}
      <Image
        src="/herosection_bg.png"
        alt="SwasthSetu hero background"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_bottom] lg:object-center select-none pointer-events-none"
      />

      {/* Main Content Area */}
      <div className="relative z-10 w-full max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-16 xl:px-24 pt-24 sm:pt-32 pb-12 sm:pb-16 lg:py-24 flex items-center">
        <div className="w-full max-w-lg lg:max-w-xl rounded-3xl px-5 py-6 sm:p-0 bg-white/85 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border border-white/80 sm:border-transparent shadow-[0_12px_36px_rgba(10,79,69,0.1)] sm:shadow-none">
          <p className="animate-rise mb-2.5 text-[0.68rem] sm:text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
            District · ASHA · Household
          </p>

          <h1
            className="animate-rise-delay-1 text-[clamp(2.25rem,8vw,4.5rem)] sm:text-[clamp(2.7rem,5vw,4.5rem)] font-extrabold leading-[0.98] tracking-tight text-[#0a4f45]"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            SwasthSetu
          </h1>

          <p className="animate-rise-delay-2 mt-3.5 sm:mt-5 max-w-[450px] text-[13.5px] sm:text-base lg:text-[1.05rem] leading-relaxed text-slate-600">
            Doorstep care for citizens. Field tools for ASHA workers. One
            district command center built for grassroots healthcare.
          </p>

          <div className="animate-rise-delay-2 mt-3.5">
            <p className="inline-flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2 rounded-full border border-[#0a4f45]/15 bg-white/90 px-3.5 sm:px-4 py-1.5 text-[12px] sm:text-[15px] font-bold text-[#0a4f45] shadow-xs backdrop-blur-xs">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#0d9488]" aria-hidden />
              <span>Designed &amp; Engineered by</span>
              <a
                href="https://harshshirke.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0d9488] underline decoration-[#0d9488]/40 underline-offset-4 transition-colors hover:text-[#0a4f45] hover:decoration-[#0a4f45]"
              >
                Harsh Shirke
              </a>
            </p>
          </div>

          <div className="animate-rise-delay-2 mt-5 sm:mt-8 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3.5">
            <a
              href="#demo"
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#0a4f45] px-6 sm:px-7 py-3 text-sm sm:text-[15px] font-bold text-white shadow-[0_10px_25px_rgba(10,79,69,0.25)] transition-all duration-200 hover:bg-[#063832] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(10,79,69,0.35)] active:scale-95"
            >
              Try the phones
              <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </a>
            <a
              href="#admin"
              className="inline-flex items-center justify-center rounded-full border-2 border-[#0a4f45] bg-white/60 hover:bg-white px-3.5 sm:px-7 py-2.5 sm:py-3 text-xs sm:text-[15px] font-bold text-[#0a4f45] backdrop-blur-[2px] transition-all duration-200 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
            >
              How admin works
            </a>
            <Link
              href="/paper"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0d9488]/35 bg-[#f0fdfa]/90 hover:bg-white px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-[#0a4f45] shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-95 whitespace-nowrap"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#0d9488]"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              IEEE Paper
            </Link>
          </div>

          <div className="animate-rise-delay-2 mt-6 sm:mt-10 grid max-w-[440px] grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {features.map((item) => (
              <div
                key={item.lines.join(" ")}
                className="group flex flex-col items-center text-center gap-2 cursor-pointer transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#d6ede5] text-[#0a4f45] shadow-xs ring-1 ring-teal-900/5 transition-all duration-300 group-hover:scale-110 group-hover:bg-[#bce6d5] group-hover:shadow-md">
                  {item.icon}
                </span>
                <span className="text-[11px] sm:text-xs font-semibold leading-tight text-slate-700 transition-colors duration-200 group-hover:text-[#0a4f45]">
                  {item.lines[0]}
                  <br />
                  {item.lines[1]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
