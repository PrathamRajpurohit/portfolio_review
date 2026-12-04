import type { Metadata } from "next";
import Link from "next/link";
import { FileUp, ArrowRight, Sparkles } from "lucide-react";
import { getPublicPortfolio } from "@/lib/public-portfolio";
import { PortfolioPage } from "@/components/public/portfolio-page";
import { AdminSignupForm } from "@/components/admin/admin-signup-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata(): Promise<Metadata> {
  const portfolio = await getPublicPortfolio();
  if (!portfolio.versionId) {
    return {
      title: "Create Your Resume-Driven Portfolio",
      description:
        "Sign up as admin, upload your resume, and launch your portfolio.",
    };
  }
  const { data } = portfolio;
  const title = data.profile.headline
    ? `${data.profile.name} — ${data.profile.headline}`
    : data.profile.name;
  const description =
    data.profile.summary ||
    `${data.profile.name}'s portfolio, experience, projects, and resume.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function HomePage() {
  const portfolio = await getPublicPortfolio();

  // First-time visit before admin sign-up: show Admin Sign-Up directly
  if (!portfolio.versionId && !portfolio.hasAdmin) {
    return <AdminSignupForm />;
  }

  // Admin signed up, waiting for first resume upload & publish
  if (!portfolio.versionId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--background)] px-4">
        <Card className="w-full max-w-lg">
          <CardHeader className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <CardTitle className="text-xl">
              Welcome{portfolio.adminName ? `, ${portfolio.adminName}` : ""}!
            </CardTitle>
            <CardDescription>
              Your admin account is ready. Upload your resume to parse your profile, experience, projects, skills, and education into your live portfolio.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link href="/admin/resume">
              <Button>
                <FileUp className="h-4 w-4" />
                Upload Resume
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/admin">
              <Button variant="outline">Open Admin Panel</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { profile } = portfolio.data;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.headline || undefined,
    description: profile.summary || undefined,
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    sameAs: portfolio.settings.socialLinks.map((l) => l.url),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PortfolioPage portfolio={portfolio} />
    </>
  );
}
