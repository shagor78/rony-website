import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection.tsx';
import { BlogSection } from './components/BlogSection.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { EducationSection } from './components/EducationSection.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ExperienceSection } from './components/ExperienceSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { NotFoundPage } from './components/NotFoundPage.tsx';
import { ProjectsSection } from './components/ProjectsSection.tsx';
import { ResumeView } from './components/ResumeView.tsx';
import { SkeletonPortfolio } from './components/SkeletonPortfolio.tsx';
import { SkillsSection } from './components/SkillsSection.tsx';
import { ToastContainer, type ToastItem } from './components/Toast.tsx';
import { useTheme } from './hooks/useTheme.ts';

const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard })),
);
import {
  fetchPublicPortfolio,
  trackPageView,
  trackProjectView,
  type PortfolioSnapshot,
} from './services/portfolioService.ts';
import type { BlogPostItem, ProjectItem } from './types/portfolio.ts';
import { generateCvPdf } from './utils/pdfResume.ts';

type RouteView = 'home' | 'resume' | 'admin' | 'notfound';

function parseRoute(pathname: string): RouteView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  if (clean === '/resume') return 'resume';
  if (clean === '/admin') return 'admin';
  return 'notfound';
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [route, setRoute] = useState<RouteView>(() => parseRoute(window.location.pathname));
  const [portfolio, setPortfolio] = useState<PortfolioSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeSection, setActiveSection] = useState('home');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadPortfolio = useCallback(async () => {
    try {
      const data = await fetchPublicPortfolio();
      setPortfolio(data);
      setLoadError('');
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load portfolio data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigateTo = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Track initial public page view once per session path
  useEffect(() => {
    if (route === 'home' || route === 'resume') {
      const key = `pv_sent_${route}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        trackPageView(route === 'home' ? '/' : '/resume', 'page');
      }
    }
  }, [route]);

  // Active section scroll spy
  useEffect(() => {
    if (route !== 'home' || !portfolio) return;
    const sectionIds = ['home', 'about', 'experience', 'education', 'skills', 'projects', 'blog', 'contact'];
    const onScroll = () => {
      const scrollPos = window.scrollY + 120;
      let current = 'home';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [route, portfolio]);

  const handleNavigateSection = (sectionId: string) => {
    if (route !== 'home') {
      navigateTo('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    setActiveSection(sectionId);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDownloadCv = () => {
    if (!portfolio) return;
    generateCvPdf(
      portfolio.profile,
      portfolio.experiences,
      portfolio.education,
      portfolio.skills,
    );
    notify('success', 'CV PDF downloaded.');
  };

  const handleProjectViewed = (project: ProjectItem) => {
    trackProjectView(project);
    setPortfolio((prev) =>
      prev
        ? {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === project.id ? { ...p, viewCount: p.viewCount + 1 } : p,
            ),
          }
        : prev,
    );
  };

  const handleBlogViewed = (post: BlogPostItem) => {
    trackPageView(`/blog/${post.slug}`, 'blog', post.id);
    setPortfolio((prev) =>
      prev
        ? {
            ...prev,
            blogPosts: prev.blogPosts.map((b) =>
              b.id === post.id ? { ...b, viewCount: b.viewCount + 1 } : b,
            ),
          }
        : prev,
    );
  };

  return (
    <ErrorBoundary>
      {route === 'admin' ? (
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16] text-sm text-slate-600 dark:text-slate-400">
              Loading Admin Portal...
            </div>
          }
        >
          <AdminDashboard
            onBackToSite={() => navigateTo('/')}
            onDataChanged={loadPortfolio}
            onNotify={notify}
          />
        </Suspense>
      ) : route === 'notfound' ? (
        <NotFoundPage onGoHome={() => navigateTo('/')} />
      ) : loading ? (
        <SkeletonPortfolio />
      ) : loadError || !portfolio ? (
        <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16] px-6">
          <div className="max-w-md w-full p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Unable to load portfolio
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {loadError || 'Database connection unavailable.'}
            </p>
            <button
              type="button"
              onClick={loadPortfolio}
              className="mt-5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white"
            >
              Retry
            </button>
          </div>
        </main>
      ) : route === 'resume' ? (
        <ResumeView
          profile={portfolio.profile}
          experiences={portfolio.experiences}
          education={portfolio.education}
          skills={portfolio.skills}
          onDownloadPdf={handleDownloadCv}
          onBack={() => navigateTo('/')}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100">
          <Navbar
            brandName={portfolio.profile.fullName}
            activeSection={activeSection}
            theme={theme}
            onToggleTheme={toggleTheme}
            onDownloadCv={handleDownloadCv}
            onNavigateSection={handleNavigateSection}
          />

          <main>
            <HeroSection
              profile={portfolio.profile}
              experienceCount={portfolio.experiences.length}
              educationCount={portfolio.education.length}
              projectCount={portfolio.projects.length}
              onDownloadCv={handleDownloadCv}
              onOpenResume={() => navigateTo('/resume')}
              onContactClick={() => handleNavigateSection('contact')}
            />
            <AboutSection profile={portfolio.profile} />
            <ExperienceSection experiences={portfolio.experiences} />
            <EducationSection education={portfolio.education} />
            <SkillsSection categories={portfolio.skillCategories} skills={portfolio.skills} />
            <ProjectsSection
              projects={portfolio.projects}
              categories={portfolio.projectCategories}
              githubUsername={portfolio.profile.githubUsername}
              onProjectViewed={handleProjectViewed}
            />
            <BlogSection
              posts={portfolio.blogPosts}
              categories={portfolio.blogCategories}
              onBlogViewed={handleBlogViewed}
            />
            <ContactSection profile={portfolio.profile} onNotify={notify} />
          </main>

          <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-8 no-print">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <p>
                &copy; {new Date().getFullYear()} {portfolio.profile.fullName} · {portfolio.profile.company}
              </p>
              <div className="flex items-center gap-5">
                <a
                  href="/resume"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo('/resume');
                  }}
                  className="hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Printable Resume
                </a>
              </div>
            </div>
          </footer>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ErrorBoundary>
  );
}
