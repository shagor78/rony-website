import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  deleteEducation,
  deleteExperience,
  upsertEducation,
  upsertExperience,
} from '../../services/portfolioService.ts';
import type { EducationItem, ExperienceItem } from '../../types/portfolio.ts';

interface AdminExperiencePanelProps {
  experiences: ExperienceItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminExperiencePanel({
  experiences,
  onRefresh,
  onNotify,
}: AdminExperiencePanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [organization, setOrganization] = useState('');
  const [designation, setDesignation] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isCurrent, setIsCurrent] = useState(true);
  const [summary, setSummary] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [achievements, setAchievements] = useState('');
  const [isEditablePlaceholder, setIsEditablePlaceholder] = useState(false);
  const [published, setPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setOrganization('');
    setDesignation('');
    setLocation('');
    setStartDate('');
    setEndDate('');
    setIsCurrent(true);
    setSummary('');
    setResponsibilities('');
    setAchievements('');
    setIsEditablePlaceholder(false);
    setPublished(true);
    setSortOrder(experiences.length + 1);
  };

  const loadForEdit = (exp: ExperienceItem) => {
    setEditingId(exp.id);
    setOrganization(exp.organization);
    setDesignation(exp.designation);
    setLocation(exp.location);
    setStartDate(exp.startDate);
    setEndDate(exp.endDate);
    setIsCurrent(exp.isCurrent);
    setSummary(exp.summary);
    setResponsibilities(exp.responsibilities.join('\n'));
    setAchievements(exp.achievements.join('\n'));
    setIsEditablePlaceholder(exp.isEditablePlaceholder);
    setPublished(exp.published);
    setSortOrder(exp.sortOrder);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertExperience(
        {
          organization,
          designation,
          location,
          startDate,
          endDate: isCurrent ? '' : endDate,
          isCurrent,
          summary,
          responsibilities: responsibilities.split('\n').map((s) => s.trim()).filter(Boolean),
          achievements: achievements.split('\n').map((s) => s.trim()).filter(Boolean),
          isEditablePlaceholder,
          sortOrder: Number(sortOrder) || 1,
          published,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Experience updated.' : 'Experience added.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteExperience(id);
      await onRefresh();
      if (editingId === id) resetForm();
      onNotify('success', `Deleted "${title}".`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Experience Management
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Add, edit, or remove work history entries shown on the public portfolio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {exp.designation}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {exp.organization} · {exp.published ? 'Published' : 'Hidden'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => loadForEdit(exp)}
                  aria-label={`Edit ${exp.designation}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(exp.id, exp.designation)}
                  aria-label={`Delete ${exp.designation}`}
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
          className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Experience' : 'Add Experience'}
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
              <label htmlFor="exp-org" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Organization
              </label>
              <input
                id="exp-org"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-desig" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Designation
              </label>
              <input
                id="exp-desig"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Start Date
              </label>
              <input
                id="exp-start"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="e.g. Jan 2025"
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="exp-end" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                End Date
              </label>
              <input
                id="exp-end"
                disabled={isCurrent}
                value={isCurrent ? 'Present' : endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} />
              Current Position
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              Published
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isEditablePlaceholder}
                onChange={(e) => setIsEditablePlaceholder(e.target.checked)}
              />
              Mark as Editable Placeholder
            </label>
          </div>

          <div>
            <label htmlFor="exp-summary" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Summary
            </label>
            <textarea
              id="exp-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="exp-resp" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Responsibilities (one per line)
            </label>
            <textarea
              id="exp-resp"
              rows={3}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="exp-ach" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Achievements (one per line)
            </label>
            <textarea
              id="exp-ach"
              rows={2}
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Experience' : 'Add Experience'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

interface AdminEducationPanelProps {
  education: EducationItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminEducationPanel({
  education,
  onRefresh,
  onNotify,
}: AdminEducationPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [institution, setInstitution] = useState('');
  const [degree, setDegree] = useState('');
  const [departmentOrGroup, setDepartmentOrGroup] = useState('');
  const [board, setBoard] = useState('');
  const [result, setResult] = useState('');
  const [yearOrStatus, setYearOrStatus] = useState('');
  const [details, setDetails] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setInstitution('');
    setDegree('');
    setDepartmentOrGroup('');
    setBoard('');
    setResult('');
    setYearOrStatus('');
    setDetails('');
    setSortOrder(education.length + 1);
    setPublished(true);
  };

  const loadForEdit = (edu: EducationItem) => {
    setEditingId(edu.id);
    setInstitution(edu.institution);
    setDegree(edu.degree);
    setDepartmentOrGroup(edu.departmentOrGroup);
    setBoard(edu.board);
    setResult(edu.result);
    setYearOrStatus(edu.yearOrStatus);
    setDetails(edu.details);
    setSortOrder(edu.sortOrder);
    setPublished(edu.published);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertEducation(
        {
          institution,
          degree,
          departmentOrGroup,
          board,
          result,
          yearOrStatus,
          details,
          sortOrder: Number(sortOrder) || 1,
          published,
        },
        editingId ?? undefined,
      );
      await onRefresh();
      resetForm();
      onNotify('success', editingId ? 'Education updated.' : 'Education added.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteEducation(id);
      await onRefresh();
      if (editingId === id) resetForm();
      onNotify('success', `Deleted "${title}".`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Education Management
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage academic degrees, institutions, boards, results, and passing years.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {education.map((edu) => (
            <div
              key={edu.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {edu.degree}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {edu.institution} · {edu.yearOrStatus}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => loadForEdit(edu)}
                  aria-label={`Edit ${edu.degree}`}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(edu.id, edu.degree)}
                  aria-label={`Delete ${edu.degree}`}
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
          className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Education' : 'Add Education'}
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
              <label htmlFor="edu-inst" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Institution
              </label>
              <input
                id="edu-inst"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="edu-deg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Degree / Certificate
              </label>
              <input
                id="edu-deg"
                required
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="edu-dept" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Department or Group
              </label>
              <input
                id="edu-dept"
                value={departmentOrGroup}
                onChange={(e) => setDepartmentOrGroup(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="edu-board" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Board
              </label>
              <input
                id="edu-board"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="edu-res" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Result / GPA
              </label>
              <input
                id="edu-res"
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="edu-year" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Year or Status
              </label>
              <input
                id="edu-year"
                required
                value={yearOrStatus}
                onChange={(e) => setYearOrStatus(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edu-details" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Additional Notes
            </label>
            <textarea
              id="edu-details"
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published
          </label>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Education' : 'Add Education'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
