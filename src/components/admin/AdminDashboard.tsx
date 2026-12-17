import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  FileText,
  FolderKanban,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  Sliders,
  UserCircle,
  UserPlus,
} from 'lucide-react';
import {
  fetchAdminDashboardData,
  fetchAuthStatus,
  loginAdmin,
  logoutAdmin,
  setupInitialAdmin,
  type AdminDashboardData,
  type AuthStatusResponse,
} from '../../services/portfolioService.ts';
import { aggregateAnalytics } from '../../utils/portfolioLogic.ts';
import { AdminBlogPanel } from './AdminBlogPanel.tsx';
import { AdminMessagesPanel } from './AdminMessagesPanel.tsx';
import { AdminOverview } from './AdminOverview.tsx';
import { AdminProfilePanel } from './AdminProfilePanel.tsx';
import { AdminProjectsPanel } from './AdminProjectsPanel.tsx';
import { AdminSkillsPanel } from './AdminSkillsPanel.tsx';
import { AdminEducationPanel, AdminExperiencePanel } from './AdminTimelinePanel.tsx';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onDataChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Sliders },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'blog', label: 'Blog', icon: FileText },
  { id: 'messages', label: 'Messages', icon: Mail },
];

export function AdminDashboard({
  onBackToSite,
  onDataChanged,
  onNotify,
}: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  // Auth form fields
  const [email, setEmail] = useState('ronitalukdar286@gmail.com');
  const [name, setName] = useState('MD. RONI');
  const [password, setPassword] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const result = await fetchAdminDashboardData();
      setData(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load admin data.';
      onNotify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const checkSession = async () => {
    setCheckingAuth(true);
    try {
      const status = await fetchAuthStatus();
      setAuthStatus(status);
      if (status.authenticated) {
        await loadDashboard();
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unable to check admin session.');
    } finally {
      setCheckingAuth(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const isFirstRunSetup = Boolean(authStatus && !authStatus.hasAdmin && !authStatus.envConfigured);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmittingAuth(true);

    try {
      if (isFirstRunSetup) {
        const res = await setupInitialAdmin({
          email: email.trim(),
          name: name.trim() || 'MD. RONI',
          password,
        });
        setAuthStatus({
          hasAdmin: true,
          envConfigured: false,
          authenticated: true,
          admin: res.admin,
        });
        onNotify('success', 'Admin account created and signed in.');
      } else {
        const res = await loginAdmin({
          email: email.trim(),
          password,
        });
        setAuthStatus((prev) => ({
          hasAdmin: prev?.hasAdmin ?? true,
          envConfigured: prev?.envConfigured ?? false,
          authenticated: true,
          admin: res.admin,
        }));
        onNotify('success', 'Signed in to Admin Dashboard.');
      }

      setPassword('');
      await loadDashboard();
      await onDataChanged();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setAuthError(msg);
      onNotify('error', msg);
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = () => {
    logoutAdmin();
    setData(null);
    setPassword('');
    setAuthStatus((prev) =>
      prev
        ? { ...prev, authenticated: false, admin: null }
        : { hasAdmin: true, envConfigured: false, authenticated: false, admin: null },
    );
    onNotify('success', 'Signed out of Admin Dashboard.');
  };

  const refreshAll = async () => {
    await loadDashboard();
    await onDataChanged();
  };

  const analytics = useMemo(() => {
    if (!data) return null;
    return aggregateAnalytics(
      data.pageViews,
      data.projectViews,
      data.projects,
      data.blogPosts,
      data.messages,
    );
  }, [data]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16]">
        <p className="text-sm text-slate-600 dark:text-slate-400">Checking admin session...</p>
      </div>
    );
  }

  if (!authStatus?.authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16] px-4 py-10">
        <div className="max-w-md w-full p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 flex items-center justify-center">
            {isFirstRunSetup ? (
              <UserPlus className="w-6 h-6 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            ) : (
              <Lock className="w-6 h-6 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            )}
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isFirstRunSetup ? 'Create Admin Account' : 'Admin Dashboard Sign-In'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isFirstRunSetup
                ? "First-time setup for MD. RONI's portfolio CMS. Choose an administrator email and password (saved securely with bcrypt)."
                : "Sign in with your administrator email and password to manage MD. RONI's portfolio, blog articles, and visitor messages."}
            </p>
          </div>

          {authError && (
            <p
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              {authError}
            </p>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isFirstRunSetup && (
              <div>
                <label
                  htmlFor="admin-name"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Admin Display Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={6}
                autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                placeholder={isFirstRunSetup ? 'Minimum 6 characters' : 'Enter password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submittingAuth
                ? isFirstRunSetup
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isFirstRunSetup
                  ? 'Create Admin & Open Console'
                  : 'Sign In to Admin Console'}
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Public Portfolio</span>
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div>
          <div className="px-3 py-2 flex items-center justify-between">
            <div>
              <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Admin Console
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                {authStatus.admin?.email || email}
              </p>
            </div>
          </div>

          <nav aria-label="Admin sections" className="mt-4 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex-1 lg:w-full inline-flex items-center justify-center lg:justify-start gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Public Portfolio</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex-1 lg:w-full inline-flex items-center justify-center lg:justify-start gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full">
        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-8 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          </div>
        ) : data ? (
          <>
            {activeTab === 'overview' && analytics && (
              <AdminOverview analytics={analytics} onSelectTab={setActiveTab} />
            )}
            {activeTab === 'profile' && (
              <AdminProfilePanel profile={data.profile} onSaved={refreshAll} onNotify={onNotify} />
            )}
            {activeTab === 'experience' && (
              <AdminExperiencePanel
                experiences={data.experiences}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'education' && (
              <AdminEducationPanel
                education={data.education}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'skills' && (
              <AdminSkillsPanel
                categories={data.skillCategories}
                skills={data.skills}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'projects' && (
              <AdminProjectsPanel
                categories={data.projectCategories}
                projects={data.projects}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'blog' && (
              <AdminBlogPanel
                categories={data.blogCategories}
                posts={data.blogPosts}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
            {activeTab === 'messages' && (
              <AdminMessagesPanel
                messages={data.messages}
                onRefresh={refreshAll}
                onNotify={onNotify}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
