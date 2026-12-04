import { execSync } from "node:child_process";

try {
  process.loadEnvFile?.();
} catch {
  // .env is optional (e.g. on Vercel where env vars are injected)
}

const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL;

if (!dbUrl) {
  console.log(
    "Skipping prisma db push during build (no DATABASE_URL / POSTGRES_PRISMA_URL set)."
  );
  process.exit(0);
}

try {
  console.log("Pushing Prisma schema to PostgreSQL...");
  execSync("npx prisma db push --skip-generate", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
    },
  });
} catch (err) {
  console.warn(
    "prisma db push during build did not complete (will auto-initialize at runtime if reachable):",
    err instanceof Error ? err.message : String(err)
  );
}
