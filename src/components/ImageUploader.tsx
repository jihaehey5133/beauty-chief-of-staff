"use client";

import { useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { prepareImage } from "@/lib/image-client";
import { registerImage, addImageFromUrl } from "@/app/(app)/companies/image-actions";
import { buttonCls, inputCls } from "@/components/ui";

export type ImageTarget = { kind: "company" | "person"; targetId: string; companyId: string };

const SETUP_HINT = 'Pictures are not set up in your database yet. In Supabase, open SQL Editor and run the "Pictures" SQL at the bottom of supabase/schema.sql, then try again.';

// Three ways to add pictures: drag files in, click to choose / click then Ctrl+V to paste a screenshot,
// or paste a link (the app downloads and keeps its own copy).
export default function ImageUploader({ target, onDone, single = false }: { target: ImageTarget; onDone?: () => void; single?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [link, setLink] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, single ? 1 : undefined);
    if (images.length === 0) {
      setMessage({ error: "That wasn't a picture. Use JPG, PNG, WebP or GIF." });
      return;
    }
    setBusy(true);
    setMessage({});
    const supabase = createClient();
    let added = 0;
    try {
      for (const file of images) {
        const prepared = await prepareImage(file);
        const path = `${target.kind}/${target.targetId}/${crypto.randomUUID()}.${prepared.ext}`;
        const { error } = await supabase.storage.from("images").upload(path, prepared.blob, { contentType: prepared.contentType });
        if (error) throw new Error(/bucket not found/i.test(error.message) ? SETUP_HINT : error.message);
        const res = await registerImage({ ...target, path });
        if (res.error) {
          await supabase.storage.from("images").remove([path]);
          throw new Error(res.error);
        }
        added++;
      }
      setMessage({ ok: added === 1 ? "Picture added." : `${added} pictures added.` });
      onDone?.();
    } catch (e) {
      setMessage({ error: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    void uploadFiles([...e.dataTransfer.files]);
  }

  function onPaste(e: ClipboardEvent) {
    const files = [...e.clipboardData.files];
    if (files.length > 0) {
      e.preventDefault();
      void uploadFiles(files);
    }
  }

  async function addLink() {
    if (!link.trim()) return;
    setBusy(true);
    setMessage({});
    const res = await addImageFromUrl({ ...target, url: link });
    setBusy(false);
    if (res.error) setMessage({ error: res.error });
    else {
      setLink("");
      setMessage({ ok: "Picture added." });
      onDone?.();
    }
  }

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInput.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onPaste={onPaste}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-5 text-center text-sm outline-none focus:border-aubergine ${
          dragOver ? "border-aubergine bg-bg" : "border-line text-muted hover:border-muted"
        }`}
      >
        {busy ? (
          "Uploading..."
        ) : (
          <>
            <strong className="text-ink">{single ? "Drop a picture here" : "Drop pictures here"}</strong>, click to choose {single ? "a file" : "files"}, or click here and press <kbd className="rounded border border-line px-1">Ctrl</kbd>+<kbd className="rounded border border-line px-1">V</kbd> to paste a screenshot.
          </>
        )}
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple={!single} hidden onChange={(e) => void uploadFiles([...(e.target.files ?? [])])} />
      </div>

      <div className="flex gap-2">
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void addLink();
            }
          }}
          placeholder="...or paste a picture link"
          disabled={busy}
          className={inputCls}
        />
        <button type="button" disabled={busy || !link.trim()} onClick={() => void addLink()} className={`${buttonCls} whitespace-nowrap`}>
          Add link
        </button>
      </div>

      {message.error && <p className="text-sm text-drop">{message.error}</p>}
      {message.ok && <p className="text-sm text-pistachio-ink">{message.ok}</p>}
    </div>
  );
}
