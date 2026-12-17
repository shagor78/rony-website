import { useState, type FormEvent } from 'react';
import { Globe, Mail, MapPin, Phone, Send } from 'lucide-react';
import type { ProfileData } from '../types/portfolio.ts';
import { submitContactMessage } from '../services/portfolioService.ts';
import { isValidSafeUrl, validateContactForm } from '../utils/portfolioLogic.ts';

interface ContactSectionProps {
  profile: ProfileData;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function ContactSection({ profile, onNotify }: ContactSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateContactForm({
      fullName,
      email,
      subject,
      message,
      honeypot,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      onNotify('error', 'Please review the highlighted contact form fields.');
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      await submitContactMessage({ fullName, email, subject, message, honeypot });
      setFullName('');
      setEmail('');
      setSubject('');
      setMessage('');
      onNotify('success', 'Your message has been sent and stored securely.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send message.';
      onNotify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const hasSocialLinks =
    (profile.linkedinUrl && isValidSafeUrl(profile.linkedinUrl)) ||
    (profile.facebookUrl && isValidSafeUrl(profile.facebookUrl)) ||
    (profile.websiteUrl && isValidSafeUrl(profile.websiteUrl)) ||
    Boolean(profile.githubUsername.trim());

  return (
    <section id="contact" className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Contact Details */}
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              Contact
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Get in touch directly
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Send an inquiry regarding commercial sales coordination, IT support, web development, or academic collaboration.
            </p>

            {profile.showPublicContact && (
              <div className="mt-8 space-y-4 text-sm">
                {profile.publicPhone && (
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
                    <Phone className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <a href={`tel:${profile.publicPhone}`} className="font-mono tabular-nums hover:underline">
                      {profile.publicPhone}
                    </a>
                  </div>
                )}
                {profile.publicEmail && (
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
                    <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <a href={`mailto:${profile.publicEmail}`} className="hover:underline break-all">
                      {profile.publicEmail}
                    </a>
                  </div>
                )}
                {profile.location && (
                  <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
                    <MapPin className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
                    <span>{profile.location}</span>
                  </div>
                )}
              </div>
            )}

            {hasSocialLinks && (
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Configured Profiles
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm font-medium">
                  {profile.githubUsername.trim() && (
                    <a
                      href={`https://github.com/${encodeURIComponent(profile.githubUsername.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      GitHub
                    </a>
                  )}
                  {profile.linkedinUrl && isValidSafeUrl(profile.linkedinUrl) && (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      LinkedIn
                    </a>
                  )}
                  {profile.facebookUrl && isValidSafeUrl(profile.facebookUrl) && (
                    <a
                      href={profile.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Facebook
                    </a>
                  )}
                  {profile.websiteUrl && isValidSafeUrl(profile.websiteUrl) && (
                    <a
                      href={profile.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Website</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5"
            >
              {/* Hidden spam honeypot field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website-hp">Leave this field empty</label>
                <input
                  id="contact-website-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-fullName"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    Full Name
                  </label>
                  <input
                    id="contact-fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Topic of your inquiry"
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {errors.subject && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.subject}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
