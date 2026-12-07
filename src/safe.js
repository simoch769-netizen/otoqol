'use strict';

/** Stop Excel/Sheets from treating a cell as a formula. */
function formulaSafe(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function csvEscape(v) {
  const s = formulaSafe(v);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function attachmentName(name, fallback) {
  const clean = String(name || '').replace(/[^A-Za-z0-9._-]/g, '_').replace(/_+/g, '_').slice(0, 120);
  return clean || fallback || 'download';
}

module.exports = { formulaSafe, csvEscape, attachmentName };
