"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { BLOCK_STYLES, PASTELS, TEXT_COLORS as COLORS, type BlockStyle } from "@/lib/editor-palette";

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

// Formatting buttons above the rich text editor.
export default function RichToolbar({ editor, tables = false, indent = false }: { editor: Editor; tables?: boolean; indent?: boolean }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      highlight: e.isActive("highlight"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      inTable: e.isActive("table"),
      size: (e.getAttributes("textStyle").fontSize as string | undefined) ?? "",
      block: (e.isActive("heading", { level: 1 }) ? "h1" : e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3" : "p") as BlockStyle,
    }),
  });

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-line p-2">
      <select
        aria-label="Text style"
        title="Normal text or a header font"
        value={s.block}
        onChange={(e) => {
          const v = e.target.value as BlockStyle;
          const c = editor.chain().focus();
          if (v === "p") c.setParagraph().run();
          else c.setHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run();
        }}
        className="h-8 rounded-md border border-line bg-bg px-1.5 text-xs text-ink"
      >
        {BLOCK_STYLES.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </select>
      <span className="mx-1 h-5 w-px bg-line" />
      <Btn label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <b>B</b>
      </Btn>
      <Btn label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <i>I</i>
      </Btn>
      <Btn label="Underline" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <u>U</u>
      </Btn>
      <span className="mx-1 h-5 w-px bg-line" />
      <span className="text-[11px] text-muted">Highlight</span>
      {PASTELS.map((c) => (
        <button
          key={c.value}
          type="button"
          aria-label={`${c.name} highlight`}
          title={`${c.name} highlight`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().setHighlight({ color: c.value }).run()}
          className="h-5 w-5 rounded-md border border-line"
          style={{ backgroundColor: c.value }}
        />
      ))}
      <Btn label="Remove highlight" active={false} onClick={() => editor.chain().focus().unsetHighlight().run()}>
        <span className="text-xs underline">None</span>
      </Btn>
      <span className="mx-1 h-5 w-px bg-line" />
      <Btn label="Bulleted list" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        • List
      </Btn>
      <Btn label="Numbered list" active={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        1. List
      </Btn>
      {indent && (
        <>
          <Btn label="Indent (Tab)" onClick={() => editor.chain().focus().indent().run()}>
            <span className="text-xs">⇥ Indent</span>
          </Btn>
          <Btn label="Outdent (Shift+Tab)" onClick={() => editor.chain().focus().outdent().run()}>
            <span className="text-xs">⇤ Outdent</span>
          </Btn>
        </>
      )}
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
      {tables && (
        <>
          <span className="mx-1 h-5 w-px bg-line" />
          <Btn label="Insert table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
            <span className="text-xs">Table</span>
          </Btn>
          {s.inTable && (
            <>
              <Btn label="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
                <span className="text-xs">+Row</span>
              </Btn>
              <Btn label="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
                <span className="text-xs">+Col</span>
              </Btn>
              <Btn label="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}>
                <span className="text-xs">−Row</span>
              </Btn>
              <Btn label="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()}>
                <span className="text-xs">−Col</span>
              </Btn>
              <Btn label="Delete table" onClick={() => editor.chain().focus().deleteTable().run()}>
                <span className="text-xs text-drop">Del table</span>
              </Btn>
            </>
          )}
        </>
      )}
    </div>
  );
}
