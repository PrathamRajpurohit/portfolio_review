import fs from "node:fs/promises";
import path from "node:path";
import { ParseStatus, VersionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { extractResumeText, ScannedPdfError } from "./extract-text";
import { extractStructuredPortfolio } from "./llm-extract";
import type { ResumeFileKind } from "./validate-file";

function getKindFromMime(mimeType: string, originalName: string): ResumeFileKind {
  if (
    mimeType === "application/pdf" ||
    originalName.toLowerCase().endsWith(".pdf")
  ) {
    return "pdf";
  }
  return "docx";
}

export async function runResumeParseJob(resumeFileId: string): Promise<void> {
  const resumeFile = await prisma.resumeFile.findUnique({
    where: { id: resumeFileId },
  });
  if (!resumeFile) return;

  await prisma.resumeFile.update({
    where: { id: resumeFileId },
    data: { parseStatus: ParseStatus.PARSING, parseError: null },
  });

  try {
    let buffer: Buffer;
    if (resumeFile.fileData) {
      buffer = Buffer.from(resumeFile.fileData);
    } else {
      const uploadDir = path.resolve(
        /*turbopackIgnore: true*/ process.cwd(),
        process.env.UPLOAD_DIR || "./uploads"
      );
      const filePath = path.join(
        /*turbopackIgnore: true*/ uploadDir,
        path.basename(resumeFile.storageKey)
      );
      buffer = await fs.readFile(filePath);
    }

    const kind = getKindFromMime(resumeFile.mimeType, resumeFile.originalName);
    const rawText = await extractResumeText(buffer, kind);

    await prisma.resumeFile.update({
      where: { id: resumeFileId },
      data: { rawText },
    });

    const structured = await extractStructuredPortfolio(rawText);

    await prisma.$transaction(async (tx) => {
      await tx.portfolioVersion.create({
        data: {
          resumeFileId: resumeFile.id,
          data: structured,
          status: VersionStatus.DRAFT,
          note: `Parsed from ${resumeFile.originalName}`,
        },
      });

      await tx.resumeFile.update({
        where: { id: resumeFileId },
        data: {
          parseStatus: ParseStatus.READY,
          parseError: null,
        },
      });
    });

    console.info(
      JSON.stringify({
        event: "resume_parse_succeeded",
        resumeFileId,
        originalName: resumeFile.originalName,
      })
    );
  } catch (err) {
    const message =
      err instanceof ScannedPdfError
        ? err.message
        : err instanceof Error
        ? err.message
        : "Unknown parsing error";

    await prisma.resumeFile.update({
      where: { id: resumeFileId },
      data: {
        parseStatus: ParseStatus.FAILED,
        parseError: message,
      },
    });

    console.error(
      JSON.stringify({
        event: "resume_parse_failed",
        resumeFileId,
        error: message,
      })
    );
  }
}
