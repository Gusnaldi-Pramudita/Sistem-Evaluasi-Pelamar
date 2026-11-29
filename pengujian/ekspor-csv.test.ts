import assert from "node:assert/strict";
import test from "node:test";
import { amankanNilaiCsv } from "../src/utilitas/ekspor-csv";

test("menetralkan nilai CSV yang dapat ditafsirkan sebagai rumus spreadsheet", () => {
  assert.equal(amankanNilaiCsv("=1+1"), "\"'=1+1\"");
  assert.equal(amankanNilaiCsv("\t @SUM(A1)"), "\"'\t @SUM(A1)\"");
});

test("mempertahankan nilai biasa dan menggandakan tanda kutip CSV", () => {
  assert.equal(amankanNilaiCsv("Pelamar \"A\""), "\"Pelamar \"\"A\"\"\"");
  assert.equal(amankanNilaiCsv("Posisi Engineer"), "\"Posisi Engineer\"");
});
