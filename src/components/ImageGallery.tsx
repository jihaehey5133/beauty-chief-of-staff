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

// Pictures for a company or a person (same tile size for both). Click a picture to enlarge it,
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
  const [replaceIds, setReplaceIds] = useState<string[] | null>(null); // old photo(s) to delete once the new one is in
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = images.find((i) => i.id === activeId) ?? null;
  const strip = variant === "strip"; // people: exactly one photo
  const shown = strip ? images.slice(0, 1) : images;
  const hasPhoto = strip && images.length > 0;

  function removePhoto() {
    if (!confirm("Remove this photo?")) return;
    startTransition(async () => {
      for (const i of images) await deleteImage(i.id, target.companyId);
    });
  }

  function afterUpload() {
    const old = replaceIds;
    setAdding(false);
    setReplaceIds(null);
    if (old && old.length > 0) {
      startTransition(async () => {
        for (const id of old) await deleteImage(id, target.companyId);
      });
    }
  }

  if (missing) {
    return (
      <p className="rounded-lg border border-dashed border-line p-3 text-xs text-muted">
        Pictures aren&apos;t set up in your database yet. Run the &quot;Pictures&quot; SQL from <code>supabase/schema.sql</code> in Supabase, then refresh.
      </p>
    );
  }

  // Same size for product pictures and people pictures.
  const tile = "h-36 w-36 sm:h-[184px] sm:w-[184px] rounded-xl";

  return (
    <div className={strip ? "max-w-[392px] shrink-0" : ""}>
      <div className="flex flex-wrap gap-3">
        {shown.map((i) => (
          <div key={i.id} className="w-36 sm:w-[184px]">
            <button type="button" onClick={() => setActiveId(i.id)} className="block w-full" title={i.caption ?? "Click to enlarge"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.url} alt={i.caption ?? ""} loading="lazy" className={`${tile} border border-line object-cover hover:border-muted`} />
            </button>
            {!strip && i.caption && <div className="mt-1 line-clamp-2 text-xs text-muted">{i.caption}</div>}
          </div>
        ))}
        {!hasPhoto && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            aria-label="Add a picture"
            title="Add a picture"
            className={`${tile} grid place-items-center border-2 border-dashed border-line text-3xl text-muted hover:border-muted hover:text-ink`}
          >
            +
          </button>
        )}
      </div>

      {hasPhoto && (
        <div className="mt-2 flex gap-3 text-xs">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setReplaceIds(images.map((i) => i.id));
              setAdding((v) => !v);
            }}
            className="text-muted underline hover:text-ink"
          >
            {adding ? "Cancel" : "Replace photo"}
          </button>
          <button type="button" disabled={pending} onClick={removePhoto} className="text-muted underline hover:text-drop">
            {pending ? "Working..." : "Remove photo"}
          </button>
        </div>
      )}

      {adding && (
        <div className={`mt-3 ${strip ? "w-[min(360px,80vw)]" : ""}`}>
          <ImageUploader target={target} single={strip} onDone={afterUpload} />
        </div>
      )}

      {active && <Lightbox image={active} companyId={target.companyId} onClose={() => setActiveId(null)} />}
    </div>
  );
}
