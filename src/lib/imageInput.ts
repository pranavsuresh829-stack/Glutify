export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
// Empty MIME types occur on some mobile file pickers; decoder will verify the content.
export function imageInputError(file: { size: number; type: string }): string | null {
  if (file.size <= 0) return "This photo is empty. Choose another image.";
  if (file.size > MAX_IMAGE_BYTES) return "Choose a photo under 15 MB.";
  if (file.type && (!file.type.toLowerCase().startsWith("image/") || file.type.toLowerCase() === "image/svg+xml")) {
    return "Choose a photo in an image format like JPEG or PNG.";
  }
  return null;
}
