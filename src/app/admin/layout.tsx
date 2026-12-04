import * as React from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import { AdminShell } from "@/components/admin/admin-shell";

async function AdminShellWithSession({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const session = await auth();
  return (
    <AdminShell
      userName={session?.user?.name ?? null}
      userEmail={session?.user?.email ?? null}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[var(--muted-foreground)]">
          Loading admin...
        </div>
      }
    >
      <AdminShellWithSession>{children}</AdminShellWithSession>
    </React.Suspense>
  );
}
