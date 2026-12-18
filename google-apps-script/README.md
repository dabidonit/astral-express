# Astral Express — Apps Script bridge

1. Create a new Apps Script project at https://script.google.com using the **personal Gmail account** that owns the Personal calendar.
2. Copy `Code.gs` and `Config.gs` into the project (you may keep them as separate script files).
3. In **Project Settings**, set the Apps Script project timezone to **Asia/Manila**. In **Services** (left sidebar, plus icon), add **Google Calendar API**. If prompted, enable Google Calendar API in the linked Google Cloud project.
4. Run `setupAstralExpress()` once and approve the requested Sheets/Calendar permissions. In **Project Settings → Script Properties**, confirm `AE_APP_TOKEN` exists. The function logs the token and the newly created Sheet URL.
5. In Script Properties, set `AE_PERSONAL_CALENDAR_ID` to `primary` (or the exact personal calendar ID). Set `AE_ADMU_CALENDAR_ID` only if the ADMU calendar is shared with this personal Google account and the account can read it. Otherwise, if Ateneo permits an ICS subscription, set `AE_ADMU_ICS_URL` to the private feed URL. Do not commit private feed URLs.
6. Deploy → New deployment → **Web app**. Execute as **Me**. For access, choose the narrowest option that works for your account (prefer only yourself / signed-in Google users if available). Copy the `/exec` URL.
7. In Astral Express → Settings, paste the Web App URL and the `AE_APP_TOKEN` value. Press Test connection.

## API

The static frontend uses JSONP GET requests to avoid browser CORS preflight issues with Apps Script ContentService. Supported actions:

- `?action=ping&callback=cb&token=...`
- `?action=sync&payload=<base64url-json>&callback=cb&token=...`
- `?action=calendarSync&payload=<base64url-json>&callback=cb&token=...`
- `?action=admuEvents&callback=cb&token=...`

Responses use `{ok, serverTime, timezone, data, error}`. Data is stored in a Google Spreadsheet with one sheet per collection. The sync endpoint uses per-record `updatedAt` last-modified-wins merging. Calendar event IDs are stored on task records as `gcalEventId`; `lastSyncedAt` is updated after reconciliation.

## Important limitations and security notes

- The app token is a basic gate, **not a true secret**: a static GitHub Pages frontend necessarily exposes values sent by the browser. Restrict Web App access to your own Google account where possible, do not put private ICS URLs in the repository, and do not treat this endpoint as a public multi-user service.
- The JSONP transport puts request data in a URL. Keep sync batches modest. If your dataset grows substantially, move the bridge to an authenticated POST-capable proxy or host the UI inside Apps Script; neither is required for initial personal use.
- Apps Script Web App deployments and Google Workspace sharing rules can change. Test from a private/incognito window and verify the calendar can actually be read before relying on the overlay.
- Calendar two-way reconciliation is intentionally conservative: the personal calendar event is updated from the task when the task is newer; a later remote event edit can update the task deadline. It does not import arbitrary personal calendar events as tasks.
- The app's initial sync uses local task data and the Sheets record merge. Before using multiple devices simultaneously, sync from the device with the most complete data first, then sync the second device. Export a JSON backup before major changes.

Optional: run `installHourlySyncTrigger()` if you want the script to reconcile already-saved task events hourly. The website's **Sync Now** remains the primary full data + ADMU overlay sync. The trigger only reads the task records already stored in the Sheet and reconciles their Personal Calendar events.
