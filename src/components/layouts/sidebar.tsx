"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GalleryHorizontalEnd,
  Images,
  UserPen,
  UserRoundPlus,
  Settings,
  CalendarHeart,
  Gift,
  CakeSlice,
  Users,
  Heart,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import useSession from "@/frontend/hook/useSession";
import Link from "next/link";

import {
  Sidebar,
  useSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Image from "next/image";
import InvitationTour, { TourButton, useTour } from "@/components/pages/undangan/invitation-tour";
import { Skeleton } from "@/components/ui/skeleton";

import { useQuery } from "@tanstack/react-query";
import undanganApi from "@/frontend/api/undangan";
import { formatDate } from "@/helper/date";
import { cn } from "@/lib/utils";
import { useAuth } from "@/frontend/composable/useAuth";
import { TRAKTEER_URL } from "@/frontend/constants/contact";

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus";

export function AppSidebar() {
  useSession();
  const params = useParams();
  const pathname = usePathname();
  const id = params.id as string;
  const { getUser } = useAuth();
  const userId = getUser()?.id;
  const { isMobile, openMobile, open, setOpenMobile } = useSidebar();

  const menuItems = [
    {
      title: "Dashboard",
      text: "Cek jumlah tamu yang sudah mengonfirmasi kehadiran dan baca ucapan yang masuk.",
      url: `/user/undangan/${id}/overview`,
      icon: LayoutDashboard,
    },
    {
      title: "Tamu Undangan",
      text: "Tambahkan daftar tamu, lalu kirim tautan undangan masing-masing lewat WhatsApp.",
      url: `/user/undangan/${id}/tamu-undangan`,
      icon: UserRoundPlus,
    },
  ];

  const menuGift = [
    {
      title: "Kado",
      text: "Buat daftar kado yang kalian inginkan. Tamu bisa memilih hadiah dari daftar ini.",
      url: `/user/undangan/${id}/kado-pernikahan`,
      icon: Gift,
    },
    {
      title: "Amplop Digital",
      text: "Tambahkan rekening atau dompet digital untuk hadiah uang, serta alamat untuk kiriman kado.",
      url: `/user/undangan/${id}/amplop-digital`,
      icon: CakeSlice,
    },
  ];

  // Menu items.
  const items = [
    {
      title: "Cover Pembuka",
      text: "Mulai di sini untuk mengatur nama, tanggal pernikahan, dan foto yang pertama kali dilihat tamu.",
      url: `/user/undangan/${id}/cover-pembuka`,
      icon: GalleryHorizontalEnd,
    },
    {
      title: "Informasi Mempelai",
      text: "Lengkapi nama dan foto kedua mempelai serta nama orang tua masing-masing.",
      url: `/user/undangan/${id}/informasi-mempelai`,
      icon: UserPen,
    },
    {
      title: "Informasi Acara",
      text: "Masukkan jadwal dan alamat acara. Tambahkan peta agar tamu mudah menemukan lokasi.",
      url: `/user/undangan/${id}/informasi-acara`,
      icon: CalendarHeart,
    },
    {
      title: "Galeri Foto",
      text: "Pilih hingga enam foto untuk ditampilkan di galeri undangan.",
      url: `/user/undangan/${id}/galeri-foto`,
      icon: Images,
    },
    {
      title: "Love Story",
      text: "Ceritakan perjalanan kalian, dari pertama bertemu sampai memutuskan untuk menikah.",
      url: `/user/undangan/${id}/love-story`,
      icon: Heart,
    },
    {
      title: "Setting",
      text: "Atur siapa yang bisa membuka undangan, sapaan di dalamnya, dan teks pesan WhatsApp untuk tamu.",
      url: `/user/undangan/${id}/setting`,
      icon: Settings,
    },
  ];

  const { data: undangan, isLoading } = useQuery({
    queryKey: ["undangan-detail", id],
    queryFn: () => undanganApi.getUndanganDetail(id),
    select: (data) => data.data.data,
  });

  const isOwner = !!undangan && undangan.userId === userId;
  // The guest page opens its own tour first, so there this one waits for a click
  // on its button or for the next page
  const [menuTourAsked, setMenuTourAsked] = useState(false);
  const tourAllowed =
    !!undangan?.theme && (menuTourAsked || pathname !== `/user/undangan/${id}/tamu-undangan`);
  const menuReady = tourAllowed && (isMobile ? openMobile : open);
  const [showTour, setShowTour] = useTour("menu", userId, menuReady);
  const touring = menuReady && showTour;

  // On a phone the menu starts hidden: open it for the first tour
  const openForTour = isMobile && tourAllowed && showTour;
  useEffect(() => {
    if (openForTour) setOpenMobile(true);
  }, [openForTour, setOpenMobile]);

  const groups = [
    {
      label: "Tamu",
      items: [
        ...menuItems,
        ...(isOwner
          ? [{
              title: "Kolaborator",
              text: "Undang pasangan atau tim acara untuk membantu mengelola undangan. Pilih peran sesuai tugas mereka.",
              url: `/user/undangan/${id}/kolaborator`,
              icon: Users,
            }]
          : []),
      ],
    },
    { label: "Isi undangan", items },
    { label: "Kado pernikahan", items: menuGift },
  ];

  return (
    <Sidebar className="border-brand-line!">
      {/* One wrapper so the brand background also covers the mobile sheet,
          which doesn't receive Sidebar's className */}
      <div className="flex h-full min-h-0 flex-col bg-brand-cream text-brand-ink">
        <SidebarHeader className="flex-row items-center justify-between px-4 py-1">
          <Link href="/user/undangan-list" className={`rounded-md ${focusRing}`}>
            <Image
              src="/images/kekawinan-logo.png"
              alt="Kekawinan"
              width={200}
              height={200}
              className="h-auto w-[150px]"
            />
          </Link>
          {undangan?.theme && <TourButton label="Lihat panduan menu" onClick={() => { setMenuTourAsked(true); setShowTour(true); }} />}
          {touring && (
            <InvitationTour
              mode="menu"
              onClose={() => setShowTour(false)}
              steps={[
                {
                  target: "menu-preview",
                  title: "Preview undangan",
                  text: "Buka undangan di tab baru untuk melihat tampilannya dari sisi tamu. Simpan perubahan dulu agar hasil terbaru terlihat.",
                },
                ...groups.flatMap(group => group.items.map(({ title, text }) => ({ target: title, title, text }))),
                ...(isMobile
                  ? [{
                      target: "menu-device",
                      title: "Lebih nyaman di laptop",
                      text: "Kalian tetap bisa mengatur undangan dari HP. Tapi untuk mengisi data, mengunggah foto, dan mengelola tamu, kami sarankan pakai laptop atau PC. Cukup masuk dengan akun yang sama.",
                    }]
                  : []),
              ]}
            />
          )}
        </SidebarHeader>
        <SidebarContent className={touring ? "gap-1 overflow-hidden" : "gap-1"}>
          <SidebarGroup className="px-4 pt-1 pb-3">
            <div data-tour="menu-device" className="rounded-2xl bg-brand-mint p-4">
              {isLoading ? (
                <div className="grid gap-2">
                  <Skeleton className="h-5 w-3/4 rounded-md bg-white/70" />
                  <Skeleton className="h-4 w-1/2 rounded-md bg-white/70" />
                  <Skeleton className="mt-2 h-11 w-full rounded-xl bg-white/70" />
                </div>
              ) : (
                <>
                  <p className="font-recoleta-alt text-lg leading-snug font-bold">{undangan?.name}</p>
                  <p className="mt-1 text-sm text-brand-muted">{formatDate(undangan?.expired)}</p>
                  <Link
                    data-tour="menu-preview"
                    href={`/${undangan?.permalink}/demo`}
                    target="_blank"
                    className={`mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-green px-4 text-sm font-bold text-white transition-colors hover:bg-brand-green-dark ${focusRing}`}
                  >
                    Preview undangan
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span className="sr-only">(buka di tab baru)</span>
                  </Link>
                </>
              )}
            </div>
          </SidebarGroup>
          {groups.map((group) => (
            <SidebarGroup key={group.label} className="px-3 py-1.5">
              <SidebarGroupLabel className="text-xs font-bold text-brand-muted">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const active = pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={cn(
                            "h-10 rounded-xl px-3 text-brand-ink hover:bg-brand-mint hover:text-brand-ink focus-visible:ring-brand-focus [&>svg]:text-brand-leaf",
                            active && "bg-brand-mint font-bold text-brand-green [&>svg]:text-brand-green"
                          )}
                        >
                          <Link
                            data-tour={item.title}
                            href={item.url}
                            aria-current={active ? "page" : undefined}
                            onClick={() => {
                              if (!touring) return;
                              setShowTour(false);
                              if (isMobile) setOpenMobile(false);
                            }}
                          >
                            <item.icon aria-hidden="true" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="border-t border-brand-line px-4 py-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <Button
                asChild
                variant="outline"
                className="min-h-11 w-full rounded-xl border-brand-pink-deep bg-brand-pink font-bold text-brand-rose hover:bg-brand-pink-deep hover:text-brand-rose"
              >
                <a href={TRAKTEER_URL} target="_blank" rel="noopener noreferrer">
                  Dukung Kami Sekarang
                  <ExternalLink className="size-4" aria-hidden="true" />
                  <span className="sr-only">(buka di tab baru)</span>
                </a>
              </Button>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
}
