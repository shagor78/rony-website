import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/database.ts';
import {
  calculateReadingTime,
  isValidSafeUrl,
  slugify,
  validateContactForm,
} from './src/utils/portfolioLogic.ts';
import { SlidingWindowRateLimiter } from './src/utils/rateLimiter.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const contactLimiter = new SlidingWindowRateLimiter(8, 15 * 60 * 1000);
const authLimiter = new SlidingWindowRateLimiter(12, 15 * 60 * 1000);
const githubLimiter = new SlidingWindowRateLimiter(30, 5 * 60 * 1000);
const uploadLimiter = new SlidingWindowRateLimiter(20, 15 * 60 * 1000);

const githubCache = new Map<string, { expiresAt: number; repos: unknown[] }>();

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function parseJsonArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

interface SessionPayload {
  id: string;
  email: string;
  name: string;
  exp: number;
}

function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(authHeader: string | undefined): SessionPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function detectImageExtension(buf: Buffer, declaredMime: string): string | null {
  if (buf.length < 12) return null;
  if (declaredMime === 'image/png' && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return '.png';
  }
  if (declaredMime === 'image/jpeg' && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return '.jpg';
  }
  if (
    declaredMime === 'image/webp' &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  return null;
}

async function fetchPortfolioData(includeDrafts: boolean) {
  const profileRow = await db.queryOne<Record<string, unknown>>(
    'SELECT * FROM profile WHERE id = $1',
    ['main'],
  );

  const expRows = await db.queryAll<Record<string, unknown>>(
    includeDrafts
      ? 'SELECT * FROM experiences ORDER BY sort_order ASC, created_at ASC'
      : 'SELECT * FROM experiences WHERE published = 1 ORDER BY sort_order ASC, created_at ASC',
  );

  const eduRows = await db.queryAll<Record<string, unknown>>(
    includeDrafts
      ? 'SELECT * FROM education ORDER BY sort_order ASC, created_at ASC'
      : 'SELECT * FROM education WHERE published = 1 ORDER BY sort_order ASC, created_at ASC',
  );

  const skillCats = await db.queryAll<Record<string, unknown>>(
    'SELECT * FROM skill_categories ORDER BY sort_order ASC',
  );

  const skillRows = await db.queryAll<Record<string, unknown>>(
    includeDrafts
      ? `SELECT s.*, c.name AS category_name FROM skills s
         JOIN skill_categories c ON s.category_id = c.id
         ORDER BY s.sort_order ASC`
      : `SELECT s.*, c.name AS category_name FROM skills s
         JOIN skill_categories c ON s.category_id = c.id
         WHERE s.is_public = 1
         ORDER BY s.sort_order ASC`,
  );

  const projCats = await db.queryAll<Record<string, unknown>>(
    'SELECT * FROM project_categories ORDER BY sort_order ASC',
  );

  const projRows = await db.queryAll<Record<string, unknown>>(
    includeDrafts
      ? `SELECT p.*, c.name AS category_name FROM projects p
         JOIN project_categories c ON p.category_id = c.id
         ORDER BY p.sort_order ASC, p.created_at DESC`
      : `SELECT p.*, c.name AS category_name FROM projects p
         JOIN project_categories c ON p.category_id = c.id
         WHERE p.published = 1
         ORDER BY p.sort_order ASC, p.created_at DESC`,
  );

  const blogCats = await db.queryAll<Record<string, unknown>>(
    'SELECT * FROM blog_categories ORDER BY sort_order ASC',
  );

  const postRows = await db.queryAll<Record<string, unknown>>(
    includeDrafts
      ? `SELECT b.*, c.name AS category_name FROM blog_posts b
         JOIN blog_categories c ON b.category_id = c.id
         ORDER BY b.created_at DESC`
      : `SELECT b.*, c.name AS category_name FROM blog_posts b
         JOIN blog_categories c ON b.category_id = c.id
         WHERE b.status = 'published'
         ORDER BY b.created_at DESC`,
  );

  const postTagRows = await db.queryAll<{ post_id: string; name: string }>(
    `SELECT pt.post_id, t.name FROM blog_post_tags pt
     JOIN blog_tags t ON pt.tag_id = t.id`,
  );

  const tagsByPost = new Map<string, string[]>();
  for (const row of postTagRows) {
    const list = tagsByPost.get(row.post_id) ?? [];
    list.push(row.name);
    tagsByPost.set(row.post_id, list);
  }

  return {
    profile: {
      id: 'main',
      fullName: String(profileRow?.full_name ?? 'MD. RONI'),
      designation: String(profileRow?.designation ?? 'Sales Representative (SR)'),
      company: String(profileRow?.company ?? 'Bashundhara Khata Company'),
      heroSummary: String(profileRow?.hero_summary ?? ''),
      aboutBio: String(profileRow?.about_bio ?? ''),
      location: String(profileRow?.location ?? ''),
      publicEmail: String(profileRow?.public_email ?? ''),
      publicPhone: String(profileRow?.public_phone ?? ''),
      showPublicContact: Boolean(profileRow?.show_public_contact),
      avatarUrl: String(profileRow?.avatar_url ?? ''),
      githubUsername: String(profileRow?.github_username ?? ''),
      linkedinUrl: String(profileRow?.linkedin_url ?? ''),
      facebookUrl: String(profileRow?.facebook_url ?? ''),
      websiteUrl: String(profileRow?.website_url ?? ''),
      typingRoles: parseJsonArray(profileRow?.typing_roles_json),
      languages: parseJsonArray(profileRow?.languages_json),
      strengths: parseJsonArray(profileRow?.strengths_json),
      updatedAt: String(profileRow?.updated_at ?? ''),
    },
    experiences: expRows.map((r) => ({
      id: String(r.id),
      organization: String(r.organization),
      designation: String(r.designation),
      location: String(r.location ?? ''),
      startDate: String(r.start_date ?? ''),
      endDate: String(r.end_date ?? ''),
      isCurrent: Boolean(r.is_current),
      summary: String(r.summary ?? ''),
      responsibilities: parseJsonArray(r.responsibilities_json),
      achievements: parseJsonArray(r.achievements_json),
      isEditablePlaceholder: Boolean(r.is_editable_placeholder),
      sortOrder: Number(r.sort_order ?? 1),
      published: Boolean(r.published),
    })),
    education: eduRows.map((r) => ({
      id: String(r.id),
      institution: String(r.institution),
      degree: String(r.degree),
      departmentOrGroup: String(r.department_or_group ?? ''),
      board: String(r.board ?? ''),
      result: String(r.result ?? ''),
      yearOrStatus: String(r.year_or_status),
      details: String(r.details ?? ''),
      sortOrder: Number(r.sort_order ?? 1),
      published: Boolean(r.published),
    })),
    skillCategories: skillCats.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      slug: String(c.slug),
      sortOrder: Number(c.sort_order ?? 1),
    })),
    skills: skillRows.map((s) => ({
      id: String(s.id),
      name: String(s.name),
      categoryId: String(s.category_id),
      categoryName: String(s.category_name),
      proficiency: Number(s.proficiency ?? 0),
      isEditableEstimate: Boolean(s.is_editable_estimate),
      isPublic: Boolean(s.is_public),
      sortOrder: Number(s.sort_order ?? 1),
    })),
    projectCategories: projCats.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      slug: String(c.slug),
      sortOrder: Number(c.sort_order ?? 1),
    })),
    projects: projRows.map((p) => ({
      id: String(p.id),
      title: String(p.title),
      slug: String(p.slug),
      summary: String(p.summary),
      description: String(p.description),
      categoryId: String(p.category_id),
      categoryName: String(p.category_name),
      technologies: parseJsonArray(p.technologies_json),
      thumbnailUrl: String(p.thumbnail_url ?? ''),
      githubUrl: String(p.github_url ?? ''),
      demoUrl: String(p.demo_url ?? ''),
      isDemoContent: Boolean(p.is_demo_content),
      published: Boolean(p.published),
      viewCount: Number(p.view_count ?? 0),
      sortOrder: Number(p.sort_order ?? 1),
    })),
    blogCategories: blogCats.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      slug: String(c.slug),
      sortOrder: Number(c.sort_order ?? 1),
    })),
    blogPosts: postRows.map((b) => ({
      id: String(b.id),
      title: String(b.title),
      slug: String(b.slug),
      excerpt: String(b.excerpt),
      contentMarkdown: String(b.content_markdown),
      coverImageUrl: String(b.cover_image_url ?? ''),
      categoryId: String(b.category_id),
      categoryName: String(b.category_name),
      tags: tagsByPost.get(String(b.id)) ?? [],
      readingTimeMinutes: Number(b.reading_time_minutes ?? 1),
      status: (b.status === 'published' ? 'published' : 'draft') as 'draft' | 'published',
      viewCount: Number(b.view_count ?? 0),
      createdAt: String(b.created_at),
      updatedAt: String(b.updated_at),
    })),
  };
}

