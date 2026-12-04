import { NextRequest, NextResponse, after } from "next/server";
import crypto from "node:crypto";
import { ParseStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { validateResumeBuffer } from "@/lib/resume-parser/validate-file";
import { runResumeParseJob } from "@/lib/resume-parser/pipeline";

export async function POST(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No resume file provided." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = validateResumeBuffer(buffer, file.name, file.type);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const ext = validation.kind === "pdf" ? ".pdf" : ".docx";
    const storageKey = `${crypto.randomUUID()}${ext}`;

    const resumeFile = await prisma.resumeFile.create({
      data: {
        storageKey,
        originalName: file.name.slice(0, 200),
        mimeType: validation.normalizedMime,
        sizeBytes: buffer.byteLength,
        fileData: new Uint8Array(arrayBuffer),
        parseStatus: ParseStatus.UPLOADED,
      },
    });

    after(async () => {
      await runResumeParseJob(resumeFile.id);
    });

    return NextResponse.json(
      {
        id: resumeFile.id,
        originalName: resumeFile.originalName,
        parseStatus: resumeFile.parseStatus,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Resume upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload resume." },
      { status: 500 }
    );
  }
}
