import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Eye, FolderGit2, Github, Search, Star, X } from 'lucide-react';
import type { GitHubRepoItem, ProjectItem, TaxonomyCategory } from '../types/portfolio.ts';
import { filterProjects, isValidSafeUrl } from '../utils/portfolioLogic.ts';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  categories: TaxonomyCategory[];
  githubUsername: string;
  onProjectViewed: (project: ProjectItem) => void;
}

export function ProjectsSection({
  projects,
  categories,
  githubUsername,
  onProjectViewed,
}: ProjectsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [repos, setRepos] = useState<GitHubRepoItem[]>([]);
  const [reposLoading, setReposLoading] = useState(false);
  const [reposError, setReposError] = useState('');

  const filtered = useMemo(
    () => filterProjects(projects, searchQuery, selectedCategory),
    [projects, searchQuery, selectedCategory],
  );

  useEffect(() => {
    const cleanUser = githubUsername.trim();
    if (!cleanUser) {
      setRepos([]);
      setReposError('');
      return;
    }

    let cancelled = false;
    setReposLoading(true);
    setReposError('');
    fetch(`/api/github/${encodeURIComponent(cleanUser)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Could not load GitHub repositories.');
        }
        return res.json() as Promise<{ repos: GitHubRepoItem[] }>;
      })
      .then((data) => {
        if (!cancelled) setRepos(data.repos || []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setReposError(err instanceof Error ? err.message : 'GitHub fetch failed.');
        }
      })
      .finally(() => {
        if (!cancelled) setReposLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [githubUsername]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveProject(null);
    };
    if (activeProject) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject]);

  const handleOpenProject = (project: ProjectItem) => {
    setActiveProject(project);
    onProjectViewed(project);
  };

  return (
    <section
      id="projects"
      className="py-16 sm:py-20 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Projects Showcase
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Selected builds &amp; editable portfolio demonstrations
            </h2>
          </div>

          <div className="w-full lg:w-72 relative">
            <label htmlFor="project-search" className="sr-only">
              Search projects
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="project-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects or stack..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit max-w-full">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            All Projects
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

        {/* Projects Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-600 dark:text-slate-400">
              No projects match your current search or category filter.
            </div>
          ) : (
            filtered.map((project) => (
              <article
                key={project.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                    {project.thumbnailUrl && isValidSafeUrl(project.thumbnailUrl) ? (
                      <img
                        src={project.thumbnailUrl}
                        alt={project.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                        <FolderGit2 className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
                        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                          {project.title}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{project.categoryName}</span>
                      {project.isDemoContent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Editable Demo Content
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        {project.viewCount} views
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>

                    {project.technologies.length > 0 && (
                      <p className="mt-4 text-xs font-mono text-slate-500 dark:text-slate-400">
                        {project.technologies.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenProject(project)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    View Project Details
                  </button>

                  <div className="flex items-center gap-4 text-xs font-medium">
                    {project.githubUrl && isValidSafeUrl(project.githubUrl) && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        <Github className="w-4 h-4" aria-hidden="true" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {project.demoUrl && isValidSafeUrl(project.demoUrl) && (
                      <a
                        href={project.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        <span>Live Demo</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Conditional GitHub Repository Showcase */}
        {githubUsername.trim() && (
          <div className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                  GitHub Repositories
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Live public repositories for @{githubUsername.trim()}
                </p>
              </div>
              <a
                href={`https://github.com/${encodeURIComponent(githubUsername.trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <Github className="w-4 h-4" aria-hidden="true" />
                <span>View Profile</span>
              </a>
            </div>

            {reposLoading && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 animate-pulse"
                  />
                ))}
              </div>
            )}

            {reposError && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">{reposError}</p>
            )}

            {!reposLoading && !reposError && repos.length > 0 && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-500 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <h4 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {repo.name}
                      </h4>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {repo.description || 'No repository description provided.'}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>{repo.language || 'Code'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        {repo.stargazers_count}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Project Detail Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {activeProject.thumbnailUrl && isValidSafeUrl(activeProject.thumbnailUrl) && (
              <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                <img
                  src={activeProject.thumbnailUrl}
                  alt={activeProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeProject.categoryName}
                    {activeProject.isDemoContent ? ' · Editable Demo Content' : ''}
                  </p>
                  <h3
                    id="project-modal-title"
                    className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100"
                  >
                    {activeProject.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  aria-label="Close project details"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {activeProject.description}
              </p>

              {activeProject.technologies.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Technologies
                  </p>
                  <p className="mt-1 text-sm font-mono text-slate-800 dark:text-slate-200">
                    {activeProject.technologies.join(' · ')}
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {activeProject.githubUrl && isValidSafeUrl(activeProject.githubUrl) && (
                  <a
                    href={activeProject.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Github className="w-4 h-4" aria-hidden="true" />
                    <span>GitHub Repository</span>
                  </a>
                )}
                {activeProject.demoUrl && isValidSafeUrl(activeProject.demoUrl) && (
                  <a
                    href={activeProject.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>Open Live Demo</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
