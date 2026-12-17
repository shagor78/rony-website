export interface ProfileData {
  id: string;
  fullName: string;
  designation: string;
  company: string;
  heroSummary: string;
  aboutBio: string;
  location: string;
  publicEmail: string;
  publicPhone: string;
  showPublicContact: boolean;
  avatarUrl: string;
  githubUsername: string;
  linkedinUrl: string;
  facebookUrl: string;
  websiteUrl: string;
  typingRoles: string[];
  languages: string[];
  strengths: string[];
  updatedAt?: string;
}

export interface ExperienceItem {
  id: string;
  organization: string;
  designation: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  summary: string;
  responsibilities: string[];
  achievements: string[];
  isEditablePlaceholder: boolean;
  sortOrder: number;
  published: boolean;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  departmentOrGroup: string;
  board: string;
  result: string;
  yearOrStatus: string;
  details: string;
  sortOrder: number;
  published: boolean;
}

export interface TaxonomyCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface SkillItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  proficiency: number;
  isEditableEstimate: boolean;
  isPublic: boolean;
  sortOrder: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  categoryId: string;
  categoryName: string;
  technologies: string[];
  thumbnailUrl: string;
  githubUrl: string;
  demoUrl: string;
  isDemoContent: boolean;
  published: boolean;
  viewCount: number;
  sortOrder: number;
}

export interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  contentMarkdown: string;
  coverImageUrl: string;
  categoryId: string;
  categoryName: string;
  tags: string[];
  readingTimeMinutes: number;
  status: 'draft' | 'published';
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageItem {
  id: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PageViewEvent {
  id: string;
  path: string;
  targetType: 'page' | 'blog';
  targetId?: string;
  viewedAt: string;
}

export interface ProjectViewEvent {
  id: string;
  projectId: string;
  projectTitle: string;
  viewedAt: string;
}

export interface GitHubRepoItem {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
}

export interface AnalyticsOverview {
  totalPageViews: number;
  totalProjects: number;
  totalBlogPosts: number;
  totalMessages: number;
  unreadMessages: number;
  mostViewedProject: { title: string; views: number } | null;
  dailyViews: { date: string; count: number }[];
  topProjects: { title: string; views: number }[];
  topBlogPosts: { title: string; views: number }[];
}
