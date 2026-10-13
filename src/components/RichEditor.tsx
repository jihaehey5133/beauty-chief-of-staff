"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import RichToolbar from "@/components/RichToolbar";

// A formatting editor (bold, lists, colors, sizes, highlight...). It reports its content as HTML
// through onChange; an empty editor reports "".
export default function RichEditor({
  initialHtml,
  onChange,
  minHeight = 160,
  label = "Notes",
}: {
  initialHtml: string;
  onChange: (html: string) => void;
  minHeight?: number;
  label?: string;
}) {
  const editor = useEditor({
    extensions: [StarterKit, TextStyle, Color, FontSize, Highlight.configure({ multicolor: true })],
    content: initialHtml,
    immediatelyRender: false,
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
    editorProps: { attributes: { class: "rich p-4 outline-none", style: `min-height:${minHeight}px`, "aria-label": label } },
  });

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-bg">
      {editor && <RichToolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}
