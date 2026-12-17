import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Upload } from 'lucide-react';
import { getAdminToken, saveProfile } from '../../services/portfolioService.ts';
import type { ProfileData } from '../../types/portfolio.ts';

interface AdminProfilePanelProps {
  profile: ProfileData;
  onSaved: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export async function uploadValidatedImage(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Only PNG, JPEG, and WebP images are allowed.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Image size must be 2 MB or smaller.');
  }

  const token = getAdminToken();
  if (!token) throw new Error('Sign in required to upload images.');

  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const resp = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ mimeType: file.type, dataBase64 }),
  });

  const data = (await resp.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!resp.ok || !data.url) {
    throw new Error(data.error || 'Image upload failed.');
  }
  return data.url;
}

export function AdminProfilePanel({ profile, onSaved, onNotify }: AdminProfilePanelProps) {
  const [form, setForm] = useState<ProfileData>(profile);
  const [typingText, setTypingText] = useState(profile.typingRoles.join('\n'));
  const [strengthsText, setStrengthsText] = useState(profile.strengths.join('\n'));
  const [languagesText, setLanguagesText] = useState(profile.languages.join(', '));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadValidatedImage(file);
      setForm((prev) => ({ ...prev, avatarUrl: url }));
      onNotify('success', 'Profile photo uploaded. Click Save Profile to apply.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        ...form,
        typingRoles: typingText.split('\n').map((s) => s.trim()).filter(Boolean),
        strengths: strengthsText.split('\n').map((s) => s.trim()).filter(Boolean),
        languages: languagesText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      await onSaved();
      onNotify('success', 'Profile saved successfully.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Profile Management
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Update identity, biography, profile image, contact info, and GitHub/social URLs.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-60"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </div>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="prof-name" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Full Name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-desig" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Professional Designation
          </label>
          <input
            id="prof-desig"
            type="text"
            required
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-company" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Company
          </label>
          <input
            id="prof-company"
            type="text"
            required
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-location" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Location
          </label>
          <input
            id="prof-location"
            type="text"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="prof-hero" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Hero Introduction
          </label>
          <textarea
            id="prof-hero"
            rows={2}
            required
            value={form.heroSummary}
            onChange={(e) => setForm({ ...form, heroSummary: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="prof-bio" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            About Biography
          </label>
          <textarea
            id="prof-bio"
            rows={4}
            required
            value={form.aboutBio}
            onChange={(e) => setForm({ ...form, aboutBio: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Public Phone
          </label>
          <input
            id="prof-phone"
            type="text"
            value={form.publicPhone}
            onChange={(e) => setForm({ ...form, publicPhone: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-email" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Public Email
          </label>
          <input
            id="prof-email"
            type="email"
            value={form.publicEmail}
            onChange={(e) => setForm({ ...form, publicEmail: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-2 flex items-center gap-3">
          <input
            id="prof-show-contact"
            type="checkbox"
            checked={form.showPublicContact}
            onChange={(e) => setForm({ ...form, showPublicContact: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-blue-700"
          />
          <label htmlFor="prof-show-contact" className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Display phone and email on public Contact section and Resume
          </label>
        </div>

        <div className="md:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="prof-avatar" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
              Profile Image URL
            </label>
            <input
              id="prof-avatar"
              type="text"
              value={form.avatarUrl}
              onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
              className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload New Photo (PNG/JPG/WebP)'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="prof-github" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            GitHub Username (enables live repo showcase)
          </label>
          <input
            id="prof-github"
            type="text"
            value={form.githubUsername}
            onChange={(e) => setForm({ ...form, githubUsername: e.target.value })}
            placeholder="e.g. md-roni"
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-linkedin" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            LinkedIn URL
          </label>
          <input
            id="prof-linkedin"
            type="url"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-facebook" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Facebook URL
          </label>
          <input
            id="prof-facebook"
            type="url"
            value={form.facebookUrl}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-website" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Personal Website URL
          </label>
          <input
            id="prof-website"
            type="url"
            value={form.websiteUrl}
            onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-typing" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Hero Typing Roles (one per line)
          </label>
          <textarea
            id="prof-typing"
            rows={4}
            value={typingText}
            onChange={(e) => setTypingText(e.target.value)}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <label htmlFor="prof-strengths" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Personal Strengths (one per line)
          </label>
          <textarea
            id="prof-strengths"
            rows={4}
            value={strengthsText}
            onChange={(e) => setStrengthsText(e.target.value)}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="prof-langs" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
            Languages (comma separated)
          </label>
          <input
            id="prof-langs"
            type="text"
            value={languagesText}
            onChange={(e) => setLanguagesText(e.target.value)}
            className="mt-1.5 w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>
    </form>
  );
}
