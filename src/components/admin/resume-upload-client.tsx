"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type ParseStatus = "UPLOADED" | "PARSING" | "READY" | "FAILED";

interface UploadStatusState {
  id: string;
  originalName: string;
  parseStatus: ParseStatus;
  parseError: string | null;
  versionId: string | null;
  versionNumber: number | null;
  preview?: {
    name: string;
    headline: string | null;
    experienceCount: number;
    projectsCount: number;
    skillsCount: number;
    educationCount: number;
  } | null;
}

interface RecentResume {
  id: string;
  originalName: string;
  sizeBytes: number;
  parseStatus: ParseStatus;
  parseError: string | null;
  uploadedAt: string;
  versions: Array<{ id: string; versionNumber: number; status: string }>;
}

const MAX_BYTES = 5 * 1024 * 1024;

export function ResumeUploadClient({
  adminName,
}: {
  adminName?: string | null;
}) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [clientError, setClientError] = React.useState("");
  const [activeJob, setActiveJob] = React.useState<UploadStatusState | null>(
    null
  );
  const [recentFiles, setRecentFiles] = React.useState<RecentResume[]>([]);

  const loadRecent = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/resume");
      if (res.ok) {
        const data = await res.json();
        setRecentFiles(data.files ?? []);
      }
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/resume")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setRecentFiles(data.files ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Poll active job while UPLOADED or PARSING
  React.useEffect(() => {
    if (
      !activeJob ||
      (activeJob.parseStatus !== "UPLOADED" &&
        activeJob.parseStatus !== "PARSING")
    ) {
      return;
    }

    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/admin/resume/${activeJob.id}/status`);
        if (!res.ok) return;
        const data: UploadStatusState = await res.json();
        setActiveJob(data);
        if (data.parseStatus === "READY" || data.parseStatus === "FAILED") {
          loadRecent();
        }
      } catch {
        // ignore transient poll error
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activeJob, loadRecent]);

  async function handleFile(file: File) {
    setClientError("");

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx")) {
      setClientError("Please select a PDF (.pdf) or Word (.docx) file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setClientError("File size exceeds the 5 MB limit.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/resume/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setClientError(data.error || "Upload failed.");
        setUploading(false);
        return;
      }

      setActiveJob({
        id: data.id,
        originalName: data.originalName,
        parseStatus: data.parseStatus,
        parseError: null,
        versionId: null,
        versionNumber: null,
      });
      loadRecent();
    } catch {
      setClientError("Network error while uploading resume.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRetry(id: string) {
    setClientError("");
    const res = await fetch(`/api/admin/resume/${id}/retry`, {
      method: "POST",
    });
    if (res.ok) {
      const existing = recentFiles.find((f) => f.id === id);
      setActiveJob({
        id,
        originalName:
          existing?.originalName ?? activeJob?.originalName ?? "Resume",
        parseStatus: "UPLOADED",
        parseError: null,
        versionId: null,
        versionNumber: null,
      });
    }
  }

  function statusBadge(status: ParseStatus) {
    switch (status) {
      case "READY":
        return <Badge variant="success">Ready for Review</Badge>;
      case "FAILED":
        return <Badge variant="destructive">Failed</Badge>;
      case "PARSING":
        return <Badge variant="warning">Parsing</Badge>;
      default:
        return <Badge variant="secondary">Uploaded</Badge>;
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        {adminName && (
          <Badge variant="default" className="text-xs">
            Signed in as Admin: {adminName}
          </Badge>
        )}
        <h1 className="text-2xl font-bold tracking-tight">Upload Resume</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Upload your PDF or DOCX resume (max 5 MB). We extract your details into a draft so you can review and publish your portfolio.
        </p>

        <div className="grid grid-cols-3 gap-2 text-center text-xs max-w-xl pt-1">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-2 font-medium text-emerald-700 dark:text-emerald-300">
            1. Admin Signed In ✓
          </div>
          <div className="rounded-lg border border-[var(--accent)] bg-[var(--accent)]/10 px-2 py-2 font-medium text-[var(--accent)]">
            2. Upload Resume
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-2 text-[var(--muted-foreground)]">
            3. Review &amp; Publish
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
              dragging
                ? "border-[var(--accent)] bg-[var(--accent)]/5"
                : "border-[var(--border)] hover:border-[var(--accent)]/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)]/10 text-[var(--accent)]">
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <FileUp className="h-6 w-6" />
              )}
            </div>
            <div>
              <p className="font-medium">
                {uploading
                  ? "Uploading resume..."
                  : "Drop your resume here, or click to browse"}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                PDF or DOCX up to 5 MB (text-based PDFs only)
              </p>
            </div>
          </div>

          {clientError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{clientError}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {activeJob && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">
                  {activeJob.originalName}
                </CardTitle>
                <CardDescription>Resume parsing job status</CardDescription>
              </div>
              {statusBadge(activeJob.parseStatus)}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {(activeJob.parseStatus === "UPLOADED" ||
              activeJob.parseStatus === "PARSING") && (
              <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                <span>
                  {activeJob.parseStatus === "UPLOADED"
                    ? "Uploaded. Starting text extraction..."
                    : "Extracting text and structuring portfolio JSON..."}
                </span>
              </div>
            )}

            {activeJob.parseStatus === "READY" && activeJob.versionId && (
              <div className="space-y-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span>
                      Draft v{activeJob.versionNumber} is ready for review!
                    </span>
                  </div>
                  <Link href={`/admin/review?versionId=${activeJob.versionId}`}>
                    <Button size="sm">
                      Review &amp; Publish Portfolio
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
                {activeJob.preview && (
                  <p className="text-xs text-emerald-800/90 dark:text-emerald-200/90">
                    Extracted for <strong>{activeJob.preview.name}</strong>:{" "}
                    {activeJob.preview.experienceCount} experience,{" "}
                    {activeJob.preview.projectsCount} projects,{" "}
                    {activeJob.preview.skillsCount} skills,{" "}
                    {activeJob.preview.educationCount} education.
                  </p>
                )}
              </div>
            )}

            {activeJob.parseStatus === "FAILED" && (
              <div className="space-y-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                <div className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <span>
                    {activeJob.parseError || "Failed to parse resume."}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRetry(activeJob.id)}
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Parse
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Uploads</CardTitle>
          <CardDescription>
            Previously uploaded resume files and their draft versions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentFiles.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              No resumes uploaded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {recentFiles.map((file) => {
                const draft = file.versions[0];
                return (
                  <div
                    key={file.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {file.originalName}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)]">
                          {(file.sizeBytes / 1024).toFixed(1)} KB ·{" "}
                          {new Date(file.uploadedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {statusBadge(file.parseStatus)}
                      {draft && (
                        <Link href={`/admin/review?versionId=${draft.id}`}>
                          <Button size="sm" variant="outline">
                            Review v{draft.versionNumber}
                          </Button>
                        </Link>
                      )}
                      {file.parseStatus === "FAILED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRetry(file.id)}
                        >
                          Retry
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
