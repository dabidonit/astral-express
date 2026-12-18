# ASTRAL EXPRESS — Personal Command Center

A mobile-first, static web application for managing academic work, org commitments, internships, routines, focus sessions, and a unified calendar. Built with vanilla HTML, CSS, and JavaScript ES modules. No build step or paid hosting is required.

## Included

- Responsive command center with desktop sidebar and mobile bottom navigation.
- Astral-inspired animated starfield, CSS nebula layers, and Battery Saver / Reduced Motion toggle.
- Task masterlist with classifications, deadline and time, priority, effort, internal buffer, energy, status, waiting-on details, subtasks, progress, recurring task templates, search, filters, smart sorting, undo, and 30-day Trash.
- Natural-language quick capture (`Ctrl+K` / search icon), supporting classification prefixes, today/tomorrow/weekday dates, times, and priority tags such as `!high`, `!exam`, `!blocker`.
- Life & Routine tracker with daily, weekday, and weekly frequency and streak tracking.
- Unified Agenda / Week / Month calendar, desktop drag-to-time-block in Week view, and tap-to-schedule alternative.
- Basic deadline-load conflict warnings, including imported ADMU events.
- Warp-Jump Pomodoro timer with task/classification session logs.
- Weekly Trailblaze review, Markdown cram schedule export, Markdown review export, CSV export, JSON backup, and restore.
- PWA manifest, service worker, offline caching of the application shell, and install icons.
- Optional Google Apps Script + Sheets + Calendar bridge. Local-first use works without connecting Google.

## Run locally

Because this uses ES modules and a service worker, serve the folder over HTTP instead of opening `index.html` directly. From the project folder, run one of:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. No npm install is needed.

## Deploy to GitHub Pages

1. Create a GitHub repository, e.g. `astral-express`.
2. Upload the contents of this folder to the repository root (not the enclosing folder).
3. Open repository **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Open the published URL. The relative paths in this project support a repository subpath such as `https://username.github.io/astral-express/`.
6. On your phone, open the URL in Safari/Chrome and choose Add to Home Screen / Install app.

After changing cached files, increment the cache name in `service-worker.js` (e.g. `astral-express-v2`) so existing installs fetch the new app shell.

## Data and cross-device sync

Without a bridge, data is stored in browser localStorage on that device. Export a JSON backup regularly. LocalStorage does **not** synchronize between your phone and laptop.

For cross-device data and Calendar sync, follow `google-apps-script/README.md`. The first sync merges records by stable IDs and `updatedAt`. Always export a backup before connecting a second device for the first time.

## Current implementation notes

- Dates and calendar payloads use `Asia/Manila` (GMT+8). Date-only deadlines are kept as `YYYY-MM-DD`; timed deadlines use `HH:mm`.
- The initial calendar displays tasks by deadline and ADMU events supplied by the bridge. It does not automatically turn every event in your personal Google Calendar into a task.
- The calendar conflict warning currently flags dates with four or more combined open task deadlines and imported calendar events. It is a load warning, not a full room/resource conflict solver.
- The Week calendar supports drag-and-drop from task cards on desktop. On touch devices, tap a time slot to open the scheduling dialog.
- The focus timer logs completed sessions. It does not yet run in the background when the browser is suspended; keep the page active during a session.
- The PWA shell is cached for offline launch; dynamic data is local to each browser until the Apps Script bridge is configured.
- The starfield is drawn locally with Canvas and the nebula/orbit styling uses CSS; no remote artwork is loaded.

## Privacy

This is designed as a personal application. Do not store passwords, access tokens, highly sensitive personal information, or private ICS feed URLs in the task notes or public repository. A static frontend cannot keep a shared API token secret. Restrict Apps Script deployment access and treat the Web App URL as sensitive.

\n## v2 update notes\n\n- Task cards prioritize classification → task title → deadline. Energy-level tags and their filter were removed from the task list.\n- The calendar has a populated seven-column Month view; mobile continues to default to Agenda.\n- Brighter nebula gradients and bundled Astral Express-inspired SVG train art are included locally.\n- When the Apps Script bridge is configured, every local save queues automatic sync about 1.1 seconds later. Other open devices check for cloud updates about once per minute, and refresh on startup, tab focus, and reconnect. Sync Now remains available as a manual retry.\n- This is near-automatic polling, not instant push. Avoid editing the same record on multiple devices simultaneously; records reconcile by updatedAt (last-modified-wins).\n

## v3 interface notes

Task tickets now put the deadline first and support inline editing of classification, status, date, and due time. Expand a ticket to access its notes workspace, micro-step checklist, and file attachments. Attachments are stored locally in the browser (1.5 MB per file) and are not included in Apps Script cloud sync; use a JSON backup to move them between devices. The existing task schema, `Asia/Manila` timezone, Apps Script bridge, and Google Calendar sync contract remain compatible.


## v3.1 Add Task hotfix
See `SETUP-GUIDE.md` → **v3.1 Add Task fix + composer refresh**. For a minimal update, replace `index.html`, `css/styles.css`, and `js/app.js` in your GitHub repository.


## Latest update (v3.2)
The home dashboard now includes Caelus, Dan Heng, and March 7th chibi companions in a responsive crew strip. The Add Task composer fix is retained, including the visible effort, recurrence, energy, buffer, and scheduled-start fields. Service-worker cache: `astral-express-v4`.
