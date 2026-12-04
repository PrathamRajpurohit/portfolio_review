import { NextRequest, NextResponse } from "next/server";
import { VersionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { PortfolioDataSchema } from "@/lib/portfolio-schema";
import { sanitizePortfolioData } from "@/lib/sanitize";

export async function GET() {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const [versions, settings] = await Promise.all([
    prisma.portfolioVersion.findMany({
      orderBy: { versionNumber: "desc" },
      include: {
        resumeFile: {
          select: { id: true, originalName: true },
        },
      },
    }),
    prisma.siteSettings.findUnique({
      where: { id: "default" },
      select: { activePublishedVersionId: true },
    }),
  ]);

  return NextResponse.json({
    versions,
    activePublishedVersionId: settings?.activePublishedVersionId ?? null,
  });
}

/**
 * Creates a new DRAFT cloned from the active published version (for manual edits without a resume upload).
 */
export async function POST(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const body = await req.json().catch(() => ({}));
    const settings = await prisma.siteSettings.findUnique({
      where: { id: "default" },
      include: { activePublishedVersion: true },
    });

    const sourceData = settings?.activePublishedVersion?.data ?? {
      profile: { name: "Portfolio Owner", links: [] },
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      achievements: [],
    };

    const parsed = PortfolioDataSchema.parse(sourceData);
    const sanitized = sanitizePortfolioData(parsed);

    const draft = await prisma.portfolioVersion.create({
      data: {
        resumeFileId: settings?.activePublishedVersion?.resumeFileId ?? null,
        data: sanitized,
        status: VersionStatus.DRAFT,
        note:
          typeof body.note === "string" && body.note.trim()
            ? body.note.trim()
            : "Manual draft",
      },
    });

    return NextResponse.json({ version: draft }, { status: 201 });
  } catch (err) {
    console.error("Create draft error:", err);
    return NextResponse.json(
      { error: "Failed to create draft" },
      { status: 500 }
    );
  }
}
