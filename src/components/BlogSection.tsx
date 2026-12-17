import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Eye, Search, X } from 'lucide-react';
import type { BlogPostItem, TaxonomyCategory } from '../types/portfolio.ts';
import { renderSafeMarkdown } from '../utils/markdown.ts';
import { filterBlogPosts, getRelatedPosts, isValidSafeUrl } from '../utils/portfolioLogic.ts';

interface BlogSectionProps {
  posts: BlogPostItem[];
  categories: TaxonomyCategory[];
  onBlogViewed: (post: BlogPostItem) => void;
}

export function BlogSection({ posts, categories, onBlogViewed }: BlogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');
  const [activePost, setActivePost] = useState<BlogPostItem | null>(null);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const p of posts) {
      for (const t of p.tags) tagSet.add(t);
    }
    return Array.from(tagSet);
  }, [posts]);

  const filteredPosts = useMemo(
    () => filterBlogPosts(posts, searchQuery, selectedCategory, selectedTag),
    [posts, searchQuery, selectedCategory, selectedTag],
  );

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return getRelatedPosts(activePost, posts, 2);
  }, [activePost, posts]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePost(null);
    };
    if (activePost) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePost]);

  const handleOpenPost = (post: BlogPostItem) => {
    setActivePost(post);
    onBlogViewed(post);
  };

  return (
    <section
      id="blog"
      className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Technical Blog
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Articles on software engineering, IT &amp; field operations
            </h2>
          </div>

          <div className="w-full lg:w-72 relative">
            <label htmlFor="blog-search" className="sr-only">
              Search blog articles
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="blog-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles or tags..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Category & Tag Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.slug
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {availableTags.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="blog-tag-filter" className="text-xs text-slate-500 dark:text-slate-400">
                Tag:
              </label>
              <select
                id="blog-tag-filter"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Tags</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Articles Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPosts.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-600 dark:text-slate-400">
              No published articles match your filter.
            </div>
          ) : (
            filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                    {post.coverImageUrl && isValidSafeUrl(post.coverImageUrl) ? (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                        <BookOpen className="w-8 h-8 text-slate-400" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{post.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {post.readingTimeMinutes} min read
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        {post.viewCount} views
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {post.excerpt}
                    </p>
                    {post.tags.length > 0 && (
                      <p className="mt-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                        {post.tags.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(post.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenPost(post)}
                    className="px-4 py-2 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Read Article
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {/* Article Detail Modal */}
      {activePost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activePost.coverImageUrl && isValidSafeUrl(activePost.coverImageUrl) && (
              <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                <img
                  src={activePost.coverImageUrl}
                  alt={activePost.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{activePost.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activePost.readingTimeMinutes} min read</span>
                    <span aria-hidden="true">·</span>
                    <span>{activePost.viewCount} views</span>
                  </div>
                  <h3
                    id="blog-modal-title"
                    className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 text-balance"
                  >
                    {activePost.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePost(null)}
                  aria-label="Close article"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div
                className="mt-6 prose-article"
                dangerouslySetInnerHTML={{
                  __html: renderSafeMarkdown(activePost.contentMarkdown),
                }}
              />

              {relatedPosts.length > 0 && (
                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Related Articles
                  </h4>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {relatedPosts.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => handleOpenPost(rel)}
                        className="p-4 text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors"
                      >
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rel.categoryName} · {rel.readingTimeMinutes} min read
                        </p>
                        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {rel.title}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
