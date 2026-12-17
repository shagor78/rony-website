import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import {
  INITIAL_BLOG_CATEGORIES,
  INITIAL_BLOG_POSTS,
  INITIAL_BLOG_TAGS,
  INITIAL_EDUCATION,
  INITIAL_EXPERIENCES,
  INITIAL_PROFILE,
  INITIAL_PROJECT_CATEGORIES,
  INITIAL_PROJECTS,
  INITIAL_SKILL_CATEGORIES,
  INITIAL_SKILLS,
} from '../data/initialPortfolio.ts';
import { slugify } from '../utils/portfolioLogic.ts';

export type SqlParam = string | number | boolean | null;

interface SqliteStatement {
  all: (...params: SqlParam[]) => unknown[];
  get: (...params: SqlParam[]) => unknown;
  run: (...params: SqlParam[]) => unknown;
}

interface SqliteDb {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

class DatabaseAdapter {
  private pgPool: Pool | null = null;
  private sqlite: SqliteDb | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private fallbackMode = false;

  get isPostgres(): boolean {
    return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
  }

  get isFallback(): boolean {
    return this.fallbackMode;
  }

  private async tryInitSqlite(): Promise<SqliteDb | null> {
    if (this.sqlite) return this.sqlite;
    try {
      const sqliteMod = await import('node:sqlite');
      const DatabaseSync = sqliteMod.DatabaseSync;
      const isVercel = Boolean(process.env.VERCEL);
      const dataDir = isVercel ? '/tmp/md-roni-data' : path.resolve(process.cwd(), 'data');
      fs.mkdirSync(dataDir, { recursive: true });
      const dbPath = path.join(dataDir, 'portfolio.db');
      const instance = new DatabaseSync(dbPath) as unknown as SqliteDb;
      instance.exec('PRAGMA foreign_keys = ON;');
      instance.exec('PRAGMA journal_mode = WAL;');
      this.sqlite = instance;
      return this.sqlite;
    } catch {
      return null;
    }
  }

