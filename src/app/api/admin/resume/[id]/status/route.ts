import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { PortfolioDataSchema } from "@/lib/portfolio-schema";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const resumeFile = await prisma.resumeFile.findUnique({
    where: { id },
    include: {
      versions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, versionNumber: true, data: true },
      },
    },
  });

  if (!resumeFile) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  const latestVersion = resumeFile.versions[0];
  let preview: {
    name: string;
    headline: string | null;
    experienceCount: number;
    projectsCount: number;
    skillsCount: number;
    educationCount: number;
  } | null = null;

  if (latestVersion) {
    const parsed = PortfolioDataSchema.safeParse(latestVersion.data);
    if (parsed.success) {
      preview = {
        name: parsed.data.profile.name,
        headline: parsed.data.profile.headline ?? null,
        experienceCount: parsed.data.experience.length,
        projectsCount: parsed.data.projects.length,
        skillsCount: parsed.data.skills.length,
        educationCount: parsed.data.education.length,
      };
    }
  }

  return NextResponse.json({
    id: resumeFile.id,
    originalName: resumeFile.originalName,
    parseStatus: resumeFile.parseStatus,
    parseError: resumeFile.parseError,
    uploadedAt: resumeFile.uploadedAt,
    versionId: latestVersion?.id ?? null,
    versionNumber: latestVersion?.versionNumber ?? null,
    preview,
  });
}
