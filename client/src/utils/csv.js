// CSV export helpers (client-side, no dependencies).

// Escape one cell per RFC 4180: quote when it contains a comma, quote, or newline,
// and double any embedded quotes.
// Also neutralize spreadsheet formula injection: cells starting with = + - @ are
// prefixed with a single quote so Excel/Sheets treat them as text. Numbers are
// passed through untouched so negative values stay numeric.
function escapeCell(value) {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(str)) str = "'" + str;
  return /[",\r\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
}

// rows: array of arrays (first row = headers). Returns a CSV string with CRLF line endings.
export function toCsv(rows) {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

// Trigger a browser download. The UTF-8 BOM makes Excel read non-ASCII text
// (e.g. Japanese locale names) correctly.
export function downloadCsv(filename, rows) {
  const blob = new Blob(["﻿" + toCsv(rows)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