  private getPgPool(): Pool {
    if (!this.pgPool) {
      this.pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
        max: 10,
      });
    }
    return this.pgPool;
  }

  private toSqliteSql(sql: string, params: SqlParam[]): { sql: string; params: SqlParam[] } {
    const outParams: SqlParam[] = [];
    const converted = sql.replace(/\$(\d+)/g, (_m, idxStr) => {
      const idx = Number(idxStr) - 1;
      const val = params[idx];
      outParams.push(typeof val === 'boolean' ? (val ? 1 : 0) : (val ?? null));
      return '?';
    });
    return { sql: converted, params: outParams };
  }

  async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      if (!this.isPostgres) {
        const sqlite = await this.tryInitSqlite();
        if (!sqlite) {
          this.fallbackMode = true;
          this.initialized = true;
          return;
        }
      }
      await this.createTables();
      await this.seedIfEmpty();
      this.initialized = true;
    })();

    return this.initPromise;
  }

  async queryAll<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    await this.ensureInitialized();
    if (this.fallbackMode) return [];
    if (this.isPostgres) {
      const res = await this.getPgPool().query(sql, params);
      return res.rows as T[];
    }
    const sqlite = await this.tryInitSqlite();
    if (!sqlite) return [];
    const { sql: sqliteSql, params: sqliteParams } = this.toSqliteSql(sql, params);
    const stmt = sqlite.prepare(sqliteSql);
    return stmt.all(...sqliteParams) as T[];
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T | null> {
    const rows = await this.queryAll<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<void> {
    await this.ensureInitialized();
    if (this.fallbackMode) return;
    if (this.isPostgres) {
      await this.getPgPool().query(sql, params);
      return;
    }
    const sqlite = await this.tryInitSqlite();
    if (!sqlite) return;
    const { sql: sqliteSql, params: sqliteParams } = this.toSqliteSql(sql, params);
    const stmt = sqlite.prepare(sqliteSql);
    stmt.run(...sqliteParams);
  }

  private async execDdl(sql: string): Promise<void> {
    if (this.isPostgres) {
      await this.getPgPool().query(sql);
      return;
    }
    const sqlite = await this.tryInitSqlite();
    sqlite?.exec(sql);
  }

  private async createTables(): Promise<void> {
    const ddl = `
      CREATE TABLE IF NOT EXISTS admins (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS profile (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        designation TEXT NOT NULL,
        company TEXT NOT NULL,
        hero_summary TEXT NOT NULL,
        about_bio TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '',
        public_email TEXT NOT NULL DEFAULT '',
        public_phone TEXT NOT NULL DEFAULT '',
        show_public_contact INTEGER NOT NULL DEFAULT 1,
        avatar_url TEXT NOT NULL DEFAULT '',
        github_username TEXT NOT NULL DEFAULT '',
        linkedin_url TEXT NOT NULL DEFAULT '',
        facebook_url TEXT NOT NULL DEFAULT '',
        website_url TEXT NOT NULL DEFAULT '',
        typing_roles_json TEXT NOT NULL DEFAULT '[]',
        languages_json TEXT NOT NULL DEFAULT '[]',
        strengths_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS experiences (
        id TEXT PRIMARY KEY,
        organization TEXT NOT NULL,
        designation TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '',
        start_date TEXT NOT NULL DEFAULT '',
        end_date TEXT NOT NULL DEFAULT '',
        is_current INTEGER NOT NULL DEFAULT 1,
        summary TEXT NOT NULL DEFAULT '',
        responsibilities_json TEXT NOT NULL DEFAULT '[]',
        achievements_json TEXT NOT NULL DEFAULT '[]',
        is_editable_placeholder INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 1,
        published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS education (
        id TEXT PRIMARY KEY,
        institution TEXT NOT NULL,
        degree TEXT NOT NULL,
        department_or_group TEXT NOT NULL DEFAULT '',
        board TEXT NOT NULL DEFAULT '',
        result TEXT NOT NULL DEFAULT '',
        year_or_status TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 1,
        published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS skill_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        sort_order INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS skills (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category_id TEXT NOT NULL REFERENCES skill_categories(id) ON DELETE CASCADE,
        proficiency INTEGER NOT NULL DEFAULT 75,
        is_editable_estimate INTEGER NOT NULL DEFAULT 1,
        is_public INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        sort_order INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        summary TEXT NOT NULL,
        description TEXT NOT NULL,
        category_id TEXT NOT NULL REFERENCES project_categories(id) ON DELETE RESTRICT,
        technologies_json TEXT NOT NULL DEFAULT '[]',
        thumbnail_url TEXT NOT NULL DEFAULT '',
        github_url TEXT NOT NULL DEFAULT '',
        demo_url TEXT NOT NULL DEFAULT '',
        is_demo_content INTEGER NOT NULL DEFAULT 0,
        published INTEGER NOT NULL DEFAULT 1,
        view_count INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS blog_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        sort_order INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS blog_tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS blog_posts (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        excerpt TEXT NOT NULL,
        content_markdown TEXT NOT NULL,
        cover_image_url TEXT NOT NULL DEFAULT '',
        category_id TEXT NOT NULL REFERENCES blog_categories(id) ON DELETE RESTRICT,
        reading_time_minutes INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'draft',
        view_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS blog_post_tags (
        post_id TEXT NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
        tag_id TEXT NOT NULL REFERENCES blog_tags(id) ON DELETE CASCADE,
        PRIMARY KEY (post_id, tag_id)
      );

      CREATE TABLE IF NOT EXISTS contact_messages (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS page_views (
        id TEXT PRIMARY KEY,
        path TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL DEFAULT '',
        viewed_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_views (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        project_title TEXT NOT NULL,
        viewed_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category_id);
      CREATE INDEX IF NOT EXISTS idx_projects_category ON projects(category_id);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_category ON blog_posts(category_id);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status);
      CREATE INDEX IF NOT EXISTS idx_page_views_date ON page_views(viewed_at);
      CREATE INDEX IF NOT EXISTS idx_project_views_project ON project_views(project_id);
    `;
    await this.execDdl(ddl);
  }

  private async runRaw(sql: string, params: SqlParam[] = []): Promise<void> {
    if (this.isPostgres) {
      await this.getPgPool().query(sql, params);
      return;
    }
    const sqlite = await this.tryInitSqlite();
    if (!sqlite) return;
    const { sql: sqliteSql, params: sqliteParams } = this.toSqliteSql(sql, params);
    sqlite.prepare(sqliteSql).run(...sqliteParams);
  }

  private async getRawOne<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T | null> {
    if (this.isPostgres) {
      const res = await this.getPgPool().query(sql, params);
      return (res.rows[0] as T) ?? null;
    }
    const sqlite = await this.tryInitSqlite();
    if (!sqlite) return null;
    const { sql: sqliteSql, params: sqliteParams } = this.toSqliteSql(sql, params);
    const row = sqlite.prepare(sqliteSql).get(...sqliteParams);
    return (row as T) ?? null;
  }

  private async seedIfEmpty(): Promise<void> {
    const existingProfile = await this.getRawOne<{ id: string }>(
      'SELECT id FROM profile WHERE id = $1',
      ['main'],
    );
    if (existingProfile) return;

    const now = new Date().toISOString();

    await this.runRaw(
      `INSERT INTO profile (
        id, full_name, designation, company, hero_summary, about_bio, location,
        public_email, public_phone, show_public_contact, avatar_url, github_username,
        linkedin_url, facebook_url, website_url, typing_roles_json, languages_json,
        strengths_json, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        'main',
        INITIAL_PROFILE.fullName,
        INITIAL_PROFILE.designation,
        INITIAL_PROFILE.company,
        INITIAL_PROFILE.heroSummary,
        INITIAL_PROFILE.aboutBio,
        INITIAL_PROFILE.location,
        INITIAL_PROFILE.publicEmail,
        INITIAL_PROFILE.publicPhone,
        INITIAL_PROFILE.showPublicContact ? 1 : 0,
        INITIAL_PROFILE.avatarUrl,
        INITIAL_PROFILE.githubUsername,
        INITIAL_PROFILE.linkedinUrl,
        INITIAL_PROFILE.facebookUrl,
        INITIAL_PROFILE.websiteUrl,
        JSON.stringify(INITIAL_PROFILE.typingRoles),
        JSON.stringify(INITIAL_PROFILE.languages),
        JSON.stringify(INITIAL_PROFILE.strengths),
        now,
      ],
    );

    for (const exp of INITIAL_EXPERIENCES) {
      await this.runRaw(
        `INSERT INTO experiences (
          id, organization, designation, location, start_date, end_date, is_current,
          summary, responsibilities_json, achievements_json, is_editable_placeholder,
          sort_order, published, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          exp.id,
          exp.organization,
          exp.designation,
          exp.location,
          exp.startDate,
          exp.endDate,
          exp.isCurrent ? 1 : 0,
          exp.summary,
          JSON.stringify(exp.responsibilities),
          JSON.stringify(exp.achievements),
          exp.isEditablePlaceholder ? 1 : 0,
          exp.sortOrder,
          exp.published ? 1 : 0,
          now,
          now,
        ],
      );
    }

    for (const edu of INITIAL_EDUCATION) {
      await this.runRaw(
        `INSERT INTO education (
          id, institution, degree, department_or_group, board, result, year_or_status,
          details, sort_order, published, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          edu.id,
          edu.institution,
          edu.degree,
          edu.departmentOrGroup,
          edu.board,
          edu.result,
          edu.yearOrStatus,
          edu.details,
          edu.sortOrder,
          edu.published ? 1 : 0,
          now,
          now,
        ],
      );
    }

    for (const cat of INITIAL_SKILL_CATEGORIES) {
      await this.runRaw(
        'INSERT INTO skill_categories (id, name, slug, sort_order) VALUES ($1,$2,$3,$4)',
        [cat.id, cat.name, cat.slug, cat.sortOrder],
      );
    }

    for (const sk of INITIAL_SKILLS) {
      await this.runRaw(
        `INSERT INTO skills (
          id, name, category_id, proficiency, is_editable_estimate, is_public,
          sort_order, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          sk.id,
          sk.name,
          sk.categoryId,
          sk.proficiency,
          sk.isEditableEstimate ? 1 : 0,
          sk.isPublic ? 1 : 0,
          sk.sortOrder,
          now,
          now,
        ],
      );
    }

    for (const cat of INITIAL_PROJECT_CATEGORIES) {
      await this.runRaw(
        'INSERT INTO project_categories (id, name, slug, sort_order) VALUES ($1,$2,$3,$4)',
        [cat.id, cat.name, cat.slug, cat.sortOrder],
      );
    }

    for (const proj of INITIAL_PROJECTS) {
      await this.runRaw(
        `INSERT INTO projects (
          id, title, slug, summary, description, category_id, technologies_json,
          thumbnail_url, github_url, demo_url, is_demo_content, published, view_count,
          sort_order, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          proj.id,
          proj.title,
          proj.slug,
          proj.summary,
          proj.description,
          proj.categoryId,
          JSON.stringify(proj.technologies),
          proj.thumbnailUrl,
          proj.githubUrl,
          proj.demoUrl,
          proj.isDemoContent ? 1 : 0,
          proj.published ? 1 : 0,
          proj.viewCount,
          proj.sortOrder,
          now,
          now,
        ],
      );
    }

    for (const cat of INITIAL_BLOG_CATEGORIES) {
      await this.runRaw(
        'INSERT INTO blog_categories (id, name, slug, sort_order) VALUES ($1,$2,$3,$4)',
        [cat.id, cat.name, cat.slug, cat.sortOrder],
      );
    }

    for (const tag of INITIAL_BLOG_TAGS) {
      await this.runRaw(
        'INSERT INTO blog_tags (id, name, slug) VALUES ($1,$2,$3)',
        [tag.id, tag.name, tag.slug],
      );
    }

    for (const post of INITIAL_BLOG_POSTS) {
      await this.runRaw(
        `INSERT INTO blog_posts (
          id, title, slug, excerpt, content_markdown, cover_image_url, category_id,
          reading_time_minutes, status, view_count, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          post.id,
          post.title,
          post.slug,
          post.excerpt,
          post.contentMarkdown,
          post.coverImageUrl,
          post.categoryId,
          post.readingTimeMinutes,
          post.status,
          post.viewCount,
          post.createdAt,
          post.updatedAt,
        ],
      );

      for (const tagName of post.tags) {
        const tagSlug = slugify(tagName);
        let tagRow = await this.getRawOne<{ id: string }>(
          'SELECT id FROM blog_tags WHERE slug = $1',
          [tagSlug],
        );
        if (!tagRow) {
          const tagId = `btag-${tagSlug}`;
          await this.runRaw(
            'INSERT INTO blog_tags (id, name, slug) VALUES ($1,$2,$3)',
            [tagId, tagName, tagSlug],
          );
          tagRow = { id: tagId };
        }
        await this.runRaw(
          'INSERT INTO blog_post_tags (post_id, tag_id) VALUES ($1,$2)',
          [post.id, tagRow.id],
        );
      }
    }
  }
}

export const db = new DatabaseAdapter();
