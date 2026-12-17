import { ArrowLeft, Download, Printer } from 'lucide-react';
import type {
  EducationItem,
  ExperienceItem,
  ProfileData,
  SkillItem,
} from '../types/portfolio.ts';

interface ResumeViewProps {
  profile: ProfileData;
  experiences: ExperienceItem[];
  education: EducationItem[];
  skills: SkillItem[];
  onDownloadPdf: () => void;
  onBack: () => void;
}

export function ResumeView({
  profile,
  experiences,
  education,
  skills,
  onDownloadPdf,
  onBack,
}: ResumeViewProps) {
  const publicSkills = skills.filter((s) => s.isPublic);
  const skillsByCat = Array.from(
    publicSkills.reduce((map, skill) => {
      const list = map.get(skill.categoryName) ?? [];
      list.push(skill.name);
      map.set(skill.categoryName, list);
      return map;
    }, new Map<string, string[]>()),
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#090d16] py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Resume</span>
            </button>
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <main className="print-sheet bg-white text-slate-900 border border-slate-200 rounded-xl p-8 sm:p-12 shadow-sm space-y-8">
          <header className="pb-6 border-b border-slate-200">
            <h1 className="font-display text-3xl font-bold text-slate-900">{profile.fullName}</h1>
            <p className="mt-1 text-base font-semibold text-blue-700">
              {profile.designation} · {profile.company}
            </p>
            <p className="mt-2 text-sm text-slate-600 tabular-nums">
              {[
                profile.location,
                profile.showPublicContact ? profile.publicPhone : '',
                profile.showPublicContact ? profile.publicEmail : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </header>

          <section>
            <h2 className="text-xs font-bold tracking-wider uppercase text-blue-700 pb-2 border-b border-slate-200">
              Professional Summary
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{profile.aboutBio}</p>
          </section>

          <section>
            <h2 className="text-xs font-bold tracking-wider uppercase text-blue-700 pb-2 border-b border-slate-200">
              Professional Experience
            </h2>
            <div className="mt-4 space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {exp.designation} — {exp.organization}
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {exp.startDate
                        ? `${exp.startDate} – ${exp.isCurrent ? 'Present' : exp.endDate || 'Present'}`
                        : exp.isCurrent
                          ? 'Current Role'
                          : ''}
                    </span>
                  </div>
                  {exp.summary && (
                    <p className="mt-1 text-sm text-slate-700">{exp.summary}</p>
                  )}
                  {exp.responsibilities.length > 0 && (
                    <ul className="mt-1.5 list-disc pl-5 space-y-1 text-sm text-slate-700">
                      {exp.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xs font-bold tracking-wider uppercase text-blue-700 pb-2 border-b border-slate-200">
              Education
            </h2>
            <div className="mt-4 space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {edu.degree} — {edu.institution}
                    </h3>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {[edu.departmentOrGroup, edu.board, edu.result ? `Result: ${edu.result}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600 tabular-nums">
                    {edu.yearOrStatus}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xs font-bold tracking-wider uppercase text-blue-700 pb-2 border-b border-slate-200">
              Skills &amp; Strengths
            </h2>
            <div className="mt-3 space-y-1.5 text-sm text-slate-700">
              {skillsByCat.map(([cat, names]) => (
                <p key={cat}>
                  <strong className="text-slate-900">{cat}:</strong> {names.join(', ')}
                </p>
              ))}
              {profile.languages.length > 0 && (
                <p>
                  <strong className="text-slate-900">Languages:</strong>{' '}
                  {profile.languages.join(', ')}
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
