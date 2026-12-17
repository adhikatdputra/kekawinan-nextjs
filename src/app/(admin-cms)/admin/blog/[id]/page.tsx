"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import BlogForm from "@/components/pages/admin-blog/blog-form";
import blogApi from "@/frontend/api/admin/blog";
import { blogStatus, type BlogPostInput } from "@/lib/blog";

export default function EditBlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const { data: post, isPending } = useQuery({
    queryKey: ["blog-admin", id],
    queryFn: () => blogApi.getById(id),
    select: (res) => res.data.data as Omit<BlogPostInput, "status"> & { isPublished: boolean },
    // The form copies this once, so never open it with an old cached version
    gcTime: 0,
  });

  if (isPending) {
    return (
      <p className="flex items-center gap-2">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Memuat artikel...
      </p>
    );
  }
  if (!post) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>Artikel tidak bisa dimuat. Mungkin sudah dihapus, atau koneksi sedang bermasalah.</p>
        <Button variant="outline" asChild>
          <Link href="/admin/blog">Kembali ke daftar artikel</Link>
        </Button>
      </div>
    );
  }

  const { title, slug, description, cover, coverAlt, content, publishedAt } = post;
  return (
    <BlogForm
      key={id}
      id={id}
      initial={{ title, slug, description, cover, coverAlt, content, publishedAt, status: blogStatus(post) }}
    />
  );
}
