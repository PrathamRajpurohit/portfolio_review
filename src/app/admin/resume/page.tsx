import * as React from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import { ResumeUploadClient } from "@/components/admin/resume-upload-client";

async function ResumeUploadContent() {
  await connection();
  const session = await auth();
  return <ResumeUploadClient adminName={session?.user?.name ?? null} />;
}

export default function AdminResumePage() {
  return (
    <React.Suspense
      fallback={
        <p className="text-sm text-[var(--muted-foreground)]">Loading...</p>
      }
    >
      <ResumeUploadContent />
    </React.Suspense>
  );
}
