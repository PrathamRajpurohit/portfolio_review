import * as React from "react";
import Link from "next/link";
import { connection } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileUp, GitCompareArrows, History, Inbox, Settings } from "lucide-react";

async function AdminDashboardContent() {
  await connection();
  const [session, settings, latestDraft, unreadMessages, totalVersions] =
    await Promise.all([
      auth(),
      prisma.siteSettings.findUnique({
        where: { id: "default" },
        include: {
          activePublishedVersion: {
            include: { resumeFile: true },
          },
        },
      }),
      prisma.portfolioVersion.findFirst({
        where: { status: "DRAFT" },
        orderBy: { createdAt: "desc" },
      }),
      prisma.contactMessage.count({ where: { read: false } }),
      prisma.portfolioVersion.count(),
    ]);

  const activeVersion = settings?.activePublishedVersion;
  const adminName = session?.user?.name;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {adminName ? `Welcome, ${adminName}` : "Dashboard"}
        </h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Upload a resume, review parsed changes, and manage your live portfolio.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Live Version</CardDescription>
            <CardTitle className="text-2xl">
              {activeVersion ? `v${activeVersion.versionNumber}` : "None"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-[var(--muted-foreground)]">
            {activeVersion?.resumeFile
              ? `Resume: ${activeVersion.resumeFile.originalName}`
              : "Upload & publish a resume to go live"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending Draft</CardDescription>
            <CardTitle className="text-2xl">
              {latestDraft ? `v${latestDraft.versionNumber}` : "None"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {latestDraft ? (
              <Link
                href={`/admin/review?versionId=${latestDraft.id}`}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Open in Review & Publish →
              </Link>
            ) : (
              <span className="text-xs text-[var(--muted-foreground)]">
                Upload a resume to create a draft
              </span>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Versions</CardDescription>
            <CardTitle className="text-2xl">{totalVersions}</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/versions"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              View version history →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unread Messages</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {unreadMessages}
              {unreadMessages > 0 && <Badge variant="warning">New</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/inbox"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Open inbox →
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/admin/resume" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
            <CardHeader>
              <FileUp className="h-6 w-6 text-[var(--accent)] mb-2" />
              <CardTitle>Upload Resume</CardTitle>
              <CardDescription>
                Upload a PDF or DOCX resume (max 5 MB) to extract structured portfolio data.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/review" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
            <CardHeader>
              <GitCompareArrows className="h-6 w-6 text-[var(--accent)] mb-2" />
              <CardTitle>Review & Publish</CardTitle>
              <CardDescription>
                Compare parsed drafts side-by-side with live content, edit fields, and publish.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/versions" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
            <CardHeader>
              <History className="h-6 w-6 text-[var(--accent)] mb-2" />
              <CardTitle>Version History</CardTitle>
              <CardDescription>
                Inspect immutable snapshots and roll back to any previous version in one click.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/settings" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
            <CardHeader>
              <Settings className="h-6 w-6 text-[var(--accent)] mb-2" />
              <CardTitle>Settings & Sections</CardTitle>
              <CardDescription>
                Configure manual-only fields, section order, visibility, and accent color.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/inbox" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent)]">
            <CardHeader>
              <Inbox className="h-6 w-6 text-[var(--accent)] mb-2" />
              <CardTitle>Contact Inbox</CardTitle>
              <CardDescription>
                Read and manage messages submitted through the public contact form.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <React.Suspense
      fallback={
        <p className="text-sm text-[var(--muted-foreground)]">
          Loading dashboard...
        </p>
      }
    >
      <AdminDashboardContent />
    </React.Suspense>
  );
}
