// Read a text field from a form; empty means null so the database stores "nothing".
export function text(fd: FormData, key: string): string | null {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
}
