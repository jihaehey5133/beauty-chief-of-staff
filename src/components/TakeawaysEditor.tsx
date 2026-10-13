"use client";

import { useState, useTransition } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { saveTakeaways } from "@/app/(app)/library/actions";
import { buttonCls } from "@/components/ui";

const COLORS = [
  { name: "Red", value: "#d64550" },
  { name: "Orange", value: "#d9782d" },
  { name: "Green", value: "#3f9142" },
  { name: "Blue", value: "#3b7dd8" },
  { name: "Purple", value: "#8a4fbf" },
];

const SIZES = [
  { label: "Small", value: "13px" },
  { label: "Normal", value: "" },
  { label: "Large", value: "19px" },
  { label: "Huge", value: "26px" },
];

function Btn({ onClick, active, label, children }: { onClick: () => void; active?: boolean; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      // mouse down would steal focus from the text; keep the selection instead
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-8 min-w-8 place-items-center rounded-md px-1.5 text-sm ${active ? "bg-aubergine text-surface" : "text-ink hover:bg-bg"}`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      highlight: e.isActive("highlight"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      size: (e.getAttributes("textStyle").fontSize as string | undefined) ?? "",
    }),
  });

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-line p-2">
      <Btn label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <b>B</b>
      </Btn>
      <Btn label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <i>I</i>
      </Btn>
      <Btn label="Underline" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <u>U</u>
      </Btn>
      <Btn label="Highlight" active={s.highlight} onClick={() => editor.chain().focus().toggleHighlight({ color: "#fff08a" }).run()}>
        <span className="rounded-sm bg-[#fff08a] px-1 text-[#24172b]">H</span>
      </Btn>
      <span className="mx-1 h-5 w-px bg-line" />
      <Btn label="Bulleted list" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        • List
      </Btn>
      <Btn label="Numbered list" active={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        1. List
      </Btn>
      <span className="mx-1 h-5 w-px bg-line" />
      <select
        aria-label="Text size"
        value={SIZES.some((z) => z.value === s.size) ? s.size : ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v) editor.chain().focus().setFontSize(v).run();
          else editor.chain().focus().unsetFontSize().run();
        }}
        className="h-8 rounded-md border border-line bg-bg px-1.5 text-xs text-ink"
      >
        {SIZES.map((z) => (
          <option key={z.label} value={z.value}>
            {z.label}
          </option>
        ))}
      </select>
      <span className="mx-1 h-5 w-px bg-line" />
      {COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          aria-label={`${c.name} text`}
          title={`${c.name} text`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().setColor(c.value).run()}
          className="h-5 w-5 rounded-full border border-line"
          style={{ backgroundColor: c.value }}
        />
      ))}
      <Btn label="Default text color" onClick={() => editor.chain().focus().unsetColor().run()}>
        <span className="text-xs underline">Reset</span>
      </Btn>
    </div>
  );
}

// Shows saved notes nicely formatted. "Edit" switches to a rich text editor; "Save" switches back.
export default function TakeawaysEditor({ itemId, html }: { itemId: string; html: string }) {
  const [saved, setSaved] = useState(html);
  const [editing, setEditing] = useState(!html);
  const [pending, startTransition] = useTransition();

  const editor = useEditor({
    extensions: [StarterKit, TextStyle, Color, FontSize, Highlight.configure({ multicolor: true })],
    content: saved,
    immediatelyRender: false,
    editorProps: { attributes: { class: "rich min-h-[320px] p-4 outline-none", "aria-label": "My takeaways" } },
  });

  function save() {
    if (!editor) return;
    const next = editor.isEmpty ? "" : editor.getHTML();
    startTransition(async () => {
      await saveTakeaways(itemId, next);
      setSaved(next);
      setEditing(false);
    });
  }

  function cancel() {
    editor?.commands.setContent(saved);
    setEditing(false);
  }

  if (!editing) {
    return (
      <div>
        {saved ? (
          <div className="rich min-h-[120px]" dangerouslySetInnerHTML={{ __html: saved }} />
        ) : (
          <p className="text-sm text-muted">No takeaways yet.</p>
        )}
        <button
          type="button"
          onClick={() => {
            editor?.commands.setContent(saved);
            setEditing(true);
          }}
          className={`${buttonCls} mt-4`}
        >
          Edit
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-line bg-bg">
        {editor && <Toolbar editor={editor} />}
        <EditorContent editor={editor} />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={save} disabled={pending || !editor} className={buttonCls}>
          {pending ? "Saving..." : "Save"}
        </button>
        {saved && (
          <button type="button" onClick={cancel} disabled={pending} className="text-xs text-muted underline hover:text-ink">
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
