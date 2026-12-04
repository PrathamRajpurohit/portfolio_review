import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { VersionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
} from "@/lib/portfolio-schema";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const target = await prisma.portfolioVersion.findUnique({ where: { id } });

  if (!target) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.portfolioVersion.updateMany({
      where: { status: VersionStatus.PUBLISHED, id: { not: id } },
      data: { status: VersionStatus.ARCHIVED },
    });

    await tx.portfolioVersion.update({
      where: { id },
      data: {
        status: VersionStatus.PUBLISHED,
        publishedAt: target.publishedAt ?? new Date(),
      },
    });

    await tx.siteSettings.upsert({
      where: { id: "default" },
      update: { activePublishedVersionId: id },
      create: {
        id: "default",
        theme: "system",
        accentColor: "indigo",
        sectionOrder: DEFAULT_SECTION_ORDER,
        sectionVisibility: DEFAULT_SECTION_VISIBILITY,
        socialLinks: [],
        profilePhotoUrl: null,
        projectOverrides: {},
        activePublishedVersionId: id,
      },
    });
  });

  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/");

  console.info(
    JSON.stringify({
      event: "portfolio_rollback",
      versionId: id,
      versionNumber: target.versionNumber,
    })
  );

  return NextResponse.json({ ok: true, activePublishedVersionId: id });
}
