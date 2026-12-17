import type {
  BlogPostItem,
  ContactMessageItem,
  EducationItem,
  ExperienceItem,
  PageViewEvent,
  ProfileData,
  ProjectItem,
  ProjectViewEvent,
  SkillItem,
  TaxonomyCategory,
} from '../types/portfolio.ts';

// Session token held in memory (never localStorage)
let adminToken: string | null = null;

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function apiJson<T>(url: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    if (!adminToken) throw new Error('Admin session expired. Please sign in again.');
    headers.set('Authorization', `Bearer ${adminToken}`);
  }
  const resp = await fetch(url, { ...init, headers });
  const data = (await resp.json().catch(() => ({}))) as { error?: string } & T;
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export interface PortfolioSnapshot {
  profile: ProfileData;
  experiences: ExperienceItem[];
  education: EducationItem[];
  skillCategories: TaxonomyCategory[];
  skills: SkillItem[];
  projectCategories: TaxonomyCategory[];
  projects: ProjectItem[];
  blogCategories: TaxonomyCategory[];
  blogPosts: BlogPostItem[];
}

export interface AdminDashboardData extends PortfolioSnapshot {
  messages: ContactMessageItem[];
  pageViews: PageViewEvent[];
  projectViews: ProjectViewEvent[];
}

export interface AuthStatusResponse {
  hasAdmin: boolean;
  envConfigured: boolean;
  authenticated: boolean;
  admin: { email: string; name: string } | null;
}

export async function fetchPublicPortfolio(): Promise<PortfolioSnapshot> {
  return apiJson<PortfolioSnapshot>('/api/portfolio');
}

export async function trackPageView(
  path: string,
  targetType: 'page' | 'blog',
  targetId?: string,
): Promise<void> {
  try {
    await fetch('/api/analytics/page-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, targetType, targetId }),
    });
  } catch {
    // Non-blocking analytics
  }
}

export async function trackProjectView(project: ProjectItem): Promise<void> {
  try {
    await fetch('/api/analytics/project-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: project.id, projectTitle: project.title }),
    });
  } catch {
    // Non-blocking analytics
  }
}

export async function submitContactMessage(payload: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  honeypot?: string;
}): Promise<{ ok: boolean; id: string }> {
  return apiJson<{ ok: boolean; id: string }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const headers: Record<string, string> = {};
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const resp = await fetch('/api/auth/status', { headers });
  if (!resp.ok) throw new Error('Failed to check auth status.');
  return resp.json() as Promise<AuthStatusResponse>;
}

export async function setupInitialAdmin(payload: {
  email: string;
  name: string;
  password: string;
}): Promise<{ token: string; admin: { email: string; name: string } }> {
  const data = await apiJson<{ token: string; admin: { email: string; name: string } }>(
    '/api/auth/setup',
    { method: 'POST', body: JSON.stringify(payload) },
  );
  setAdminToken(data.token);
  return data;
}

export async function loginAdmin(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; admin: { email: string; name: string } }> {
  const data = await apiJson<{ token: string; admin: { email: string; name: string } }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify(payload) },
  );
  setAdminToken(data.token);
  return data;
}

export function logoutAdmin(): void {
  setAdminToken(null);
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  return apiJson<AdminDashboardData>('/api/admin/dashboard', {}, true);
}

export async function saveProfile(profile: ProfileData): Promise<void> {
  await apiJson('/api/admin/profile', { method: 'PUT', body: JSON.stringify(profile) }, true);
}

export async function upsertExperience(
  item: Omit<ExperienceItem, 'id'>,
  existingId?: string,
): Promise<void> {
  if (existingId) {
    await apiJson(`/api/admin/experiences/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }, true);
  } else {
    await apiJson('/api/admin/experiences', { method: 'POST', body: JSON.stringify(item) }, true);
  }
}

export async function deleteExperience(id: string): Promise<void> {
  await apiJson(`/api/admin/experiences/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function upsertEducation(
  item: Omit<EducationItem, 'id'>,
  existingId?: string,
): Promise<void> {
  if (existingId) {
    await apiJson(`/api/admin/education/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }, true);
  } else {
    await apiJson('/api/admin/education', { method: 'POST', body: JSON.stringify(item) }, true);
  }
}

export async function deleteEducation(id: string): Promise<void> {
  await apiJson(`/api/admin/education/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function upsertSkill(
  item: Omit<SkillItem, 'id'>,
  existingId?: string,
): Promise<void> {
  if (existingId) {
    await apiJson(`/api/admin/skills/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }, true);
  } else {
    await apiJson('/api/admin/skills', { method: 'POST', body: JSON.stringify(item) }, true);
  }
}

export async function deleteSkill(id: string): Promise<void> {
  await apiJson(`/api/admin/skills/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function upsertProject(
  item: Omit<ProjectItem, 'id'>,
  existingId?: string,
): Promise<void> {
  if (existingId) {
    await apiJson(`/api/admin/projects/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }, true);
  } else {
    await apiJson('/api/admin/projects', { method: 'POST', body: JSON.stringify(item) }, true);
  }
}

export async function deleteProject(id: string): Promise<void> {
  await apiJson(`/api/admin/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function upsertBlogPost(
  item: Omit<BlogPostItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<void> {
  if (existingId) {
    await apiJson(`/api/admin/blog/${encodeURIComponent(existingId)}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    }, true);
  } else {
    await apiJson('/api/admin/blog', { method: 'POST', body: JSON.stringify(item) }, true);
  }
}

export async function deleteBlogPost(id: string): Promise<void> {
  await apiJson(`/api/admin/blog/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function toggleMessageRead(id: string, isRead: boolean): Promise<void> {
  await apiJson(
    `/api/admin/messages/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify({ isRead }) },
    true,
  );
}

export async function deleteContactMessage(id: string): Promise<void> {
  await apiJson(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}
