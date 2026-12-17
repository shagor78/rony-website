import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { FallbackPortfolioStore } from './fallbackStore.ts';

test('FallbackPortfolioStore seeds initial MD. RONI profile and supports CRUD + analytics', () => {
  const tmpFile = path.join(os.tmpdir(), `portfolio-fallback-test-${Date.now()}.json`);
  const store = new FallbackPortfolioStore(tmpFile);

  const initial = store.getPortfolio(false);
  assert.equal(initial.profile.fullName, 'MD. RONI');
  assert.equal(initial.experiences.length, 1);
  assert.equal(initial.education.length, 3);
  assert.equal(store.hasAnyAdmin(), false);

  store.createAdmin({
    id: 'adm_1',
    email: 'ronitalukdar286@gmail.com',
    name: 'MD. RONI',
    passwordHash: 'hashed',
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  });
  assert.equal(store.hasAnyAdmin(), true);
  assert.equal(store.findAdminByEmail('RONITALUKDAR286@GMAIL.COM')?.id, 'adm_1');

  store.addMessage({
    id: 'msg_1',
    fullName: 'Test Visitor',
    email: 'visitor@example.com',
    subject: 'Inquiry',
    message: 'Hello from Vercel test.',
    isRead: false,
    createdAt: '2026-12-17T00:00:00.000Z',
  });
  store.markMessageRead('msg_1', true);
  assert.equal(store.getDashboardExtras().messages[0]?.isRead, true);

  const reloaded = new FallbackPortfolioStore(tmpFile);
  assert.equal(reloaded.hasAnyAdmin(), true);
  assert.equal(reloaded.getDashboardExtras().messages.length, 1);

  fs.rmSync(tmpFile, { force: true });
});
