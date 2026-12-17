import { useMemo, useState } from 'react';
import { Check, MailOpen, Search, Trash2 } from 'lucide-react';
import { deleteContactMessage, toggleMessageRead } from '../../services/portfolioService.ts';
import type { ContactMessageItem } from '../../types/portfolio.ts';

interface AdminMessagesPanelProps {
  messages: ContactMessageItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AdminMessagesPanel({
  messages,
  onRefresh,
  onNotify,
}: AdminMessagesPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q),
    );
  }, [messages, searchQuery]);

  const handleToggleRead = async (msg: ContactMessageItem) => {
    try {
      await toggleMessageRead(msg.id, !msg.isRead);
      await onRefresh();
      onNotify('success', `Marked message as ${!msg.isRead ? 'read' : 'unread'}.`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteContactMessage(id);
      await onRefresh();
      onNotify('success', 'Message deleted.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Message Inbox
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Private contact submissions readable only by authenticated admins.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="msg-search" className="sr-only">
            Search messages
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="msg-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sender, subject..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-600 dark:text-slate-400">
          {messages.length === 0 ? 'No contact messages received yet.' : 'No messages match your search.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg) => (
            <article
              key={msg.id}
              className={`p-5 rounded-xl border bg-white dark:bg-slate-900 ${
                msg.isRead
                  ? 'border-slate-200 dark:border-slate-800'
                  : 'border-blue-300 dark:border-blue-800'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                      {msg.fullName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <a href={`mailto:${msg.email}`} className="text-blue-700 dark:text-blue-400 hover:underline">
                      {msg.email}
                    </a>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(msg.createdAt).toLocaleString()}
                    </span>
                    {!msg.isRead && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-blue-700 dark:text-blue-400">Unread</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                    {msg.subject}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleRead(msg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {msg.isRead ? <MailOpen className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                    <span>{msg.isRead ? 'Mark Unread' : 'Mark Read'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    aria-label={`Delete message from ${msg.fullName}`}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {msg.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
