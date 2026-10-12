import Link from "next/link";

const sections = [
  { title: "To-Do", href: "/todo", blurb: "Your running task list will live here." },
  { title: "News", href: "/news", blurb: "Daily beauty industry news, M&A and public company updates." },
  { title: "Companies", href: "/companies", blurb: "A CRM of beauty brands and the people who lead them." },
];

export default function Home() {
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold text-stone-900">Welcome back</h1>
      <p className="mb-8 text-stone-500">Your beauty industry chief of staff.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {sections.map((s) => (
          <Link key={s.title} href={s.href} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-stone-400">
            <h2 className="mb-1 font-medium text-stone-900">{s.title}</h2>
            <p className="text-sm text-stone-500">{s.blurb}</p>
            <p className="mt-3 text-xs text-stone-400">Coming soon</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
