"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";

const links = [
  { href: "/", label: "Home" },
  { href: "/todo", label: "To-Do" },
  { href: "/news", label: "News" },
  { href: "/companies", label: "Companies" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-stone-200 bg-white p-4">
      <div className="mb-6 text-lg font-semibold text-stone-900">Chief of Staff</div>
      <nav className="flex flex-1 flex-col gap-1">
        {links.map((l) => (
          <Link key={l.href} href={l.href}
            className={`rounded-md px-3 py-2 text-sm ${pathname === l.href ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"}`}>
            {l.label}
          </Link>
        ))}
      </nav>
      <form action={signOut}>
        <button className="w-full rounded-md px-3 py-2 text-left text-sm text-stone-500 hover:bg-stone-100">Sign out</button>
      </form>
    </aside>
  );
}
