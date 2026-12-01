import assert from "node:assert/strict";
import test from "node:test";
import {
  KesalahanLayananAI,
  bacaKontenJawaban,
  normalisasiEndpointChatCompletions,
} from "../src/kecerdasan-buatan/analisis-kualifikasi";

test("menormalisasi URL Gemini tanpa menggandakan path chat/completions", () => {
  assert.equal(
    normalisasiEndpointChatCompletions("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions").toString(),
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  );
  assert.equal(
    normalisasiEndpointChatCompletions("https://generativelanguage.googleapis.com/v1beta/openai/").toString(),
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  );
  assert.throws(
    () => normalisasiEndpointChatCompletions("http://generativelanguage.googleapis.com/v1beta/openai"),
    (err: unknown) => err instanceof KesalahanLayananAI && err.kategori === "KONFIGURASI",
  );
});

test("membersihkan pagar markdown JSON dari konten jawaban AI", () => {
  const hasil = bacaKontenJawaban({
    choices: [
      {
        message: {
          content: "```json\n{\"ringkasan_ai\":\"Ringkas\",\"kelebihan\":[\"Node.js\"],\"kekurangan\":[\"Docker\"],\"evaluasi_lengkap\":\"Lengkap\"}\n```",
        },
      },
    ],
  });
  assert.deepEqual(hasil, {
    ringkasan_ai: "Ringkas",
    kelebihan: ["Node.js"],
    kekurangan: ["Docker"],
    evaluasi_lengkap: "Lengkap",
  });
});
