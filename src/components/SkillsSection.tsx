import { useMemo, useState } from 'react';
import type { SkillItem, TaxonomyCategory } from '../types/portfolio.ts';

interface SkillsSectionProps {
  categories: TaxonomyCategory[];
  skills: SkillItem[];
}

export function SkillsSection({ categories, skills }: SkillsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const groupedCategories = useMemo(() => {
    const visibleSkills = skills.filter((s) => s.isPublic);
    const cats = categories.length > 0
      ? categories
      : Array.from(
          new Map(visibleSkills.map((s) => [s.categoryId, { id: s.categoryId, name: s.categoryName, slug: s.categoryId, sortOrder: 0 }])).values(),
        );

    return cats
      .filter((c) => selectedCategory === 'all' || c.id === selectedCategory || c.slug === selectedCategory)
      .map((cat) => ({
        category: cat,
        items: visibleSkills.filter((s) => s.categoryId === cat.id || s.categoryName === cat.name),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, skills, selectedCategory]);

  return (
    <section
      id="skills"
      className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Skills &amp; Competencies
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Technical tools, office software &amp; interpersonal strengths
            </h2>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Proficiency indicators represent editable self-estimates configurable in the Admin Dashboard, not standardized test scores.
            </p>
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="mt-8 flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit max-w-full">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Category Cards Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groupedCategories.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-400">
              No public skills found in this category.
            </div>
          ) : (
            groupedCategories.map(({ category, items }) => (
              <div
                key={category.id}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {category.name}
                    </h3>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {items.length} {items.length === 1 ? 'skill' : 'skills'}
                    </span>
                  </div>

                  <div className="mt-5 space-y-4">
                    {items.map((skill) => (
                      <div key={skill.id}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {skill.name}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {skill.proficiency}%
                          </span>
                        </div>
                        <div
                          className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                          role="progressbar"
                          aria-valuenow={skill.proficiency}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${skill.name} self-estimated proficiency`}
                        >
                          <div
                            className="h-full rounded-full bg-blue-700 dark:bg-blue-500 transition-all duration-300"
                            style={{ width: `${Math.max(0, Math.min(100, skill.proficiency))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
