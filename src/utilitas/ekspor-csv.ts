const polaRumusSpreadsheet = /^[\s\u0000-\u001f\u007f-\u009f\uFEFF]*[=+\-@]/u;

export function amankanNilaiCsv(nilai: string | number) {
  const teks = String(nilai);
  const teksAman = polaRumusSpreadsheet.test(teks) ? `'${teks}` : teks;
  return `"${teksAman.replaceAll('"', '""')}"`;
}
