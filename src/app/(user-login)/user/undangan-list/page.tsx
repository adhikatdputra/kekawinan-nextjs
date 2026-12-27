"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/frontend/composable/useAuth";
import useSession from "@/frontend/hook/useSession";
import { Button } from "@/components/ui/button";
import {
  IconPlus,
  IconLayoutDashboard,
  IconLink,
  IconUsers,
  IconEdit,
  IconTrash,
  IconGift,
  IconTicket,
  IconRosetteDiscountCheckFilled,
  IconCoin,
  IconAlertTriangle,
  IconX,
  IconArrowRight,
  IconCrown,
  IconUserCheck,
  IconTool,
  IconExternalLink,
  IconChevronDown,
  IconScan,
  IconCopy,
  IconArrowsMaximize,
  IconArrowsMinimize,
} from "@tabler/icons-react";
import { BrandCharacter } from "@/components/pages/home/brand-visual";
import { cmsFocusRing, cmsInput, cmsPrimaryButton, cmsSecondaryButton } from "@/components/pages/undangan/cms-ui";
import ThemeRequiredDialog from "@/components/pages/undangan/theme-required-dialog";
import PendingData from "@/components/ui/custom/pending-data";
import Image from "next/image";
import Link from "next/link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "react-hot-toast";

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
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { TRAKTEER_URL } from "@/frontend/constants/contact";
import undanganApi from "@/frontend/api/undangan";
import creditsApi from "@/frontend/api/credits";
import redeemApi from "@/frontend/api/redeem";
import themeApi from "@/frontend/api/theme";
import profileApi from "@/frontend/api/profile";
import { Undangan, UserCreditBalance, Theme, UndanganBody } from "@/frontend/interface/undangan";
import ThemePickerCaption from "@/components/pages/undangan/theme-picker-caption";
import ListPagination from "@/components/pages/undangan/list-pagination";
import { Loader2, ShoppingBag } from "lucide-react";
import InvitationTour, { IconAction, TourButton, useTour } from "@/components/pages/undangan/invitation-tour";


// Set to true when Shopee credit is ready to launch
const isShowCredit = false;
const UNDANGAN_PER_PAGE = 10;
const action = `${cmsSecondaryButton} px-2 motion-reduce:transition-none sm:px-4`;
const menuItem = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-brand-mint focus-visible:outline-2 focus-visible:outline-brand-focus";

