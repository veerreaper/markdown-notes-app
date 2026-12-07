export const NOTES_KEY = 'margin-notes-v1';
export const MAX_NOTES = 5000;
export const MAX_TITLE = 120;
export const MAX_BODY = 200_000;
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 30;

export function validateNote(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { id, title, body, tags, createdAt, updatedAt } = value;
  if (typeof id !== 'string' || !id.trim() || id.length > 100) return null;
  if (typeof title !== 'string' || title.trim().length > MAX_TITLE) return null;
  if (typeof body !== 'string' || body.length > MAX_BODY) return null;
  if (!Array.isArray(tags) || tags.length > MAX_TAGS || tags.some(t => typeof t !== 'string' || !t.trim() || t.length > MAX_TAG_LENGTH)) return null;
  if (new Set(tags.map(t => t.toLowerCase())).size !== tags.length) return null;
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return null;
  if (typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt))) return null;
  return { id: id.trim(), title: title.trim(), body, tags: tags.map(t => t.trim()), createdAt, updatedAt };
}

export function validateNotes(value) {
  if (!Array.isArray(value) || value.length > MAX_NOTES) return null;
  const normalized = value.map(validateNote);
  if (normalized.some(note => note === null)) return null;
  if (new Set(normalized.map(note => note.id)).size !== normalized.length) return null;
  return normalized;
}

export function loadNotes(storage) {
  let raw;
  try { raw = storage.getItem(NOTES_KEY); } catch { return { notes: [], status: 'unavailable' }; }
  if (raw === null) return { notes: [], status: 'missing' };
  try {
    const notes = validateNotes(JSON.parse(raw));
    return notes ? { notes, status: 'ok' } : { notes: [], status: 'invalid' };
  } catch { return { notes: [], status: 'invalid' }; }
}

export function saveNotes(storage, notes) {
  if (!validateNotes(notes)) return false;
  try { storage.setItem(NOTES_KEY, JSON.stringify(notes)); return true; }
  catch { return false; }
}

export function makeBackup(notes) {
  return { format: 'margin-notes-backup', version: 1, exportedAt: new Date().toISOString(), notes };
}

export function parseBackup(text) {
  let backup;
  try { backup = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
  if (!backup || backup.format !== 'margin-notes-backup' || backup.version !== 1) throw new Error('This is not a supported Margin backup.');
  const notes = validateNotes(backup.notes);
  if (!notes) throw new Error('The backup contains invalid data. Your current notes were not changed.');
  return notes;
}
