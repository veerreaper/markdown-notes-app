# Margin — Markdown Notes

Margin is a small, responsive Markdown notebook. Write and preview Markdown side by side, organize notes with tags, search your notes, export a single note as `.md`, or back up and restore the full notebook as JSON.

## Run locally

You need Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Make a production build with `npm run build`; run the data validation tests with `npm test`.

## How to use Margin

1. Choose **New note** in the left sidebar, or **Create your first note** when the notebook is empty.
2. Give the note a title. Type Markdown in the left editor; the rendered preview updates on the right. GitHub Flavored Markdown features such as task lists and tables are supported.
3. Type a tag in the tag field and press Enter or choose the check icon. Choose a tag in the sidebar to filter notes.
4. Search from the sidebar or note list to find words in titles, note text, and tags.
5. Choose **Export .md** to download the selected note as a Markdown file. Choose **Backup** to download all notes as a JSON file. **Restore** validates a JSON backup and asks before replacing the notebook.
6. Choose the trash icon to delete a note. Deletion requires confirmation. Export a backup first if you may want to recover it.

The first visit opens a sample welcome note to demonstrate the editor. It is saved with the rest of the notebook when you make an edit; you can delete it like any other note.

## Data and privacy

- Notes are stored in this browser's localStorage. There is no login, backend, or sync between devices.
- Clearing browser site data, using private browsing, or losing access to this browser profile can remove notes. Use **Backup** regularly and keep the downloaded file somewhere private.
- A restore replaces the current notebook after confirmation. Export the current notebook first if you may need it.
- Backup files can contain private writing. Keep them out of public repositories and shared folders. Backup filenames are excluded by `.gitignore`.
- The app does not load remote fonts, execute raw HTML from notes, or send note contents to GitHub. Uploading this repository publishes the app source code only.
- If browser storage is full or unavailable, the app reports that saving failed and keeps the current edit visible. Export a backup before leaving the page.

## Tech

React 18 · Vite 6 · react-markdown · remark-gfm · browser localStorage · Node.js built-in test runner
