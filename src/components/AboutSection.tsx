import type { ProfileData } from '../types/portfolio.ts';

interface AboutSectionProps {
  profile: ProfileData;
}

export function AboutSection({ profile }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="pt-20 sm:pt-24 pb-16 sm:pb-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              About Me
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Commercial reliability paired with computer engineering study.
            </h2>
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {profile.location} · {profile.languages.join(' / ')}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
              {profile.aboutBio}
            </p>

            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Personal Strengths
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  {profile.strengths.map((strength) => (
                    <li key={strength} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                      />
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Focus &amp; Career Interests
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                    />
                    <span>Customer communication and commercial sales operations</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                    />
                    <span>IT support, troubleshooting, and office productivity tooling</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                    />
                    <span>WordPress and modern responsive web development</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0"
                    />
                    <span>Software engineering foundations in B.Sc. CSE</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
