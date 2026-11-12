"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle, Color, FontSize } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { TableKit } from "@tiptap/extension-table";
import RichToolbar from "@/components/RichToolbar";
import EditorContextMenu from "@/components/EditorContextMenu";
import { Indent } from "@/lib/tiptap-indent";

// A formatting editor (bold, lists, colors, sizes, highlight...). It reports its content as HTML
// through onChange; an empty editor reports "".
export default function RichEditor({
  initialHtml,
  onChange,
  minHeight = 160,
  label = "Notes",
  tables = false,
}: {
  initialHtml: string;
  onChange: (html: string) => void;
  minHeight?: number;
  label?: string;
  tables?: boolean; // allow tables (needed for long documents like primers)
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TextStyle,
      Color,
      FontSize,
      Highlight.configure({ multicolor: true }),
      Indent,
      ...(tables ? [TableKit.configure({ table: { resizable: true, cellMinWidth: 80 } })] : []),
    ],
    content: initialHtml,
    immediatelyRender: false,
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
    editorProps: { attributes: { class: "rich p-4 outline-none", style: `min-height:${minHeight}px`, "aria-label": label } },
  });

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-bg">
      {editor && <RichToolbar editor={editor} tables={tables} indent />}
      <EditorContextMenu editor={editor} indent>
        <EditorContent editor={editor} />
      </EditorContextMenu>
    </div>
  );
}
