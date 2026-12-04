import "dotenv/config";
import { PrismaClient, ParseStatus, VersionStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  type PortfolioData,
} from "../src/lib/portfolio-schema";

const prisma = new PrismaClient();

const SEED_PORTFOLIO_DATA: PortfolioData = {
  profile: {
    name: "Alex Rivera",
    headline: "Senior Full-Stack Engineer & Distributed Systems Architect",
    summary:
      "Software engineer with 7+ years of experience designing resilient cloud platforms, developer tooling, and high-throughput web applications. Passionate about clean architecture, observability, and shipping products that feel effortless.",
    email: "alex.rivera@example.com",
    phone: "+1 (415) 555-0192",
    location: "San Francisco, CA",
    showEmail: true,
    showPhone: false,
    links: [
      { label: "GitHub", url: "https://github.com/alexrivera" },
      { label: "LinkedIn", url: "https://linkedin.com/in/alexrivera" },
    ],
  },
  experience: [
    {
      company: "CloudScale Systems",
      title: "Staff Software Engineer",
      location: "San Francisco, CA",
      startDate: "2023-03",
      endDate: "present",
      current: true,
      bullets: [
        "Architected a multi-region event ingestion pipeline processing 1.2M events/sec with 99.99% uptime.",
        "Led a team of 6 engineers migrating core customer dashboards to Next.js App Router and TypeScript, cutting p95 latency by 42%.",
        "Designed automated schema validation and zero-downtime deployment workflows across 14 microservices.",
      ],
    },
    {
      company: "Vertex Data Labs",
      title: "Senior Software Engineer",
      location: "Seattle, WA",
      startDate: "2020-06",
      endDate: "2023-02",
      current: false,
      bullets: [
        "Built real-time collaborative SQL and notebook workspaces backed by PostgreSQL and WebSockets.",
        "Reduced cloud compute costs by 31% through query plan optimization and tiered Redis caching.",
        "Mentored 5 junior engineers and established team-wide RFC and code review standards.",
      ],
    },
    {
      company: "Northstar Digital",
      title: "Software Engineer",
      location: "Austin, TX",
      startDate: "2018-08",
      endDate: "2020-05",
      current: false,
      bullets: [
        "Developed customer-facing billing and analytics portals in React, Node.js, and PostgreSQL.",
        "Implemented CI/CD pipelines and end-to-end Playwright test suites, reducing production regressions by 60%.",
      ],
    },
  ],
  projects: [
    {
      name: "PulseTrace",
      description:
        "Open-source distributed tracing visualizer with flamegraphs, span diffing, and sub-second search over OpenTelemetry payloads.",
      techStack: ["TypeScript", "Next.js", "PostgreSQL", "OpenTelemetry"],
      url: "https://github.com/alexrivera/pulsetrace",
    },
    {
      name: "QueryForge",
      description:
        "Browser-based SQL schema explorer and migration planner with instant ERD generation and safety checks.",
      techStack: ["React", "Rust", "WebAssembly", "Tailwind CSS"],
      url: "https://github.com/alexrivera/queryforge",
    },
    {
      name: "EdgeGate",
      description:
        "Lightweight API gateway and rate-limiter designed for multi-tenant SaaS backends.",
      techStack: ["Go", "Redis", "Docker", "Prometheus"],
      url: "https://github.com/alexrivera/edgegate",
    },
  ],
  skills: [
    { name: "TypeScript", category: "Languages" },
    { name: "Go", category: "Languages" },
    { name: "Python", category: "Languages" },
    { name: "SQL", category: "Languages" },
    { name: "Next.js", category: "Frontend" },
    { name: "React", category: "Frontend" },
    { name: "Tailwind CSS", category: "Frontend" },
    { name: "Node.js", category: "Backend" },
    { name: "PostgreSQL", category: "Databases" },
    { name: "Redis", category: "Databases" },
    { name: "Prisma", category: "Backend" },
    { name: "Docker", category: "Infrastructure" },
    { name: "Kubernetes", category: "Infrastructure" },
    { name: "Terraform", category: "Infrastructure" },
  ],
  education: [
    {
      institution: "University of Texas at Austin",
      degree: "B.S.",
      field: "Computer Science",
      startDate: "2014-09",
      endDate: "2018-05",
      grade: "3.85 GPA",
    },
  ],
  certifications: [
    {
      name: "AWS Certified Solutions Architect – Professional",
      issuer: "Amazon Web Services",
      date: "2024-01",
      url: "https://aws.amazon.com/certification/",
    },
    {
      name: "Certified Kubernetes Administrator (CKA)",
      issuer: "Cloud Native Computing Foundation",
      date: "2022-11",
      url: "https://www.cncf.io/certification/cka/",
    },
  ],
  achievements: [
    { text: "Speaker at KubeCon North America 2024 on Zero-Downtime Schema Migrations" },
  ],
};

