"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { BLOCK_STYLES, PASTELS, type BlockStyle } from "@/lib/editor-palette";

// Wraps a rich text editor so that a right-click opens a formatting menu (copy, paste, bold, highlight,
// header styles, lists, indent...). Hold Shift while right-clicking to get the browser's own menu instead
// (spell-check suggestions, for example).
export default function EditorContextMenu({ editor, indent = false, children }: { editor: Editor | null; indent?: boolean; children: React.ReactNode }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [tick, setTick] = useState(0); // re-read the editor state each time the menu opens
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  // Keep the menu inside the window.
  useEffect(() => {
    if (!pos || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(pos.x, window.innerWidth - r.width - 8));
    const y = Math.max(8, Math.min(pos.y, window.innerHeight - r.height - 8));
    if (x !== pos.x || y !== pos.y) setPos({ x, y });
  }, [pos, tick]);

  if (!editor) return <>{children}</>;

  const run = (fn: () => void) => () => {
    fn();
    setPos(null);
  };
  const blockNow: BlockStyle = editor.isActive("heading", { level: 1 })
    ? "h1"
    : editor.isActive("heading", { level: 2 })
      ? "h2"
      : editor.isActive("heading", { level: 3 })
        ? "h3"
        : "p";

  function setBlock(v: BlockStyle) {
    const c = editor!.chain().focus();
    if (v === "p") c.setParagraph().run();
    else c.setHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run();
  }

  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) {
        editor!
          .chain()
          .focus()
          .insertContent(t.split(/\r?\n/).map((line) => ({ type: "paragraph", content: line ? [{ type: "text", text: line }] : [] })))
          .run();
      }
    } catch {
      window.alert("Your browser blocked pasting from the menu. Use Ctrl+V instead.");
    }
  }

  const item = "flex w-full items-center justify-between gap-6 rounded-md px-2.5 py-1.5 text-left text-sm text-ink hover:bg-bg";
  const check = (on: boolean) => <span className="text-pistachio-ink">{on ? "✓" : ""}</span>;
  const divider = <div className="my-1 border-t border-line" />;

  return (
    <div
      onContextMenu={(e) => {
        if (e.shiftKey) return; // Shift + right-click = the browser's normal menu
        e.preventDefault();
        setTick((t) => t + 1);
        setPos({ x: e.clientX, y: e.clientY });
      }}
    >
      {children}
      {pos && (
        <div
          ref={ref}
          role="menu"
          onMouseDown={(e) => e.preventDefault()} // keep the text selection while using the menu
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-lg"
          style={{ left: pos.x, top: pos.y }}
        >
          <button type="button" className={item} onClick={run(() => document.execCommand("cut"))}>
            Cut <span className="text-xs text-muted">Ctrl+X</span>
          </button>
          <button type="button" className={item} onClick={run(() => document.execCommand("copy"))}>
            Copy <span className="text-xs text-muted">Ctrl+C</span>
          </button>
          <button
            type="button"
            className={item}
            onClick={() => {
              setPos(null);
              void paste();
            }}
          >
            Paste <span className="text-xs text-muted">Ctrl+V</span>
          </button>
          {divider}
          <button type="button" className={item} onClick={run(() => editor.chain().focus().toggleBold().run())}>
            <b>Bold</b> {check(editor.isActive("bold"))}
          </button>
          <button type="button" className={item} onClick={run(() => editor.chain().focus().toggleItalic().run())}>
            <i>Italic</i> {check(editor.isActive("italic"))}
          </button>
          <button type="button" className={item} onClick={run(() => editor.chain().focus().toggleUnderline().run())}>
            <u>Underline</u> {check(editor.isActive("underline"))}
          </button>
          <div className="flex items-center gap-1.5 px-2.5 py-1.5">
            <span className="mr-1 text-xs text-muted">Highlight</span>
            {PASTELS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={`${c.name} highlight`}
                title={`${c.name} highlight`}
                onClick={run(() => editor.chain().focus().setHighlight({ color: c.value }).run())}
                className="h-4 w-4 rounded-sm border border-line"
                style={{ backgroundColor: c.value }}
              />
            ))}
            <button type="button" aria-label="Remove highlight" title="Remove highlight" onClick={run(() => editor.chain().focus().unsetHighlight().run())} className="text-xs text-muted underline">
              none
            </button>
          </div>
          {divider}
          {BLOCK_STYLES.map((b) => (
            <button key={b.value} type="button" className={item} onClick={run(() => setBlock(b.value))}>
              {b.label} {check(blockNow === b.value)}
            </button>
          ))}
          {divider}
          <button type="button" className={item} onClick={run(() => editor.chain().focus().toggleBulletList().run())}>
            Bulleted list {check(editor.isActive("bulletList"))}
          </button>
          <button type="button" className={item} onClick={run(() => editor.chain().focus().toggleOrderedList().run())}>
            Numbered list {check(editor.isActive("orderedList"))}
          </button>
          {indent && (
            <>
              <button type="button" className={item} onClick={run(() => editor.chain().focus().indent().run())}>
                Indent <span className="text-xs text-muted">Tab</span>
              </button>
              <button type="button" className={item} onClick={run(() => editor.chain().focus().outdent().run())}>
                Outdent <span className="text-xs text-muted">Shift+Tab</span>
              </button>
            </>
          )}
          {divider}
          <button type="button" className={item} onClick={run(() => editor.chain().focus().unsetAllMarks().setParagraph().run())}>
            Clear formatting
          </button>
        </div>
      )}
    </div>
  );
}
