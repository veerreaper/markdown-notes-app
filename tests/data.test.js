import test from 'node:test';
import assert from 'node:assert/strict';
import { NOTES_KEY, loadNotes, makeBackup, parseBackup, saveNotes, validateNote, validateNotes } from '../src/data.js';

const note = { id: 'n1', title: 'Study plan', body: '# Biology', tags: ['school'], createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z' };
function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { values, getItem(k) { return values.has(k) ? values.get(k) : null; }, setItem(k, v) { values.set(k, String(v)); } };
}

test('accepts a note and trims its title and tags', () => {
  assert.deepEqual(validateNote({ ...note, title: '  Study plan ', tags: [' school '] }), { ...note, title: 'Study plan', tags: ['school'] });
});

test('rejects malformed notes and duplicate ids or tags', () => {
  assert.equal(validateNote({ ...note, body: 12 }), null);
  assert.equal(validateNote({ ...note, tags: ['a', 'A'] }), null);
  assert.equal(validateNote({ ...note, updatedAt: 'yesterday-ish' }), null);
  assert.equal(validateNotes([note, note]), null);
});

test('loads malformed local data safely without overwriting its original bytes', () => {
  const raw = '{not-json'; const db = storage({ [NOTES_KEY]: raw });
  assert.deepEqual(loadNotes(db), { notes: [], status: 'invalid' });
  assert.equal(db.getItem(NOTES_KEY), raw);
});

test('round trips supported backups and rejects damaged or unknown versions', () => {
  assert.deepEqual(parseBackup(JSON.stringify(makeBackup([note]))), [note]);
  assert.throws(() => parseBackup('{'), /valid JSON/);
  assert.throws(() => parseBackup(JSON.stringify({ format: 'margin-notes-backup', version: 4, notes: [] })), /supported/);
  assert.throws(() => parseBackup(JSON.stringify({ format: 'margin-notes-backup', version: 1, notes: [{ ...note, body: null }] })), /invalid/);
});

test('persists valid notes and keeps the storage copy intact when writes fail', () => {
  const db = storage(); assert.equal(saveNotes(db, [note]), true); assert.deepEqual(JSON.parse(db.getItem(NOTES_KEY)), [note]);
  assert.equal(saveNotes({ setItem() { throw new Error('quota'); } }, [note]), false);
  assert.equal(saveNotes(db, [{ ...note, id: '' }]), false);
});
