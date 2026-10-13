// Browser-side helper: shrink big photos before uploading (a phone photo can be 5 MB+).
// Pictures are resized to at most 1600 px on the long side and saved as WebP (keeps transparency).
// GIFs are uploaded untouched so animations survive.

export type PreparedImage = { blob: Blob; ext: string; contentType: string };

const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
    throw new Error("Please use a JPG, PNG, WebP or GIF picture.");
  }
  if (file.size > MAX_INPUT_BYTES) throw new Error("That picture is too large (over 25 MB).");
  if (file.type === "image/gif") {
    if (file.size > 10 * 1024 * 1024) throw new Error("That GIF is over 10 MB.");
    return { blob: file, ext: "gif", contentType: "image/gif" };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp", contentType: "image/webp" };
  const jpeg = await toBlob("image/jpeg");
  if (jpeg) return { blob: jpeg, ext: "jpg", contentType: "image/jpeg" };
  throw new Error("Could not process that picture.");
}
