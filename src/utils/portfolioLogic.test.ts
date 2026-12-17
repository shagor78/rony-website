import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateAnalytics,
  calculateReadingTime,
  filterBlogPosts,
  filterProjects,
  getRelatedPosts,
  isValidSafeUrl,
  slugify,
  validateContactForm,
} from './portfolioLogic.ts';
import type { BlogPostItem, ContactMessageItem, PageViewEvent, ProjectItem } from '../types/portfolio.ts';

test('calculateReadingTime returns at least 1 minute and scales by 200 wpm', () => {
  assert.equal(calculateReadingTime(''), 1);
  assert.equal(calculateReadingTime('hello world'), 1);
  const words450 = Array.from({ length: 450 }, (_, i) => `word${i}`).join(' ');
  assert.equal(calculateReadingTime(words450), 3);
});

test('slugify normalizes titles cleanly', () => {
  assert.equal(slugify('Bashundhara Khata Portal 2025!'), 'bashundhara-khata-portal-2025');
  assert.equal(slugify('   '), 'item');
});

test('isValidSafeUrl allows safe origins and blocks javascript/data schemes', () => {
  assert.equal(isValidSafeUrl('https://github.com/roni'), true);
  assert.equal(isValidSafeUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isValidSafeUrl('/uploads/avatar.webp'), true);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidSafeUrl('/uploads/../etc/passwd'), false);
});

test('validateContactForm enforces lengths, email format, and honeypot', () => {
  const valid = validateContactForm({
    fullName: 'Tariq Ahmed',
    email: 'tariq@example.com',
    subject: 'Portfolio Inquiry',
    message: 'Hello Roni, I would like to connect regarding a project.',
  });
  assert.equal(valid.valid, true);

  const spam = validateContactForm({
    fullName: 'Bot',
    email: 'bot@example.com',
    subject: 'Promo',
    message: 'Click this suspicious link right now!',
    honeypot: 'http://spam.example',
  });
  assert.equal(spam.valid, false);
  assert.ok(spam.errors.form);

  const invalidEmail = validateContactForm({
    fullName: 'A',
    email: 'not-an-email',
    subject: 'H',
    message: 'Short',
  });
  assert.equal(invalidEmail.valid, false);
  assert.ok(invalidEmail.errors.fullName);
  assert.ok(invalidEmail.errors.email);
  assert.ok(invalidEmail.errors.subject);
  assert.ok(invalidEmail.errors.message);
});

test('filterProjects filters by category and search query', () => {
  const projects: ProjectItem[] = [
    {
      id: 'p1',
      title: 'Sales Order Tracker',
      slug: 'sales-order-tracker',
      summary: 'Retail distribution log',
      description: 'Demo',
      categoryId: 'cat-web',
      categoryName: 'Web Applications',
      technologies: ['React', 'TypeScript'],
      thumbnailUrl: '',
      githubUrl: '',
      demoUrl: '',
      isDemoContent: true,
      published: true,
      viewCount: 12,
      sortOrder: 1,
    },
    {
      id: 'p2',
      title: 'WordPress Business Theme',
      slug: 'wp-theme',
      summary: 'Editorial layout',
      description: 'Demo',
      categoryId: 'cat-wp',
      categoryName: 'WordPress',
      technologies: ['WordPress', 'CSS'],
      thumbnailUrl: '',
      githubUrl: '',
      demoUrl: '',
      isDemoContent: true,
      published: true,
      viewCount: 5,
      sortOrder: 2,
    },
  ];

  assert.equal(filterProjects(projects, 'react', 'all').length, 1);
  assert.equal(filterProjects(projects, '', 'wordpress').length, 1);
  assert.equal(filterProjects(projects, 'nonexistent', 'all').length, 0);
});

test('filterBlogPosts and getRelatedPosts rank by category and tag overlap', () => {
  const posts: BlogPostItem[] = [
    {
      id: 'b1',
      title: 'Excel Workflows for Field Sales',
      slug: 'excel-workflows',
      excerpt: 'Spreadsheet tips',
      contentMarkdown: 'Content',
      coverImageUrl: '',
      categoryId: 'cat-ops',
      categoryName: 'Sales & Productivity',
      tags: ['Excel', 'Operations'],
      readingTimeMinutes: 3,
      status: 'published',
      viewCount: 25,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'b2',
      title: 'Data Structures in TypeScript',
      slug: 'ds-ts',
      excerpt: 'CSE study notes',
      contentMarkdown: 'Content',
      coverImageUrl: '',
      categoryId: 'cat-cse',
      categoryName: 'Computer Science',
      tags: ['TypeScript', 'Algorithms'],
      readingTimeMinutes: 5,
      status: 'published',
      viewCount: 40,
      createdAt: '2026-01-02T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    },
    {
      id: 'b3',
      title: 'Retail Operations Dashboards',
      slug: 'retail-ops',
      excerpt: 'KPI tracking',
      contentMarkdown: 'Content',
      coverImageUrl: '',
      categoryId: 'cat-ops',
      categoryName: 'Sales & Productivity',
      tags: ['Operations', 'Analytics'],
      readingTimeMinutes: 4,
      status: 'published',
      viewCount: 10,
      createdAt: '2026-01-03T00:00:00Z',
      updatedAt: '2026-01-03T00:00:00Z',
    },
  ];

  assert.equal(filterBlogPosts(posts, 'typescript', 'all', 'all').length, 1);
  assert.equal(filterBlogPosts(posts, '', 'all', 'Operations').length, 2);

  const related = getRelatedPosts(posts[0], posts, 2);
  assert.equal(related[0]?.id, 'b3');
});

test('aggregateAnalytics summarizes views, unread messages, and top project', () => {
  const pageViews: PageViewEvent[] = [
    { id: '1', path: '/', targetType: 'page', viewedAt: '2026-05-01T10:00:00Z' },
    { id: '2', path: '/blog', targetType: 'blog', viewedAt: '2026-05-01T12:00:00Z' },
  ];
  const messages: ContactMessageItem[] = [
    { id: 'm1', fullName: 'A', email: 'a@b.com', subject: 'Hi', message: 'Hello there!', isRead: false, createdAt: '2026-05-01T10:00:00Z' },
    { id: 'm2', fullName: 'B', email: 'b@b.com', subject: 'Hey', message: 'How are you?', isRead: true, createdAt: '2026-05-01T11:00:00Z' },
  ];
  const projects: ProjectItem[] = [
    {
      id: 'p1',
      title: 'Project Alpha',
      slug: 'alpha',
      summary: 'S',
      description: 'D',
      categoryId: 'c1',
      categoryName: 'Web',
      technologies: [],
      thumbnailUrl: '',
      githubUrl: '',
      demoUrl: '',
      isDemoContent: true,
      published: true,
      viewCount: 33,
      sortOrder: 1,
    },
  ];

  const overview = aggregateAnalytics(pageViews, [], projects, [], messages);
  assert.equal(overview.totalPageViews, 2);
  assert.equal(overview.unreadMessages, 1);
  assert.equal(overview.mostViewedProject?.title, 'Project Alpha');
  assert.equal(overview.mostViewedProject?.views, 33);
});
