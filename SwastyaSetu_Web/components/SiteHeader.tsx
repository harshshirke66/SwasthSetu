import Image from "next/image";

const links = [
  { href: "#demo", label: "Try demo" },
  { href: "#apps", label: "Apps" },
  { href: "#admin", label: "Admin" },
  { href: "#how", label: "How it works" },
];

export default function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-3 sm:pt-4 px-4 sm:px-6 pointer-events-none transition-all">
      <div className="pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-full bg-white/95 backdrop-blur-md border border-slate-200/80 px-3 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.1)] sm:gap-6 sm:px-6 sm:py-2">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 pl-1 transition hover:opacity-90"
        >
          <Image
            src="/logo.png"
            alt="SwasthSetu logo"
            width={38}
            height={42}
            className="h-8 sm:h-9 w-auto object-contain"
            priority
          />
          <span
            className="inline text-[0.95rem] sm:text-[1.12rem] font-bold tracking-tight text-[#0a4f45]"
            style={{ fontFamily: "var(--font-figtree), system-ui, sans-serif" }}
          >
            SwasthSetu
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-1.5 text-[0.88rem] font-medium text-slate-700 transition hover:text-[#0a4f45]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href="#demo"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0a4f45] px-3.5 py-1.5 sm:px-5 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-[#063832] active:scale-95"
        >
          Explore
          <span aria-hidden className="text-sm sm:text-base leading-none">
            →
          </span>
        </a>
      </div>
    </header>
  );
}
