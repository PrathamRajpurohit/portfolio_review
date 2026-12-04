export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export type ResumeFileKind = "pdf" | "docx";

/**
 * Validates file size, extension/MIME type, and magic bytes.
 */
export function validateResumeBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): { ok: true; kind: ResumeFileKind; normalizedMime: string } | { ok: false; error: string } {
  if (buffer.byteLength === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (buffer.byteLength > MAX_RESUME_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 5 MB maximum size limit.",
    };
  }

  const lowerName = fileName.toLowerCase();
  const isPdfExt = lowerName.endsWith(".pdf");
  const isDocxExt = lowerName.endsWith(".docx");

  // Check magic bytes
  const isPdfMagic =
    buffer.byteLength >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  const isZipMagic =
    buffer.byteLength >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  if (
    (mimeType === "application/pdf" || isPdfExt) &&
    isPdfMagic
  ) {
    return { ok: true, kind: "pdf", normalizedMime: "application/pdf" };
  }

  if (
    (mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      isDocxExt) &&
    isZipMagic
  ) {
    return {
      ok: true,
      kind: "docx",
      normalizedMime:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }

  return {
    ok: false,
    error:
      "Unsupported or invalid file format. Please upload a valid PDF or DOCX resume (max 5 MB).",
  };
}
