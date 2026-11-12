"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";

const links = [
  { href: "/", label: "Home" },
  { href: "/todo", label: "To-do" },
  { href: "/news", label: "News" },
  { href: "/companies", label: "Companies" },
  { href: "/notes", label: "Notes" },
  { href: "/library", label: "Library" },
  { href: "/flashcards", label: "Flashcards" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-line bg-surface p-5 max-md:hidden">
      <div className="mb-8">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Private</div>
        <div className="font-serif text-3xl leading-none text-aubergine">Chief of Staff</div>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {links.map((l) => {
          const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                active ? "bg-aubergine text-surface" : "text-ink hover:bg-bg"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
      <form action={signOut}>
        <button className="w-full rounded-lg px-3 py-2 text-left text-xs text-muted underline hover:text-ink">Sign out</button>
      </form>
    </aside>
  );
}
