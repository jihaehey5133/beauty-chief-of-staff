"use client";

import { useFormStatus } from "react-dom";
import { buttonCls } from "@/components/ui";

// A submit button that shows a "working" label while the form is being processed.
export default function SubmitButton({ children, pendingText = "Saving..." }: { children: React.ReactNode; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={buttonCls}>
      {pending ? pendingText : children}
    </button>
  );
}
