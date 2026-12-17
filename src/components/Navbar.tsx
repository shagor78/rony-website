import { useEffect, useState } from 'react';
import { Home, Menu, Moon, Sun, X, Download } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme.ts';

interface NavbarProps {
  brandName: string;
  activeSection: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onDownloadCv: () => void;
  onNavigateSection: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'education', label: 'Education' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'blog', label: 'Blog' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({
  brandName,
  activeSection,
  theme,
  onToggleTheme,
  onDownloadCv,
  onNavigateSection,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (id: string) => {
    setDrawerOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#030b1f]/95 backdrop-blur-md border-b border-slate-200 dark:border-sky-500/15 no-print">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Geometric R monogram + Brand Name */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <svg
            viewBox="0 0 36 36"
            className="w-7 h-7 shrink-0 text-sky-500"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M7 6h12.5c4.6 0 8 2.9 8 7.3 0 3.4-2.1 5.9-5.3 6.8L28.5 30h-5.6l-5.6-9.2H12.2V30H7V6zm5.2 4.6v6h6.8c2.1 0 3.4-1.1 3.4-3s-1.3-3-3.4-3h-6.8z"
              fill="currentColor"
            />
          </svg>
          <span>{brandName}</span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  isActive
                    ? 'text-blue-700 dark:text-sky-400 border-blue-700 dark:border-sky-400'
                    : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.id === 'home' && <Home className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme switcher + mobile menu toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-full border border-slate-200 dark:border-sky-500/25 bg-slate-100 dark:bg-[#081738] text-slate-700 dark:text-sky-300 hover:bg-slate-200 dark:hover:bg-[#0d224f] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2.5 rounded-lg border border-slate-200 dark:border-sky-500/25 bg-white dark:bg-[#081738] text-slate-700 dark:text-slate-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 top-16 z-50 bg-slate-950/60 backdrop-blur-xs">
          <nav
            aria-label="Mobile navigation"
            className="bg-white dark:bg-[#04102b] border-b border-slate-200 dark:border-sky-500/20 px-6 py-5 flex flex-col gap-1 shadow-xl"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  className={`px-3 py-3 rounded-lg text-base font-medium transition-colors min-h-[44px] flex items-center ${
                    isActive
                      ? 'bg-blue-50 dark:bg-sky-500/15 text-blue-700 dark:text-sky-400'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onDownloadCv();
                }}
                className="w-full py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold flex items-center justify-center gap-2 min-h-[44px]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download CV</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