export default function UndanganListPage() {
  const queryClient = useQueryClient();
  const [isLoaded, setIsLoaded] = useState(false);
  const [guide, setGuide] = useState<"auto" | "create" | { actionsFor: string } | null>("auto");
  const [isOpenTrakteer, setIsOpenTrakteer] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const dialogTitle = useRef<HTMLHeadingElement>(null);
  const [isDialogExpanded, setIsDialogExpanded] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Undangan | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<Undangan | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<Theme | null>(null);
  const [name, setName] = useState("");
  const [permalink, setPermalink] = useState("");
  const [formErrors, setFormErrors] = useState<{ name?: string; permalink?: string; theme?: string }>({});

  const [isOpenDelete, setIsOpenDelete] = useState(false);
  const [isOpenRedeem, setIsOpenRedeem] = useState(false);
  const [redeemCode, setRedeemCode] = useState("");
  const [isOpenPhoneWarning, setIsOpenPhoneWarning] = useState(false);
  const [isIssueDismissed, setIsIssueDismissed] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  // Pemulihan tema — untuk undangan yang themeId-nya kosong
  const [themeFixTarget, setThemeFixTarget] = useState<Undangan | null>(null);
  // Admin: perpanjang masa aktif undangan yang sudah expired
  const [extendTarget, setExtendTarget] = useState<Undangan | null>(null);
  const [extendDate, setExtendDate] = useState("");

  const { getUser, getUserName } = useAuth();
  const user = getUser();
  const isAdmin = user?.level === "admin" || user?.level === "superadmin";

  // ── Queries ──────────────────────────────────────────────────────────────────

  const [listPage, setListPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);
  const { data: undanganPage, isLoading: isLoadingUndangan, refetch: refetchUndangan } = useQuery({
    queryKey: ["undangan-me", user?.id, listPage],
    queryFn: () => undanganApi.getMyUndangan({ page: listPage, limit: UNDANGAN_PER_PAGE }),
    select: (data) => data.data.data as { rows: Undangan[]; total_page: number; total_data: number },
    placeholderData: keepPreviousData,
  });

  const undangan = undanganPage?.rows;
  const totalListPages = undanganPage?.total_page ?? 1;

  // Deleting the last undangan on the last page leaves that page empty
  useEffect(() => {
    if (undanganPage && undanganPage.rows.length === 0 && listPage > 1) {
      setListPage(Math.max(1, undanganPage.total_page));
    }
  }, [undanganPage, listPage]);

  const goToListPage = (next: number) => {
    setListPage(next);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const { data: creditData, isLoading: isLoadingCredits, refetch: refetchCredits } = useQuery({
    queryKey: ["my-credits", user?.id],
    queryFn: () => creditsApi.getMyCredits(),
    select: (data) => data.data.data as UserCreditBalance,
    enabled: !isAdmin,
  });

  const { data: themes, isLoading: isLoadingTheme } = useQuery({
    queryKey: ["themes-public"],
    queryFn: () => themeApi.getTheme(),
    select: (data) => data.data.data?.rows as Theme[],
  });

  const { data: profileData, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["user"],
    queryFn: () => profileApi.getUser(),
    select: (data) => data.data.data as { phone: string | null; fullname: string | null },
    enabled: !isAdmin,
  });

  // ── Derived values ────────────────────────────────────────────────────────────

  const hasPhone = !!(profileData?.phone);
  const balance = creditData?.balance ?? 0;

  // Harga efektif tema yang dipilih
  const effectiveCost = selectedTheme
    ? (selectedTheme.promo !== null && selectedTheme.promo !== undefined ? selectedTheme.promo : selectedTheme.credit)
    : 0;

  const canAfford = balance >= effectiveCost;
  const isCreating = !selectedItem && !duplicateSource;
  const needsPhone = !isAdmin && !hasPhone;
  const createReady = isLoaded && !isLoadingProfile && (guide === "create" || (guide === "auto" && undanganPage?.total_data === 0));
  // Without a phone number the tour stops at its first step, so that visit doesn't count as seen.
  const [showCreate, setShowCreate] = useTour("create", user?.id, createReady && !needsPhone);
  const showGuide = createReady && (guide === "create" || showCreate);
  const firstOwned = undangan?.find(item => (item.collaboratorRole ?? "OWNER") === "OWNER");
  const actionTarget = guide === "auto" && listPage === 1
    ? firstOwned
    : guide && typeof guide === "object" ? undangan?.find(item => item.id === guide.actionsFor) : undefined;
  const actionsReady = isLoaded && !isOpenTrakteer && !isOpen && !!actionTarget;
  const [showActions, setShowActions] = useTour("actions", user?.id, actionsReady);
  const formGuide = isCreating && showGuide;
  const formBody = useRef<HTMLDivElement>(null);
  const closeGuide = () => {
    setGuide(null);
    setShowCreate(false);
    formBody.current?.scrollTo({ top: 0 });
  };

  // ── Mutations ─────────────────────────────────────────────────────────────────

  const { mutate: updateUndangan, isPending: isPendingUpdate } = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UndanganBody }) =>
      undanganApi.updateUndangan(id, data),
    onSuccess: (data) => {
      if (data.data.success) {
        handleCancel();
        toast.success("Undangan berhasil diubah");
        refetchUndangan();
      } else {
        toast.error(data.data.message);
      }
    },
  });

  const { mutate: extendUndangan, isPending: isPendingExtend } = useMutation({
    mutationFn: ({ item, date }: { item: Undangan; date: string }) =>
      undanganApi.updateUndangan(item.id, {
        permalink: item.permalink,
        name: item.name,
        // Aktif sampai akhir hari yang dipilih (WIB)
        expired: new Date(`${date}T23:59:59+07:00`).toISOString(),
      }),
    onSuccess: () => {
      toast.success("Masa aktif undangan diperpanjang");
      setExtendTarget(null);
      refetchUndangan();
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err?.response?.data?.message ?? "Gagal memperpanjang masa aktif");
    },
  });

  const { mutate: createUndangan, isPending: isPendingCreate } = useMutation({
    mutationFn: (data: UndanganBody) => undanganApi.createUndangan(data),
    onSuccess: (data) => {
      if (data.data.success) {
        handleCancel();
        setGuide({ actionsFor: data.data.data.id });
        setIsOpenTrakteer(true);
        setListPage(1);
        queryClient.invalidateQueries({
          queryKey: ["undangan-me", user?.id],
          refetchType: listPage === 1 ? "active" : "none",
        });
        refetchCredits();
      } else {
        toast.error(data.data.message);
      }
    },
  });

  const { mutate: duplicateUndangan, isPending: isPendingDuplicate } = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UndanganBody }) =>
      undanganApi.duplicateUndangan(id, data),
    onSuccess: (data) => {
      if (data.data.success) {
        handleCancel();
        toast.success("Undangan berhasil diduplikat");
        refetchUndangan();
      } else {
        toast.error(data.data.message);
      }
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err?.response?.data?.message ?? "Gagal menduplikat undangan");
    },
  });

  const { mutate: deleteUndangan, isPending: isPendingDelete } = useMutation({
    mutationFn: (id: string) => undanganApi.deleteUndangan(id),
  });

  const { mutate: doRedeem, isPending: isPendingRedeem } = useMutation({
    mutationFn: (code: string) => redeemApi.redeemCode(code),
    onSuccess: (data) => {
      if (data.data.success) {
        toast.success(data.data.message);
        setIsOpenRedeem(false);
        setRedeemCode("");
        refetchCredits();
      } else {
        toast.error(data.data.message);
      }
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err?.response?.data?.message ?? "Kode tidak valid");
    },
  });

  // ── Helpers ───────────────────────────────────────────────────────────────────

  // Demo tema (permalink = componentName) tidak pernah kedaluwarsa
  const isExpired = (item: Undangan) =>
    !!item.expired &&
    new Date(item.expired) < new Date() &&
    item.theme?.componentName?.toLowerCase() !== item.permalink;

  const toDateInput = (date: Date) => date.toISOString().slice(0, 10);

  const openExtend = (item: Undangan) => {
    const threeMonths = new Date();
    threeMonths.setMonth(threeMonths.getMonth() + 3);
    setExtendDate(toDateInput(threeMonths));
    setExtendTarget(item);
  };

  const updatePermalink = (input: string) =>
    setPermalink(input.replace(/\s+/g, "-").replace(/[^\w-]+/g, "").toLowerCase());

  const openCreate = () => {
    if (needsPhone) {
      setGuide(null);
      setIsOpenPhoneWarning(true);
      return;
    }
    setSelectedItem(null);
    setDuplicateSource(null);
    if (showGuide || showCreate) setGuide("create");
    setIsOpen(true);
  };

  const openEdit = (item: Undangan) => {
    setFormErrors({});
    setSelectedItem(item);
    setDuplicateSource(null);
    setSelectedTheme(null);
    setName(item.name ?? "");
    setPermalink(item.permalink);
    setIsOpen(true);
  };

  const openDuplicate = (item: Undangan) => {
    setFormErrors({});
    setSelectedItem(null);
    setDuplicateSource(item);
    setSelectedTheme(null);
    setName(`${item.name ?? "Undangan"} (Copy)`);
    setPermalink("");
    setIsOpen(true);
  };

  const handleCancel = () => {
    if (isCreating) closeGuide();
    setIsOpen(false);
    setIsDialogExpanded(false);
    setSelectedItem(null);
    setDuplicateSource(null);
    setSelectedTheme(null);
    setName("");
    setPermalink("");
    setFormErrors({});
  };

  const handleSubmit = () => {
    if (formGuide) closeGuide();
    // Butuh pilih tema saat buat baru / duplikat (bukan edit)
    const needsTheme = !selectedItem;

    const errors: { name?: string; permalink?: string; theme?: string } = {};
    if (!name.trim()) errors.name = "Nama undangan wajib diisi";
    if (!permalink.trim()) errors.permalink = "URL undangan wajib diisi";
    else if (permalink.trim().length < 3) errors.permalink = "URL undangan minimal 3 karakter";
    if (needsTheme && !selectedTheme) errors.theme = "Pilih tema terlebih dahulu";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error(Object.values(errors)[0] ?? "Lengkapi data undangan terlebih dahulu");
      return;
    }

    // Non-admin: pastikan credit cukup untuk tema yang dipilih
    if (needsTheme && !isAdmin && !canAfford) {
      toast.error(`Credit tidak cukup. Tema ini butuh ${effectiveCost} credit, kamu punya ${balance}.`);
      return;
    }

    setFormErrors({});

    if (duplicateSource) {
      duplicateUndangan({ id: duplicateSource.id, data: { name, permalink, themeId: selectedTheme?.id } });
    } else if (selectedItem) {
      updateUndangan({ id: selectedItem.id, data: { name, permalink } });
    } else {
      createUndangan({ name, permalink, themeId: selectedTheme?.id });
    }
  };

  const handleDeleteUndangan = () => {
    if (!selectedItem?.id) return;
    deleteUndangan(selectedItem.id, {
      onSuccess: () => {
        setIsOpenDelete(false);
        setSelectedItem(null);
        toast.success("Undangan berhasil dihapus");
        refetchUndangan();
      },
    });
  };

  useSession();
  useEffect(() => { setIsLoaded(true); }, []);

  return (
    <>
      <main className="min-h-[80vh] bg-brand-cream pt-[88px] text-brand-ink">
      <header className="bg-brand-mint px-6 py-8 sm:py-12">
        <div className="mx-auto grid max-w-[1160px] items-center gap-8 sm:grid-cols-[minmax(0,1.5fr)_1fr] lg:gap-16">
          <div>
            <p className="mb-3.5 text-sm font-bold">Ruang persiapan kalian</p>
            <h1 className="font-recoleta-alt text-[clamp(2rem,3.5vw,3.4rem)] leading-[1.2] font-bold tracking-tight [overflow-wrap:anywhere]">
              Halo{isLoaded && getUserName() ? <>, <span className="text-brand-leaf">{getUserName()}</span></> : ""}.
            </h1>
            <p className="mt-4 max-w-[520px] leading-relaxed text-brand-muted">Siapkan undangan, kirim ke tamu, dan pantau kehadiran mereka di sini.</p>
            <div className="mt-5 flex flex-wrap gap-4">
              <button type="button" data-tour="create" onClick={openCreate} disabled={isLoadingProfile} className={`${cmsPrimaryButton} scroll-mt-28`}><IconPlus size={18} aria-hidden="true" />Buat undangan</button>
              {!showGuide && undanganPage && (
                <button type="button" onClick={() => setGuide("create")} className={`min-h-11 text-sm font-semibold text-brand-green underline underline-offset-4 ${cmsFocusRing}`}>
                  Lihat panduan
                </button>
              )}
              {isShowCredit && !isAdmin && <Button variant="outline" onClick={() => setIsOpenRedeem(true)}><IconTicket size={18} />Tukar kode</Button>}
            </div>
          </div>
          <div className="relative isolate mx-auto hidden aspect-[17/12] w-full max-w-[340px] sm:block" aria-hidden="true">
            <div className="absolute inset-x-[4%] top-[8%] bottom-0 -z-10 rounded-[48%_48%_20px_20px] bg-brand-yellow" />
            <BrandCharacter character="host" className="absolute bottom-0 -left-[8%] w-[67%]" />
            <BrandCharacter character="courier" className="absolute right-[-5%] -bottom-1 w-[58%]" />
          </div>
        </div>
      </header>
      {showGuide && !isOpen && !isOpenPhoneWarning && (
        <InvitationTour mode="start" needsPhone={needsPhone} onSwitch={openCreate} onClose={closeGuide} />
      )}
      <div className="mx-auto max-w-[1160px] px-4 pt-8 pb-24 sm:px-6 sm:pt-12">
        <div className="flex flex-col gap-10">

          {/* ── Credit Balance ──────────────────────────────────────────────── */}
          {isShowCredit && !isAdmin && (
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-bold">Credit Kamu</h2>
              {isLoadingCredits ? (
                <PendingData />
              ) : balance > 0 ? (
                <div className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-border shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-green-soft-kwn flex items-center justify-center">
                      <IconCoin size={24} className="text-green-kwn" />
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-green-kwn leading-none">{balance}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">credit tersedia</p>
                    </div>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <Button variant="outline" onClick={() => setIsOpenRedeem(true)}>
                      <IconTicket size={16} />
                      Tukar Kode
                    </Button>
                    <Button onClick={openCreate} disabled={isLoadingProfile}>
                      <IconPlus size={16} />
                      Buat Undangan
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 py-10 border border-dashed border-border rounded-2xl text-center">
                  <ShoppingBag className="w-10 h-10 text-muted-foreground" />
                  <div>
                    <p className="font-semibold">Belum punya credit</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Beli di Shopee, lalu tukar kode yang kamu dapat di sini.
                    </p>
                  </div>
                  <Button onClick={() => setIsOpenRedeem(true)}>
                    <IconTicket size={16} />
                    Tukar Kode
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ── Daftar Undangan ─────────────────────────────────────────────── */}
          <div className="flex flex-col gap-4">
            <div ref={listTopRef} className="scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <h2 className="font-recoleta-alt text-xl font-bold sm:text-[26px]">Undangan kalian</h2>
                <div className="flex items-center gap-1">
                  {firstOwned && (
                    <TourButton onClick={() => {
                      setGuide({ actionsFor: firstOwned.id });
                      setShowActions(true);
                    }} />
                  )}
                  <Link href="/faq" className="text-sm text-brand-green underline underline-offset-4">Butuh bantuan?</Link>
                </div>
              </div>
              {undangan?.some(item => item.collaboratorRole !== "CREW") && (
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                  Mulai dari <strong>Isi undangan</strong>, cek hasilnya di <strong>Pratinjau</strong>, lalu buka <strong>Kelola tamu</strong> untuk mengirim lewat WhatsApp.
                </p>
              )}
            </div>
            {isLoadingUndangan ? (
              <PendingData />
            ) : (undanganPage?.total_data ?? 0) === 0 ? (
              <div className="rounded-2xl bg-brand-sky px-6 py-10 text-center">
                <BrandCharacter character="courier" className="mx-auto mb-6 w-[140px]" />
                <h3 className="font-recoleta-alt text-2xl font-bold">Buat undangan pertama kalian</h3>
                <p className="mx-auto mt-3 mb-6 max-w-[420px] leading-relaxed text-brand-muted">Pilih tema, isi detail acara, lalu tambahkan tamu.</p>
                <button type="button" className={cmsPrimaryButton} onClick={openCreate} disabled={isLoadingProfile}><IconPlus size={18} aria-hidden="true" />Buat undangan</button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {undangan?.map((item: Undangan) => {
                  const role = item.collaboratorRole ?? "OWNER";
                  const isOwner = role === "OWNER";
                  const showActionTour = actionsReady && showActions && item === actionTarget;

                  const isCrew = role === "CREW";
                  const base = `/user/undangan/${item.id}`;
                  const canFixTheme = !item.theme?.componentName && (isOwner || isAdmin);
                  const { label, icon: RoleIcon, chip } = {
                    OWNER: { label: "Pemilik", icon: IconCrown, chip: "bg-brand-mint text-brand-green" },
                    MEMBER: { label: "Member", icon: IconUserCheck, chip: "bg-brand-sky text-brand-focus" },
                    CREW: { label: "Crew", icon: IconTool, chip: "bg-brand-yellow text-brand-ink" },
                  }[role];

                  return (
                    <article key={item.id} className="rounded-2xl border border-brand-line bg-white p-4 sm:p-6">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
                        {/* Left: name + meta */}
                        <div data-tour={showActionTour ? "details" : undefined} className="flex min-w-0 scroll-mt-24 flex-col gap-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link href={`${base}/overview`} className="font-recoleta-alt text-xl font-bold [overflow-wrap:anywhere] hover:underline hover:underline-offset-4">{item.name}</Link>
                            {isExpired(item) &&
                              (isAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => openExtend(item)}
                                  title="Perpanjang masa aktif"
                                  className="text-xs bg-red-100 text-red-600 border border-red-200 px-2 py-0.5 rounded-full hover:bg-red-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 transition-colors"
                                >
                                  Perpanjang masa aktif
                                </button>
                              ) : (
                                <span className="text-xs bg-red-100 text-red-600 border border-red-200 px-2 py-0.5 rounded-full">Kedaluwarsa</span>
                              ))}
                          </div>
                          <p className="mb-1.5 text-sm text-brand-muted [overflow-wrap:anywhere]">kekawinan.com/{item.permalink}</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Role chip */}
                            <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${chip}`}>
                              <RoleIcon size={11} />
                              {label}
                            </span>
                            {!isOwner && item.invitedByName && (
                              <span className="text-xs text-muted-foreground">
                                · Diundang oleh <span className="font-medium">{item.invitedByName}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div role="group" aria-label={`Tindakan untuk ${item.name}`}
                          className="grid grid-cols-2 gap-2 border-t border-brand-line pt-4 sm:flex sm:flex-wrap lg:shrink-0 lg:border-0 lg:pt-0">
                          {isCrew ? (
                            <a href={`/${item.permalink}/scanner`} target="_blank" rel="noopener" className={`${cmsPrimaryButton} col-span-2`}>
                              <IconScan size={18} aria-hidden="true" /> Scan kehadiran
                            </a>
                          ) : (
                            <Link data-tour={showActionTour ? "edit" : undefined} href={`${base}/cover-pembuka`} prefetch={false} className={`${cmsPrimaryButton} col-span-2 scroll-mt-24`}>
                              <IconEdit size={18} aria-hidden="true" /> Isi undangan
                            </Link>
                          )}
                          {item.theme?.componentName && (
                            <a data-tour={showActionTour ? "preview" : undefined} href={`/${item.permalink}/demo`} target="_blank" rel="noopener" className={`${action} scroll-mt-24`}>
                              <IconExternalLink size={16} aria-hidden="true" /> Pratinjau<span className="sr-only"> (tab baru)</span>
                            </a>
                          )}
                          {!isCrew && (
                            <Link data-tour={showActionTour ? "guests" : undefined} href={`${base}/tamu-undangan`} className={`${action} scroll-mt-24`}>
                              <IconUsers size={16} aria-hidden="true" /> Kelola tamu
                            </Link>
                          )}
                          <Popover open={openMenuId === item.id} onOpenChange={open => {
                            if (open && showActionTour) setShowActions(false);
                            setOpenMenuId(open ? item.id : null);
                          }}>
                            <PopoverTrigger data-tour={showActionTour ? "more" : undefined} className={`${action} scroll-mt-24 ${!isCrew && item.theme?.componentName ? "col-span-2" : ""}`}>
                              Lainnya <IconChevronDown size={16} aria-hidden="true" />
                            </PopoverTrigger>
                            <PopoverContent align="end" collisionPadding={12} aria-label={`Menu ${item.name}`}
                              className="max-h-(--radix-popover-content-available-height) w-64 overflow-y-auto rounded-xl border-brand-line p-2 text-brand-ink motion-reduce:animate-none"
                              onClick={() => setOpenMenuId(null)}>
                              <Link href={`${base}/overview`} className={menuItem}>
                                <IconLayoutDashboard size={18} aria-hidden="true" /> Ringkasan dan ucapan
                              </Link>
                              {isCrew && (
                                <Link href={`${base}/tamu-undangan`} className={menuItem}>
                                  <IconUsers size={18} aria-hidden="true" /> Kelola tamu
                                </Link>
                              )}
                              <Link href={`${base}/kado-pernikahan`} className={menuItem}>
                                <IconGift size={18} aria-hidden="true" /> Kado pernikahan
                              </Link>
                              {!isCrew && (
                                <a href={`/${item.permalink}/scanner`} target="_blank" rel="noopener" className={menuItem}>
                                  <IconScan size={18} aria-hidden="true" /> Scan kehadiran
                                </a>
                              )}
                              {(isOwner || isAdmin) && (
                                <>
                                  <Separator className="my-1" />
                                  {isOwner && (
                                    <button type="button" className={menuItem} onClick={() => openEdit(item)}>
                                      <IconLink size={18} aria-hidden="true" /> Ubah nama dan tautan
                                    </button>
                                  )}
                                  <button type="button" className={menuItem} onClick={() => openDuplicate(item)}>
                                    <IconCopy size={18} aria-hidden="true" /> Duplikat undangan
                                  </button>
                                </>
                              )}
                              {isOwner && (
                                <>
                                  <Separator className="my-1" />
                                  <button type="button" className={`${menuItem} text-red-700 hover:bg-red-50`}
                                    onClick={() => { setSelectedItem(item); setIsOpenDelete(true); }}>
                                    <IconTrash size={18} aria-hidden="true" /> Hapus undangan
                                  </button>
                                </>
                              )}
                            </PopoverContent>
                          </Popover>
                        </div>
                      </div>
                      {showActionTour && (
                        <InvitationTour mode="actions" hasPreview={!!item.theme?.componentName} onClose={() => setShowActions(false)} />
                      )}
                      {!item.theme?.componentName && (
                        <div className="mt-4 flex flex-col gap-3 border-t border-brand-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-amber-900">
                            {canFixTheme ? "Pilih tema agar tamu bisa membuka undangan." : "Minta pemilik memilih tema agar undangan bisa dibuka."}
                          </p>
                          {canFixTheme && <button type="button" onClick={() => setThemeFixTarget(item)} className={cmsPrimaryButton}>Pilih tema</button>}
                        </div>
                      )}
                    </article>
                  );
                })}
                {totalListPages > 1 && (
                  <ListPagination page={listPage} totalPages={totalListPages} onChange={goToListPage} />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      </main>
      {/* ── Dialog: Tukar Kode ──────────────────────────────────────────────── */}
      <Dialog open={isOpenRedeem} onOpenChange={(open) => { setIsOpenRedeem(open); if (!open) setRedeemCode(""); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Tukar Kode Redeem</DialogTitle>
            <DialogDescription>Masukkan kode yang kamu terima setelah pembelian di Shopee.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Label>Kode Redeem</Label>
            <Input
              placeholder="KKW-GRAND-A1B2C3"
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
              className="font-mono tracking-widest"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => { setIsOpenRedeem(false); setRedeemCode(""); }}>Batal</Button>
            <Button onClick={() => doRedeem(redeemCode)} disabled={isPendingRedeem || !redeemCode.trim()}>
              {isPendingRedeem ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Menukar...</span></> : "Tukar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Buat / Edit Undangan ────────────────────────────────────── */}
      <Dialog open={isOpen} onOpenChange={handleCancel}>
        <form>
          <DialogContent
            showCloseButton={false}
            onOpenAutoFocus={event => {
              event.preventDefault();
              if (!formGuide) dialogTitle.current?.focus();
            }}
            className={`max-h-[94dvh] grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-3 rounded-2xl p-4 text-brand-ink data-[state=open]:animate-none motion-reduce:animate-none sm:gap-4 sm:p-6 [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:p-3 ${isDialogExpanded
              ? "h-[94dvh] max-w-[96vw] sm:max-w-[96vw]"
              : "sm:max-w-[560px]"}`}
          >
            <DialogHeader className="-my-2 flex-row items-center justify-between text-left">
              <DialogTitle ref={dialogTitle} tabIndex={-1} className="font-recoleta-alt text-lg leading-tight outline-none max-[360px]:text-base sm:text-2xl">
                {selectedItem ? "Ubah nama dan tautan" : duplicateSource ? "Duplikat undangan" : "Buat undangan"}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Isi nama dan tautan undangan{!selectedItem && ", lalu pilih tema"}.
              </DialogDescription>
              <div className="-mr-2 flex shrink-0">
                {isCreating && (
                  <TourButton onClick={() => setGuide("create")} />
                )}
                {!selectedItem && (
                  <IconAction label={isDialogExpanded ? "Perkecil" : "Layar penuh"} onClick={() => setIsDialogExpanded(v => !v)}>
                    {isDialogExpanded ? <IconArrowsMinimize size={18} aria-hidden="true" /> : <IconArrowsMaximize size={18} aria-hidden="true" />}
                  </IconAction>
                )}
                <IconAction label="Tutup" onClick={handleCancel}>
                  <IconX size={18} aria-hidden="true" />
                </IconAction>
              </div>
              {isOpen && formGuide && (
                <InvitationTour
                  mode="form"
                  onClose={closeGuide}
                  onSwitch={() => {
                    setIsOpen(false);
                    setIsDialogExpanded(false);
                  }}
                />
              )}
            </DialogHeader>
            <div ref={formBody} className={`grid min-h-0 auto-rows-max grid-cols-1 content-start gap-4 overscroll-contain p-2 ${formGuide ? "overflow-hidden after:h-[60dvh]" : "overflow-y-auto"}`}>
              <div data-tour="name" className="grid scroll-mt-2 gap-2">
                <Label htmlFor="name">Nama Undangan</Label>
                <Input
                  id="name"
                  placeholder="Dinda & Rama"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                  }}
                  aria-invalid={!!formErrors.name}
                  className={cmsInput}
                />
                {formErrors.name && <p className="text-xs text-red-500">{formErrors.name}</p>}
              </div>
              <div data-tour="link" className="grid scroll-mt-2 grid-cols-1 gap-2">
                <Label htmlFor="permalink">Tautan undangan</Label>
                <div className={`flex min-h-11 items-center rounded-xl border bg-white px-3 focus-within:border-brand-focus focus-within:ring-2 focus-within:ring-brand-focus/30 ${formErrors.permalink ? "border-red-500" : "border-brand-line"}`}>
                  <div className="flex items-center gap-0 flex-1 min-w-0 text-sm">
                    <span className="text-muted-foreground shrink-0">kekawinan.com/</span>
                    <input
                      id="permalink"
                      type="text"
                      placeholder="dinda-rama"
                      maxLength={200}
                      aria-invalid={!!formErrors.permalink}
                      value={permalink}
                      onChange={(e) => {
                        updatePermalink(e.target.value);
                        if (formErrors.permalink) setFormErrors((p) => ({ ...p, permalink: undefined }));
                      }}
                      className="min-w-0 flex-1 scroll-my-12 bg-transparent text-base font-semibold text-brand-green outline-none placeholder:font-normal placeholder:text-brand-muted md:text-sm"
                    />
                  </div>
                </div>
                {formErrors.permalink && <p className="text-xs text-red-500">{formErrors.permalink}</p>}
              </div>

              {!selectedItem && (
                <>
                  <Separator className="my-2" />
                  <div data-tour="theme" className={`grid scroll-mt-2 grid-cols-1 gap-3 ${formGuide ? "max-h-[34dvh] overflow-y-auto overscroll-contain" : ""}`}>
                    <div className="flex items-center justify-between">
                      <Label className={formErrors.theme ? "text-red-500" : ""}>Pilih Tema</Label>
                      {!isAdmin && (
                        <span className="text-xs text-muted-foreground">
                          Credit kamu:{" "}
                          <span className="font-semibold text-green-kwn">{balance}</span>
                        </span>
                      )}
                    </div>
                    {(isLoadingTheme || !themes?.length) && (
                      <p className="text-sm text-brand-muted" role="status">
                        {isLoadingTheme ? "Memuat tema…" : "Tema belum tersedia. Coba muat ulang halaman."}
                      </p>
                    )}
                    {formErrors.theme && <p className="text-xs text-red-500">{formErrors.theme}</p>}
                    <div
                      className={
                        isDialogExpanded
                          ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 px-1"
                          : "grid grid-cols-2 sm:grid-cols-3 gap-3 px-1"
                      }
                    >
                      {themes?.map((item: Theme) => {
                        const cost = item.promo !== null && item.promo !== undefined ? item.promo : item.credit;
                        const affordable = isAdmin || balance >= cost;
                        const isSelected = selectedTheme?.id === item.id;

                        return (
                          <div key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                if (!affordable) return;
                                setSelectedTheme(item);
                                if (formErrors.theme) setFormErrors((p) => ({ ...p, theme: undefined }));
                              }}
                              aria-pressed={isSelected}
                              aria-label={`Pilih tema ${item.name}`}
                              className={`group relative w-full ${!affordable ? "opacity-50 cursor-not-allowed" : ""}`}
                            >
                              <div className={`relative rounded-lg overflow-hidden ${isSelected ? "ring-2 ring-green-kwn ring-offset-1" : "border border-border"}`}>
                                <Image
                                  src={item.thumbnail}
                                  alt={item.name}
                                  width={300}
                                  height={400}
                                  className="w-full h-auto object-cover"
                                />
                                {/* Badge harga credit */}
                                <div className="absolute top-2 left-2">
                                  {item.promo !== null && item.promo !== undefined ? (
                                    <div className="flex flex-col gap-0.5">
                                      <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded font-medium">
                                        {item.promo === 0 ? "GRATIS" : `${item.promo} credit`}
                                      </span>
                                      <span className="text-xs bg-black/60 text-white/70 px-1.5 py-0.5 rounded line-through">
                                        {item.credit} credit
                                      </span>
                                    </div>
                                  ) : (
                                    <span className={`text-xs text-white px-1.5 py-0.5 rounded font-medium ${item.credit === 0 ? "bg-red-500" : "bg-green-kwn"}`}>
                                      {item.credit === 0 ? "GRATIS" : `${item.credit} credit`}
                                    </span>
                                  )}
                                </div>
                                {/* Badge dipilih */}
                                {isSelected && (
                                  <div className="absolute top-2 right-2">
                                    <div className="flex items-center gap-1 rounded-full bg-green-kwn px-2 py-1 text-white text-xs">
                                      <IconRosetteDiscountCheckFilled size={12} />
                                      <span>Dipilih</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </button>
                            <ThemePickerCaption theme={item} />
                          </div>
                        );
                      })}
                    </div>

                    {/* Peringatan tidak cukup credit */}
                    {!isAdmin && selectedTheme && !canAfford && (
                      <p className="text-xs text-red-500">
                        Credit tidak cukup. Tema ini butuh {effectiveCost} credit, kamu punya {balance}.
                      </p>
                    )}
                    {!isAdmin && selectedTheme && canAfford && (
                      <p className="text-xs text-muted-foreground">
                        Sisa credit setelah buat undangan:{" "}
                        <span className="font-semibold text-foreground">{balance - effectiveCost}</span>
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
            <DialogFooter className="flex-row flex-wrap justify-end border-t border-brand-line pt-3">
              <DialogClose asChild>
                <Button variant="outline" className={`${cmsSecondaryButton} px-3`} onClick={handleCancel}>Batal</Button>
              </DialogClose>
              <Button
                type="button"
                data-tour="save"
                className={`${cmsPrimaryButton} px-3`}
                disabled={isPendingCreate || isPendingUpdate || isPendingDuplicate}
                onClick={handleSubmit}
              >
                {isPendingCreate || isPendingUpdate || isPendingDuplicate
                  ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Menyimpan...</span></>
                  : selectedItem ? "Simpan" : duplicateSource ? "Duplikat Undangan" : "Buat Undangan"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </form>
      </Dialog>

      {/* ── Dialog: Pilih Tema (undangan tanpa tema) ────────────────────────── */}
      {themeFixTarget && (
        <ThemeRequiredDialog
          open={!!themeFixTarget}
          onOpenChange={(open) => { if (!open) setThemeFixTarget(null); }}
          undanganId={themeFixTarget.id}
          undanganName={themeFixTarget.name}
          paidCredits={themeFixTarget._count?.userCredits ?? 0}
          cancelLabel="Batal"
          onSuccess={() => { refetchUndangan(); refetchCredits(); }}
        />
      )}

      {/* ── Dialog: Hapus ───────────────────────────────────────────────────── */}
      <AlertDialog open={isOpenDelete} onOpenChange={setIsOpenDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">Hapus Undangan</AlertDialogTitle>
            <AlertDialogDescription className="text-lg text-black font-normal">
              Apakah kamu yakin ingin menghapus undangan{" "}
              <span className="font-semibold">{selectedItem?.name}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setIsOpenDelete(false); setSelectedItem(null); }}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUndangan} disabled={isPendingDelete}>
              {isPendingDelete ? <Loader2 className="w-4 h-4 animate-spin" /> : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isOpenTrakteer} onOpenChange={setIsOpenTrakteer}>
        <DialogContent
          className="max-h-[90svh] overflow-y-auto rounded-2xl text-brand-ink motion-reduce:animate-none sm:max-w-md"
          onCloseAutoFocus={event => event.preventDefault()}
        >
          <BrandCharacter character="gift" className="mx-auto w-24" />
          <DialogHeader className="sm:text-center">
            <DialogTitle className="font-recoleta-alt text-2xl leading-tight">Undangan berhasil dibuat!</DialogTitle>
            <DialogDescription className="leading-relaxed text-brand-muted">
              Kalau Kekawinan membantu persiapan kalian, yuk dukung kami lewat Trakteer agar kami bisa terus mengembangkan fitur undangan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-center">
            <DialogClose className={cmsSecondaryButton}>{showActions ? "Lanjut ke tur" : "Tutup"}</DialogClose>
            <DialogClose asChild>
              <a href={TRAKTEER_URL} target="_blank" rel="noopener noreferrer"
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 ${cmsFocusRing}`}>
                Dukung kami di Trakteer <IconExternalLink size={17} aria-hidden="true" />
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Perpanjang Masa Aktif (admin) ───────────────────────────── */}
      <Dialog open={!!extendTarget} onOpenChange={(open) => { if (!open) setExtendTarget(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Perpanjang masa aktif</DialogTitle>
            <DialogDescription>
              {extendTarget?.name} berakhir pada{" "}
              {extendTarget?.expired
                ? new Date(extendTarget.expired).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Asia/Jakarta",
                  })
                : "-"}
              . Pilih tanggal baru, undangan aktif sampai akhir hari itu.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-1">
            <Label htmlFor="extendDate">Aktif sampai</Label>
            <Input
              id="extendDate"
              type="date"
              min={toDateInput(new Date(Date.now() + 24 * 60 * 60 * 1000))}
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
            />
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setExtendTarget(null)}>
              Batal
            </Button>
            <Button
              disabled={!extendDate || isPendingExtend}
              onClick={() => extendTarget && extendUndangan({ item: extendTarget, date: extendDate })}
            >
              {isPendingExtend ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>Menyimpan...</span></>
              ) : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Peringatan Nomor HP ─────────────────────────────────────── */}
      <Dialog open={isOpenPhoneWarning} onOpenChange={setIsOpenPhoneWarning}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <IconAlertTriangle size={20} />
              Lengkapi Profil Kamu
            </DialogTitle>
            <DialogDescription />
          </DialogHeader>
          <div className="flex flex-col gap-4 py-1">
            <p className="text-sm text-gray-700 leading-relaxed">
              Kamu belum mengisi <strong>nomor WhatsApp</strong> di profil kamu.
              Nomor ini diperlukan agar tim Kekawinan bisa menghubungi kamu jika ada kendala terkait undanganmu.
            </p>
            <p className="text-xs text-muted-foreground">
              Silahkan lengkapi profil kamu terlebih dahulu sebelum membuat undangan.
            </p>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setIsOpenPhoneWarning(false)}>
              Nanti
            </Button>
            <Link href="/user/profile">
              <Button className="flex items-center gap-2">
                Lengkapi Profil
                <IconArrowRight size={16} />
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Issue Badge ─────────────────────────────────────────────────────── */}
      {isLoaded && !isAdmin && profileData && !hasPhone && !isIssueDismissed && (
        <div className="fixed bottom-6 left-6 z-50">
          <button
            onClick={() => setIsOpenPhoneWarning(true)}
            className="flex items-center gap-2 bg-amber-500 text-white text-sm font-semibold px-4 py-2 rounded-full shadow-lg hover:bg-amber-600 transition-colors"
          >
            <IconAlertTriangle size={16} />
            1 Issue
          </button>
          <button
            onClick={() => setIsIssueDismissed(true)}
            className="absolute -top-2 -right-2 w-5 h-5 bg-gray-700 text-white rounded-full flex items-center justify-center hover:bg-gray-900 transition-colors"
            title="Tutup"
          >
            <IconX size={11} />
          </button>
        </div>
      )}
    </>
  );
}
