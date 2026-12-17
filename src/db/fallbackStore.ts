import fs from 'node:fs';
import path from 'node:path';
import {
  INITIAL_BLOG_CATEGORIES,
  INITIAL_BLOG_POSTS,
  INITIAL_EDUCATION,
  INITIAL_EXPERIENCES,
  INITIAL_PROFILE,
  INITIAL_PROJECT_CATEGORIES,
  INITIAL_PROJECTS,
  INITIAL_SKILL_CATEGORIES,
  INITIAL_SKILLS,
} from '../data/initialPortfolio.ts';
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

export interface AdminRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface FallbackState {
  admins: AdminRecord[];
  profile: ProfileData;
  experiences: ExperienceItem[];
  education: EducationItem[];
  skillCategories: TaxonomyCategory[];
  skills: SkillItem[];
  projectCategories: TaxonomyCategory[];
  projects: ProjectItem[];
  blogCategories: TaxonomyCategory[];
  blogPosts: BlogPostItem[];
  messages: ContactMessageItem[];
  pageViews: PageViewEvent[];
  projectViews: ProjectViewEvent[];
}

function clone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function createInitialState(): FallbackState {
  return {
    admins: [],
    profile: clone(INITIAL_PROFILE),
    experiences: clone(INITIAL_EXPERIENCES),
    education: clone(INITIAL_EDUCATION),
    skillCategories: clone(INITIAL_SKILL_CATEGORIES),
    skills: clone(INITIAL_SKILLS),
    projectCategories: clone(INITIAL_PROJECT_CATEGORIES),
    projects: clone(INITIAL_PROJECTS),
    blogCategories: clone(INITIAL_BLOG_CATEGORIES),
    blogPosts: clone(INITIAL_BLOG_POSTS),
    messages: [],
    pageViews: [],
    projectViews: [],
  };
}

class FallbackPortfolioStore {
  private state: FallbackState | null = null;
  private storageFile: string;

  constructor(storageFile = '/tmp/md-roni-portfolio-state.json') {
    this.storageFile = storageFile;
  }

  private load(): FallbackState {
    if (this.state) return this.state;
    try {
      if (fs.existsSync(this.storageFile)) {
        const raw = fs.readFileSync(this.storageFile, 'utf8');
        const parsed = JSON.parse(raw) as Partial<FallbackState>;
        if (parsed && parsed.profile && Array.isArray(parsed.experiences)) {
          this.state = {
            ...createInitialState(),
            ...parsed,
          };
          return this.state;
        }
      }
    } catch {
      // Ignore read errors on read-only environments
    }
    this.state = createInitialState();
    this.persist();
    return this.state;
  }

  private persist(): void {
    if (!this.state) return;
    try {
      fs.mkdirSync(path.dirname(this.storageFile), { recursive: true });
      fs.writeFileSync(this.storageFile, JSON.stringify(this.state), 'utf8');
    } catch {
      // In-memory state stays intact if filesystem is read-only
    }
  }

  resetForTests(): void {
    this.state = createInitialState();
    this.persist();
  }

