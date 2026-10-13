"use client";

import { useEffect, useState, useTransition } from "react";
import ImageUploader, { type ImageTarget } from "@/components/ImageUploader";
import { updateImageCaption, deleteImage } from "@/app/(app)/companies/image-actions";
import { buttonCls, inputCls } from "@/components/ui";
import type { ImageView } from "@/lib/images";

function Lightbox({ image, companyId, onClose }: { image: ImageView; companyId: string; onClose: () => void }) {
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div className="max-h-full w-full max-w-3xl overflow-auto rounded-2xl bg-surface p-4" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.url} alt={image.caption ?? ""} className="mx-auto max-h-[65vh] rounded-lg object-contain" />
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              await updateImageCaption(image.id, companyId, fd);
              onClose();
            });
          }}
        >
          <input name="caption" defaultValue={image.caption ?? ""} placeholder="Add a caption..." className={inputCls} />
          <button disabled={pending} className={buttonCls}>
            {pending ? "Saving..." : "Save"}
          </button>
        </form>
        <div className="mt-3 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={pending}
            className="text-muted underline hover:text-drop"
            onClick={() => {
              if (!confirm("Delete this picture?")) return;
              startTransition(async () => {
                await deleteImage(image.id, companyId);
                onClose();
              });
            }}
          >
            Delete picture
          </button>
          <button type="button" onClick={onClose} className="text-muted underline hover:text-ink">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Pictures for a company (grid) or a person (small strip). Click a picture to enlarge it,
// add a caption, or delete it.
export default function ImageGallery({
  images,
  target,
  variant = "grid",
  missing = false,
}: {
  images: ImageView[];
  target: ImageTarget;
  variant?: "grid" | "strip";
  missing?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = images.find((i) => i.id === activeId) ?? null;
  const strip = variant === "strip";

  if (missing) {
    return (
      <p className="rounded-lg border border-dashed border-line p-3 text-xs text-muted">
        Pictures aren&apos;t set up in your database yet. Run the &quot;Pictures&quot; SQL from <code>supabase/schema.sql</code> in Supabase, then refresh.
      </p>
    );
  }

  const thumb = strip ? "h-16 w-16 rounded-lg" : "aspect-square w-full rounded-xl";

  return (
    <div className={strip ? "min-w-[64px]" : ""}>
      <div className={strip ? "flex flex-wrap gap-2" : "grid grid-cols-2 gap-3 sm:grid-cols-3"}>
        {images.map((i) => (
          <div key={i.id} className={strip ? "" : "min-w-0"}>
            <button type="button" onClick={() => setActiveId(i.id)} className="block w-full" title={i.caption ?? "Click to enlarge"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt={i.caption ?? ""} loading="lazy" className={`${thumb} border border-line object-cover hover:border-muted`} />
            </button>
            {!strip && i.caption && <div className="mt-1 line-clamp-2 text-xs text-muted">{i.caption}</div>}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          aria-label="Add a picture"
          title="Add a picture"
          className={`${strip ? "h-16 w-16 rounded-lg" : "aspect-square w-full rounded-xl"} grid place-items-center border-2 border-dashed border-line text-2xl text-muted hover:border-muted hover:text-ink`}
        >
          +
        </button>
      </div>

      {adding && (
        <div className={`mt-3 ${strip ? "w-[min(360px,80vw)]" : ""}`}>
          <ImageUploader target={target} onDone={() => setAdding(false)} />
        </div>
      )}

      {active && <Lightbox image={active} companyId={target.companyId} onClose={() => setActiveId(null)} />}
    </div>
  );
}