async function syncPostTags(postId: string, tags: string[]): Promise<void> {
  await db.execute('DELETE FROM blog_post_tags WHERE post_id = $1', [postId]);
  const cleanTags = Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean))).slice(0, 10);
  for (const tagName of cleanTags) {
    const tagSlug = slugify(tagName);
    let existing = await db.queryOne<{ id: string }>('SELECT id FROM blog_tags WHERE slug = $1', [tagSlug]);
    if (!existing) {
      const tagId = makeId('btag');
      await db.execute('INSERT INTO blog_tags (id, name, slug) VALUES ($1,$2,$3)', [
        tagId,
        tagName,
        tagSlug,
      ]);
      existing = { id: tagId };
    }
    await db.execute('INSERT INTO blog_post_tags (post_id, tag_id) VALUES ($1,$2)', [
      postId,
      existing.id,
    ]);
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '3mb' }));

  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    const session = verifySessionToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized: Valid admin session required.' });
      return;
    }
    (req as express.Request & { admin?: SessionPayload }).admin = session;
    next();
  };

  app.get('/api/health', async (_req, res) => {
    try {
      await db.ensureInitialized();
      res.json({ status: 'ok', database: db.isPostgres ? 'postgresql' : 'sqlite' });
    } catch {
      res.status(500).json({ status: 'error' });
    }
  });

  // Public Portfolio
  app.get('/api/portfolio', async (_req, res) => {
    try {
      const data = await fetchPortfolioData(false);
      res.json(data);
    } catch (error) {
      console.error('Error loading portfolio:', error);
      res.status(500).json({ error: 'Failed to load portfolio data.' });
    }
  });

  // Analytics Tracking
  app.post('/api/analytics/page-view', async (req, res) => {
    try {
      const body = req.body as { path?: string; targetType?: string; targetId?: string };
      const viewPath = String(body?.path ?? '/').slice(0, 200);
      const targetType = body?.targetType === 'blog' ? 'blog' : 'page';
      const targetId = String(body?.targetId ?? '').slice(0, 128);
      const now = new Date().toISOString();

      await db.execute(
        'INSERT INTO page_views (id, path, target_type, target_id, viewed_at) VALUES ($1,$2,$3,$4,$5)',
        [makeId('pv'), viewPath, targetType, targetId, now],
      );

      if (targetType === 'blog' && targetId) {
        await db.execute('UPDATE blog_posts SET view_count = view_count + 1 WHERE id = $1', [
          targetId,
        ]);
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to record view.' });
    }
  });

  app.post('/api/analytics/project-view', async (req, res) => {
    try {
      const body = req.body as { projectId?: string; projectTitle?: string };
      const projectId = String(body?.projectId ?? '').trim();
      const projectTitle = String(body?.projectTitle ?? '').slice(0, 180);
      if (!projectId) {
        res.status(400).json({ error: 'Missing projectId' });
        return;
      }

      const existing = await db.queryOne<{ id: string }>('SELECT id FROM projects WHERE id = $1', [
        projectId,
      ]);
      if (!existing) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      const now = new Date().toISOString();
      await db.execute(
        'INSERT INTO project_views (id, project_id, project_title, viewed_at) VALUES ($1,$2,$3,$4)',
        [makeId('prv'), projectId, projectTitle, now],
      );
      await db.execute('UPDATE projects SET view_count = view_count + 1 WHERE id = $1', [
        projectId,
      ]);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to record project view.' });
    }
  });

  // Contact Form Submission
  app.post('/api/contact', async (req, res) => {
    const ip = getClientIp(req);
    const rate = contactLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many contact attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const validation = validateContactForm({
      fullName: String(body?.fullName ?? ''),
      email: String(body?.email ?? ''),
      subject: String(body?.subject ?? ''),
      message: String(body?.message ?? ''),
      honeypot: String(body?.honeypot ?? ''),
    });

    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed', errors: validation.errors });
      return;
    }

    try {
      const id = makeId('msg');
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO contact_messages (id, full_name, email, subject, message, is_read, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          id,
          String(body.fullName).trim(),
          String(body.email).trim(),
          String(body.subject).trim(),
          String(body.message).trim(),
          0,
          now,
        ],
      );
      res.status(201).json({ ok: true, id });
    } catch {
      res.status(500).json({ error: 'Failed to save contact message.' });
    }
  });

  // GitHub Repo Proxy
  app.get('/api/github/:username', async (req, res) => {
    const ip = getClientIp(req);
    const rate = githubLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'GitHub proxy rate limit reached. Try again shortly.' });
      return;
    }

    const username = String(req.params.username || '').trim();
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(username)) {
      res.status(400).json({ error: 'Invalid GitHub username format.' });
      return;
    }

    const cached = githubCache.get(username.toLowerCase());
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ repos: cached.repos });
      return;
    }

    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'md-roni-portfolio-app',
      };
      if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }

      const ghRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=6&type=owner`,
        { headers },
      );

      if (!ghRes.ok) {
        res.status(ghRes.status === 404 ? 404 : 502).json({
          error: ghRes.status === 404 ? 'GitHub profile not found.' : 'GitHub service unavailable.',
        });
        return;
      }

      const raw = (await ghRes.json()) as Array<Record<string, unknown>>;
      const repos = raw
        .filter((r) => !r.fork)
        .slice(0, 6)
        .map((r) => ({
          id: Number(r.id ?? 0),
          name: String(r.name ?? ''),
          description: r.description ? String(r.description) : null,
          html_url: String(r.html_url ?? ''),
          homepage: r.homepage ? String(r.homepage) : null,
          language: r.language ? String(r.language) : null,
          stargazers_count: Number(r.stargazers_count ?? 0),
          forks_count: Number(r.forks_count ?? 0),
          updated_at: String(r.updated_at ?? ''),
        }));

      githubCache.set(username.toLowerCase(), {
        expiresAt: Date.now() + 5 * 60 * 1000,
        repos,
      });

      res.json({ repos });
    } catch {
      res.status(502).json({ error: 'GitHub service unavailable.' });
    }
  });

  // Admin Auth Status, First-Run Setup, and Login
  app.get('/api/auth/status', async (req, res) => {
    try {
      const admins = await db.queryAll<{ id: string }>('SELECT id FROM admins LIMIT 1');
      const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim());
      const session = verifySessionToken(req.headers.authorization);
      res.json({
        hasAdmin: admins.length > 0,
        envConfigured,
        authenticated: Boolean(session),
        admin: session ? { email: session.email, name: session.name } : null,
      });
    } catch {
      res.status(500).json({ error: 'Auth status unavailable.' });
    }
  });

  app.post('/api/auth/setup', async (req, res) => {
    const ip = getClientIp(req);
    const rate = authLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.` });
      return;
    }

    const envConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim());
    if (envConfigured) {
      res.status(403).json({ error: 'Admin credentials are managed via environment variables.' });
      return;
    }

    const existing = await db.queryAll<{ id: string }>('SELECT id FROM admins LIMIT 1');
    if (existing.length > 0) {
      res.status(409).json({ error: 'Admin account already exists. Please sign in.' });
      return;
    }

    const body = req.body as { email?: string; name?: string; password?: string };
    const email = String(body?.email ?? '').trim().toLowerCase();
    const name = String(body?.name ?? 'MD. RONI').trim();
    const password = String(body?.password ?? '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    const id = makeId('adm');
    const now = new Date().toISOString();
    await db.execute(
      'INSERT INTO admins (id, email, name, password_hash, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, email, name || 'Admin', hash, now, now],
    );

    const token = signSessionToken({ id, email, name: name || 'Admin' });
    res.status(201).json({ token, admin: { email, name: name || 'Admin' } });
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = getClientIp(req);
    const rate = authLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: `Too many sign-in attempts. Wait ${rate.retryAfterSeconds}s.` });
      return;
    }

    const body = req.body as { email?: string; password?: string };
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');

    const envPass = process.env.ADMIN_PASSWORD?.trim();
    const envEmail = (process.env.ADMIN_EMAIL || 'ronitalukdar286@gmail.com').trim().toLowerCase();

    if (envPass) {
      if (email === envEmail && password === envPass) {
        const token = signSessionToken({ id: 'env-admin', email, name: 'MD. RONI' });
        res.json({ token, admin: { email, name: 'MD. RONI' } });
        return;
      }
    }

    const admin = await db.queryOne<{
      id: string;
      email: string;
      name: string;
      password_hash: string;
    }>('SELECT id, email, name, password_hash FROM admins WHERE email = $1', [email]);

    if (!admin) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const matches = await bcrypt.compare(password, admin.password_hash);
    if (!matches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({ id: admin.id, email: admin.email, name: admin.name });
    res.json({ token, admin: { email: admin.email, name: admin.name } });
  });

  // Protected Admin Dashboard & CRUD Routes
  app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
    try {
      const portfolio = await fetchPortfolioData(true);
      const msgRows = await db.queryAll<Record<string, unknown>>(
        'SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200',
      );
      const pvRows = await db.queryAll<Record<string, unknown>>(
        'SELECT * FROM page_views ORDER BY viewed_at DESC LIMIT 500',
      );
      const prvRows = await db.queryAll<Record<string, unknown>>(
        'SELECT * FROM project_views ORDER BY viewed_at DESC LIMIT 500',
      );

      res.json({
        ...portfolio,
        messages: msgRows.map((m) => ({
          id: String(m.id),
          fullName: String(m.full_name),
          email: String(m.email),
          subject: String(m.subject),
          message: String(m.message),
          isRead: Boolean(m.is_read),
          createdAt: String(m.created_at),
        })),
        pageViews: pvRows.map((p) => ({
          id: String(p.id),
          path: String(p.path),
          targetType: (p.target_type === 'blog' ? 'blog' : 'page') as 'page' | 'blog',
          targetId: p.target_id ? String(p.target_id) : undefined,
          viewedAt: String(p.viewed_at),
        })),
        projectViews: prvRows.map((p) => ({
          id: String(p.id),
          projectId: String(p.project_id),
          projectTitle: String(p.project_title),
          viewedAt: String(p.viewed_at),
        })),
      });
    } catch (error) {
      console.error('Admin dashboard load error:', error);
      res.status(500).json({ error: 'Failed to load admin dashboard.' });
    }
  });

  app.put('/api/admin/profile', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      await db.execute(
        `UPDATE profile SET
          full_name = $1, designation = $2, company = $3, hero_summary = $4,
          about_bio = $5, location = $6, public_email = $7, public_phone = $8,
          show_public_contact = $9, avatar_url = $10, github_username = $11,
          linkedin_url = $12, facebook_url = $13, website_url = $14,
          typing_roles_json = $15, languages_json = $16, strengths_json = $17,
          updated_at = $18
         WHERE id = 'main'`,
        [
          String(b.fullName ?? '').trim(),
          String(b.designation ?? '').trim(),
          String(b.company ?? '').trim(),
          String(b.heroSummary ?? '').trim(),
          String(b.aboutBio ?? '').trim(),
          String(b.location ?? '').trim(),
          String(b.publicEmail ?? '').trim(),
          String(b.publicPhone ?? '').trim(),
          b.showPublicContact ? 1 : 0,
          isValidSafeUrl(String(b.avatarUrl ?? '')) ? String(b.avatarUrl ?? '').trim() : '',
          String(b.githubUsername ?? '').trim(),
          isValidSafeUrl(String(b.linkedinUrl ?? '')) ? String(b.linkedinUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.facebookUrl ?? '')) ? String(b.facebookUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.websiteUrl ?? '')) ? String(b.websiteUrl ?? '').trim() : '',
          JSON.stringify(Array.isArray(b.typingRoles) ? b.typingRoles.slice(0, 10) : []),
          JSON.stringify(Array.isArray(b.languages) ? b.languages.slice(0, 10) : []),
          JSON.stringify(Array.isArray(b.strengths) ? b.strengths.slice(0, 20) : []),
          now,
        ],
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  // Experiences CRUD
  app.post('/api/admin/experiences', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const id = makeId('exp');
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO experiences (
          id, organization, designation, location, start_date, end_date, is_current,
          summary, responsibilities_json, achievements_json, is_editable_placeholder,
          sort_order, published, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          id,
          String(b.organization ?? '').trim(),
          String(b.designation ?? '').trim(),
          String(b.location ?? '').trim(),
          String(b.startDate ?? '').trim(),
          String(b.endDate ?? '').trim(),
          b.isCurrent ? 1 : 0,
          String(b.summary ?? '').trim(),
          JSON.stringify(Array.isArray(b.responsibilities) ? b.responsibilities : []),
          JSON.stringify(Array.isArray(b.achievements) ? b.achievements : []),
          b.isEditablePlaceholder ? 1 : 0,
          Number(b.sortOrder ?? 1),
          b.published ? 1 : 0,
          now,
          now,
        ],
      );
      res.status(201).json({ id });
    } catch {
      res.status(500).json({ error: 'Failed to add experience.' });
    }
  });

  app.put('/api/admin/experiences/:id', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      await db.execute(
        `UPDATE experiences SET
          organization=$1, designation=$2, location=$3, start_date=$4, end_date=$5,
          is_current=$6, summary=$7, responsibilities_json=$8, achievements_json=$9,
          is_editable_placeholder=$10, sort_order=$11, published=$12, updated_at=$13
         WHERE id=$14`,
        [
          String(b.organization ?? '').trim(),
          String(b.designation ?? '').trim(),
          String(b.location ?? '').trim(),
          String(b.startDate ?? '').trim(),
          String(b.endDate ?? '').trim(),
          b.isCurrent ? 1 : 0,
          String(b.summary ?? '').trim(),
          JSON.stringify(Array.isArray(b.responsibilities) ? b.responsibilities : []),
          JSON.stringify(Array.isArray(b.achievements) ? b.achievements : []),
          b.isEditablePlaceholder ? 1 : 0,
          Number(b.sortOrder ?? 1),
          b.published ? 1 : 0,
          now,
          req.params.id,
        ],
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update experience.' });
    }
  });

  app.delete('/api/admin/experiences/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM experiences WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Education CRUD
  app.post('/api/admin/education', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const id = makeId('edu');
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO education (
          id, institution, degree, department_or_group, board, result, year_or_status,
          details, sort_order, published, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          id,
          String(b.institution ?? '').trim(),
          String(b.degree ?? '').trim(),
          String(b.departmentOrGroup ?? '').trim(),
          String(b.board ?? '').trim(),
          String(b.result ?? '').trim(),
          String(b.yearOrStatus ?? '').trim(),
          String(b.details ?? '').trim(),
          Number(b.sortOrder ?? 1),
          b.published ? 1 : 0,
          now,
          now,
        ],
      );
      res.status(201).json({ id });
    } catch {
      res.status(500).json({ error: 'Failed to add education entry.' });
    }
  });

  app.put('/api/admin/education/:id', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      await db.execute(
        `UPDATE education SET
          institution=$1, degree=$2, department_or_group=$3, board=$4, result=$5,
          year_or_status=$6, details=$7, sort_order=$8, published=$9, updated_at=$10
         WHERE id=$11`,
        [
          String(b.institution ?? '').trim(),
          String(b.degree ?? '').trim(),
          String(b.departmentOrGroup ?? '').trim(),
          String(b.board ?? '').trim(),
          String(b.result ?? '').trim(),
          String(b.yearOrStatus ?? '').trim(),
          String(b.details ?? '').trim(),
          Number(b.sortOrder ?? 1),
          b.published ? 1 : 0,
          now,
          req.params.id,
        ],
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update education entry.' });
    }
  });

  app.delete('/api/admin/education/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM education WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Skills CRUD
  app.post('/api/admin/skills', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const id = makeId('sk');
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO skills (
          id, name, category_id, proficiency, is_editable_estimate, is_public,
          sort_order, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          id,
          String(b.name ?? '').trim(),
          String(b.categoryId ?? 'scat-office'),
          Math.max(0, Math.min(100, Math.round(Number(b.proficiency ?? 75)))),
          b.isEditableEstimate ? 1 : 0,
          b.isPublic ? 1 : 0,
          Number(b.sortOrder ?? 1),
          now,
          now,
        ],
      );
      res.status(201).json({ id });
    } catch {
      res.status(500).json({ error: 'Failed to add skill.' });
    }
  });

  app.put('/api/admin/skills/:id', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      await db.execute(
        `UPDATE skills SET
          name=$1, category_id=$2, proficiency=$3, is_editable_estimate=$4,
          is_public=$5, sort_order=$6, updated_at=$7
         WHERE id=$8`,
        [
          String(b.name ?? '').trim(),
          String(b.categoryId ?? 'scat-office'),
          Math.max(0, Math.min(100, Math.round(Number(b.proficiency ?? 75)))),
          b.isEditableEstimate ? 1 : 0,
          b.isPublic ? 1 : 0,
          Number(b.sortOrder ?? 1),
          now,
          req.params.id,
        ],
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update skill.' });
    }
  });

  app.delete('/api/admin/skills/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM skills WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Projects CRUD
  app.post('/api/admin/projects', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const id = makeId('proj');
      const now = new Date().toISOString();
      const title = String(b.title ?? '').trim();
      await db.execute(
        `INSERT INTO projects (
          id, title, slug, summary, description, category_id, technologies_json,
          thumbnail_url, github_url, demo_url, is_demo_content, published, view_count,
          sort_order, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          id,
          title,
          slugify(title),
          String(b.summary ?? '').trim(),
          String(b.description ?? '').trim(),
          String(b.categoryId ?? 'pcat-web'),
          JSON.stringify(Array.isArray(b.technologies) ? b.technologies : []),
          isValidSafeUrl(String(b.thumbnailUrl ?? '')) ? String(b.thumbnailUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.githubUrl ?? '')) ? String(b.githubUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.demoUrl ?? '')) ? String(b.demoUrl ?? '').trim() : '',
          b.isDemoContent ? 1 : 0,
          b.published ? 1 : 0,
          0,
          Number(b.sortOrder ?? 1),
          now,
          now,
        ],
      );
      res.status(201).json({ id });
    } catch {
      res.status(500).json({ error: 'Failed to create project.' });
    }
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      const title = String(b.title ?? '').trim();
      await db.execute(
        `UPDATE projects SET
          title=$1, slug=$2, summary=$3, description=$4, category_id=$5,
          technologies_json=$6, thumbnail_url=$7, github_url=$8, demo_url=$9,
          is_demo_content=$10, published=$11, sort_order=$12, updated_at=$13
         WHERE id=$14`,
        [
          title,
          slugify(title),
          String(b.summary ?? '').trim(),
          String(b.description ?? '').trim(),
          String(b.categoryId ?? 'pcat-web'),
          JSON.stringify(Array.isArray(b.technologies) ? b.technologies : []),
          isValidSafeUrl(String(b.thumbnailUrl ?? '')) ? String(b.thumbnailUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.githubUrl ?? '')) ? String(b.githubUrl ?? '').trim() : '',
          isValidSafeUrl(String(b.demoUrl ?? '')) ? String(b.demoUrl ?? '').trim() : '',
          b.isDemoContent ? 1 : 0,
          b.published ? 1 : 0,
          Number(b.sortOrder ?? 1),
          now,
          req.params.id,
        ],
      );
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update project.' });
    }
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Blog CRUD
  app.post('/api/admin/blog', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const id = makeId('post');
      const now = new Date().toISOString();
      const title = String(b.title ?? '').trim();
      const content = String(b.contentMarkdown ?? '');
      const status = b.status === 'published' ? 'published' : 'draft';

      await db.execute(
        `INSERT INTO blog_posts (
          id, title, slug, excerpt, content_markdown, cover_image_url, category_id,
          reading_time_minutes, status, view_count, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          id,
          title,
          slugify(title),
          String(b.excerpt ?? '').trim(),
          content,
          isValidSafeUrl(String(b.coverImageUrl ?? '')) ? String(b.coverImageUrl ?? '').trim() : '',
          String(b.categoryId ?? 'bcat-cse'),
          calculateReadingTime(content),
          status,
          0,
          now,
          now,
        ],
      );
      await syncPostTags(id, Array.isArray(b.tags) ? b.tags.map(String) : []);
      res.status(201).json({ id });
    } catch {
      res.status(500).json({ error: 'Failed to create blog post.' });
    }
  });

  app.put('/api/admin/blog/:id', requireAdmin, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      const title = String(b.title ?? '').trim();
      const content = String(b.contentMarkdown ?? '');
      const status = b.status === 'published' ? 'published' : 'draft';

      await db.execute(
        `UPDATE blog_posts SET
          title=$1, slug=$2, excerpt=$3, content_markdown=$4, cover_image_url=$5,
          category_id=$6, reading_time_minutes=$7, status=$8, updated_at=$9
         WHERE id=$10`,
        [
          title,
          slugify(title),
          String(b.excerpt ?? '').trim(),
          content,
          isValidSafeUrl(String(b.coverImageUrl ?? '')) ? String(b.coverImageUrl ?? '').trim() : '',
          String(b.categoryId ?? 'bcat-cse'),
          calculateReadingTime(content),
          status,
          now,
          req.params.id,
        ],
      );
      await syncPostTags(req.params.id, Array.isArray(b.tags) ? b.tags.map(String) : []);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to update blog post.' });
    }
  });

  app.delete('/api/admin/blog/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM blog_posts WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Messages CRUD
  app.patch('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const body = req.body as { isRead?: boolean };
    await db.execute('UPDATE contact_messages SET is_read = $1 WHERE id = $2', [
      body?.isRead ? 1 : 0,
      req.params.id,
    ]);
    res.json({ ok: true });
  });

  app.delete('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    await db.execute('DELETE FROM contact_messages WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  });

  // Validated Admin Image Upload
  app.post('/api/upload', requireAdmin, async (req, res) => {
    const ip = getClientIp(req);
    const rate = uploadLimiter.consume(ip);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Upload rate limit exceeded.' });
      return;
    }

    const body = req.body as { mimeType?: string; dataBase64?: string };
    const mimeType = String(body?.mimeType ?? '');
    const dataBase64 = String(body?.dataBase64 ?? '');

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) {
      res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are permitted.' });
      return;
    }

    const rawBase64 = dataBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be between 1 byte and 2 MB.' });
      return;
    }

    const ext = detectImageExtension(buffer, mimeType);
    if (!ext) {
      res.status(400).json({ error: 'Image file signature does not match declared MIME type.' });
      return;
    }

    const fileName = `${crypto.randomUUID()}${ext}`;
    const resolvedPath = path.resolve(uploadsDir, fileName);
    if (!resolvedPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(resolvedPath, buffer);
    res.json({ url: `/uploads/${fileName}` });
  });

  // SEO robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const urls = ['/', '/resume'];
    const today = new Date().toISOString().slice(0, 10);
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
  </url>`,
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(body);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MD. RONI Portfolio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
