"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Chief of Staff</h1>
          <p className="text-sm text-stone-500">Private. Sign in to continue.</p>
        </div>
        <input name="email" type="email" required placeholder="Email" autoComplete="email"
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        <input name="password" type="password" required placeholder="Password" autoComplete="current-password"
          className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button disabled={pending}
          className="w-full rounded-md bg-stone-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
