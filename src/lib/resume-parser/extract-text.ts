import path from "node:path";
import { pathToFileURL } from "node:url";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import type { ResumeFileKind } from "./validate-file";

export const MIN_EXTRACTED_CHARS = 200;

export class ScannedPdfError extends Error {
  constructor(message?: string) {
    super(
      message ||
        "Extracted text is under 200 characters. This appears to be a scanned or image-only PDF. Please upload a text-based PDF or DOCX resume."
    );
    this.name = "ScannedPdfError";
  }
}

function resolvePdfWorkerUrl(): string {
  return pathToFileURL(
    path.join(
      /*turbopackIgnore: true*/ process.cwd(),
      "node_modules",
      "pdfjs-dist",
      "legacy",
      "build",
      "pdf.worker.mjs"
    )
  ).href;
}

export async function extractResumeText(
  buffer: Buffer,
  kind: ResumeFileKind
): Promise<string> {
  let rawText = "";

  if (kind === "pdf") {
    if (typeof PDFParse.setWorker === "function") {
      PDFParse.setWorker(resolvePdfWorkerUrl());
    }

    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      rawText = result.text || "";
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else if (kind === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    rawText = result.value || "";
  }

  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/^--\s*\d+\s+of\s+\d+\s*--$/gm, "")
    .trim();

  if (normalized.length < MIN_EXTRACTED_CHARS) {
    throw new ScannedPdfError();
  }

  return normalized;
}