function createMinimalSeedPdf(): Buffer {
  const lines = [
    "Alex Rivera",
    "Senior Full-Stack Engineer & Distributed Systems Architect",
    "San Francisco, CA | alex.rivera@example.com",
    "Experience: Staff Software Engineer at CloudScale Systems (2023 - Present)",
    "Experience: Senior Software Engineer at Vertex Data Labs (2020 - 2023)",
    "Education: B.S. Computer Science, University of Texas at Austin (2014 - 2018)",
  ];
  const streamContent = [
    "BT",
    "/F1 12 Tf",
    "50 750 Td",
    ...lines.map((line, i) => (i === 0 ? `(${line}) Tj` : `0 -20 Td (${line}) Tj`)),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(streamContent, "utf8")} >> stream\n${streamContent}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@portfolio.dev";
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      name: "Portfolio Admin",
      passwordHash,
    },
  });

  const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const seedStorageKey = "seed-alex-rivera-resume.pdf";
  await fs.writeFile(path.join(uploadDir, seedStorageKey), createMinimalSeedPdf());

  const existingSettings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });

  if (!existingSettings) {
    const seedPdf = new Uint8Array(createMinimalSeedPdf());
    const resumeFile = await prisma.resumeFile.upsert({
      where: { storageKey: seedStorageKey },
      update: { fileData: seedPdf },
      create: {
        storageKey: seedStorageKey,
        originalName: "Alex_Rivera_Resume.pdf",
        mimeType: "application/pdf",
        sizeBytes: seedPdf.byteLength,
        fileData: seedPdf,
        rawText: "Seeded sample resume for Alex Rivera.",
        parseStatus: ParseStatus.READY,
      },
    });

    const version = await prisma.portfolioVersion.create({
      data: {
        resumeFileId: resumeFile.id,
        data: SEED_PORTFOLIO_DATA,
        status: VersionStatus.PUBLISHED,
        publishedAt: new Date(),
        note: "Initial seeded portfolio",
      },
    });

    await prisma.siteSettings.create({
      data: {
        id: "default",
        theme: "system",
        accentColor: "indigo",
        sectionOrder: DEFAULT_SECTION_ORDER,
        sectionVisibility: DEFAULT_SECTION_VISIBILITY,
        socialLinks: [
          { label: "GitHub", url: "https://github.com/alexrivera", platform: "github" },
          { label: "LinkedIn", url: "https://linkedin.com/in/alexrivera", platform: "linkedin" },
          { label: "X / Twitter", url: "https://x.com/alexrivera", platform: "twitter" },
        ],
        profilePhotoUrl: null,
        projectOverrides: {},
        activePublishedVersionId: version.id,
      },
    });

    await prisma.contactMessage.create({
      data: {
        name: "Jordan Taylor",
        email: "jordan@techrecruiting.io",
        message: "Hi Alex! Loved your work on PulseTrace. Would you be open to chatting about a Principal Engineer role?",
        read: false,
      },
    });
  }

  console.log("Database seeded successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
