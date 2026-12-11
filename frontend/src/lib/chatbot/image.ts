/**
 * Client-side photo preparation for Karma Guru chat.
 *
 * Photos are validated, downscaled and re-encoded in the browser so the
 * chat request stays small (vision models do not need a 5 MB original).
 * The result is a JPEG data URL that is sent to our own server route,
 * which forwards it to the (free, vision-capable) LLM provider.
 */

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // original file limit
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.82;

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function isAcceptedImageType(type: string): boolean {
  return ACCEPTED_TYPES.has(type);
}

async function loadImage(sourceUrl: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("image load failed"));
    img.src = sourceUrl;
  });
  return img;
}

/** Validate + resize a picked photo. Returns a JPEG data URL. */
export async function prepareChatImage(file: File): Promise<string> {
  if (!isAcceptedImageType(file.type)) {
    throw new Error("Please attach a JPG, PNG or WebP photo.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Photo is too large — please attach one under 10 MB.");
  }

  const sourceUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(sourceUrl);

    // Respect EXIF orientation where the browser supports it.
    let drawable: CanvasImageSource = img;
    let width = img.naturalWidth;
    let height = img.naturalHeight;
    try {
      const oriented = await createImageBitmap(file, {
        imageOrientation: "from-image",
      } as ImageBitmapOptions);
      drawable = oriented;
      width = oriented.width;
      height = oriented.height;
    } catch {
      // Fall back to the plain <img> decode above.
    }

    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not read that photo. Please try another one.");
    ctx.drawImage(drawable, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  } catch {
    throw new Error(
      "Aa photo read nahi thai shakyo. Please try a clear JPG/PNG photo.",
    );
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
