// Self-check for src/lib/google-calendar.ts: pnpm test:google-calendar
import assert from "node:assert/strict";
import { googleCalendarUrl } from "../src/lib/google-calendar";

const events = [
  { name: "Akad Nikah", time: "31 Desember 2026, 09.00 s/d selesai", place: "Masjid Raya" },
  { name: "Resepsi", time: null, place: "Gedung A & B\nJl. Melati #5 " },
];
const url = new URL(
  googleCalendarUrl({ couple: "Ani & Budi", dateWedding: "2026-12-31T05:00:00.000Z", events, gmaps: "https://maps.app.goo.gl/x?a=1&b=2", invitationUrl: "https://kekawinan.com/ani/1" })
);
const get = (key: string) => url.searchParams.get(key);

assert.equal(url.origin + url.pathname, "https://calendar.google.com/calendar/render");
assert.equal(get("action"), "TEMPLATE");
assert.equal(get("text"), "Pernikahan Ani & Budi");
assert.equal(get("dates"), "20261231/20270101");
assert.equal(get("location"), "Gedung A & B, Jl. Melati #5");
assert.equal(
  get("details"),
  "Akad Nikah\n31 Desember 2026, 09.00 s/d selesai\nMasjid Raya\n\nResepsi\nGedung A & B\nJl. Melati #5\n\nPeta lokasi: https://maps.app.goo.gl/x?a=1&b=2\n\nBuka undangan: https://kekawinan.com/ani/1"
);

for (const dateWedding of [undefined, null, "", "bukan tanggal"]) {
  assert.equal(googleCalendarUrl({ couple: "A", dateWedding, events: [] }), "");
}

console.log("google-calendar: ok");
