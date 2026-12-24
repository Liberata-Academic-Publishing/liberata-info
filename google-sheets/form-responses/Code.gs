/**
 * Keeps this spreadsheet level with the two forms on liberata.info.
 *
 * The source is google-sheets/form-responses/Code.gs in the liberata-info
 * repository. Change it there, then paste it into Extensions > Apps Script.
 *
 * Each run fetches every response and adds the ones this sheet does not have,
 * matched by ID. It never changes, moves or deletes a row that is already here,
 * so the team can sort, filter, correct cells and add columns of their own.
 *
 * @OnlyCurrentDoc
 */
const ENDPOINT = 'https://fkoqpbnywedlexlumryt.supabase.co/functions/v1/form-responses';

// The headers a tab starts with. A question added to a form later is not listed
// here and still arrives, in a new column at the right.
const TABS = {
  contact_messages: {
    name: 'Contact',
    headers: {
      created_at: 'Submitted',
      name: 'Name',
      email: 'Email',
      affiliation: 'Affiliation',
      purpose: 'Purpose',
      message: 'Message',
      id: 'ID',
    },
  },
  beta_signups: {
    name: 'Beta sign-ups',
    headers: {
      created_at: 'Submitted',
      first_name: 'First name',
      last_name: 'Last name',
      institutional_email: 'Institutional email',
      institution: 'Institution',
      discipline: 'Academic discipline or role',
      orcid: 'ORCID',
      interest: 'Interested in',
      interest_other: 'Interest, if other',
      heard_about: 'How they heard about us',
      oa_challenges: 'Biggest pain point with publishing',
      publish_timeframe_months: 'Publishing within (months)',
      id: 'ID',
    },
  },
};
const WIDTHS = { created_at: 130, email: 220, institutional_email: 220, institution: 220, discipline: 220, message: 480, oa_challenges: 480, id: 90 };
const LONG_TEXT = ['message', 'oa_challenges'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Liberata').addItem('Sync now', 'sync').addToUi();
}

/**
 * Run once from this editor, in the Google account that should do the syncing.
 * Prints the fingerprint that the form-responses function has to know. Safe to
 * repeat, but only from the same account: another one would add its own schedule.
 */
function setUp() {
  const store = PropertiesService.getScriptProperties();
  if (!store.getProperty('KEY')) store.setProperty('KEY', Utilities.getUuid() + Utilities.getUuid());
  ScriptApp.getProjectTriggers().forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger('sync').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('sync').forSpreadsheet(SpreadsheetApp.getActive()).onOpen().create();
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, store.getProperty('KEY'));
  console.log('SHEET_KEY_SHA256 = ' + digest.map((byte) => ('0' + (byte & 255).toString(16)).slice(-2)).join(''));
  about_(SpreadsheetApp.getActive(), null, '');
}

function sync() {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) return; // another run is already adding rows
  const book = SpreadsheetApp.getActive();
  try {
    const responses = fetchResponses_();
    const totals = Object.keys(TABS).map((table, position) => [TABS[table].name, addMissing_(book, TABS[table], position, responses[table])]);
    about_(book, totals, '');
  } catch (error) {
    about_(book, null, error.message);
    throw error; // Google e-mails the owner about a failed scheduled run
  } finally {
    lock.releaseLock();
  }
}

function fetchResponses_() {
  const key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key) throw new Error('Syncing is not set up yet: run setUp in the script editor.');
  const answer = UrlFetchApp.fetch(ENDPOINT, { headers: { 'x-sheet-key': key }, muteHttpExceptions: true });
  if (answer.getResponseCode() !== 200) throw new Error('The site’s form data answered ' + answer.getResponseCode() + '.');
  return JSON.parse(answer.getContentText());
}

