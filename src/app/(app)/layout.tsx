import { Suspense } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";

const mobileLinks = [
  { href: "/", label: "Home" },
  { href: "/todo", label: "To-do" },
  { href: "/news", label: "News" },
  { href: "/companies", label: "Companies" },
  { href: "/notes", label: "Notes" },
  { href: "/library", label: "Library" },
  { href: "/flashcards", label: "Flashcards" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-bg">
      <Suspense fallback={<aside className="w-56 shrink-0 border-r border-line bg-surface max-md:hidden" />}>
        <Sidebar />
      </Suspense>
      <div className="min-w-0 flex-1">
        {/* On phones the sidebar becomes a simple top bar */}
        <nav className="flex gap-4 overflow-x-auto border-b border-line bg-surface px-5 py-3 text-sm md:hidden">
          {mobileLinks.map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap text-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <main className="px-5 py-7 md:px-10 md:py-9">{children}</main>
      </div>
    </div>
  );
}
