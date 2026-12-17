import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { deleteBlogPost, upsertBlogPost } from '../../services/portfolioService.ts';
import type { BlogPostItem, TaxonomyCategory } from '../../types/portfolio.ts';
import { renderSafeMarkdown } from '../../utils/markdown.ts';
import { calculateReadingTime, slugify } from '../../utils/portfolioLogic.ts';
import { uploadValidatedImage } from './AdminProfilePanel.tsx';

interface AdminBlogPanelProps {
  categories: TaxonomyCategory[];
  posts: BlogPostItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminBlogPanel({
  categories,
  posts,
  onRefresh,
  onNotify,
}: AdminBlogPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('## Article Heading\n\nWrite your technical notes here...');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'bcat-cse');
  const [tagsText, setTagsText] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const previewHtml = useMemo(() => renderSafeMarkdown(contentMarkdown), [contentMarkdown]);
  const readingTime = useMemo(() => calculateReadingTime(contentMarkdown), [contentMarkdown]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setExcerpt('');
    setContentMarkdown('## Article Heading\n\nWrite your technical notes here...');
    setCoverImageUrl('');
    setCategoryId(categories[0]?.id ?? 'bcat-cse');
    setTagsText('');
    setStatus('draft');
  };

  const loadForEdit = (post: BlogPostItem) => {
    setEditingId(post.id);
    setTitle(post.title);
    setExcerpt(post.excerpt);
    setContentMarkdown(post.contentMarkdown);
    setCoverImageUrl(post.coverImageUrl);
    setCategoryId(post.categoryId);
    setTagsText(post.tags.join(', '));
    setStatus(post.status);
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadValidatedImage(file);
      setCoverImageUrl(url);
      onNotify('success', 'Blog cover image uploaded.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return;
    setSaving(true);
    try {
      await upsertBlogPost(
        {
          title,
          slug: slugify(title),
          excerpt,
          contentMarkdown,
          coverImageUrl,
          categoryId: cat.id,
          categoryName: cat.name,
          tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
          readingTimeMinutes: readingTime,
          status,
          viewCount: 0,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Article updated.' : 'Article created.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, postTitle: string) => {
    try {
      await deleteBlogPost(id);
      await onRefresh();
      if (editingId === id) resetForm();
      onNotify('success', `Deleted "${postTitle}".`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Blog Management &amp; Markdown Editor
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Author technical articles with live Markdown preview, syntax highlighting, and draft/published control.
        </p>
      </div>

      {/* Existing Posts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-3"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{post.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {post.categoryName} · {post.status} · {post.readingTimeMinutes} min · {post.viewCount} views
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => loadForEdit(post)}
                aria-label={`Edit ${post.title}`}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(post.id, post.title)}
                aria-label={`Delete ${post.title}`}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Editor & Live Preview */}
      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Article' : 'Write New Article'}
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Estimated: {readingTime} min read
            </span>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showPreview ? 'Hide Preview' : 'Show Live Preview'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="blog-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Article Title
            </label>
            <input
              id="blog-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="blog-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              id="blog-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="blog-excerpt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Excerpt
            </label>
            <input
              id="blog-excerpt"
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="blog-tags" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tags (comma separated)
            </label>
            <input
              id="blog-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="TypeScript, Algorithms, Sales"
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label htmlFor="blog-cover" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Featured Cover Image URL
            </label>
            <input
              id="blog-cover"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload Cover'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleCoverUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Split Markdown Editor + Live Preview */}
        <div className={`grid grid-cols-1 ${showPreview ? 'lg:grid-cols-2' : ''} gap-4`}>
          <div>
            <label htmlFor="blog-md" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Markdown Source
            </label>
            <textarea
              id="blog-md"
              rows={14}
              required
              value={contentMarkdown}
              onChange={(e) => setContentMarkdown(e.target.value)}
              className="w-full p-3.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          {showPreview && (
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Live Preview
              </p>
              <div
                className="h-[346px] overflow-y-auto p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 prose-article"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="blog-status"
                checked={status === 'published'}
                onChange={() => setStatus('published')}
              />
              Published
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="blog-status"
                checked={status === 'draft'}
                onChange={() => setStatus('draft')}
              />
              Draft
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Article' : 'Save Article'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
