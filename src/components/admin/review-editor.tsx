"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  Rocket,
  Save,
  Trash2,
  AlertCircle,
} from "lucide-react";
import type { PortfolioData } from "@/lib/portfolio-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface VersionMeta {
  id: string;
  versionNumber: number;
  status: string;
  note: string | null;
  resumeFile?: { id: string; originalName: string } | null;
}

function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

function isDifferent(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
}

export function ReviewEditor({
  version,
  initialDraft,
  liveData,
  liveMeta,
}: {
  version: VersionMeta;
  initialDraft: PortfolioData;
  liveData: PortfolioData | null;
  liveMeta: VersionMeta | null;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<PortfolioData>(initialDraft);
  const [note, setNote] = React.useState(version.note || "");
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isDraft = version.status === "DRAFT";

  async function saveDraft(): Promise<boolean> {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/versions/${version.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, note }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "error", text: json.error || "Failed to save draft" });
        return false;
      }
      setData(json.version.data);
      setStatusMsg({ type: "success", text: "Draft saved." });
      return true;
    } catch {
      setStatusMsg({ type: "error", text: "Network error saving draft." });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    setStatusMsg(null);
    try {
      if (isDraft) {
        const saved = await saveDraft();
        if (!saved) {
          setPublishing(false);
          return;
        }
      }
      const res = await fetch(`/api/admin/versions/${version.id}/publish`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "error", text: json.error || "Failed to publish" });
        setPublishing(false);
        return;
      }
      setStatusMsg({
        type: "success",
        text: `Published v${version.versionNumber}! The public site is now updated.`,
      });
      router.refresh();
    } catch {
      setStatusMsg({ type: "error", text: "Network error publishing." });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top sticky action bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">
              Review Version v{version.versionNumber}
            </h1>
            <Badge
              variant={
                version.status === "PUBLISHED"
                  ? "success"
                  : version.status === "DRAFT"
                  ? "warning"
                  : "secondary"
              }
            >
              {version.status}
            </Badge>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {version.resumeFile
              ? `Source resume: ${version.resumeFile.originalName}`
              : "Manual draft"}
            {liveMeta ? ` · Comparing against Live v${liveMeta.versionNumber}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDraft && (
            <Button
              variant="outline"
              onClick={saveDraft}
              disabled={saving || publishing}
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Draft"}
            </Button>
          )}
          <Button onClick={handlePublish} disabled={saving || publishing}>
            <Rocket className="h-4 w-4" />
            {publishing ? "Publishing..." : "Publish to Live Site"}
          </Button>
        </div>
      </div>

      {statusMsg && (
        <div
          role={statusMsg.type === "error" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            statusMsg.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          {statusMsg.type === "success" && (
            <Link
              href="/"
              className="inline-flex h-8 items-center rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
            >
              View Live Portfolio →
            </Link>
          )}
        </div>
      )}

      {/* Version Note */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            <Label htmlFor="version-note">Version Note</Label>
            <Input
              id="version-note"
              disabled={!isDraft}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Updated Q4 resume with CloudScale experience"
            />
          </div>
        </CardContent>
      </Card>

      {/* Profile Section with Live Diff */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Basic identity, summary, and contact visibility.
              </CardDescription>
            </div>
            {liveData && isDifferent(data.profile, liveData.profile) && (
              <Badge variant="warning">Changed vs Live</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full Name</Label>
              <Input
                id="profile-name"
                disabled={!isDraft}
                value={data.profile.name}
                onChange={(e) =>
                  setData({
                    ...data,
                    profile: { ...data.profile, name: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-headline">Headline</Label>
              <Input
                id="profile-headline"
                disabled={!isDraft}
                value={data.profile.headline ?? ""}
                onChange={(e) =>
                  setData({
                    ...data,
                    profile: { ...data.profile, headline: e.target.value },
                  })
                }
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-location">Location</Label>
                <Input
                  id="profile-location"
                  disabled={!isDraft}
                  value={data.profile.location ?? ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      profile: { ...data.profile, location: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Email</Label>
                <Input
                  id="profile-email"
                  disabled={!isDraft}
                  value={data.profile.email ?? ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      profile: { ...data.profile, email: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone</Label>
                <Input
                  id="profile-phone"
                  disabled={!isDraft}
                  value={data.profile.phone ?? ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      profile: { ...data.profile, phone: e.target.value },
                    })
                  }
                />
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isDraft}
                    checked={Boolean(data.profile.showEmail)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          showEmail: e.target.checked,
                        },
                      })
                    }
                  />
                  Show email publicly
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isDraft}
                    checked={Boolean(data.profile.showPhone)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          showPhone: e.target.checked,
                        },
                      })
                    }
                  />
                  Show phone publicly
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-summary">Summary</Label>
              <Textarea
                id="profile-summary"
                disabled={!isDraft}
                rows={4}
                value={data.profile.summary ?? ""}
                onChange={(e) =>
                  setData({
                    ...data,
                    profile: { ...data.profile, summary: e.target.value },
                  })
                }
              />
            </div>
          </div>

          {/* Live Comparison Column */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-4 space-y-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Currently Live {liveMeta ? `(v${liveMeta.versionNumber})` : ""}
            </p>
            {liveData ? (
              <div className="space-y-2">
                <div>
                  <span className="text-xs text-[var(--muted-foreground)]">Name: </span>
                  <span className="font-medium">{liveData.profile.name}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--muted-foreground)]">Headline: </span>
                  <span>{liveData.profile.headline || "—"}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--muted-foreground)]">Location: </span>
                  <span>{liveData.profile.location || "—"}</span>
                </div>
                <div>
                  <span className="text-xs text-[var(--muted-foreground)]">Summary: </span>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1 leading-relaxed">
                    {liveData.profile.summary || "—"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--muted-foreground)]">
                No live version published yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Experience Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CardTitle>Experience ({data.experience.length})</CardTitle>
              {liveData && isDifferent(data.experience, liveData.experience) && (
                <Badge variant="warning">Changed vs Live</Badge>
              )}
            </div>
            {isDraft && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setData({
                    ...data,
                    experience: [
                      ...data.experience,
                      {
                        company: "",
                        title: "",
                        location: "",
                        startDate: "",
                        endDate: "",
                        current: false,
                        bullets: [],
                      },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" />
                Add Role
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {data.experience.map((exp, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                    Role #{idx + 1}
                  </span>
                  {isDraft && (
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Move role up"
                        disabled={idx === 0}
                        onClick={() =>
                          setData({
                            ...data,
                            experience: moveItem(data.experience, idx, idx - 1),
                          })
                        }
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Move role down"
                        disabled={idx === data.experience.length - 1}
                        onClick={() =>
                          setData({
                            ...data,
                            experience: moveItem(data.experience, idx, idx + 1),
                          })
                        }
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Remove role"
                        onClick={() =>
                          setData({
                            ...data,
                            experience: data.experience.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    disabled={!isDraft}
                    placeholder="Title"
                    value={exp.title}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, title: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft}
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft}
                    placeholder="Start (YYYY-MM)"
                    value={exp.startDate ?? ""}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, startDate: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft || exp.current}
                    placeholder="End (YYYY-MM)"
                    value={exp.current ? "present" : exp.endDate ?? ""}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = { ...exp, endDate: e.target.value };
                      setData({ ...data, experience: next });
                    }}
                  />
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!isDraft}
                    checked={Boolean(exp.current)}
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[idx] = {
                        ...exp,
                        current: e.target.checked,
                        endDate: e.target.checked ? "present" : exp.endDate,
                      };
                      setData({ ...data, experience: next });
                    }}
                  />
                  Current role
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Bullets</Label>
                    {isDraft && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const next = [...data.experience];
                          next[idx] = {
                            ...exp,
                            bullets: [...(exp.bullets ?? []), ""],
                          };
                          setData({ ...data, experience: next });
                        }}
                      >
                        <Plus className="h-3 w-3" />
                        Bullet
                      </Button>
                    )}
                  </div>
                  {(exp.bullets ?? []).map((b, bIdx) => (
                    <div key={bIdx} className="flex items-center gap-2">
                      <Input
                        disabled={!isDraft}
                        value={b}
                        onChange={(e) => {
                          const next = [...data.experience];
                          const bullets = [...(exp.bullets ?? [])];
                          bullets[bIdx] = e.target.value;
                          next[idx] = { ...exp, bullets };
                          setData({ ...data, experience: next });
                        }}
                      />
                      {isDraft && (
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Remove bullet"
                          onClick={() => {
                            const next = [...data.experience];
                            const bullets = (exp.bullets ?? []).filter(
                              (_, i) => i !== bIdx
                            );
                            next[idx] = { ...exp, bullets };
                            setData({ ...data, experience: next });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 p-4 space-y-3 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Live Experience ({liveData?.experience.length ?? 0})
            </p>
            {(liveData?.experience ?? []).map((exp, i) => (
              <div
                key={i}
                className="border-b border-[var(--border)] pb-2 last:border-none"
              >
                <p className="font-medium text-sm">
                  {exp.title} · {exp.company}
                </p>
                <p className="text-[var(--muted-foreground)]">
                  {exp.startDate} — {exp.current ? "present" : exp.endDate}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Projects Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CardTitle>Projects ({data.projects.length})</CardTitle>
              {liveData && isDifferent(data.projects, liveData.projects) && (
                <Badge variant="warning">Changed vs Live</Badge>
              )}
            </div>
            {isDraft && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setData({
                    ...data,
                    projects: [
                      ...data.projects,
                      { name: "", description: "", techStack: [], url: "" },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" />
                Add Project
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.projects.map((proj, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[var(--border)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                  Project #{idx + 1}
                </span>
                {isDraft && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove project"
                    onClick={() =>
                      setData({
                        ...data,
                        projects: data.projects.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  disabled={!isDraft}
                  placeholder="Project Name"
                  value={proj.name}
                  onChange={(e) => {
                    const next = [...data.projects];
                    next[idx] = { ...proj, name: e.target.value };
                    setData({ ...data, projects: next });
                  }}
                />
                <Input
                  disabled={!isDraft}
                  placeholder="Project URL"
                  value={proj.url ?? ""}
                  onChange={(e) => {
                    const next = [...data.projects];
                    next[idx] = { ...proj, url: e.target.value };
                    setData({ ...data, projects: next });
                  }}
                />
              </div>
              <Textarea
                disabled={!isDraft}
                rows={2}
                placeholder="Description"
                value={proj.description ?? ""}
                onChange={(e) => {
                  const next = [...data.projects];
                  next[idx] = { ...proj, description: e.target.value };
                  setData({ ...data, projects: next });
                }}
              />
              <Input
                disabled={!isDraft}
                placeholder="Tech stack (comma-separated)"
                value={(proj.techStack ?? []).join(", ")}
                onChange={(e) => {
                  const next = [...data.projects];
                  next[idx] = {
                    ...proj,
                    techStack: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  setData({ ...data, projects: next });
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Skills, Education, Certifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle>Skills ({data.skills.length})</CardTitle>
                {liveData && isDifferent(data.skills, liveData.skills) && (
                  <Badge variant="warning">Changed</Badge>
                )}
              </div>
              {isDraft && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setData({
                      ...data,
                      skills: [...data.skills, { name: "", category: "General" }],
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-96 overflow-y-auto">
            {data.skills.map((skill, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  disabled={!isDraft}
                  placeholder="Skill"
                  value={skill.name}
                  onChange={(e) => {
                    const next = [...data.skills];
                    next[idx] = { ...skill, name: e.target.value };
                    setData({ ...data, skills: next });
                  }}
                />
                <Input
                  disabled={!isDraft}
                  placeholder="Category"
                  value={skill.category ?? ""}
                  onChange={(e) => {
                    const next = [...data.skills];
                    next[idx] = { ...skill, category: e.target.value };
                    setData({ ...data, skills: next });
                  }}
                />
                {isDraft && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove skill"
                    onClick={() =>
                      setData({
                        ...data,
                        skills: data.skills.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle>Education ({data.education.length})</CardTitle>
                {liveData && isDifferent(data.education, liveData.education) && (
                  <Badge variant="warning">Changed</Badge>
                )}
              </div>
              {isDraft && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setData({
                      ...data,
                      education: [
                        ...data.education,
                        {
                          institution: "",
                          degree: "",
                          field: "",
                          startDate: "",
                          endDate: "",
                          grade: "",
                        },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.education.map((edu, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[var(--border)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Input
                    disabled={!isDraft}
                    placeholder="Institution"
                    value={edu.institution}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...edu, institution: e.target.value };
                      setData({ ...data, education: next });
                    }}
                  />
                  {isDraft && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Remove education"
                      onClick={() =>
                        setData({
                          ...data,
                          education: data.education.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    disabled={!isDraft}
                    placeholder="Degree"
                    value={edu.degree ?? ""}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...edu, degree: e.target.value };
                      setData({ ...data, education: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft}
                    placeholder="Field of study"
                    value={edu.field ?? ""}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...edu, field: e.target.value };
                      setData({ ...data, education: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft}
                    placeholder="Start (YYYY-MM)"
                    value={edu.startDate ?? ""}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...edu, startDate: e.target.value };
                      setData({ ...data, education: next });
                    }}
                  />
                  <Input
                    disabled={!isDraft}
                    placeholder="End (YYYY-MM)"
                    value={edu.endDate ?? ""}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...edu, endDate: e.target.value };
                      setData({ ...data, education: next });
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Certifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>
                Certifications ({data.certifications.length})
              </CardTitle>
              {liveData &&
                isDifferent(data.certifications, liveData.certifications) && (
                  <Badge variant="warning">Changed</Badge>
                )}
            </div>
            {isDraft && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setData({
                    ...data,
                    certifications: [
                      ...data.certifications,
                      { name: "", issuer: "", date: "", url: "" },
                    ],
                  })
                }
              >
                <Plus className="h-4 w-4" />
                Add Certification
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.certifications.map((cert, idx) => (
            <div
              key={idx}
              className="grid gap-2 sm:grid-cols-4 items-center rounded-lg border border-[var(--border)] p-3"
            >
              <Input
                disabled={!isDraft}
                placeholder="Certification Name"
                value={cert.name}
                onChange={(e) => {
                  const next = [...data.certifications];
                  next[idx] = { ...cert, name: e.target.value };
                  setData({ ...data, certifications: next });
                }}
              />
              <Input
                disabled={!isDraft}
                placeholder="Issuer"
                value={cert.issuer ?? ""}
                onChange={(e) => {
                  const next = [...data.certifications];
                  next[idx] = { ...cert, issuer: e.target.value };
                  setData({ ...data, certifications: next });
                }}
              />
              <Input
                disabled={!isDraft}
                placeholder="Date (YYYY-MM)"
                value={cert.date ?? ""}
                onChange={(e) => {
                  const next = [...data.certifications];
                  next[idx] = { ...cert, date: e.target.value };
                  setData({ ...data, certifications: next });
                }}
              />
              <div className="flex items-center gap-2">
                <Input
                  disabled={!isDraft}
                  placeholder="URL"
                  value={cert.url ?? ""}
                  onChange={(e) => {
                    const next = [...data.certifications];
                    next[idx] = { ...cert, url: e.target.value };
                    setData({ ...data, certifications: next });
                  }}
                />
                {isDraft && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove certification"
                    onClick={() =>
                      setData({
                        ...data,
                        certifications: data.certifications.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
