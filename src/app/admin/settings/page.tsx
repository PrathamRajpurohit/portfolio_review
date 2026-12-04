"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
  AlertCircle,
} from "lucide-react";
import {
  ACCENT_COLORS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  type SectionKey,
  type SectionVisibility,
  type SocialLink,
} from "@/lib/portfolio-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SECTION_NAMES: Record<SectionKey, string> = {
  hero: "Hero",
  about: "About",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  certifications: "Certifications",
  contact: "Contact",
};

export default function AdminSettingsPage() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [accentColor, setAccentColor] = React.useState("indigo");
  const [profilePhotoUrl, setProfilePhotoUrl] = React.useState("");
  const [sectionOrder, setSectionOrder] = React.useState<SectionKey[]>(
    DEFAULT_SECTION_ORDER
  );
  const [sectionVisibility, setSectionVisibility] =
    React.useState<SectionVisibility>(DEFAULT_SECTION_VISIBILITY);
  const [socialLinks, setSocialLinks] = React.useState<SocialLink[]>([]);
  const [msg, setMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/settings");
        if (!res.ok) return;
        const json = await res.json();
        const s = json.settings;
        if (s) {
          setAccentColor(s.accentColor || "indigo");
          setProfilePhotoUrl(s.profilePhotoUrl || "");
          if (Array.isArray(s.sectionOrder)) {
            setSectionOrder(s.sectionOrder);
          }
          if (s.sectionVisibility && typeof s.sectionVisibility === "object") {
            setSectionVisibility({
              ...DEFAULT_SECTION_VISIBILITY,
              ...s.sectionVisibility,
            });
          }
          if (Array.isArray(s.socialLinks)) {
            setSocialLinks(s.socialLinks);
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function moveSection(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= sectionOrder.length) return;
    const copy = [...sectionOrder];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setSectionOrder(copy);
  }

  async function handleSave() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accentColor,
          profilePhotoUrl: profilePhotoUrl.trim() || null,
          sectionOrder,
          sectionVisibility,
          socialLinks,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ type: "error", text: json.error || "Failed to save settings" });
        return;
      }
      setMsg({
        type: "success",
        text: "Settings saved and public site revalidated.",
      });
    } catch {
      setMsg({ type: "error", text: "Network error saving settings." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-[var(--muted-foreground)]">
        Loading settings...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Settings & Sections
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Manual-only settings that persist across resume uploads and never get overwritten.
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance & Photo */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance & Profile Photo</CardTitle>
            <CardDescription>
              Choose the portfolio accent color and optional portrait URL.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label>Accent Color</Label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(ACCENT_COLORS).map(([key, info]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccentColor(key)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      accentColor === key
                        ? "border-[var(--foreground)] bg-[var(--muted)]"
                        : "border-[var(--border)] hover:bg-[var(--muted)]/50"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: info.hex }}
                    />
                    <span>{info.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="photo-url">Profile Photo URL (optional)</Label>
              <Input
                id="photo-url"
                placeholder="https://example.com/avatar.jpg"
                value={profilePhotoUrl}
                onChange={(e) => setProfilePhotoUrl(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Social Links */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Social Links</CardTitle>
                <CardDescription>
                  Preserved independently from resume parsing.
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setSocialLinks([...socialLinks, { label: "", url: "" }])
                }
              >
                <Plus className="h-4 w-4" />
                Add Link
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {socialLinks.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                No manual social links configured.
              </p>
            ) : (
              socialLinks.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    placeholder="Label (e.g. GitHub)"
                    value={link.label}
                    onChange={(e) => {
                      const next = [...socialLinks];
                      next[idx] = { ...link, label: e.target.value };
                      setSocialLinks(next);
                    }}
                  />
                  <Input
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => {
                      const next = [...socialLinks];
                      next[idx] = { ...link, url: e.target.value };
                      setSocialLinks(next);
                    }}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove social link"
                    onClick={() =>
                      setSocialLinks(socialLinks.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section Ordering & Visibility */}
      <Card>
        <CardHeader>
          <CardTitle>Section Order & Visibility</CardTitle>
          <CardDescription>
            Toggle sections on/off or reorder how they appear on the public page. Empty sections are still hidden automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border)]">
          {sectionOrder.map((key, idx) => (
            <div
              key={key}
              className="flex items-center justify-between py-3 gap-4"
            >
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(sectionVisibility[key])}
                  onChange={(e) =>
                    setSectionVisibility({
                      ...sectionVisibility,
                      [key]: e.target.checked,
                    })
                  }
                />
                <span className="text-sm font-medium">{SECTION_NAMES[key]}</span>
              </label>

              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${SECTION_NAMES[key]} up`}
                  disabled={idx === 0}
                  onClick={() => moveSection(idx, -1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Move ${SECTION_NAMES[key]} down`}
                  disabled={idx === sectionOrder.length - 1}
                  onClick={() => moveSection(idx, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
