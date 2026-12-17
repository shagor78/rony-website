import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import type { ExperienceItem } from '../types/portfolio.ts';

interface ExperienceSectionProps {
  experiences: ExperienceItem[];
}

export function ExperienceSection({ experiences }: ExperienceSectionProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (experiences[0]) init[experiences[0].id] = true;
    return init;
  });

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="experience"
      className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
            Professional Experience
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Work history and organizational responsibilities
          </h2>
        </div>

        <div className="mt-10 relative space-y-6">
          {experiences.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-400">
              No published experience entries yet. Add entries in the Admin Dashboard.
            </div>
          ) : (
            experiences.map((exp) => {
              const isOpen = Boolean(expandedIds[exp.id]);
              const dateRange = exp.startDate
                ? `${exp.startDate} – ${exp.isCurrent ? 'Present' : exp.endDate || 'Present'}`
                : exp.isCurrent
                  ? 'Current Position · Dates configurable in Admin'
                  : 'Dates configurable in Admin';

              return (
                <article
                  key={exp.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(exp.id)}
                    aria-expanded={isOpen}
                    className="w-full p-6 text-left flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Briefcase className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                          {exp.designation}
                        </h3>
                        <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                          {exp.organization}
                          {exp.location ? ` · ${exp.location}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {dateRange}
                          {exp.isEditablePlaceholder ? ' · Editable placeholder' : ''}
                        </p>
                      </div>
                    </div>
                    <span className="p-2 rounded-lg text-slate-500 dark:text-slate-400 shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-5"
                      >
                        {exp.summary && (
                          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            {exp.summary}
                          </p>
                        )}

                        {exp.responsibilities.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              Responsibilities
                            </h4>
                            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                              {exp.responsibilities.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {exp.achievements.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              Achievements &amp; Notes
                            </h4>
                            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                              {exp.achievements.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
