/** Run setupAstralExpress() once from the Apps Script editor. */
function setupAstralExpress() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('AE_APP_TOKEN')) props.setProperty('AE_APP_TOKEN', Utilities.getUuid() + Utilities.getUuid());
  db_();
  Logger.log('Setup complete. Copy this app token into Astral Express Settings: ' + props.getProperty('AE_APP_TOKEN'));
  Logger.log('Created spreadsheet: ' + db_().getUrl());
}
/** Optional helper: sets the personal primary calendar without overwriting other Script Properties. */
function setAstralCalendarIds() {
  PropertiesService.getScriptProperties().setProperty('AE_PERSONAL_CALENDAR_ID', 'primary');
  // To enable the ADMU overlay, set one of these in Script Properties:
  // AE_ADMU_CALENDAR_ID = the calendar ID shared with this personal Google account
  // AE_ADMU_ICS_URL = a private ICS feed URL, if Ateneo permits external subscription
}
