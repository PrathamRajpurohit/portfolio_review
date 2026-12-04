import * as React from "react";
import Link from "next/link";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { PortfolioDataSchema } from "@/lib/portfolio-schema";
import { ReviewEditor } from "@/components/admin/review-editor";
import { CreateDraftButton } from "@/components/admin/create-draft-button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

async function AdminReviewContent({
  searchParams,
}: {
  searchParams: Promise<{ versionId?: string }>;
}) {
  await connection();
  const { versionId } = await searchParams;

  const [targetVersion, settings] = await Promise.all([
    versionId
      ? prisma.portfolioVersion.findUnique({
          where: { id: versionId },
          include: { resumeFile: { select: { id: true, originalName: true } } },
        })
      : prisma.portfolioVersion.findFirst({
          where: { status: "DRAFT" },
          orderBy: { createdAt: "desc" },
          include: { resumeFile: { select: { id: true, originalName: true } } },
        }),
    prisma.siteSettings.findUnique({
      where: { id: "default" },
      include: {
        activePublishedVersion: {
          include: { resumeFile: { select: { id: true, originalName: true } } },
        },
      },
    }),
  ]);

  if (!targetVersion) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Draft Ready for Review</CardTitle>
          <CardDescription>
            Upload a resume to parse a new draft, or create an editable draft from your current live portfolio.
          </CardDescription>
          <div className="flex flex-wrap gap-3 pt-4">
            <Link href="/admin/resume">
              <Button>Upload Resume</Button>
            </Link>
            <CreateDraftButton />
          </div>
        </CardHeader>
      </Card>
    );
  }

  const parsedTarget = PortfolioDataSchema.parse(targetVersion.data);
  const liveVersion = settings?.activePublishedVersion ?? null;
  const parsedLive = liveVersion
    ? PortfolioDataSchema.parse(liveVersion.data)
    : null;

  return (
    <ReviewEditor
      version={{
        id: targetVersion.id,
        versionNumber: targetVersion.versionNumber,
        status: targetVersion.status,
        note: targetVersion.note,
        resumeFile: targetVersion.resumeFile,
      }}
      initialDraft={parsedTarget}
      liveData={parsedLive}
      liveMeta={
        liveVersion
          ? {
              id: liveVersion.id,
              versionNumber: liveVersion.versionNumber,
              status: liveVersion.status,
              note: liveVersion.note,
              resumeFile: liveVersion.resumeFile,
            }
          : null
      }
    />
  );
}

export default function AdminReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ versionId?: string }>;
}) {
  return (
    <React.Suspense
      fallback={
        <p className="text-sm text-[var(--muted-foreground)]">
          Loading review...
        </p>
      }
    >
      <AdminReviewContent searchParams={searchParams} />
    </React.Suspense>
  );
}
