"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Theme, Params } from "@/frontend/interface/undangan";
import MenuAction from "@/components/ui/custom/menu-action";
import TablePending from "@/components/ui/custom/table-pending";
import TableNoData from "@/components/ui/custom/table-no-data";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import Image from "next/image";
import toast from "react-hot-toast";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Pagination from "@/components/ui/custom/pagination";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import themeApi from "@/frontend/api/admin/theme";
import themeComponentsApi from "@/frontend/api/admin/theme-components";
import uploadApi from "@/frontend/api/upload";
import AdminThemeStore from "@/frontend/store/admin-theme-store";
import { debounce } from "lodash";
import { IconPlus, IconExternalLink, IconStar, IconStarFilled } from "@tabler/icons-react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";

export default function ThemeAdminPage() {
  const { update, create, remove, featured } = AdminThemeStore();
  const { mutate: setFeatured, isPending: isPendingFeatured, variables: featuredVars } = featured;

  const { mutate: updateTheme, isPending: isPendingUpdate } = update;
  const { mutate: createTheme, isPending: isPendingCreate } = create;
  const { mutate: deleteTheme, isPending: isPendingDelete } = remove;

  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [tableData, setTableData] = useState<Theme[]>([]);
  const [selectedItem, setSelectedItem] = useState<Theme | null>(null);
  const [isOpenDelete, setIsOpenDelete] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [componentName, setComponentName] = useState("");
  const [creditStr, setCreditStr] = useState("0");
  const [promoStr, setPromoStr] = useState(""); // empty = no promo, "0" = free
  const [isActive, setIsActive] = useState(true);
  const [isShowAdmin, setIsShowAdmin] = useState(false);
  const [description, setDescription] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [keywordsStr, setKeywordsStr] = useState("");

  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);

  const [queryParams, setQueryParams] = useState<Params>({
    limit,
    page,
    sortBy: "createdAt",
    order: "DESC",
  });

  const { data: resultTable, isLoading, refetch } = useQuery({
    queryKey: ["theme-list-admin"],
    queryFn: () => themeApi.getAll(queryParams),
    select: (data) => data.data.data,
    placeholderData: keepPreviousData,
  });

  const { data: components, refetch: refetchComponents } = useQuery({
    queryKey: ["theme-components-select"],
    queryFn: themeComponentsApi.getAll,
    // "Kelola components" opens in another tab, so pick up what was added there
    refetchOnWindowFocus: "always",
    select: (res) => res.data.data as { id: string; name: string; isUsed: boolean }[],
  });
  // Only components without a theme yet, plus the one the edited theme already uses
  const componentOptions = components?.filter((c) => !c.isUsed || c.name === selectedItem?.componentName);

  const resetForm = () => {
    setName("");
    setThumbnailFile(null);
    setThumbnailUrl("");
    setComponentName("");
    setCreditStr("0");
    setPromoStr("");
    setIsActive(true);
    setIsShowAdmin(false);
    setDescription("");
    setMetaDescription("");
    setKeywordsStr("");
  };

  const setDataEdit = (item: Theme) => {
    setName(item.name ?? "");
    setThumbnailFile(null);
    setThumbnailUrl(item.thumbnail || "");
    setComponentName(item.componentName ?? "");
    setCreditStr(String(item.credit ?? 0));
    setPromoStr(item.promo !== null && item.promo !== undefined ? String(item.promo) : "");
    setIsActive(item.isActive ?? true);
    setIsShowAdmin(item.isShowAdmin ?? false);
    setDescription(item.description ?? "");
    setMetaDescription(item.metaDescription ?? "");
    setKeywordsStr((item.keywords ?? []).join(", "));
    setSelectedItem(item);
  };

  const handleDelete = () => {
    deleteTheme(selectedItem?.id as string, {
      onSuccess: () => {
        refetch();
        refetchComponents();
        setIsOpenDelete(false);
        setSelectedItem(null);
      },
    });
  };

  const handleSubmit = async () => {
    if (!name || !componentName) {
      toast.error("Nama dan Component Name wajib diisi");
      return;
    }

    setIsUploading(true);
    let thumbUrl = thumbnailUrl;
    if (thumbnailFile) {
      try {
        const res = await uploadApi.uploadImage(thumbnailFile, "kekawinan/themes");
        thumbUrl = res.data.data.url;
      } catch {
        toast.error("Gagal upload gambar");
        setIsUploading(false);
        return;
      }
    }
    setIsUploading(false);

    const payload = {
      name,
      componentName,
      linkUrl: "#",
      thumbnail: thumbUrl || null,
      credit: Number(creditStr) || 0,
      promo: promoStr === "" ? null : Number(promoStr),
      isActive,
      isShowAdmin,
      description,
      metaDescription,
      keywords: keywordsStr,
    };

    if (selectedItem) {
      updateTheme(
        { id: selectedItem.id, data: payload },
        {
          onSuccess: () => {
            setIsOpen(false);
            setSelectedItem(null);
            refetch();
            refetchComponents();
            resetForm();
          },
        }
      );
    } else {
      createTheme(payload, {
        onSuccess: () => {
          setIsOpen(false);
          setSelectedItem(null);
          refetch();
          refetchComponents();
          resetForm();
        },
      });
    }
  };

  const debounceSetParamsTable = useRef(
    debounce((searchText: string) => {
      setPage(1);
      setQueryParams((prev) => ({ ...prev, search: searchText, page: 1 }));
    }, 500)
  ).current;

  useEffect(() => {
    if (isDataLoaded) debounceSetParamsTable(search);
  }, [search]);

  useEffect(() => { refetch(); }, [queryParams]);

  useEffect(() => {
    if (isDataLoaded) setQueryParams((prev) => ({ ...prev, page }));
  }, [page]);

  useEffect(() => {
    if (isDataLoaded) setQueryParams((prev) => ({ ...prev, page: 1, limit }));
  }, [limit]);

  useEffect(() => {
    if (resultTable) setTableData(resultTable.rows);
    setIsDataLoaded(true);
  }, [resultTable]);

  useEffect(() => () => debounceSetParamsTable.cancel(), []);

  const isBusy = isPendingUpdate || isPendingCreate || isUploading;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1 border-b pb-4">
        <h1 className="text-2xl font-bold">Tema Undangan</h1>
        <p>Atur tema undangan yang akan digunakan oleh user</p>
      </div>

      <div className="border border-border p-6 rounded-2xl grid gap-4">
        <div className="flex gap-2 justify-end">
          <Button onClick={() => { resetForm(); setSelectedItem(null); setIsOpen(true); }}>
            <IconPlus size={16} />
            Tambah Tema
          </Button>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari tema undangan"
            className="max-w-xs"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[4%]"><span className="sr-only">Unggulan</span></TableHead>
              <TableHead className="w-[8%]">Gambar</TableHead>
              <TableHead className="w-[18%]">Nama</TableHead>
              <TableHead className="w-[18%]">Component Name</TableHead>
              <TableHead className="w-[14%]">Harga (credit)</TableHead>
              <TableHead className="w-[14%]">Promo</TableHead>
              <TableHead className="w-[10%]">Status</TableHead>
              <TableHead className="w-[12%]">Akses</TableHead>
              <TableHead className="w-[10%]">Digunakan</TableHead>
              <TableHead className="text-right w-[4%]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TablePending colSpan={10} />
            ) : tableData.length > 0 ? (
              tableData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {/* Featured themes go first for users; max 10, the oldest star drops off */}
                    <button
                      type="button"
                      onClick={() => setFeatured({ id: item.id, isFeatured: !item.isFeatured }, { onSuccess: () => refetch() })}
                      disabled={isPendingFeatured && featuredVars?.id === item.id}
                      aria-pressed={!!item.isFeatured}
                      aria-label={`${item.isFeatured ? "Lepas" : "Jadikan"} ${item.name} tema unggulan`}
                      title={item.isFeatured ? "Tema unggulan, tampil paling atas" : "Jadikan tema unggulan"}
                      className={`grid size-10 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-amber-50 disabled:opacity-50 ${item.isFeatured ? "text-amber-500" : "text-gray-300 hover:text-amber-400"}`}
                    >
                      {item.isFeatured ? <IconStarFilled size={20} aria-hidden="true" /> : <IconStar size={20} aria-hidden="true" />}
                    </button>
                  </TableCell>
                  <TableCell>
                    {item.thumbnail ? (
                      <Image
                        src={item.thumbnail}
                        alt={item.name ?? ""}
                        width={64}
                        height={64}
                        className="rounded-md aspect-square object-cover w-16 h-16"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-md bg-muted flex items-center justify-center text-xs text-muted-foreground">
                        No img
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{item.componentName}</TableCell>
                  <TableCell>
                    <span className="text-sm font-semibold">{item.credit}</span>
                    <span className="text-xs text-muted-foreground ml-1">credit</span>
                  </TableCell>
                  <TableCell>
                    {item.promo === null || item.promo === undefined ? (
                      <span className="text-xs text-muted-foreground">—</span>
                    ) : item.promo === 0 ? (
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-green-100 text-green-700">GRATIS</span>
                    ) : (
                      <span className="text-sm font-semibold text-red-600">{item.promo} <span className="text-xs font-normal">credit</span></span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${item.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {item.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </TableCell>
                  <TableCell>
                    {item.isShowAdmin ? (
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                        Admin Only
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Publik</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{item._count?.undangan ?? 0} undangan</TableCell>
                  <TableCell className="text-right">
                    <MenuAction
                      handleDelete={() => { setIsOpenDelete(true); setSelectedItem(item); }}
                      handleEdit={() => { setDataEdit(item); setIsOpen(true); }}
                      items={["Hapus", "Edit"]}
                    />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableNoData colSpan={10} />
            )}
          </TableBody>
        </Table>

        <Separator />
        {!isLoading && (
          <Pagination
            page={page}
            setPage={setPage}
            totalPage={resultTable?.total_page}
            totalData={resultTable?.total_data}
            pageSize={limit}
            setPageSize={setLimit}
            totalDataPerPage={tableData.length}
          />
        )}
      </div>

      {/* Dialog Tambah / Edit */}
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          if (!open) { setSelectedItem(null); resetForm(); }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedItem ? "Edit" : "Tambah"} Tema</DialogTitle>
            <DialogDescription />
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <div className="grid gap-2">
              <Label>Nama Tema <span className="text-red-500">*</span></Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Component Name <span className="text-red-500">*</span></Label>
                <Link
                  href="/admin/master-data/theme-components"
                  target="_blank"
                  className="flex items-center gap-1 text-xs text-green-kwn hover:underline"
                >
                  <IconExternalLink size={12} />
                  Kelola components
                </Link>
              </div>
              {componentOptions?.length ? (
                <Select value={componentName} onValueChange={setComponentName}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih component..." />
                  </SelectTrigger>
                  <SelectContent>
                    {componentOptions.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        <code>{c.name}</code>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : components?.length ? (
                <p className="text-sm text-amber-600">
                  Semua component sudah dipakai tema lain. Tambahkan yang baru lewat Kelola components.
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  <Input
                    value={componentName}
                    onChange={(e) => setComponentName(e.target.value)}
                    placeholder="Belum ada component — ketik manual"
                  />
                  <p className="text-xs text-amber-600">
                    Belum ada master data component.{" "}
                    <Link href="/admin/master-data/theme-components" target="_blank" className="underline">
                      Tambah di sini
                    </Link>{" "}
                    agar bisa dipilih dari dropdown.
                  </p>
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <Label>Harga <span className="text-xs text-muted-foreground">(credit)</span></Label>
              <Input
                type="number"
                min={0}
                value={creditStr}
                onChange={(e) => setCreditStr(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Jumlah credit yang dibutuhkan untuk menggunakan tema ini.</p>
            </div>

            <div className="grid gap-2">
              <Label>Promo <span className="text-xs text-muted-foreground">(opsional, dalam credit)</span></Label>
              <Input
                type="number"
                min={0}
                placeholder="Kosongkan jika tidak ada promo"
                value={promoStr}
                onChange={(e) => setPromoStr(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Kosongkan = tidak ada promo. Isi <strong>0</strong> = tema gratis saat promo.
              </p>
            </div>

            <div className="grid gap-2">
              <Label>Gambar Thumbnail</Label>
              {thumbnailUrl && !thumbnailFile && (
                <Image
                  src={thumbnailUrl}
                  alt="thumbnail"
                  width={120}
                  height={120}
                  className="rounded-md object-cover w-20 h-20"
                />
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                className="cursor-pointer bg-white"
              />
              <p className="text-xs text-muted-foreground">
                Format: PNG, JPG, JPEG, GIF, WEBP. Maks 1 MB.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(v) => setIsActive(!!v)}
              />
              <Label htmlFor="isActive" className="cursor-pointer">Tema aktif (tampil ke user)</Label>
            </div>

            <div className="flex items-center gap-3 border-t pt-4">
              <Checkbox
                id="isShowAdmin"
                checked={isShowAdmin}
                onCheckedChange={(v) => setIsShowAdmin(!!v)}
              />
              <div>
                <Label htmlFor="isShowAdmin" className="cursor-pointer">Hanya tampil ke Admin</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tema custom yang hanya bisa dilihat oleh admin/superadmin. Berguna untuk tema yang dibuat khusus untuk klien.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t pt-4">
              <div>
                <p className="text-sm font-semibold">Halaman demo</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tampil di /{componentName ? componentName.toLowerCase() : "themeN"}/demo dan dibaca Google. Kosongkan kalau tema ini tidak ditampilkan ke publik.
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="themeDescription">Deskripsi</Label>
                <Textarea
                  id="themeDescription"
                  rows={8}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan warna, ornamen, dan bentuk cover tema ini. Pisahkan paragraf dengan baris kosong."
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="themeMetaDescription">Meta description</Label>
                <Textarea
                  id="themeMetaDescription"
                  rows={3}
                  maxLength={255}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Ringkasan satu atau dua kalimat yang muncul di hasil pencarian Google."
                />
                <p className={`text-xs ${metaDescription.length > 155 ? "text-amber-600" : "text-muted-foreground"}`}>
                  {metaDescription.length}/155 karakter. Google biasanya memotong teks setelah sekitar 155 karakter.
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="themeKeywords">Keywords</Label>
                <Input
                  id="themeKeywords"
                  value={keywordsStr}
                  onChange={(e) => setKeywordsStr(e.target.value)}
                  placeholder="undangan pernikahan hijau, undangan digital garden"
                />
                <p className="text-xs text-muted-foreground">Pisahkan dengan koma.</p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => { setIsOpen(false); resetForm(); }}>
              Batal
            </Button>
            <Button onClick={handleSubmit} disabled={isBusy}>
              {isBusy ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>{isUploading ? "Mengupload..." : "Menyimpan..."}</span></>
              ) : "Simpan"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Alert Hapus */}
      <AlertDialog open={isOpenDelete} onOpenChange={setIsOpenDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">Hapus Tema</AlertDialogTitle>
            <AlertDialogDescription className="text-base text-black font-normal">
              Apakah kamu yakin ingin menghapus tema{" "}
              <span className="font-bold">{selectedItem?.name}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setIsOpenDelete(false); setSelectedItem(null); }}>
              Batal
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isPendingDelete}>
              {isPendingDelete ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>Menghapus...</span></>
              ) : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
