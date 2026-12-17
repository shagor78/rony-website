import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, ChevronDown, ChevronUp } from 'lucide-react';
import type { EducationItem } from '../types/portfolio.ts';

interface EducationSectionProps {
  education: EducationItem[];
}

export function EducationSection({ education }: EducationSectionProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const item of education) init[item.id] = false;
    if (education[0]) init[education[0].id] = true;
    return init;
  });

  const toggle = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="education"
      className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
            Academic Background
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Education timeline &amp; technical qualifications
          </h2>
        </div>

        <div className="mt-10 space-y-5">
          {education.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-400">
              No education entries published yet.
            </div>
          ) : (
            education.map((edu) => {
              const isOpen = Boolean(expandedIds[edu.id]);
              return (
                <article
                  key={edu.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggle(edu.id)}
                    aria-expanded={isOpen}
                    className="w-full p-6 text-left flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                        <GraduationCap className="w-5 h-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                            {edu.degree}
                          </h3>
                          <span className="text-xs font-mono font-medium text-blue-700 dark:text-blue-400 tabular-nums">
                            {edu.yearOrStatus}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                          {edu.institution}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {[edu.departmentOrGroup, edu.board, edu.result ? `Result: ${edu.result}` : '']
                            .filter(Boolean)
                            .join(' · ')}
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
                        className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm"
                      >
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Department / Group
                          </p>
                          <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                            {edu.departmentOrGroup || 'General'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Board / Institution Type
                          </p>
                          <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                            {edu.board || 'University'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Result / Status
                          </p>
                          <p className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                            {edu.result || edu.yearOrStatus}
                          </p>
                        </div>
                        {edu.details && (
                          <p className="sm:col-span-3 text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                            {edu.details}
                          </p>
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
