"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function CreateDraftButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function handleCreate() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: "Manual edit draft" }),
      });
      if (res.ok) {
        const json = await res.json();
        router.push(`/admin/review?versionId=${json.version.id}`);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" onClick={handleCreate} disabled={loading}>
      {loading ? "Creating..." : "Create Draft from Live Version"}
    </Button>
  );
}
