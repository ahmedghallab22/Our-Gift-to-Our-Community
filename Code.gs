/**
 * Google Apps Script Backend — بوابة التوظيف والفرص (مبادرة مننا لأهلنا - قرية نهطاي | YLY)
 *
 * التعليمات:
 * 1. أنشئ مجلدًا على Google Drive لحفظ ملفات الـ CV وانسخ معرّف المجلد (Folder ID) وضعه في DRIVE_FOLDER_ID.
 * 2. أنشئ ملف Google Sheet (أو افتح هذا السكربت من داخل Google Sheet عبر Extensions > Apps Script).
 * 3. إذا استخدمت Standalone Script، ضع معرّف الشيت في SPREADSHEET_ID، وإذا كان Bound Script اتركه فارغًا ''.
 * 4. انشر السكربت كـ Web App (Deploy > New deployment > Web app):
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. انسخ رابط Web App وضعه في GOOGLE_SCRIPT_URL بأعلى ملف app.js.
 */

const CONFIG = {
  SPREADSHEET_ID: '', // اتركه فارغًا إذا كان السكربت مربوطًا بالشيت مباشرة، أو ضع ID الشيت هنا
  SHEET_NAME: 'طلبات التوظيف',
  DRIVE_FOLDER_ID: 'PUT_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE',
  DEFAULT_STATUS: 'جديد - قيد المراجعة'
};

const HEADERS = [
  'التاريخ والوقت',
  'الشركة',
  'الوظيفة',
  'الاسم رباعي (عربي)',
  'الاسم رباعي (إنجليزي)',
  'رقم الواتساب',
  'رقم بديل',
  'السن',
  'المؤهل',
  'محل الإقامة',
  'الخبرات',
  'رابط الـ CV',
  'حالة التقديم (للمتابعة)'
];

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      status: 'ok',
      service: 'Menna Lahlna - YLY Job Mediation Portal API'
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: 'error', message: 'Empty request payload.' });
    }

    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateTargetSheet_();
    ensureHeaders_(sheet);

    let cvUrl = 'لا يوجد CV حاليًا';
    if (data.hasCv && data.cvBase64) {
      cvUrl = saveCvToDrive_(data);
    }

    const formattedTimestamp = formatCairoTimestamp_(data.timestamp);
    const rowValues = [
      formattedTimestamp,
      safeText_(data.company),
      safeText_(data.role),
      safeText_(data.fullNameAr),
      safeText_(data.fullNameEn),
      safeText_(data.phone),
      safeText_(data.altPhone),
      safeText_(data.age),
      safeText_(data.education),
      safeText_(data.location),
      safeText_(data.experience),
      cvUrl,
      CONFIG.DEFAULT_STATUS
    ];

    const nextRow = sheet.getLastRow() + 1;
    const rowRange = sheet.getRange(nextRow, 1, 1, HEADERS.length);

    // الحفاظ على الصفر البادئ في أرقام الهواتف (العمود 6 و 7)
    sheet.getRange(nextRow, 6, 1, 2).setNumberFormat('@');
    rowRange.setValues([rowValues]);

    return jsonResponse({
      status: 'success',
      message: 'تم تسجيل الطلب بنجاح.',
      cvUrl: cvUrl
    });
  } catch (err) {
    return jsonResponse({
      status: 'error',
      message: err && err.message ? err.message : 'Unexpected server error.'
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function getOrCreateTargetSheet_() {
  const ss = CONFIG.SPREADSHEET_ID
    ? SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error('لم يتم العثور على ملف Google Sheet. يرجى تحديد SPREADSHEET_ID أو ربط السكربت بالشيت.');
  }

  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }
  return sheet;
}

function ensureHeaders_(sheet) {
  if (sheet.getLastRow() > 0) {
    return;
  }

  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setValues([HEADERS]);
  headerRange
    .setBackground('#162952')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);

  sheet.setRowHeight(1, 36);
  sheet.setFrozenRows(1);
  sheet.setRightToLeft(true);

  // تنسيق أعمدة أرقام الموبايل كنص لحفظ الصفر البادئ
  sheet.getRange('F:G').setNumberFormat('@');

  // ضبط عرض الأعمدة بشكل مريح للقراءة
  const widths = [165, 190, 175, 210, 210, 130, 130, 70, 185, 195, 240, 250, 175];
  widths.forEach((w, idx) => {
    sheet.setColumnWidth(idx + 1, w);
  });
}

function saveCvToDrive_(data) {
  if (!CONFIG.DRIVE_FOLDER_ID || CONFIG.DRIVE_FOLDER_ID === 'PUT_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE') {
    throw new Error('لم يتم إعداد DRIVE_FOLDER_ID في ملف Code.gs.');
  }

  const folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
  const decodedBytes = Utilities.base64Decode(data.cvBase64);
  const extension = extractFileExtension_(data.cvFileName, data.cvMimeType);
  const cleanCompany = sanitizeFilePart_(data.company);
  const cleanName = sanitizeFilePart_(data.fullNameAr);
  const cleanPhone = sanitizeFilePart_(data.phone);

  const renamedFile = `${cleanCompany} - ${cleanName} - ${cleanPhone}${extension}`;
  const mimeType = data.cvMimeType || 'application/octet-stream';
  const blob = Utilities.newBlob(decodedBytes, mimeType, renamedFile);

  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function extractFileExtension_(fileName, mimeType) {
  if (fileName && fileName.indexOf('.') !== -1) {
    const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
    if (/^\.[a-z0-9]{2,5}$/.test(ext)) {
      return ext;
    }
  }
  const mimeMap = {
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'image/jpeg': '.jpg',
    'image/png': '.png'
  };
  return mimeMap[mimeType] || '';
}

function sanitizeFilePart_(value) {
  return String(value || '')
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeText_(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

function formatCairoTimestamp_(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  const validDate = isNaN(date.getTime()) ? new Date() : date;
  return Utilities.formatDate(validDate, 'Africa/Cairo', 'yyyy-MM-dd HH:mm:ss');
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
