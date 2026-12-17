"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import RichEditor from "@/components/pages/admin-blog/rich-editor";
import blogApi from "@/frontend/api/admin/blog";
import uploadApi from "@/frontend/api/upload";
import {
  BLOG_STATUS_LABEL,
  MAX_IMAGE_BYTES,
  formatPostDateTime,
  isoToWibInput,
  parseBlogPost,
  slugify,
  wibInputToIso,
  type BlogPostInput,
  type BlogStatus,
} from "@/lib/blog";

const EMPTY: BlogPostInput = {
  title: "",
  slug: "",
  description: "",
  cover: null,
  coverAlt: "",
  content: "",
  status: "draft",
  publishedAt: null,
};

const SUBMIT_LABEL: Record<BlogStatus, string> = {
  draft: "Simpan draft",
  scheduled: "Jadwalkan",
  published: "Simpan dan publish",
};

export default function BlogForm({ id, initial = EMPTY }: { id?: string; initial?: BlogPostInput }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(initial);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const set = <K extends keyof BlogPostInput>(key: K, value: BlogPostInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!coverFile) return setCoverPreview(null);
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const save = useMutation({
    mutationFn: async () => {
      const body = { ...form };
      if (coverFile) {
        const res = await uploadApi.uploadImage(coverFile, "kekawinan/blog");
        body.cover = res.data.data.url;
        // Keep the uploaded URL so a retry after a failed save doesn't upload again
        set("cover", body.cover);
        setCoverFile(null);
      }
      return id ? blogApi.update(id, body) : blogApi.create(body);
    },
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ["blog-list-admin"] });
      queryClient.removeQueries({ queryKey: ["blog-admin", id] });
      router.push("/admin/blog");
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError?.response?.data?.message ?? "Gagal menyimpan artikel");
    },
  });

  // Closing the tab would lose a long article
  const isDirty = !save.isSuccess && (coverFile !== null || JSON.stringify(form) !== JSON.stringify(initial));
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // Same rules as the API, checked before uploading the cover
    const parsed = parseBlogPost({ ...form, cover: coverFile ? "/images/pending" : form.cover });
    if ("error" in parsed) return toast.error(parsed.error);
    save.mutate();
  };

  const cover = coverPreview ?? form.cover;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <div className="flex flex-col gap-1 border-b pb-4">
        <h1 className="text-2xl font-bold">{id ? "Edit" : "Tambah"} Artikel</h1>
        <p>Artikel berstatus Publish tampil di halaman blog dan sitemap</p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 gap-5">
          <div className="grid gap-2">
            <Label htmlFor="title">Judul <span className="text-red-500">*</span></Label>
            <Input
              id="title"
              maxLength={255}
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  // Follow the title until the slug is edited by hand; saved slugs never change by themselves
                  slug: !id && prev.slug === slugify(prev.title) ? slugify(title) : prev.slug,
                }));
              }}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="slug">Slug <span className="text-red-500">*</span></Label>
            <Input id="slug" maxLength={200} value={form.slug} onChange={(e) => set("slug", e.target.value)} aria-describedby="slug-help" />
            <p id="slug-help" className="text-xs text-muted-foreground">
              kekawinan.com/blog/{form.slug || "judul-artikel"}
              {initial.status === "published" && form.slug !== initial.slug && (
                <span className="mt-1 block text-red-600">
                  Artikel ini sudah terbit. Kalau slug diganti, link lama tidak bisa dibuka lagi.
                </span>
              )}
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Deskripsi</Label>
            <Textarea
              id="description"
              rows={3}
              maxLength={255}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              aria-describedby="description-help"
            />
            <p id="description-help" className="text-xs text-muted-foreground">
              Tampil di kartu artikel dan hasil pencarian Google. {form.description.length} karakter, sebaiknya di bawah 155.
            </p>
          </div>

          <div className="grid gap-2">
            <Label asChild>
              <span id="content-label">Isi artikel</span>
            </Label>
            <RichEditor
              value={initial.content}
              onChange={(content) => set("content", content)}
              labelledBy="content-label"
              describedBy="content-help"
            />
            <p id="content-help" className="text-xs leading-relaxed text-muted-foreground">
              Setiap judul bagian (H2) otomatis masuk daftar isi artikel.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:sticky lg:top-4">
          <div className="grid gap-5 rounded-xl border p-4">
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={form.status} onValueChange={(value) => set("status", value as BlogStatus)}>
                <SelectTrigger id="status" className="w-full" aria-describedby="status-help">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(BLOG_STATUS_LABEL) as BlogStatus[]).map((status) => (
                    <SelectItem key={status} value={status}>
                      {BLOG_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p id="status-help" className="text-xs text-muted-foreground">
                {form.status === "draft" && "Hanya terlihat di admin."}
                {form.status === "published" &&
                  (initial.status === "published" && initial.publishedAt
                    ? `Tayang sejak ${formatPostDateTime(initial.publishedAt)}.`
                    : "Langsung tampil di halaman blog setelah disimpan.")}
                {form.status === "scheduled" && "Tayang otomatis, paling lambat beberapa menit setelah waktunya."}
              </p>
              {initial.status === "published" && form.status !== "published" && (
                <p className="text-xs text-red-600">
                  Artikel ini sedang tayang dan akan disembunyikan
                  {form.status === "scheduled" ? " sampai waktu tayang yang baru." : "."}
                </p>
              )}
            </div>

            {form.status === "scheduled" && (
              <div className="grid gap-2">
                <Label htmlFor="publishedAt">Waktu tayang (WIB)</Label>
                <Input
                  id="publishedAt"
                  type="datetime-local"
                  required
                  min={isoToWibInput(new Date().toISOString())}
                  value={isoToWibInput(form.publishedAt)}
                  onChange={(e) => set("publishedAt", wibInputToIso(e.target.value))}
                />
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {save.isPending ? "Menyimpan..." : SUBMIT_LABEL[form.status]}
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/blog">Batal</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-5 rounded-xl border p-4">
            <div className="grid gap-2">
              <Label htmlFor="cover">Gambar sampul</Label>
              {cover && (
                // unoptimized: the preview can be a blob URL
                <Image src={cover} alt="" width={480} height={320} unoptimized className="aspect-3/2 w-full rounded-md object-cover" />
              )}
              <Input
                id="cover"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="cursor-pointer bg-white"
                aria-describedby="cover-help"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  if (file && file.size > MAX_IMAGE_BYTES) {
                    toast.error("Ukuran gambar maksimal 1 MB");
                    e.target.value = "";
                    return;
                  }
                  setCoverFile(file);
                }}
              />
              <p id="cover-help" className="text-xs text-muted-foreground">
                JPG, PNG, atau WEBP, maksimal 1 MB. Paling pas 1200 x 800 piksel.
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="coverAlt">Teks alternatif gambar</Label>
              <Input
                id="coverAlt"
                maxLength={255}
                value={form.coverAlt}
                onChange={(e) => set("coverAlt", e.target.value)}
                placeholder="Jelaskan isi gambar dalam satu kalimat"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
