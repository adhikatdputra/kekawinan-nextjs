// Self-check for src/lib/blog.ts: pnpm test:blog
import assert from "node:assert/strict";
import { blogStatus, isoToWibInput, parseBlogPost, publishFields, slugify, splitSections, wibInputToIso } from "../src/lib/blog";

assert.equal(slugify("  Café & Undangan: 10 Ide!  "), "cafe-undangan-10-ide");

const { intro, sections } = splitSections("Pembuka\r\n\r\n## **Satu**\r\nIsi\n### Sub\n## Satu\n## ???\nAkhir");
assert.equal(intro, "Pembuka");
assert.deepEqual(sections, [
  { id: "satu", title: "Satu", body: "Isi\n### Sub" },
  { id: "satu-2", title: "Satu", body: "" },
  { id: "bagian", title: "???", body: "Akhir" },
]);
assert.deepEqual(splitSections("Tanpa judul").sections, []);
// Tiptap escapes special characters when it writes Markdown
assert.equal(splitSections("## Akad &amp; \\[Resepsi\\] [tema](/tema)").sections[0].title, "Akad & [Resepsi] tema");

const draft = { title: "Judul", slug: "judul" };
const full = { ...draft, description: "d", cover: "/images/a.webp", coverAlt: "a", content: "c", status: "published" };
const past = new Date(Date.now() - 60_000);
const future = new Date(Date.now() + 60_000);
assert.ok("data" in parseBlogPost(draft));
assert.ok("data" in parseBlogPost(full));
assert.ok("data" in parseBlogPost({ ...full, status: "scheduled", publishedAt: future.toISOString() }));
for (const bad of [
  null,
  { ...draft, title: " " },
  { ...draft, slug: "Judul Salah" },
  { ...draft, slug: "a/b" },
  { ...draft, cover: "https://example.com/a.png" },
  { ...draft, status: "published" },
  { ...draft, status: "scheduled", publishedAt: future.toISOString() },
  { ...full, status: "scheduled" },
  { ...full, status: "scheduled", publishedAt: "besok" },
  { ...full, status: "scheduled", publishedAt: past.toISOString() },
  { ...full, content: "" },
  { ...full, description: "x".repeat(256) },
]) {
  assert.ok("error" in parseBlogPost(bad), JSON.stringify(bad)?.slice(0, 80));
}

const published = { status: "published", publishedAt: null } as const;
assert.deepEqual(publishFields(published, past), { isPublished: true, publishedAt: past });
// Publishing a scheduled post early uses the current time, and unscheduling clears the date
assert.ok(publishFields(published, future).publishedAt! <= new Date());
assert.deepEqual(publishFields({ status: "draft", publishedAt: null }, future), { isPublished: false, publishedAt: null });
assert.deepEqual(publishFields({ status: "draft", publishedAt: null }, past), { isPublished: false, publishedAt: past });

assert.equal(blogStatus({ isPublished: false, publishedAt: future }), "draft");
assert.equal(blogStatus({ isPublished: true, publishedAt: future }), "scheduled");
assert.equal(blogStatus({ isPublished: true, publishedAt: past }), "published");

assert.equal(wibInputToIso("2026-12-20T08:00"), "2026-12-20T01:00:00.000Z");
assert.equal(isoToWibInput("2026-12-20T01:00:00.000Z"), "2026-12-20T08:00");
assert.equal(wibInputToIso(""), null);
console.log("blog: ok");
