"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconPlus } from "@tabler/icons-react";
import { debounce } from "lodash";
import toast from "react-hot-toast";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import MenuAction from "@/components/ui/custom/menu-action";
import Pagination from "@/components/ui/custom/pagination";
import TableNoData from "@/components/ui/custom/table-no-data";
import TablePending from "@/components/ui/custom/table-pending";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import blogApi, { type BlogPostRow } from "@/frontend/api/admin/blog";
import { BLOG_STATUS_LABEL, blogStatus, formatPostDate, formatPostDateTime, type BlogStatus } from "@/lib/blog";

const STATUS_CLASS: Record<BlogStatus, string> = {
  draft: "bg-gray-100 text-gray-600",
  scheduled: "bg-amber-100 text-amber-800",
  published: "bg-green-100 text-green-700",
};

type BlogPage = { rows: BlogPostRow[]; total_page: number; total_data: number };

export default function BlogAdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [deleteItem, setDeleteItem] = useState<BlogPostRow | null>(null);

  const params = { search, page, limit, sortBy: "createdAt", order: "DESC" };
  const { data, isLoading, isError } = useQuery({
    queryKey: ["blog-list-admin", params],
    queryFn: () => blogApi.getAll(params),
    select: (res) => res.data.data as BlogPage,
    placeholderData: keepPreviousData,
  });

  const debouncedSearch = useMemo(
    () =>
      debounce((value: string) => {
        setPage(1);
        setSearch(value);
      }, 500),
    []
  );
  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const remove = useMutation({
    mutationFn: (id: string) => blogApi.remove(id),
    onSuccess: () => {
      toast.success("Artikel berhasil dihapus");
      // Deleting the last row of a page would leave an empty page
      if (data?.rows.length === 1 && page > 1) setPage(page - 1);
      setDeleteItem(null);
      queryClient.invalidateQueries({ queryKey: ["blog-list-admin"] });
    },
    onError: () => {
      toast.error("Artikel gagal dihapus");
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1 border-b pb-4">
        <h1 className="text-2xl font-bold">Blog</h1>
        <p>Tulis dan atur artikel yang tampil di kekawinan.com/blog</p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-border p-6">
        <div className="flex justify-end gap-2">
          <Button asChild>
            <Link href="/admin/blog/new">
              <IconPlus size={16} aria-hidden="true" />
              Tambah Artikel
            </Link>
          </Button>
          <Input
            onChange={(e) => debouncedSearch(e.target.value)}
            placeholder="Cari judul artikel"
            aria-label="Cari judul artikel"
            className="max-w-xs"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[10%]">Sampul</TableHead>
              <TableHead>Judul</TableHead>
              <TableHead className="w-[10%]">Status</TableHead>
              <TableHead className="w-[18%]">Waktu tayang</TableHead>
              <TableHead className="w-[16%]">Diubah</TableHead>
              <TableHead className="w-[4%]"><span className="sr-only">Aksi</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TablePending colSpan={6} />
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center">Daftar artikel gagal dimuat. Muat ulang halaman ini.</TableCell>
              </TableRow>
            ) : data?.rows.length ? (
              data.rows.map((item) => {
                const status = blogStatus(item);
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      {item.cover ? (
                        <Image src={item.cover} alt="" width={96} height={64} className="h-12 w-18 rounded-md object-cover" />
                      ) : (
                        <span className="text-xs text-muted-foreground">Belum ada</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <span className="block font-medium">{item.title}</span>
                      <span className="block text-xs break-all text-muted-foreground">/blog/{item.slug}</span>
                    </TableCell>
                    <TableCell>
                      <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[status]}`}>
                        {BLOG_STATUS_LABEL[status]}
                      </span>
                    </TableCell>
                    <TableCell>{item.publishedAt ? formatPostDateTime(item.publishedAt) : "Belum pernah"}</TableCell>
                    <TableCell>{formatPostDate(item.updatedAt)}</TableCell>
                    <TableCell className="text-right">
                      <MenuAction
                        items={status === "published" ? ["Lihat", "Edit", "Hapus"] : ["Edit", "Hapus"]}
                        handleLihat={() => window.open(`/blog/${item.slug}`, "_blank", "noopener")}
                        handleEdit={() => router.push(`/admin/blog/${item.id}`)}
                        handleDelete={() => setDeleteItem(item)}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableNoData colSpan={6} />
            )}
          </TableBody>
        </Table>

        <Separator />
        {data && (
          <Pagination
            page={page}
            setPage={setPage}
            totalPage={Math.max(1, data.total_page)}
            totalData={data.total_data}
            pageSize={limit}
            setPageSize={(size) => {
              setPage(1);
              setLimit(size);
            }}
            totalDataPerPage={data.rows.length}
          />
        )}
      </div>

      <AlertDialog open={!!deleteItem} onOpenChange={(open) => !open && setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus artikel ini?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteItem?.title}&quot; akan dihapus permanen. Kalau hanya ingin menyembunyikannya, edit artikel lalu
              ubah statusnya ke Draft.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Batal</AlertDialogCancel>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => deleteItem && remove.mutate(deleteItem.id)}>
              {remove.isPending ? "Menghapus..." : "Hapus artikel"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
