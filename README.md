# MD. RONI — Personal Portfolio & Admin CMS

A full-stack, relational SQL database-driven personal portfolio and administrative content management system built for **MD. RONI**, Sales Representative (SR) at **Bashundhara Khata Company** and B.Sc. in Computer Science and Engineering student at **Uttara University**.

## Features

- **Public Portfolio (`/`)**:
  - Sticky single-row navigation bar with smooth scrolling, active section tracking, mobile drawer, and Light/Dark theme switcher with OS preference detection.
  - Split-screen Hero section with animated role cycling, editorial portrait, downloadable PDF CV, and printable resume link.
  - Expandable Experience and Education timelines preserving verified academic results and editable employment placeholders.
  - Interactive Skills dashboard across 6 categories (`Office Applications`, `Design Tools`, `IT Support`, `Web Development`, `Communication Skills`, `Personal Strengths`) with editable self-estimated proficiency indicators.
  - Database-driven Projects showcase with search, category filtering, detail modal, view counter, and live GitHub repository integration when a GitHub username is configured.
  - Technical Blog with search, category/tag filters, Markdown rendering, syntax-highlighted code blocks, reading-time calculation, view tracking, and related articles.
  - Validated Contact Form with honeypot spam protection, sliding-window rate limiting, and persistent storage.
- **Printable Resume (`/resume`)** & **PDF Download**: Clean print stylesheet and client-side `jsPDF` export generated from live database records.
- **Protected Admin Dashboard (`/admin`)**:
  - Email + password authentication with `bcryptjs` password hashing and HMAC-SHA256 Bearer session tokens.
  - One-time first-run admin account setup UI when no `ADMIN_PASSWORD` environment variable is set.
  - Analytics overview cards (total page views, projects, blog posts, messages, unread messages, most viewed project) and activity charts.
  - Full CRUD modules for Profile (including validated image upload), Experience, Education, Skills, Projects, Blog Posts (split Markdown editor + live preview), and Message Inbox.
- **SEO & Technical Assets**: Open Graph tags, JSON-LD `Person` schema, `/robots.txt`, `/sitemap.xml`, and custom 404 handling.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons, `marked`, `highlight.js`, `dompurify`, `jspdf`
- **Backend**: Node.js + Express (`server.ts`) REST API, `bcryptjs` password hashing, rate limiting, validated image uploads, GitHub API proxy, and SEO routes
- **Database**: Relational SQL adapter (`src/db/database.ts`) supporting **PostgreSQL** (`pg`, via `DATABASE_URL` for Supabase/Neon/RDS/Vercel) and automatic zero-config **SQLite** (`node:sqlite` at `./data/portfolio.db`) for local development

## Database Schema

Normalized relational schema created and seeded automatically on startup:
- `admins` — Administrator accounts with `bcryptjs` password hashes
- `profile` — Portfolio owner identity, bio, configurable public contact details, social links
- `experiences` — Employment timeline entries
- `education` — Chronological academic qualifications
- `skill_categories` & `skills` — Categorized skills with visibility and editable estimates
- `project_categories` & `projects` — Portfolio projects and view counters
- `blog_categories`, `blog_tags`, `blog_post_tags`, & `blog_posts` — Normalized blog taxonomy & Markdown articles
- `contact_messages` — Visitor inquiries submitted via `/api/contact`
- `page_views` & `project_views` — Anonymous visitor analytics events

## Environment Variables

Copy `.env.example` to `.env` for custom configuration:

```env
APP_URL="http://localhost:3000"
PORT=3000
DATABASE_URL=""
ADMIN_EMAIL=""
ADMIN_PASSWORD=""
GITHUB_TOKEN=""
```

- Omit `DATABASE_URL` locally to automatically store data in `./data/portfolio.db`.
- Set `DATABASE_URL` to a managed PostgreSQL database (Supabase, Neon, etc.) for production deployment.

## Local Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/utils/portfolioLogic.test.ts src/utils/rateLimiter.test.ts
```

## Admin Dashboard & GitHub Integration Setup

1. Open `/admin`. On first launch (when `ADMIN_PASSWORD` is unset), complete the **Create Admin Account** form to set your administrator email and password.
2. Portfolio records are automatically pre-seeded with MD. RONI's verified CV details and clearly labeled editable demo content.
3. To enable the **GitHub Repositories** showcase, open **Admin -> Profile**, enter a valid GitHub username in **GitHub Username**, and click **Save Profile**.

## Deployment

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Start the production Express server:
   ```bash
   NODE_ENV=production npm start
   ```
3. Configure `DATABASE_URL`, `APP_URL`, `SESSION_SECRET`, and optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD` and `GITHUB_TOKEN` in your hosting environment.
