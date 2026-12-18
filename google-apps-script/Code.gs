/** Astral Express Apps Script bridge. Deploy as a Web App and enable Calendar API. */
const AE_TZ = 'Asia/Manila';
const AE_COLLECTIONS = ['tasks','classifications','routines','routineLogs','focusSessions'];
function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || '');
  let result;
  try {
    authorize_(p.token || '');
    const action = String(p.action || 'ping');
    if (action === 'ping') result = {ok:true, serverTime:new Date().toISOString(), timezone:AE_TZ, version:1};
    else if (action === 'sync') result = syncState_(decodePayload_(p.payload));
    else if (action === 'calendarSync') result = syncCalendar_(decodePayload_(p.payload));
    else if (action === 'admuEvents') result = {ok:true, events:readAdmuEvents_()};
    else throw new Error('Unknown action: ' + action);
  } catch (err) {
    result = {ok:false, error:String(err && err.message || err), serverTime:new Date().toISOString()};
  }
  return output_(result, callback);
}
function output_(data, callback) {
  const json = JSON.stringify(data);
  if (callback && /^[A-Za-z_$][\w$\.]{0,100}$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function authorize_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('AE_APP_TOKEN') || '';
  if (!expected || token !== expected) throw new Error('Unauthorized. Configure matching AE_APP_TOKEN in Script Properties and website Settings.');
}
function decodePayload_(encoded) {
  if (!encoded) return {};
  const bytes = Utilities.base64DecodeWebSafe(encoded);
  return JSON.parse(Utilities.newBlob(bytes).getDataAsString('UTF-8'));
}
function db_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('AE_SPREADSHEET_ID');
  if (!id) { const ss = SpreadsheetApp.create('Astral Express Data'); id = ss.getId(); props.setProperty('AE_SPREADSHEET_ID', id); }
  return SpreadsheetApp.openById(id);
}
function sheet_(name) {
  const ss = db_(); let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1,1,1,3).setValues([['id','updatedAt','json']]); sh.setFrozenRows(1); }
  return sh;
}
function readCollection_(name) {
  const sh = sheet_(name), values = sh.getDataRange().getValues();
  return values.slice(1).filter(r => r[0]).map(r => { try { return JSON.parse(r[2]); } catch (_) { return null; } }).filter(Boolean);
}
function upsertCollection_(name, incoming) {
  if (!Array.isArray(incoming)) return;
  const sh = sheet_(name), values = sh.getDataRange().getValues(), rowById = {};
  for (let i=1;i<values.length;i++) rowById[String(values[i][0])] = i+1;
  incoming.forEach(item => {
    if (!item || !item.id) return;
    const row = rowById[String(item.id)], existing = row ? JSON.parse(values[row-1][2] || '{}') : null;
    if (existing && new Date(existing.updatedAt || 0) > new Date(item.updatedAt || 0)) return;
    const record = [String(item.id), String(item.updatedAt || new Date().toISOString()), JSON.stringify(item)];
    if (row) sh.getRange(row,1,1,3).setValues([record]); else sh.appendRow(record);
  });
}
function syncState_(payload) {
  if (!payload || !payload.state) throw new Error('Missing state payload.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    AE_COLLECTIONS.forEach(name => upsertCollection_(name, payload.state[name] || []));
    const data = {};
    if (payload.includeData !== false) AE_COLLECTIONS.forEach(name => data[name] = readCollection_(name));
    return {ok:true, serverTime:new Date().toISOString(), timezone:AE_TZ, data:payload.includeData === false ? null : data};
  } finally { lock.releaseLock(); }
}
function syncCalendar_(payload) {
  const props = PropertiesService.getScriptProperties();
  const calendarId = props.getProperty('AE_PERSONAL_CALENDAR_ID') || 'primary';
  const tasks = (payload && payload.tasks) || [];
  const returned = [];
  tasks.forEach(task => {
    if (!task || !task.id) return;
    try {
      if (task.deletedAt) {
        if (task.gcalEventId) { try { Calendar.Events.remove(calendarId, task.gcalEventId); } catch (ignored) {} }
        task.gcalEventId = null; task.lastSyncedAt = new Date().toISOString(); returned.push(task); return;
      }
      if (!task.deadlineDate) { if (task.gcalEventId) { try { Calendar.Events.remove(calendarId, task.gcalEventId); } catch (ignored) {} task.gcalEventId = null; task.lastSyncedAt = new Date().toISOString(); } returned.push(task); return; }
      if (task.status === 'done') { returned.push(task); return; }
      let event = null;
      if (task.gcalEventId) { try { event = Calendar.Events.get(calendarId, task.gcalEventId); } catch (ignored) {} }
      if (event && event.updated && new Date(event.updated) > new Date(task.updatedAt || 0) && new Date(event.updated) > new Date(task.lastSyncedAt || 0)) {
        const start = event.start && (event.start.dateTime || event.start.date);
        if (start) {
          const d = new Date(start);
          task.deadlineDate = Utilities.formatDate(d, AE_TZ, 'yyyy-MM-dd');
          task.deadlineTime = event.start.dateTime ? Utilities.formatDate(d, AE_TZ, 'HH:mm') : '';
          if (event.summary) task.title = event.summary;
          task.updatedAt = event.updated;
        }
      } else {
        const startDate = task.deadlineDate + (task.deadlineTime ? 'T' + task.deadlineTime + ':00' : 'T09:00:00');
        const endDate = task.deadlineDate + (task.deadlineTime ? 'T' + addMinutes_(task.deadlineTime, 60) + ':00' : 'T10:00:00');
        const resource = {
          summary: task.title,
          description: (task.notes || '') + '\n\nAstral Express task ID: ' + task.id,
          extendedProperties: {private:{astralTaskId:String(task.id)}},
          start: task.deadlineTime ? {dateTime:startDate, timeZone:AE_TZ} : {date:task.deadlineDate},
          end: task.deadlineTime ? {dateTime:endDate, timeZone:AE_TZ} : {date:nextDate_(task.deadlineDate)}
        };
        if (event) event = Calendar.Events.update(resource, calendarId, task.gcalEventId);
        else event = Calendar.Events.insert(resource, calendarId);
        task.gcalEventId = event.id;
      }
      task.lastSyncedAt = new Date().toISOString();
      returned.push(task);
    } catch (err) { task.syncError = String(err.message || err); returned.push(task); }
  });
  return {ok:true, serverTime:new Date().toISOString(), timezone:AE_TZ, tasks:returned, admuEvents:payload.includeAdmu === false ? [] : readAdmuEvents_()};
}
function addMinutes_(hhmm, minutes) {
  const p = hhmm.split(':').map(Number), d = new Date(2000,0,1,p[0],p[1] + minutes);
  return Utilities.formatDate(d, AE_TZ, 'HH:mm');
}
function nextDate_(iso) { const d = new Date(iso + 'T12:00:00+08:00'); d.setDate(d.getDate()+1); return Utilities.formatDate(d, AE_TZ, 'yyyy-MM-dd'); }
function readAdmuEvents_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('AE_ADMU_CALENDAR_ID');
  if (id) {
    const now = new Date(), end = new Date(now.getTime()+90*86400000);
    const result = Calendar.Events.list(id,{timeMin:now.toISOString(),timeMax:end.toISOString(),singleEvents:true,orderBy:'startTime',maxResults:250});
    return (result.items || []).map(e => { const start = e.start.dateTime ? new Date(e.start.dateTime) : null; return {id:e.id,title:e.summary || '(Untitled event)',date:start ? Utilities.formatDate(start, AE_TZ, 'yyyy-MM-dd') : e.start.date,time:start ? Utilities.formatDate(start, AE_TZ, 'HH:mm') : '',end:e.end.dateTime || e.end.date,source:'ADMU'}; });
  }
  const ics = props.getProperty('AE_ADMU_ICS_URL');
  if (ics) return parseIcs_(UrlFetchApp.fetch(ics).getContentText());
  return [];
}
function parseIcs_(text) {
  const unfolded = text.replace(/\r?\n[ \t]/g,'');
  return unfolded.split('BEGIN:VEVENT').slice(1).map(block => {
    const get = key => { const m = block.match(new RegExp('(?:^|\\n)'+key+'[^:]*:(.*)')); return m ? m[1].split('\n')[0] : ''; };
    const raw = get('DTSTART'); const date = raw.slice(0,8);
    if (!date) return null;
    let iso = date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8), time = '';
    if (raw.length >= 15) {
      const stamp = raw.slice(0,15);
      if (raw.endsWith('Z')) { const utc = new Date(raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6,8)+'T'+raw.slice(9,11)+':'+raw.slice(11,13)+':'+raw.slice(13,15)+'Z'); iso = Utilities.formatDate(utc, AE_TZ, 'yyyy-MM-dd'); time = Utilities.formatDate(utc, AE_TZ, 'HH:mm'); }
      else time = raw.slice(9,11)+':'+raw.slice(11,13);
    }
    return {id:get('UID'),title:get('SUMMARY').replace(/\\,/g,',').replace(/\\n/g,' '),date:iso,time,source:'ADMU'};
  }).filter(Boolean);
}
function doPost(e) { return doGet(e); }

/** Optional hourly safety-net sync using tasks already stored in the Sheet. */
function syncCalendarFromSheet() {
  const tasks = readCollection_('tasks');
  const result = syncCalendar_({tasks, includeAdmu:false});
  upsertCollection_('tasks', result.tasks || []);
  return result;
}
/** Run once only if you want Apps Script to reconcile task events hourly. */
function installHourlySyncTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncCalendarFromSheet').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncCalendarFromSheet').timeBased().everyHours(1).create();
  Logger.log('Hourly Astral Express calendar sync trigger installed.');
}
