// Soft highlighter colors and text colors shared by the editor toolbar and the right-click menu.
export const PASTELS = [
  { name: "Yellow", value: "#fff3a3" },
  { name: "Pink", value: "#ffd6e0" },
  { name: "Peach", value: "#ffe0c2" },
  { name: "Green", value: "#d4f5d0" },
  { name: "Blue", value: "#d3e8ff" },
  { name: "Lavender", value: "#e6dcff" },
];

export const TEXT_COLORS = [
  { name: "Red", value: "#d64550" },
  { name: "Orange", value: "#d9782d" },
  { name: "Green", value: "#3f9142" },
  { name: "Blue", value: "#3b7dd8" },
  { name: "Purple", value: "#8a4fbf" },
  { name: "Gray", value: "#7a7480" },
];

// Block styles: the regular body font, or the header fonts.
export const BLOCK_STYLES = [
  { value: "p", label: "Normal text" },
  { value: "h1", label: "Title (large header font)" },
  { value: "h2", label: "Header" },
  { value: "h3", label: "Subheader" },
] as const;
export type BlockStyle = (typeof BLOCK_STYLES)[number]["value"];
