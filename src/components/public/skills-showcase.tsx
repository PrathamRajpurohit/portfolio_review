"use client";

import * as React from "react";
import { Layers } from "lucide-react";

export function SkillsShowcase({
  skillsByCategory,
}: {
  skillsByCategory: Record<string, string[]>;
}) {
  const categories = Object.keys(skillsByCategory);
  const [selected, setSelected] = React.useState<string>("All");

  const visibleEntries =
    selected === "All"
      ? Object.entries(skillsByCategory)
      : Object.entries(skillsByCategory).filter(([cat]) => cat === selected);

  return (
    <div className="space-y-6">
      {categories.length > 1 && (
        <div
          role="tablist"
          aria-label="Filter skills by category"
          className="flex flex-wrap gap-2"
        >
          {["All", ...categories].map((cat) => {
            const active = selected === cat;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelected(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--accent)]/50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {visibleEntries.map(([category, items]) => (
          <div
            key={category}
            className="portfolio-card-glow rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-5 backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  {category}
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[var(--muted-foreground)]">
                {items.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {items.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--muted)]/70 px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
