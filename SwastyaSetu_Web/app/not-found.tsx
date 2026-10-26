import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#021614] px-4 text-center text-white">
      <h1 className="text-6xl font-extrabold text-teal-400">404</h1>
      <p className="mt-3 text-xl font-semibold text-slate-200">Page Not Found</p>
      <p className="mt-1 text-sm text-slate-400">
        The page you are looking for does not exist in the SwasthSetu ecosystem.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-teal-500"
      >
        Return to Home &rarr;
      </Link>
    </div>
  );
}
