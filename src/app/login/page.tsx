"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

const field = "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-muted";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-8">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Private</div>
          <h1 className="font-serif text-4xl leading-none text-aubergine">Chief of Staff</h1>
        </div>
        <input name="email" type="email" required placeholder="Email" autoComplete="email" className={field} />
        <input name="password" type="password" required placeholder="Password" autoComplete="current-password" className={field} />
        {state?.error && <p className="text-sm text-drop">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-lg bg-aubergine px-3 py-2 text-sm font-semibold text-surface disabled:opacity-50">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
