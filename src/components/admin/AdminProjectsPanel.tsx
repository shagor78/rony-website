import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { deleteProject, upsertProject } from '../../services/portfolioService.ts';
import type { ProjectItem, TaxonomyCategory } from '../../types/portfolio.ts';
import { slugify } from '../../utils/portfolioLogic.ts';
import { uploadValidatedImage } from './AdminProfilePanel.tsx';

interface AdminProjectsPanelProps {
  categories: TaxonomyCategory[];
  projects: ProjectItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminProjectsPanel({
  categories,
  projects,
  onRefresh,
  onNotify,
}: AdminProjectsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'pcat-web');
  const [technologiesText, setTechnologiesText] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [isDemoContent, setIsDemoContent] = useState(false);
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSummary('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? 'pcat-web');
    setTechnologiesText('');
    setThumbnailUrl('');
    setGithubUrl('');
    setDemoUrl('');
    setIsDemoContent(false);
    setPublished(true);
  };

  const loadForEdit = (proj: ProjectItem) => {
    setEditingId(proj.id);
    setTitle(proj.title);
    setSummary(proj.summary);
    setDescription(proj.description);
    setCategoryId(proj.categoryId);
    setTechnologiesText(proj.technologies.join(', '));
    setThumbnailUrl(proj.thumbnailUrl);
    setGithubUrl(proj.githubUrl);
    setDemoUrl(proj.demoUrl);
    setIsDemoContent(proj.isDemoContent);
    setPublished(proj.published);
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadValidatedImage(file);
      setThumbnailUrl(url);
      onNotify('success', 'Project thumbnail uploaded.');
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
      await upsertProject(
        {
          title,
          slug: slugify(title),
          summary,
          description,
          categoryId: cat.id,
          categoryName: cat.name,
          technologies: technologiesText.split(',').map((t) => t.trim()).filter(Boolean),
          thumbnailUrl,
          githubUrl,
          demoUrl,
          isDemoContent,
          published,
          viewCount: 0,
          sortOrder: projects.length + 1,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Project updated.' : 'Project created.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (proj: ProjectItem) => {
    try {
      await upsertProject(
        {
          ...proj,
          published: !proj.published,
        },
        proj.id,
      );
      await onRefresh();
      onNotify('success', `${proj.title} ${!proj.published ? 'published' : 'unpublished'}.`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async (id: string, projTitle: string) => {
    try {
      await deleteProject(id);
      await onRefresh();
      if (editingId === id) resetForm();
      onNotify('success', `Deleted "${projTitle}".`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Project Management
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Create, edit, publish/unpublish, and upload thumbnails for portfolio projects.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {proj.categoryName} · {proj.viewCount} views · {proj.published ? 'Published' : 'Draft'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadForEdit(proj)}
                    aria-label={`Edit ${proj.title}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(proj.id, proj.title)}
                    aria-label={`Delete ${proj.title}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleTogglePublish(proj)}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                {proj.published ? 'Unpublish' : 'Publish'}
              </button>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Project' : 'New Project'}
            </h3>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prj-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Project Title
              </label>
              <input
                id="prj-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prj-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                id="prj-cat"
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

          <div>
            <label htmlFor="prj-sum" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Short Summary
            </label>
            <input
              id="prj-sum"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prj-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Detailed Description
            </label>
            <textarea
              id="prj-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prj-tech" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Technologies (comma separated)
            </label>
            <input
              id="prj-tech"
              value={technologiesText}
              onChange={(e) => setTechnologiesText(e.target.value)}
              placeholder="React, TypeScript, Tailwind CSS"
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label htmlFor="prj-thumb" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Thumbnail URL
              </label>
              <input
                id="prj-thumb"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 w-fit">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload Thumbnail'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prj-gh" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                GitHub URL
              </label>
              <input
                id="prj-gh"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="prj-demo" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Live Demo URL
              </label>
              <input
                id="prj-demo"
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              Published
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isDemoContent}
                onChange={(e) => setIsDemoContent(e.target.checked)}
              />
              Mark as Editable Demo Content
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Project' : 'Create Project'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
