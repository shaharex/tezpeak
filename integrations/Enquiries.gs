// Paste into a standalone Google Apps Script project. See README for setup.
const TAB = 'TezPeak enquiries'
const HEADERS = ['ID', 'Received', 'Service', 'Name', 'Channel', 'Messenger', 'Reply to', 'Message', 'Consent']

function settings() {
  return PropertiesService.getScriptProperties()
}

function book() {
  return SpreadsheetApp.openById(settings().getProperty('SPREADSHEET_ID'))
}

function findRow(sheet, id) {
  if (!id || !sheet || sheet.getLastRow() < 2) return null
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 1)
    .createTextFinder(id).matchEntireCell(true).matchCase(true).findNext()
}

function store(sheet, row) {
  if (findRow(sheet, row.id)) return true
  // A leading apostrophe keeps phone numbers, handles and formulas as text.
  const literal = value => value ? "'" + value : ''
  sheet.appendRow([row.id, new Date(), row.direction, literal(row.name), row.channel,
    row.app, literal(row.contact), literal(row.message), row.consent])
  SpreadsheetApp.flush()
  return Boolean(findRow(sheet, row.id))
}

// Run once in the editor. Public requests cannot create a verification row.
function verifySetup() {
  const properties = settings()
  if ((properties.getProperty('GOOGLE_SCRIPT_SECRET') || '').length < 32) throw new Error('Set GOOGLE_SCRIPT_SECRET')
  const spreadsheet = book()
  const sheet = spreadsheet.getSheetByName(TAB) || spreadsheet.insertSheet(TAB)
  if (!sheet.getLastRow()) sheet.appendRow(HEADERS)
  if (sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0].join('|') !== HEADERS.join('|')) {
    throw new Error('Unexpected headings. Check the TezPeak enquiries tab.')
  }
  const id = 'TEST-' + Utilities.getUuid()
  if (!store(sheet, {id, direction:'education', name:'TezPeak test', channel:'email',
    app:'', contact:'test@example.invalid', message:'Connection test', consent:'test'})) {
    throw new Error('Could not read back the test row')
  }
  properties.setProperty('VERIFIED_ROW', id)
  console.log(id)
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)
}

function doPost(event) {
  try {
    const data = JSON.parse(event.postData.contents)
    const properties = settings()
    const key = properties.getProperty('GOOGLE_SCRIPT_SECRET')
    if (!key || key.length < 32 || data.secret !== key) return reply({ok:false})
    const sheet = book().getSheetByName(TAB)
    const test = properties.getProperty('VERIFIED_ROW')
    if (!test || !test.startsWith('TEST-') || !findRow(sheet, test)) return reply({ok:false})
    if (data.action === 'status') return reply({ok:true, verified:true})
    if (data.action !== 'submit' || !data.row || data.row.consent !== 'yes') return reply({ok:false})
    const lock = LockService.getScriptLock()
    lock.waitLock(5000)
    try {
      return reply({ok:store(sheet, data.row), id:data.row.id})
    } finally {
      lock.releaseLock()
    }
  } catch (error) {
    return reply({ok:false})
  }
}