  getPortfolio(includeDrafts: boolean) {
    const s = this.load();
    return {
      profile: clone(s.profile),
      experiences: clone(
        s.experiences
          .filter((e) => includeDrafts || e.published)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      education: clone(
        s.education
          .filter((e) => includeDrafts || e.published)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      skillCategories: clone(s.skillCategories).sort((a, b) => a.sortOrder - b.sortOrder),
      skills: clone(
        s.skills
          .filter((sk) => includeDrafts || sk.isPublic)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      projectCategories: clone(s.projectCategories).sort((a, b) => a.sortOrder - b.sortOrder),
      projects: clone(
        s.projects
          .filter((p) => includeDrafts || p.published)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      blogCategories: clone(s.blogCategories).sort((a, b) => a.sortOrder - b.sortOrder),
      blogPosts: clone(
        s.blogPosts
          .filter((b) => includeDrafts || b.status === 'published')
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      ),
    };
  }

  hasAnyAdmin(): boolean {
    return this.load().admins.length > 0;
  }

  findAdminByEmail(email: string): AdminRecord | null {
    const normalized = email.trim().toLowerCase();
    return this.load().admins.find((a) => a.email === normalized) ?? null;
  }

  createAdmin(admin: AdminRecord): void {
    const s = this.load();
    s.admins.push(admin);
    this.persist();
  }

  recordPageView(event: PageViewEvent): void {
    const s = this.load();
    s.pageViews.unshift(event);
    if (s.pageViews.length > 500) s.pageViews.length = 500;
    if (event.targetType === 'blog' && event.targetId) {
      const post = s.blogPosts.find((p) => p.id === event.targetId);
      if (post) post.viewCount += 1;
    }
    this.persist();
  }

  recordProjectView(projectId: string, event: ProjectViewEvent): boolean {
    const s = this.load();
    const project = s.projects.find((p) => p.id === projectId);
    if (!project) return false;
    project.viewCount += 1;
    s.projectViews.unshift(event);
    if (s.projectViews.length > 500) s.projectViews.length = 500;
    this.persist();
    return true;
  }

  addMessage(msg: ContactMessageItem): void {
    const s = this.load();
    s.messages.unshift(msg);
    this.persist();
  }

  getDashboardExtras() {
    const s = this.load();
    return {
      messages: clone(s.messages.slice(0, 200)),
      pageViews: clone(s.pageViews.slice(0, 500)),
      projectViews: clone(s.projectViews.slice(0, 500)),
    };
  }

  updateProfile(next: Partial<ProfileData>): void {
    const s = this.load();
    s.profile = { ...s.profile, ...next, id: 'main' };
    this.persist();
  }

  addExperience(exp: ExperienceItem): void {
    const s = this.load();
    s.experiences.push(exp);
    this.persist();
  }

  updateExperience(id: string, next: Omit<ExperienceItem, 'id'>): void {
    const s = this.load();
    const idx = s.experiences.findIndex((e) => e.id === id);
    if (idx !== -1) {
      s.experiences[idx] = { ...next, id };
      this.persist();
    }
  }

  deleteExperience(id: string): void {
    const s = this.load();
    s.experiences = s.experiences.filter((e) => e.id !== id);
    this.persist();
  }

  addEducation(edu: EducationItem): void {
    const s = this.load();
    s.education.push(edu);
    this.persist();
  }

  updateEducation(id: string, next: Omit<EducationItem, 'id'>): void {
    const s = this.load();
    const idx = s.education.findIndex((e) => e.id === id);
    if (idx !== -1) {
      s.education[idx] = { ...next, id };
      this.persist();
    }
  }

  deleteEducation(id: string): void {
    const s = this.load();
    s.education = s.education.filter((e) => e.id !== id);
    this.persist();
  }

  addSkill(skill: Omit<SkillItem, 'categoryName'>): void {
    const s = this.load();
    const cat = s.skillCategories.find((c) => c.id === skill.categoryId);
    s.skills.push({ ...skill, categoryName: cat?.name ?? 'General' });
    this.persist();
  }

  updateSkill(id: string, next: Omit<SkillItem, 'id' | 'categoryName'>): void {
    const s = this.load();
    const idx = s.skills.findIndex((sk) => sk.id === id);
    if (idx !== -1) {
      const cat = s.skillCategories.find((c) => c.id === next.categoryId);
      s.skills[idx] = { ...next, id, categoryName: cat?.name ?? 'General' };
      this.persist();
    }
  }

  deleteSkill(id: string): void {
    const s = this.load();
    s.skills = s.skills.filter((sk) => sk.id !== id);
    this.persist();
  }

  addProject(project: Omit<ProjectItem, 'categoryName'>): void {
    const s = this.load();
    const cat = s.projectCategories.find((c) => c.id === project.categoryId);
    s.projects.push({ ...project, categoryName: cat?.name ?? 'Web Development' });
    this.persist();
  }

  updateProject(id: string, next: Omit<ProjectItem, 'id' | 'categoryName' | 'viewCount'>): void {
    const s = this.load();
    const idx = s.projects.findIndex((p) => p.id === id);
    if (idx !== -1) {
      const cat = s.projectCategories.find((c) => c.id === next.categoryId);
      s.projects[idx] = {
        ...next,
        id,
        categoryName: cat?.name ?? 'Web Development',
        viewCount: s.projects[idx].viewCount,
      };
      this.persist();
    }
  }

  deleteProject(id: string): void {
    const s = this.load();
    s.projects = s.projects.filter((p) => p.id !== id);
    this.persist();
  }

  addBlogPost(post: Omit<BlogPostItem, 'categoryName'>): void {
    const s = this.load();
    const cat = s.blogCategories.find((c) => c.id === post.categoryId);
    s.blogPosts.unshift({ ...post, categoryName: cat?.name ?? 'Computer Science' });
    this.persist();
  }

  updateBlogPost(
    id: string,
    next: Omit<BlogPostItem, 'id' | 'categoryName' | 'viewCount' | 'createdAt'>,
  ): void {
    const s = this.load();
    const idx = s.blogPosts.findIndex((b) => b.id === id);
    if (idx !== -1) {
      const cat = s.blogCategories.find((c) => c.id === next.categoryId);
      s.blogPosts[idx] = {
        ...next,
        id,
        categoryName: cat?.name ?? 'Computer Science',
        viewCount: s.blogPosts[idx].viewCount,
        createdAt: s.blogPosts[idx].createdAt,
      };
      this.persist();
    }
  }

  deleteBlogPost(id: string): void {
    const s = this.load();
    s.blogPosts = s.blogPosts.filter((b) => b.id !== id);
    this.persist();
  }

  markMessageRead(id: string, isRead: boolean): void {
    const s = this.load();
    const msg = s.messages.find((m) => m.id === id);
    if (msg) {
      msg.isRead = isRead;
      this.persist();
    }
  }

  deleteMessage(id: string): void {
    const s = this.load();
    s.messages = s.messages.filter((m) => m.id !== id);
    this.persist();
  }
}

export const fallbackStore = new FallbackPortfolioStore();
export { FallbackPortfolioStore };
