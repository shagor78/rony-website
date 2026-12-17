import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { deleteSkill, upsertSkill } from '../../services/portfolioService.ts';
import type { SkillItem, TaxonomyCategory } from '../../types/portfolio.ts';

interface AdminSkillsPanelProps {
  categories: TaxonomyCategory[];
  skills: SkillItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminSkillsPanel({
  categories,
  skills,
  onRefresh,
  onNotify,
}: AdminSkillsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'scat-office');
  const [proficiency, setProficiency] = useState(75);
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategoryId(categories[0]?.id ?? 'scat-office');
    setProficiency(75);
    setIsPublic(true);
  };

  const loadForEdit = (skill: SkillItem) => {
    setEditingId(skill.id);
    setName(skill.name);
    setCategoryId(skill.categoryId);
    setProficiency(skill.proficiency);
    setIsPublic(skill.isPublic);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return;
    setSaving(true);
    try {
      await upsertSkill(
        {
          name,
          categoryId: cat.id,
          categoryName: cat.name,
          proficiency: Number(proficiency),
          isEditableEstimate: true,
          isPublic,
          sortOrder: skills.length + 1,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Skill updated.' : 'Skill added.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, skillName: string) => {
    try {
      await deleteSkill(id);
      await onRefresh();
      if (editingId === id) resetForm();
      onNotify('success', `Deleted "${skillName}".`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Skills Management
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage skills, categories, editable proficiency percentages, and public visibility.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-2.5">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {skill.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {skill.categoryName} · {skill.proficiency}% · {skill.isPublic ? 'Public' : 'Hidden'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => loadForEdit(skill)}
                  aria-label={`Edit ${skill.name}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(skill.id, skill.name)}
                  aria-label={`Delete ${skill.name}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Skill' : 'Add Skill'}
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

          <div>
            <label htmlFor="sk-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Skill Name
            </label>
            <input
              id="sk-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="sk-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              id="sk-cat"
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

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <label htmlFor="sk-prof">Estimated Proficiency</label>
              <span className="font-mono tabular-nums">{proficiency}%</span>
            </div>
            <input
              id="sk-prof"
              type="range"
              min={10}
              max={100}
              value={proficiency}
              onChange={(e) => setProficiency(Number(e.target.value))}
              className="mt-2 w-full accent-blue-700"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            Visible on public portfolio
          </label>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Skill' : 'Add Skill'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
