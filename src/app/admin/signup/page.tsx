import * as React from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { AdminSignupForm } from "@/components/admin/admin-signup-form";

async function SignupGuard() {
  await connection();
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    redirect("/admin/login");
  }
  return <AdminSignupForm />;
}

export default function AdminSignupPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[var(--muted-foreground)]">
          Loading...
        </div>
      }
    >
      <SignupGuard />
    </React.Suspense>
  );
}
