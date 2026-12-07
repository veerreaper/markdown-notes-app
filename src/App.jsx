import { useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Archive, ArrowDownToLine, Check, ChevronDown, FilePlus2, Hash, Menu, MoreHorizontal, PanelLeftClose, Plus, Search, Settings2, Tag, Trash2, Upload, X } from 'lucide-react';
import { loadNotes, makeBackup, parseBackup, saveNotes, validateNote } from './data.js';

const starter = [{ id: 'welcome-note', title: 'A little space to think', body: `# Welcome to Margin\n\nA quiet place for your ideas, plans, and passing thoughts. This note is saved **only in this browser**.\n\n## A few things to try\n\n- Write in Markdown on the left\n- See the preview update on the right\n- Add tags like \`ideas\` or \`school\`\n- Export a backup from the menu above\n\n> Your notes belong to you.`, tags: ['welcome', 'guide'], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
const relativeDate = value => { const date = new Date(value); const today = new Date(); if (date.toDateString() === today.toDateString()) return 'Today'; return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const excerpt = body => body.replace(/[#>*_`~\[\]()!-]/g, '').replace(/\s+/g, ' ').trim() || 'Empty note';

export default function App() {
  const [loaded] = useState(() => { try { return loadNotes(window.localStorage); } catch { return { notes: [], status: 'unavailable' }; } });
  const [notes, setNotes] = useState(loaded.status === 'missing' ? starter : loaded.notes);
  const [selectedId, setSelectedId] = useState((loaded.status === 'missing' ? starter : loaded.notes)[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [message, setMessage] = useState(loaded.status === 'invalid' ? 'Saved notes could not be read. The original browser data is untouched; import a valid backup to restore.' : loaded.status === 'unavailable' ? 'Browser storage is unavailable. Export a backup before leaving this page.' : '');
  const [saved, setSaved] = useState(loaded.status !== 'unavailable');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fileInput = useRef(null);
  const selected = notes.find(note => note.id === selectedId) ?? null;
  const allTags = useMemo(() => [...new Set(notes.flatMap(note => note.tags))].sort((a, b) => a.localeCompare(b)), [notes]);
  const filtered = useMemo(() => notes.filter(note => {
    const matchesText = `${note.title} ${note.body} ${note.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase());
    return matchesText && (!activeTag || note.tags.includes(activeTag));
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [notes, search, activeTag]);

  function persist(next, selectId = selectedId) {
    if (loaded.status === 'invalid') { setMessage('These saved notes could not be read. Import a valid backup before editing so the original data stays untouched.'); return false; }
    if (!saveNotes(window.localStorage, next)) { setSaved(false); setMessage('Could not save to browser storage. Your current edit remains on screen; export a backup now.'); return false; }
    setNotes(next); setSelectedId(selectId); setSaved(true); setMessage(''); return true;
  }
  function updateSelected(changes) {
    if (!selected) return;
    const updated = { ...selected, ...changes, updatedAt: new Date().toISOString() };
    if (!validateNote(updated)) { setMessage('This note is too large or has invalid data. Shorten the text or tags to save.'); return; }
    persist(notes.map(note => note.id === selectedId ? updated : note));
  }
  function createNote() {
    const now = new Date().toISOString();
    const note = { id: crypto.randomUUID(), title: '', body: '', tags: [], createdAt: now, updatedAt: now };
    persist([note, ...notes], note.id);
    setTagDraft(''); setSidebarOpen(false);
  }
  function deleteSelected() {
    if (!selected || !window.confirm(`Delete “${selected.title || 'Untitled note'}”? This cannot be undone unless you have a backup.`)) return;
    const remaining = notes.filter(note => note.id !== selectedId);
    if (persist(remaining, remaining[0]?.id ?? null)) setTagDraft('');
  }
  function addTag(event) {
    event.preventDefault(); if (!selected) return;
    const tag = tagDraft.trim().replace(/^#/, '').slice(0, 30);
    if (!tag || selected.tags.some(item => item.toLowerCase() === tag.toLowerCase())) { setTagDraft(''); return; }
    updateSelected({ tags: [...selected.tags, tag] }); setTagDraft('');
  }
  function removeTag(tag) { updateSelected({ tags: selected.tags.filter(item => item !== tag) }); }
  function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type })); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportSelected() {
    if (!selected) return;
    const slug = (selected.title || 'untitled-note').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled-note';
    download(`${slug}.md`, `${selected.title ? `# ${selected.title}\n\n` : ''}${selected.body}\n`, 'text/markdown');
    setMessage('Markdown file downloaded.');
  }
  function exportBackup() { download(`margin-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(makeBackup(notes), null, 2), 'application/json'); setMessage('Backup downloaded. Store it somewhere private.'); }
  async function importBackup(event) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (file.size > 10_000_000) { setMessage('Backup file is too large (limit 10 MB).'); return; }
    try {
      const incoming = parseBackup(await file.text());
      if (!window.confirm(`Replace ${notes.length} current notes with ${incoming.length} notes from this backup? Export a backup first if you may need the current notes.`)) return;
      if (!saveNotes(window.localStorage, incoming)) { setSaved(false); setMessage('Import could not be saved. Current notes remain on screen. Check browser storage space.'); return; }
      setNotes(incoming); setSelectedId(incoming[0]?.id ?? null); setActiveTag(''); setSearch(''); setSaved(true); setMessage('Backup restored successfully.');
    } catch (error) { setMessage(error.message || 'Could not read this backup. Current notes were not changed.'); }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <div className="brand-row"><div className="brand-mark"><Archive size={17}/></div><span className="brand-name">margin</span><button className="icon-button sidebar-close" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)}><X size={17}/></button></div>
      <button className="new-note-btn" onClick={createNote}><FilePlus2 size={16}/>New note <span>⌘ N</span></button>
      <div className="sidebar-search"><Search size={15}/><input aria-label="Search notes" placeholder="Search notes" value={search} onChange={e => setSearch(e.target.value)}/><kbd>⌘ K</kbd></div>
      <div className="side-section-title">YOUR LIBRARY <button aria-label="All notes" onClick={() => setActiveTag('')}>{notes.length}</button></div>
      <button className={`library-item ${!activeTag ? 'active' : ''}`} onClick={() => setActiveTag('')}><span className="library-icon">▤</span>All notes <ChevronDown size={13}/></button>
      <div className="side-section-title tags-title">TAGS <button aria-label="Add a note" onClick={createNote}><Plus size={14}/></button></div>
      <div className="tag-list">{allTags.length ? allTags.map(tag => <button key={tag} className={`tag-nav ${activeTag === tag ? 'selected' : ''}`} onClick={() => setActiveTag(activeTag === tag ? '' : tag)}><Hash size={13}/>{tag}<span>{notes.filter(note => note.tags.includes(tag)).length}</span></button>) : <div className="no-tags">Your note tags will show here.</div>}</div>
      <div className="sidebar-bottom"><div className="storage-card"><span className="storage-dot"/><div><b>Private by default</b><small>Your notes stay in this browser.</small></div></div><button className="settings-row" onClick={exportBackup}><Settings2 size={15}/>Backup & settings <ArrowDownToLine size={14}/></button><div className="profile-row"><div className="profile-avatar">M</div><div><b>My notebook</b><small>Personal workspace</small></div><MoreHorizontal size={17}/></div></div>
    </aside>
    {sidebarOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}/>}

    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-toggle" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)}><Menu size={19}/></button><div className="crumb">My notebook <span>/</span> <b>{selected?.title || 'All notes'}</b></div><div className="top-actions"><span className={`save-status ${saved ? '' : 'unsaved'}`}><i/>{saved ? 'Saved locally' : 'Not saved'}</span><span className="top-divider"/><button className="top-action" onClick={exportSelected} disabled={!selected}><ArrowDownToLine size={15}/>Export .md</button><button className="icon-button mobile-more" aria-label="Export backup" onClick={exportBackup}><MoreHorizontal size={19}/></button><button className="top-action backup-btn" onClick={exportBackup}><Archive size={15}/>Backup</button><button className="top-action import-btn" onClick={() => fileInput.current?.click()}><Upload size={15}/>Restore</button><input ref={fileInput} className="visually-hidden" type="file" accept="application/json,.json" onChange={importBackup} aria-label="Choose a Margin backup"/></div></header>
      {message && <div className="toast" role="status">{message}<button aria-label="Dismiss message" onClick={() => setMessage('')}><X size={14}/></button></div>}
      <div className="workspace">
        <section className="notes-pane"><div className="notes-header"><div><div className="eyebrow">YOUR THOUGHTS, IN ONE PLACE</div><h1>{activeTag ? `# ${activeTag}` : 'All notes'} <span>{filtered.length}</span></h1></div><button className="icon-button sort-btn" aria-label="Sort newest first"><ChevronDown size={16}/></button></div><div className="notes-filter"><span><Search size={14}/><input placeholder="Find something…" aria-label="Filter note list" value={search} onChange={e => setSearch(e.target.value)}/></span><button aria-label="Filter by tag" onClick={() => setActiveTag('')}><Tag size={14}/></button></div>
          <div className="notes-list">{filtered.map(note => <button key={note.id} className={`note-card ${selectedId === note.id ? 'selected' : ''}`} onClick={() => { setSelectedId(note.id); setTagDraft(''); setSidebarOpen(false); }}><div className="note-card-top"><span className="note-card-title">{note.title || 'Untitled note'}</span><span className="note-date">{relativeDate(note.updatedAt)}</span></div><p>{excerpt(note.body)}</p><div className="note-card-tags">{note.tags.slice(0, 3).map(tag => <span key={tag}><i/> {tag}</span>)}{note.tags.length > 3 && <small>+{note.tags.length - 3}</small>}</div></button>)}{filtered.length === 0 && <div className="empty-notes"><div className="empty-icon"><Search size={18}/></div><b>{search || activeTag ? 'No notes found' : 'Your notebook is empty'}</b><p>{search || activeTag ? 'Try another search or tag.' : 'Start with a thought, a plan, or a list.'}</p>{!search && <button onClick={createNote}><Plus size={15}/>Create your first note</button>}</div>}</div>
          <button className="list-new" onClick={createNote}><Plus size={16}/> Add a note</button><div className="list-foot">{notes.length} notes <span>·</span> Browser storage</div>
        </section>
        <section className="editor-pane">{selected ? <><div className="editor-head"><div className="editor-meta"><span>LAST EDITED {relativeDate(selected.updatedAt).toUpperCase()}</span><span className="meta-dot">·</span><span>{selected.body.length.toLocaleString()} characters</span></div><button className="delete-btn" onClick={deleteSelected} aria-label="Delete selected note"><Trash2 size={15}/></button></div><input className="title-input" aria-label="Note title" maxLength={120} placeholder="Untitled note" value={selected.title} onChange={e => updateSelected({ title: e.target.value })}/><div className="tag-editor"><Tag size={14}/>{selected.tags.map(tag => <button className="tag-chip" key={tag} onClick={() => removeTag(tag)} title={`Remove ${tag}`}>{tag}<X size={11}/></button>)}<form onSubmit={addTag}><input aria-label="Add a tag" placeholder={selected.tags.length ? 'Add tag…' : 'Add a tag…'} value={tagDraft} onChange={e => setTagDraft(e.target.value)} maxLength={30}/>{tagDraft && <button type="submit" aria-label="Confirm tag"><Check size={13}/></button>}</form></div><div className="split-labels"><span>MARKDOWN <kbd>EDIT</kbd></span><span>PREVIEW</span></div><div className="split-editor"><div className="markdown-input"><div className="line-numbers" aria-hidden="true">{Array.from({ length: Math.max(1, selected.body.split('\n').length) }, (_, i) => <span key={i}>{i + 1}</span>)}</div><textarea aria-label="Markdown editor" maxLength={200000} spellCheck="false" placeholder={'Start writing in Markdown…\n\nTry # for a heading, **bold** for emphasis, or - for a list.'} value={selected.body} onChange={e => updateSelected({ body: e.target.value })}/></div><article className="markdown-preview"><div className="preview-inner">{selected.body ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.body}</ReactMarkdown> : <div className="preview-empty"><span>✳</span><p>Your preview will appear here as you write.</p></div>}</div></article></div><div className="editor-foot"><span><i/> {saved ? 'All changes saved' : 'Changes need saving'}</span><span>Markdown preview <span className="foot-dot">·</span> {selected.body.length.toLocaleString()} chars</span></div></> : <div className="no-selection"><div className="empty-icon"><FilePlus2 size={20}/></div><h2>No note selected</h2><p>Choose a note from the list or create a new one.</p><button className="new-note-btn" onClick={createNote}><Plus size={15}/>Create note</button></div>}</section>
      </div>
    </main>
  </div>;
}
