import { Extension, type CommandProps } from "@tiptap/core";

const STEP = 28; // pixels per indent level
const MAX_LEVEL = 8;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      indent: () => ReturnType;
      outdent: () => ReturnType;
    };
  }
}

// Indent / outdent. Inside a bullet or numbered list it nests the item one level deeper (or back out);
// anywhere else it pushes the whole paragraph or heading in by a step. Tab and Shift+Tab do the same.
export const Indent = Extension.create({
  name: "indent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el: HTMLElement) => {
              const px = parseInt(el.style.marginLeft || "0", 10);
              return Number.isFinite(px) && px > 0 ? Math.min(MAX_LEVEL, Math.round(px / STEP)) : 0;
            },
            renderHTML: (attrs: Record<string, unknown>) => {
              const level = Number(attrs.indent) || 0;
              return level > 0 ? { style: `margin-left: ${level * STEP}px` } : {};
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const change = (delta: 1 | -1) =>
      () =>
      ({ editor, state, tr, commands }: CommandProps) => {
        if (editor.isActive("listItem")) {
          return delta > 0 ? commands.sinkListItem("listItem") : commands.liftListItem("listItem");
        }
        let changed = false;
        const { from, to } = state.selection;
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name !== "paragraph" && node.type.name !== "heading") return;
          const level = Number(node.attrs.indent) || 0;
          const next = Math.max(0, Math.min(MAX_LEVEL, level + delta));
          if (next !== level) {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
            changed = true;
          }
        });
        return changed; // the changes made on tr are applied by tiptap
      };
    return { indent: change(1), outdent: change(-1) };
  },

  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        // inside a table, Tab moves between cells instead
        if (editor.isActive("table")) return false;
        editor.commands.indent();
        return true; // keep the focus in the editor either way
      },
      "Shift-Tab": ({ editor }) => {
        if (editor.isActive("table")) return false;
        editor.commands.outdent();
        return true;
      },
    };
  },
});
