import { BarChart3, Eye, FileText, FolderKanban, Mail, MailWarning, Trophy } from 'lucide-react';
import type { AnalyticsOverview } from '../../types/portfolio.ts';

interface AdminOverviewProps {
  analytics: AnalyticsOverview;
  onSelectTab: (tab: string) => void;
}

export function AdminOverview({ analytics, onSelectTab }: AdminOverviewProps) {
  const maxDaily = Math.max(1, ...analytics.dailyViews.map((d) => d.count));
  const maxProj = Math.max(1, ...analytics.topProjects.map((p) => p.views));
  const maxPost = Math.max(1, ...analytics.topBlogPosts.map((b) => b.views));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Dashboard Overview &amp; Analytics
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Live statistics aggregated from database records and visitor events.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Page Views</span>
            <Eye className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {analytics.totalPageViews}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          className="p-5 text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Projects</span>
            <FolderKanban className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {analytics.totalProjects}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('blog')}
          className="p-5 text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Blog Posts</span>
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {analytics.totalBlogPosts}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          className="p-5 text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Messages</span>
            <Mail className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {analytics.totalMessages}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('messages')}
          className="p-5 text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Unread Messages</span>
            <MailWarning className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {analytics.unreadMessages}
          </p>
        </button>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Most Viewed Project</span>
            <Trophy className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            {analytics.mostViewedProject ? analytics.mostViewedProject.title : 'No views yet'}
          </p>
          {analytics.mostViewedProject && (
            <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {analytics.mostViewedProject.views} views
            </p>
          )}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Daily Visitor Activity
            </h3>
          </div>

          {analytics.dailyViews.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Visitor events will appear here as pages and projects are viewed.
            </p>
          ) : (
            <div className="mt-6 flex items-end justify-start gap-3">
              {analytics.dailyViews.map((day) => {
                const heightPct = Math.max(10, Math.round((day.count / maxDaily) * 100));
                return (
                  <div key={day.date} className="flex-1 max-w-[48px] flex flex-col items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {day.count}
                    </span>
                    <div className="w-full h-28 flex items-end bg-slate-100 dark:bg-slate-800/60 rounded-t-md overflow-hidden">
                      <div
                        className="w-full bg-blue-700 dark:bg-blue-500 rounded-t-md transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${day.date}: ${day.count} views`}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate w-full text-center">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Top Viewed Projects
            </h3>
            <div className="mt-4 space-y-3">
              {analytics.topProjects.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No projects found.</p>
              ) : (
                analytics.topProjects.map((item) => (
                  <div key={item.title}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-3">
                        {item.title}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {item.views}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                        style={{ width: `${Math.max(4, Math.round((item.views / maxProj) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Top Viewed Blog Posts
            </h3>
            <div className="mt-4 space-y-3">
              {analytics.topBlogPosts.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No blog posts found.</p>
              ) : (
                analytics.topBlogPosts.map((item) => (
                  <div key={item.title}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-3">
                        {item.title}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {item.views}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                        style={{ width: `${Math.max(4, Math.round((item.views / maxPost) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
