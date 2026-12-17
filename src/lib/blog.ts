// Pure blog helpers (no DB access), shared by the public pages, the admin form
// and the admin API.

/** "Cara Membuat Undangan!" -> "cara-membuat-undangan" */
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200)
    .replace(/-+$/, "");
}

/** Inline Markdown to plain text, for section titles in the table of contents. */
function plainText(markdown: string) {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\\(.)|[*_`]/g, (_, escaped?: string) => escaped ?? "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

/**
 * Splits Markdown on its "## " headings. Text before the first heading is the
 * intro; every heading becomes a section with a unique id for the table of contents.
 */
export function splitSections(content: string) {
  const [intro, ...parts] = content.replace(/\r\n/g, "\n").split(/^##[ \t]+(.+)$/m);
  const used = new Set<string>();
  const sections: { id: string; title: string; body: string }[] = [];

  for (let i = 0; i < parts.length; i += 2) {
    const title = plainText(parts[i]);
    const base = slugify(title) || "bagian";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    sections.push({ id, title, body: parts[i + 1].trim() });
  }

  return { intro: intro.trim(), sections };
}

export function formatPostDateTime(iso: string) {
  const format = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
  return `${format.format(new Date(iso))} WIB`;
}

export function formatPostDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

/** Same limit as /api/upload */
export const MAX_IMAGE_BYTES = 1024 * 1024;

export type BlogStatus = "draft" | "scheduled" | "published";

export const BLOG_STATUS_LABEL: Record<BlogStatus, string> = {
  draft: "Draft",
  scheduled: "Dijadwalkan",
  published: "Publish",
};

/** The status is not stored: a scheduled post is a published one whose publishedAt is in the future. */
export function blogStatus(post: { isPublished: boolean; publishedAt: string | Date | null }): BlogStatus {
  if (!post.isPublished) return "draft";
  return post.publishedAt && new Date(post.publishedAt).getTime() > Date.now() ? "scheduled" : "published";
}

/** Columns to store for a validated input. `current` is the stored publishedAt. */
export function publishFields(input: Pick<BlogPostInput, "status" | "publishedAt">, current: Date | null) {
  if (input.status === "scheduled") return { isPublished: true, publishedAt: new Date(input.publishedAt!) };
  // Keep the first publish date through edits, but drop a schedule that never went live
  const past = current && current.getTime() <= Date.now() ? current : null;
  return input.status === "published"
    ? { isPublished: true, publishedAt: past ?? new Date() }
    : { isPublished: false, publishedAt: past };
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** ISO date <-> the value of <input type="datetime-local">, always in WIB whatever the device timezone */
export function isoToWibInput(iso: string | null) {
  return iso ? new Date(new Date(iso).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 16) : "";
}
export function wibInputToIso(value: string) {
  return value ? new Date(`${value}:00+07:00`).toISOString() : null;
}

export type BlogPostInput = {
  title: string;
  slug: string;
  description: string;
  cover: string | null;
  coverAlt: string;
  content: string;
  status: BlogStatus;
  /** ISO date, only used when status is "scheduled" */
  publishedAt: string | null;
};

const MAX_TEXT = 255;
const MAX_CONTENT = 100_000;

/** Validates an admin request body. Drafts only need a title and slug. */
export function parseBlogPost(body: unknown): { data: BlogPostInput } | { error: string } {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof input[key] === "string" ? (input[key] as string).trim() : "");

  const data: BlogPostInput = {
    title: text("title"),
    slug: text("slug"),
    description: text("description"),
    cover: text("cover") || null,
    coverAlt: text("coverAlt"),
    content: text("content"),
    status: input.status === "published" || input.status === "scheduled" ? input.status : "draft",
    publishedAt: text("publishedAt") || null,
  };

  if (!data.title) return { error: "Judul wajib diisi" };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug) || data.slug.length > 200) {
    return { error: "Slug hanya boleh huruf kecil, angka, dan tanda hubung" };
  }
  if ([data.title, data.description, data.coverAlt].some((value) => value.length > MAX_TEXT)) {
    return { error: `Judul, deskripsi, dan teks alternatif maksimal ${MAX_TEXT} karakter` };
  }
  if (data.content.length > MAX_CONTENT) return { error: "Isi artikel terlalu panjang" };
  // next/image throws on hosts missing from next.config.ts, which would take /blog down
  if (data.cover && !/^(https:\/\/res\.cloudinary\.com\/|\/images\/)/.test(data.cover)) {
    return { error: "Gambar sampul harus diunggah lewat form" };
  }
  if (data.status !== "draft" && !(data.description && data.cover && data.coverAlt && data.content)) {
    return { error: "Lengkapi deskripsi, gambar sampul, teks alternatif, dan isi sebelum menerbitkan atau menjadwalkan" };
  }
  // NaN (missing or invalid date) also fails this check
  if (data.status === "scheduled" && !(new Date(data.publishedAt ?? "").getTime() > Date.now())) {
    return { error: "Pilih waktu tayang yang belum lewat" };
  }

  return { data };
}
