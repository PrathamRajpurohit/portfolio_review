# Resume-Driven Portfolio Website

> Upload your resume, and your portfolio rewrites itself.

A full-stack portfolio website built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma + PostgreSQL**, and **Auth.js**. Uploading a PDF or DOCX resume in the protected `/admin` panel extracts text, structures it with an LLM + Zod validation, lets you review a side-by-side diff against the live site, and updates the public portfolio on publish with zero redeploys.

## Features

- **Public Portfolio (`/`)**:
  - Single-page layout: Hero, About, Experience, Projects, Skills, Education, Certifications, Contact.
  - Database-driven content with automatic hiding of empty sections.
  - Dark/light mode toggle (`next-themes`) + selectable accent colors.
  - Dynamic SEO metadata, Open Graph image (`/opengraph-image`), `sitemap.xml`, `robots.txt`, and JSON-LD `Person` schema.
  - **Download Resume** button (`/api/public/resume`) serving the latest published resume file.
  - Contact form (`/api/contact`) with honeypot spam protection and IP rate limiting.
- **Protected Admin Panel (`/admin`)**:
  - Secured by Auth.js + Next.js `proxy.ts` route protection (all `/admin` and `/api/admin` routes require authentication).
  - **Resume Upload (`/admin/resume`)**: Drag-and-drop PDF/DOCX (max 5 MB) with MIME + magic-byte validation, `pdf-parse`/`mammoth` extraction, scanned PDF detection (< 200 chars), and LLM structured JSON extraction (Gemini by default, configurable via `LLM_PROVIDER`) with Zod validation and automatic single retry.
  - **Review & Publish (`/admin/review`)**: Side-by-side diff against the live version, inline editing for every field, add/remove/reorder list items, privacy toggles (`showEmail`, `showPhone`), and instant publish (`revalidateTag` + `revalidatePath`).
  - **Version History (`/admin/versions`)**: Immutable snapshots with one-click rollback.
  - **Settings (`/admin/settings`)**: Section visibility toggles, section ordering, accent color, profile photo URL, and manual social links (never overwritten by resume parsing).
  - **Inbox (`/admin/inbox`)**: View, mark read/unread, and delete contact form submissions.

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Update `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `LLM_API_KEY` in `.env`.

3. **Push the Prisma schema and seed the database**

   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

   - Public site: [http://localhost:3000](http://localhost:3000)
   - Admin panel: [http://localhost:3000/admin](http://localhost:3000/admin)

## Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests (`src/lib/resume-parser/__tests__/pipeline.test.ts`)
- `npm run db:push` — Push Prisma schema to PostgreSQL
- `npm run db:seed` — Seed admin user, sample portfolio version, and sample resume PDF

## Deploying to Vercel

1. Provision a PostgreSQL database (e.g., **Neon**, **Supabase**, or **Vercel Postgres**).
2. In Vercel **Project Settings → Environment Variables**, configure:
   - `DATABASE_URL` — your PostgreSQL connection string
   - `AUTH_SECRET` — random secret (`openssl rand -base64 32`)
   - `NEXT_PUBLIC_SITE_URL` — your Vercel URL (e.g. `https://your-app.vercel.app`)
   - `LLM_PROVIDER` (`gemini`), `LLM_MODEL` (`gemini-2.5-flash`), `LLM_API_KEY` (optional; falls back to built-in parser if unset)
3. Push the schema once to your cloud database:
   ```bash
   DATABASE_URL="your-postgres-url" npx prisma db push
   ```
4. Deploy on Vercel — uploaded resumes are stored directly in PostgreSQL (`ResumeFile.fileData`) so uploads and downloads work on Vercel's serverless runtime with no extra blob storage setup.
