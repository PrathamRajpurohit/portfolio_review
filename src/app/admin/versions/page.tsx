"use client";

import * as React from "react";
import Link from "next/link";
import { RotateCcw, Eye, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface VersionItem {
  id: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  publishedAt: string | null;
  note: string | null;
  resumeFile: { id: string; originalName: string } | null;
}

export default function AdminVersionsPage() {
  const [versions, setVersions] = React.useState<VersionItem[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [rollingBackId, setRollingBackId] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadVersions = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/versions");
      if (res.ok) {
        const data = await res.json();
        setVersions(data.versions ?? []);
        setActiveId(data.activePublishedVersionId ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/versions")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setVersions(data.versions ?? []);
          setActiveId(data.activePublishedVersionId ?? null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleRollback(id: string, versionNumber: number) {
    setRollingBackId(id);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/versions/${id}/rollback`, {
        method: "POST",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setMsg({
          type: "error",
          text: json.error || "Failed to roll back.",
        });
        return;
      }
      setMsg({
        type: "success",
        text: `Rolled back live site to v${versionNumber}.`,
      });
      await loadVersions();
    } finally {
      setRollingBackId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Version History</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Every published snapshot is immutable. Roll back to any previous version in one click.
        </p>
      </div>

      {msg && (
        <div
          role={msg.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            msg.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {msg.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Versions</CardTitle>
          <CardDescription>
            Ordered from newest to oldest.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[var(--muted-foreground)]">Loading versions...</p>
          ) : versions.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">No versions found.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {versions.map((v) => {
                const isLive = v.id === activeId;
                return (
                  <div
                    key={v.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">v{v.versionNumber}</span>
                        <Badge
                          variant={
                            isLive
                              ? "success"
                              : v.status === "DRAFT"
                              ? "warning"
                              : "secondary"
                          }
                        >
                          {isLive ? "LIVE" : v.status}
                        </Badge>
                        {v.note && (
                          <span className="text-sm text-[var(--muted-foreground)]">
                            — {v.note}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        Created {new Date(v.createdAt).toLocaleString()}
                        {v.resumeFile
                          ? ` · Resume: ${v.resumeFile.originalName}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={`/admin/review?versionId=${v.id}`}>
                        <Button size="sm" variant="outline">
                          <Eye className="h-3.5 w-3.5" />
                          {v.status === "DRAFT" ? "Edit & Publish" : "Inspect"}
                        </Button>
                      </Link>
                      {!isLive && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={rollingBackId === v.id}
                          onClick={() => handleRollback(v.id, v.versionNumber)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {rollingBackId === v.id
                            ? "Rolling back..."
                            : "Rollback"}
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
