import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const berkasAlurKerja = new URL("../automasi/n8n/workflow/penanganan-kesalahan-automasi.json", import.meta.url);
const berkasPenerimaanLamaran = new URL("../automasi/n8n/workflow/penerimaan-lamaran.json", import.meta.url);
const berkasNotifikasi = new URL("../automasi/n8n/workflow/pengiriman-notifikasi-keputusan-hr.json", import.meta.url);

test("workflow penanganan kesalahan memiliki node dan koneksi yang valid secara struktural", async () => {
  const alurKerja = JSON.parse(await readFile(berkasAlurKerja, "utf8"));
  const namaNode = new Set(alurKerja.nodes.map((node) => node.name));

  assert.equal(alurKerja.name, "Penanganan Kesalahan Automasi");
  assert.equal(alurKerja.active, false);
  assert.equal(alurKerja.nodes.filter((node) => node.type === "n8n-nodes-base.errorTrigger").length, 1);
  assert.equal(alurKerja.nodes.some((node) => node.type === "n8n-nodes-base.code"), true);
  assert.equal(alurKerja.nodes.some((node) =>
    node.name === "Catat Kegagalan Workflow" &&
    node.parameters.url === "http://aplikasi:3000/api/automasi/riwayat" &&
    node.credentials?.httpHeaderAuth?.name === "Token Internal Aplikasi (konfigurasi manual)",
  ), true);
  assert.equal(alurKerja.connections["Susun Ringkasan Kesalahan"].main[0][0].node, "Catat Kegagalan Workflow");
  const nodeKode = alurKerja.nodes.find((node) => node.type === "n8n-nodes-base.code");
  assert.doesNotThrow(() => new Function(nodeKode.parameters.jsCode));

  for (const [sumber, kelompokKoneksi] of Object.entries(alurKerja.connections)) {
    assert.equal(namaNode.has(sumber), true);
    for (const keluaran of kelompokKoneksi.main ?? []) {
      for (const koneksi of keluaran) {
        assert.equal(namaNode.has(koneksi.node), true);
      }
    }
  }

  const credentials = alurKerja.nodes.flatMap((node) => Object.values(node.credentials ?? {}));
  assert.equal(credentials.length, 1);
  assert.equal(credentials[0].name, "Token Internal Aplikasi (konfigurasi manual)");
  assert.equal(Object.keys(credentials[0]).some((key) => /value|password|token/i.test(key)), false);
});

test("workflow penerimaan lamaran mengamankan credential, validasi, dan alur persistensi", async () => {
  const alurKerja = JSON.parse(await readFile(berkasPenerimaanLamaran, "utf8"));
  const namaNode = new Set(alurKerja.nodes.map((node) => node.name));
  assert.equal(alurKerja.name, "Penerimaan Lamaran");
  assert.equal(alurKerja.active, false);
  assert.equal(alurKerja.settings.errorWorkflow, "784e6ffc-96bb-48ac-9e03-3b731764723a");
  assert.equal(alurKerja.nodes.find((node) => node.name === "Terima Permintaan Evaluasi").parameters.authentication, "headerAuth");
  assert.equal(alurKerja.nodes.some((node) => node.type === "n8n-nodes-base.extractFromFile" && node.parameters.operation === "pdf"), true);
  assert.equal(namaNode.has("Jalankan Analisis Kualifikasi AI"), true);
  assert.equal(namaNode.has("Simpan Hasil Evaluasi"), true);
  assert.equal(namaNode.has("Catat Kegagalan Automasi"), true);
  assert.equal(alurKerja.nodes.find((node) => node.name === "Ambil Data Lamaran").retryOnFail, true);
  assert.equal(alurKerja.nodes.find((node) => node.name === "Jalankan Analisis Kualifikasi AI").retryOnFail, undefined);
  assert.equal(alurKerja.nodes.find((node) => node.name === "Simpan Hasil Evaluasi").retryOnFail, true);
  const simpulKegagalan = alurKerja.nodes.find((node) => node.name === "Susun Status Kegagalan");
  assert.match(simpulKegagalan.parameters.jsCode, /Validasi Permintaan/);
  assert.match(simpulKegagalan.parameters.jsCode, /return \[\]/);

  for (const node of alurKerja.nodes) {
    if (node.type === "n8n-nodes-base.code") assert.doesNotThrow(() => new Function(node.parameters.jsCode));
    for (const credential of Object.values(node.credentials ?? {})) {
      assert.equal(typeof credential.id, "string");
      assert.equal(typeof credential.name, "string");
      assert.equal(Object.keys(credential).some((key) => /value|password|token/i.test(key)), false);
    }
  }
  for (const [sumber, kelompokKoneksi] of Object.entries(alurKerja.connections)) {
    assert.equal(namaNode.has(sumber), true);
    for (const keluaran of kelompokKoneksi.main ?? []) {
      for (const koneksi of keluaran) assert.equal(namaNode.has(koneksi.node), true);
    }
  }
});

test("workflow notifikasi hanya memverifikasi keputusan HR dan menggunakan sink lokal", async () => {
  const alurKerja = JSON.parse(await readFile(berkasNotifikasi, "utf8"));
  const nodeWebhook = alurKerja.nodes.find((node) => node.type === "n8n-nodes-base.webhook");
  const nodeVerifikasi = alurKerja.nodes.find((node) => node.name === "Verifikasi Keputusan Tersimpan");
  const nodeSink = alurKerja.nodes.find((node) => node.name === "Catat pada Sink Uji Lokal");

  assert.equal(alurKerja.active, false);
  assert.equal(nodeWebhook.parameters.httpMethod, "POST");
  assert.equal(nodeWebhook.parameters.authentication, "headerAuth");
  assert.equal(nodeWebhook.parameters.path, "notifikasi-keputusan-hr");
  assert.match(nodeVerifikasi.parameters.url, /http:\/\/aplikasi:3000\/api\/automasi\/tinjauan/);
  assert.match(nodeSink.parameters.jsCode, /TEST_SINK_TIDAK_MENGIRIM/);
  assert.match(alurKerja.nodes.find((node) => node.name === "Validasi Keputusan HR").parameters.jsCode, /DITOLAK/);
  assert.equal(alurKerja.nodes.some((node) => /email|smtp|slack/i.test(node.type)), false);
  for (const node of alurKerja.nodes) {
    if (node.type === "n8n-nodes-base.code") assert.doesNotThrow(() => new Function(node.parameters.jsCode));
  }
});
