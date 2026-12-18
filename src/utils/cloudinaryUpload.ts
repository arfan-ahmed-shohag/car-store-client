import type { UploadSignature } from "../types/api";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Uploads straight from the browser to Cloudinary with a signature the API issued.
 * The API secret never reaches the browser, and the API only accepts image URLs from
 * its own Cloudinary account, so a forged URL cannot be saved.
 */
export async function uploadToCloudinary(file: File, signature: UploadSignature): Promise<UploadedImage> {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error("Please choose a JPG, PNG, WebP or AVIF image.");
  if (file.size > signature.maxFileSizeBytes) {
    throw new Error(`Images must be ${Math.round(signature.maxFileSizeBytes / 1024 / 1024)} MB or smaller.`);
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("folder", signature.folder);
  form.append("allowed_formats", signature.allowed_formats);
  form.append("signature", signature.signature);

  const response = await fetch(signature.uploadUrl, { method: "POST", body: form });
  const body = (await response.json().catch(() => ({}))) as { secure_url?: string; public_id?: string; error?: { message?: string } };
  if (!response.ok || !body.secure_url || !body.public_id) {
    // Cloudinary's own wording (account permissions, request ids) is for developers, not shoppers.
    if (body.error?.message) console.warn("Cloudinary upload failed:", body.error.message);
    throw new Error(response.status === 401 || response.status === 403
      ? "Image uploads are not available right now. Please try again later."
      : "The image could not be uploaded. Please try again.");
  }
  return { url: body.secure_url, publicId: body.public_id };
}
