import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
      include: {
        activePublishedVersion: {
          include: {
            resumeFile: true,
          },
        },
      },
    });

    const resumeFile = settings?.activePublishedVersion?.resumeFile;
    if (!resumeFile) {
      return NextResponse.json(
        { error: "No published resume available" },
        { status: 404 }
      );
    }

    let fileBuffer: Buffer;
    if (resumeFile.fileData) {
      fileBuffer = Buffer.from(resumeFile.fileData);
    } else {
      const uploadDir = path.resolve(
        /*turbopackIgnore: true*/ process.cwd(),
        process.env.UPLOAD_DIR || "./uploads"
      );
      const filePath = path.join(
        /*turbopackIgnore: true*/ uploadDir,
        path.basename(resumeFile.storageKey)
      );
      fileBuffer = await fs.readFile(filePath);
    }

    const safeFileName = resumeFile.originalName.replace(/[^\w.\-() ]+/g, "_");

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": resumeFile.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error serving published resume:", error);
    return NextResponse.json(
      { error: "Resume file not found" },
      { status: 404 }
    );
  }
}