/** Adds the responses this tab does not have. Returns how many responses there are. */
function addMissing_(book, tab, position, rows) {
  const sheet = book.getSheetByName(tab.name) || book.insertSheet(tab.name, position);
  const headers = sheet.getLastColumn() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0] : [];
  const isNew = headers.length === 0;
  if (!isNew && !headers.includes(tab.headers.id)) {
    throw new Error('The "' + tab.name + '" tab has no "ID" header, so new responses cannot be told from old ones. Put it back.');
  }

  const last = isNew ? 1 : sheet.getLastRow();
  const present = last > 1 ? sheet.getRange(2, headers.indexOf(tab.headers.id) + 1, last - 1, 1).getDisplayValues().map((row) => row[0]) : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const known = new Set(present);
  const fresh = rows.filter((row) => !known.has(row.id));

  const keys = new Set(Object.keys(tab.headers));
  rows.forEach((row) => Object.keys(row).forEach((key) => keys.add(key)));
  makeRoom_(sheet, last + fresh.length, headers.length + keys.size);

  keys.forEach((key) => {
    const header = tab.headers[key] || (key.charAt(0).toUpperCase() + key.slice(1)).replace(/_/g, ' ');
    let column = headers.indexOf(header) + 1;
    if (!column) {
      column = headers.push(header);
      sheet.getRange(1, column).setValue(header).setFontWeight('bold');
      if (WIDTHS[key]) sheet.setColumnWidth(column, WIDTHS[key]);
      write_(sheet, 2, column, key, present.map((id) => byId.get(id)));
    }
    write_(sheet, last + 1, column, key, fresh);
  });

  if (isNew) {
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, sheet.getMaxRows(), headers.length).createFilter();
    sheet.getRange(1, 1, 1, headers.length).protect().setDescription('The sync finds its columns by these headers').setWarningOnly(true);
  }
  return rows.length;
}

/**
 * Writes one column of answers. Visitors typed them, so none may run in here:
 * Google makes a formula of text that starts with "=", in a plain-text cell too,
 * unless an apostrophe comes first. The cell does not show or return that one.
 */
function write_(sheet, firstRow, column, key, rows) {
  if (!rows.length) return;
  const values = rows.map((row) => {
    const value = row ? row[key] : null;
    if (value === null || value === undefined || value === '') return '';
    if (key === 'created_at') return new Date(value);
    return typeof value === 'number' ? value : "'" + value;
  });
  const format = key === 'created_at' ? 'yyyy-mm-dd hh:mm' : values.some((value) => typeof value === 'number') ? '0' : '@';
  sheet.getRange(firstRow, column, values.length, 1).setNumberFormat(format).setVerticalAlignment('top').setWrap(LONG_TEXT.includes(key)).setValues(values.map((value) => [value]));
}

function makeRoom_(sheet, rows, columns) {
  if (rows > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), rows - sheet.getMaxRows() + 200);
  if (columns > sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), columns - sheet.getMaxColumns());
}

/** The About tab says when the sheet last caught up, and what went wrong if it did not. */
function about_(book, totals, problem) {
  let sheet = book.getSheetByName('About');
  if (!sheet) {
    const blank = book.getSheets().find((other) => other.getLastRow() === 0); // a new spreadsheet's Sheet1
    sheet = blank ? blank.setName('About') : book.insertSheet('About', book.getNumSheets());
    sheet.setColumnWidth(1, 190).setColumnWidth(2, 560);
    sheet.getRange('A1').setValue('Responses to the contact and beta forms on liberata.info').setFontWeight('bold');
    sheet.getRange('A3:A5').setValues([['Last synced'], ['Last problem'], ['Responses']]);
    sheet.getRange('A7:A11').setValues([
      ['New responses are added at the bottom of each tab within about five minutes.'],
      ['Sort, filter, correct cells and add your own columns: the sync only ever adds rows.'],
      ['A deleted row comes back. To put one aside, use a filter or a column of your own.'],
      ['The oldest beta sign-ups all show 26 July 2026: they were imported together, without their dates.'],
      ['Contains names, e-mail addresses and messages: share it only with people who need it.'],
    ]);
    sheet.getRange('B3').setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange('B3:B5').setHorizontalAlignment('left');
  }
  if (totals) sheet.getRange('B3').setValue(new Date());
  if (totals) sheet.getRange('B5').setValue(totals.map((total) => total[0] + ': ' + total[1]).join(', '));
  sheet.getRange('B4').setValue(problem ? Utilities.formatDate(new Date(), book.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm') + ' ' + problem : 'None');
}
