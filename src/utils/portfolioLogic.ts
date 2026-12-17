import type {
  AnalyticsOverview,
  BlogPostItem,
  ContactMessageItem,
  PageViewEvent,
  ProjectItem,
  ProjectViewEvent,
} from '../types/portfolio.ts';

export function calculateReadingTime(markdown: string): number {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, ' code ')
    .replace(/[#>*_`~\-\[\]()]/g, ' ')
    .trim();
  if (!cleaned) return 1;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.ceil(words / 200)));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

export function isValidSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ContactValidationInput {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  honeypot?: string;
}

export function validateContactForm(input: ContactValidationInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (input.honeypot && input.honeypot.trim().length > 0) {
    errors.form = 'Spam verification triggered.';
    return { valid: false, errors };
  }

  const name = input.fullName.trim();
  const email = input.email.trim();
  const subject = input.subject.trim();
  const message = input.message.trim();

  if (name.length < 2 || name.length > 120) {
    errors.fullName = 'Please enter your full name (2 to 120 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    errors.email = 'Please enter a valid email address.';
  }
  if (subject.length < 2 || subject.length > 200) {
    errors.subject = 'Please enter a subject (2 to 200 characters).';
  }
  if (message.length < 10 || message.length > 4000) {
    errors.message = 'Please enter a message of at least 10 characters (max 4000).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterProjects(
  projects: ProjectItem[],
  searchQuery: string,
  categorySlug: string,
): ProjectItem[] {
  const q = searchQuery.trim().toLowerCase();
  return projects.filter((project) => {
    const matchesCategory =
      !categorySlug ||
      categorySlug === 'all' ||
      slugify(project.categoryName) === categorySlug ||
      project.categoryId === categorySlug;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      project.title.toLowerCase().includes(q) ||
      project.summary.toLowerCase().includes(q) ||
      project.categoryName.toLowerCase().includes(q) ||
      project.technologies.some((tech) => tech.toLowerCase().includes(q))
    );
  });
}

export function filterBlogPosts(
  posts: BlogPostItem[],
  searchQuery: string,
  categorySlug: string,
  activeTag: string,
): BlogPostItem[] {
  const q = searchQuery.trim().toLowerCase();
  return posts.filter((post) => {
    const matchesCategory =
      !categorySlug ||
      categorySlug === 'all' ||
      slugify(post.categoryName) === categorySlug ||
      post.categoryId === categorySlug;
    if (!matchesCategory) return false;

    const matchesTag =
      !activeTag ||
      activeTag === 'all' ||
      post.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase());
    if (!matchesTag) return false;

    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q) ||
      post.categoryName.toLowerCase().includes(q) ||
      post.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
}

export function getRelatedPosts(
  currentPost: BlogPostItem,
  allPosts: BlogPostItem[],
  maxCount = 3,
): BlogPostItem[] {
  return allPosts
    .filter((p) => p.id !== currentPost.id && p.status === 'published')
    .map((p) => {
      let score = 0;
      if (p.categoryId === currentPost.categoryId) score += 2;
      const sharedTags = p.tags.filter((t) => currentPost.tags.includes(t)).length;
      score += sharedTags;
      return { post: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, maxCount)
    .map((item) => item.post);
}

export function aggregateAnalytics(
  pageViews: PageViewEvent[],
  projectViews: ProjectViewEvent[],
  projects: ProjectItem[],
  blogPosts: BlogPostItem[],
  messages: ContactMessageItem[],
): AnalyticsOverview {
  const unreadMessages = messages.filter((m) => !m.isRead).length;

  const projectSorted = [...projects].sort((a, b) => b.viewCount - a.viewCount);
  const topProject = projectSorted[0];

  const byDate = new Map<string, number>();
  for (const pv of pageViews) {
    const day = (pv.viewedAt || '').slice(0, 10) || 'Unknown';
    byDate.set(day, (byDate.get(day) ?? 0) + 1);
  }
  for (const prv of projectViews) {
    const day = (prv.viewedAt || '').slice(0, 10) || 'Unknown';
    byDate.set(day, (byDate.get(day) ?? 0) + 1);
  }

  const dailyViews = Array.from(byDate.entries())
    .filter(([d]) => d !== 'Unknown')
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, count]) => ({ date, count }));

  return {
    totalPageViews: pageViews.length,
    totalProjects: projects.length,
    totalBlogPosts: blogPosts.length,
    totalMessages: messages.length,
    unreadMessages,
    mostViewedProject: topProject
      ? { title: topProject.title, views: topProject.viewCount }
      : null,
    dailyViews,
    topProjects: projectSorted.slice(0, 5).map((p) => ({
      title: p.title,
      views: p.viewCount,
    })),
    topBlogPosts: [...blogPosts]
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 5)
      .map((b) => ({
        title: b.title,
        views: b.viewCount,
      })),
  };
}
