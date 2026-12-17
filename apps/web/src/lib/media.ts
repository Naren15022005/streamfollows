import { supabase } from "./supabase";

// Imágenes en un bucket privado: se suben recodificadas y se muestran con URL firmada.
const BUCKET = "media";
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD = 2 * 1024 * 1024;
const TTL = 3600;

/** Error con un mensaje que se puede mostrar tal cual. */
export class MediaError extends Error {}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Redibuja la imagen: la reduce a `max` px y descarta los metadatos (EXIF, ubicación). */
export async function prepareImage(file: File, max: number): Promise<Blob> {
  if (!TYPES.includes(file.type)) throw new MediaError("Usa una imagen JPG, PNG o WebP.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new MediaError("No pudimos leer esa imagen.");
  }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new MediaError("Tu navegador no permite procesar imágenes.");
  // Fondo blanco: el formato de respaldo (JPEG) no tiene transparencia.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.5]) {
    let blob = await toBlob(canvas, "image/webp", quality);
    // Hay navegadores que no codifican WebP y devuelven PNG.
    if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= MAX_UPLOAD) return blob;
  }
  throw new MediaError("La imagen es demasiado grande.");
}

export async function uploadImage(userId: string, blob: Blob) {
  const path = `${userId}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await supabase().storage.from(BUCKET).upload(path, blob, { contentType: blob.type });
  if (error) throw new MediaError("No pudimos subir la imagen. El límite es de 40 al día.");
  return path;
}

export async function removeImage(path: string) {
  await supabase().storage.from(BUCKET).remove([path]);
}

/** Borra todos los archivos de la persona (antes de eliminar su cuenta). */
export async function removeAllImages(userId: string) {
  const files = supabase().storage.from(BUCKET);
  for (let round = 0; round < 20; round++) {
    const { data } = await files.list(userId, { limit: 100 });
    if (!data?.length) return;
    const { error } = await files.remove(data.map((f) => `${userId}/${f.name}`));
    if (error) return;
  }
}

// ── URL firmadas, pedidas en lote y guardadas mientras sirven ──
const cache = new Map<string, { url: string; until: number }>();
const waiting = new Map<string, ((url: string | null) => void)[]>();
let scheduled = false;

async function flush() {
  scheduled = false;
  const batch = new Map(waiting);
  waiting.clear();
  const paths = [...batch.keys()];
  let signed: { path: string | null; signedUrl: string | null }[] = [];
  try {
    const { data } = await supabase().storage.from(BUCKET).createSignedUrls(paths, TTL);
    signed = data ?? [];
  } catch {
    // Sin conexión: quedan sin imagen y se reintenta la próxima vez.
  }
  for (const path of paths) {
    const url = signed.find((s) => s.path === path)?.signedUrl || null;
    if (url) cache.set(path, { url, until: Date.now() + (TTL - 300) * 1000 });
    batch.get(path)!.forEach((resolve) => resolve(url));
  }
}

export function signedUrl(path: string): Promise<string | null> {
  const hit = cache.get(path);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.url);
  return new Promise((resolve) => {
    waiting.set(path, [...(waiting.get(path) ?? []), resolve]);
    if (!scheduled) {
      scheduled = true;
      setTimeout(flush, 20);
    }
  });
}
