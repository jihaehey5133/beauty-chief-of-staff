"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

// Shows the first `step` items and reveals more as you scroll to the bottom (or click the button).
export default function LoadMoreOnScroll({ children, step = 40 }: { children: ReactNode; step?: number }) {
  const items = Children.toArray(children);
  const [count, setCount] = useState(step);
  const sentinel = useRef<HTMLDivElement>(null);
  const more = count < items.length;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setCount((c) => c + step);
    }, { rootMargin: "400px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [more, step, count]);

  return (
    <>
      <div className="space-y-3">{items.slice(0, count)}</div>
      {more ? (
        <div ref={sentinel} className="py-6 text-center">
          <button onClick={() => setCount((c) => c + step)} className="text-xs text-muted underline hover:text-ink">
            Load older articles
          </button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted">That&apos;s everything from the last 30 days ({items.length} headlines).</p>
      )}
    </>
  );
}
