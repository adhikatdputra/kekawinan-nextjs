import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconArrowLeft, IconArrowRight, IconHelpCircle } from "@tabler/icons-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { cmsFocusRing } from "@/components/pages/undangan/cms-ui";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function IconAction({ label, onClick, children }: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label}
        onClick={onClick}
        className="grid size-11 place-items-center rounded-xl text-brand-muted hover:bg-brand-mint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-focus"
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom" className="motion-reduce:animate-none">{label}</TooltipContent>
    </Tooltip>
  );
}

export function TourButton({ label = "Lihat panduan", onClick }: { label?: string; onClick: () => void }) {
  return (
    <IconAction label={label} onClick={onClick}>
      <IconHelpCircle size={19} aria-hidden="true" />
    </IconAction>
  );
}

export function useTour(name: "create" | "actions" | "menu", userId: string | undefined, ready: boolean) {
  const key = userId && `kekawinan:tour:${name}:${userId}`;
  const [open, setOpen] = useState(() => {
    if (!key) return false;
    try {
      return !localStorage.getItem(key);
    } catch {
      return false;
    }
  });

  const seen = !open || ready;
  useEffect(() => {
    if (!key || !seen) return;
    try {
      localStorage.setItem(key, "1");
    } catch {
      // The tour still works for this visit if storage is unavailable.
    }
  }, [key, seen]);

  return [open, setOpen] as const;
}

const creationSteps = [
  {
    target: "create",
    title: "Mulai buat undangan",
    text: "Tekan Buat undangan untuk membuka formulir. Kalian bisa memilih nama, tautan, dan tema dulu. Detail acara bisa diisi setelahnya.",
  },
  {
    target: "name",
    title: "Beri nama undangan",
    text: "Nama ini membantu kalian mengenali undangan di daftar. Gunakan nama panggilan kalian, misalnya Dinda & Rama.",
  },
  {
    target: "link",
    title: "Buat tautan untuk tamu",
    text: "Cukup ketik bagian setelah kekawinan.com/, misalnya dinda-rama. Pilih nama unik minimal 3 karakter. Spasi otomatis menjadi tanda hubung.",
  },
  {
    target: "theme",
    title: "Pilih tampilan undangan",
    text: "Ketuk gambar untuk memilih tema. Preview membuka contoh di tab baru. Tema berlabel GRATIS bisa dipakai tanpa credit.",
  },
  {
    target: "save",
    title: "Simpan undangan kalian",
    text: "Periksa nama, tautan, dan tema. Tekan Buat Undangan untuk menyimpan. Jika memilih tema berbayar, credit akan dipotong saat undangan dibuat.",
  },
];

const actionSteps = [
  {
    target: "details",
    title: "Ini undangan kalian",
    text: "Di bawah nama undangan ada tautan untuk tamu. Tekan nama undangan untuk melihat ringkasan kehadiran dan ucapan yang masuk.",
  },
  {
    target: "edit",
    title: "Lengkapi isi undangan",
    text: "Tekan Isi undangan untuk mengisi nama pengantin dan tanggal pernikahan di sampul. Lanjutkan dengan data mempelai, waktu, dan lokasi acara.",
  },
  {
    target: "preview",
    title: "Cek sebelum dibagikan",
    text: "Pratinjau membuka undangan di tab baru. Periksa ejaan nama, tanggal, dan lokasi acara sebelum mengirim tautan ke tamu.",
  },
  {
    target: "guests",
    title: "Undang tamu kalian",
    text: "Di Kelola tamu, tambahkan nama dan nomor WhatsApp tamu. Kalian bisa mengirim undangan dan memantau konfirmasi kehadiran di sana.",
  },
  {
    target: "more",
    title: "Temukan pengaturan lainnya",
    text: "Buka Lainnya untuk mengubah nama atau tautan undangan, mengatur kado pernikahan, dan memindai kode kehadiran tamu saat acara.",
  },
];

const coverSteps = [
  {
    target: "date",
    title: "Kapan hari pernikahannya?",
    text: "Pilih tanggal lewat ikon kalender, lalu isi jam dan menit dalam WIB. Cek kembali tanggal yang tertulis di bawah kolom.",
  },
  {
    target: "title",
    title: "Tulis nama di sampul",
    text: "Masukkan nama yang akan dilihat tamu saat membuka undangan, misalnya Dinda & Rama. Kalian bisa memakai nama panggilan.",
  },
  {
    target: "thumbnail",
    title: "Pilih foto untuk amplop",
    text: "Foto kecil ini juga dipakai sebagai ikon situs. Gunakan foto persegi, misalnya 300 × 300 piksel, dengan ukuran maksimal 1 MB.",
  },
  {
    target: "cover",
    title: "Pilih foto sampul",
    text: "Pilih foto maksimal 1 MB dengan wajah kalian di tengah bingkai.",
  },
  {
    target: "music",
    title: "Tambahkan musik jika mau",
    text: "Pilih file audio hingga 10 MB untuk diputar saat tamu membuka undangan. Lewati bagian ini jika kalian ingin undangan tanpa musik.",
  },
  {
    target: "stream",
    title: "Bagikan siaran langsung",
    text: "Jika acara disiarkan, tempel tautan untuk tamu di sini.",
  },
  {
    target: "cover-preview",
    title: "Lihat tampilan untuk tamu",
    text: "Pratinjau menampilkan perubahan setelah kalian menyimpan. Buka menu dan pilih Preview undangan untuk melihatnya di tab baru.",
  },
  {
    target: "cover-save",
    title: "Simpan perubahan kalian",
    text: "Pilih Simpan untuk tetap di halaman ini. Simpan & lanjut akan menyimpan sampul dan membuka Informasi mempelai. Tombol Selesai hanya menutup tur.",
  },
];

type Props = {
  onClose: () => void;
} & (
  | { mode: "start" | "form"; needsPhone?: boolean; onSwitch: () => void }
  | { mode: "actions"; hasPreview: boolean }
  | { mode: "cover" }
  | { mode: "menu"; steps: typeof creationSteps }
);

export default function InvitationTour(props: Props) {
  const { mode, onClose } = props;
  const inForm = mode === "form";
  let steps = creationSteps;
  if (mode === "actions") steps = actionSteps.filter(step => step.target !== "preview" || props.hasPreview);
  if (mode === "menu") steps = props.steps;
  if (mode === "cover") steps = coverSteps;
  const label = mode === "menu" ? "Tur menu" : mode === "cover" ? "Tur sampul" : "Tur undangan";
  const [index, setIndex] = useState(inForm ? 1 : 0);
  const step = steps[index];
  const [side, setSide] = useState<"bottom" | "top" | "right" | "left">("bottom");
  const anchor = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const target = useRef<HTMLElement | null>(null);
  const last = index === steps.length - 1;

  useLayoutEffect(() => {
    const field = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    const element = step.target === "cover-preview" && !field?.offsetWidth
      ? document.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')
      : field;
    const spot = anchor.current;
    const cover = backdrop.current;
    if (!element || !spot || !cover) return;
    target.current = element;

    const root = document.documentElement;
    const overflow = root.style.overflow;
    if (!inForm) root.style.overflow = "hidden";

    const position = () => {
      const rect = element.getBoundingClientRect();
      const beside = !inForm && window.innerWidth - rect.right >= 400;
      setSide(beside ? "right" : rect.left >= 400 && !inForm ? "left" : last ? "top" : "bottom");
      Object.assign(spot.style, {
        left: `${rect.left - 6}px`, top: `${rect.top - 6}px`,
        width: `${rect.width + 12}px`, height: `${rect.height + 12}px`,
      });
      // Only the highlighted control should receive clicks through the backdrop.
      cover.style.clipPath = `path(evenodd, "M0 0 H${window.innerWidth} V${window.innerHeight} H0 Z M${rect.x} ${rect.y} h${rect.width} v${rect.height} H${rect.x} Z")`;
    };

    if (step.target !== "cover-save") {
      const center = !inForm && (step.target === "cover-preview" || window.innerHeight > Math.max(640, element.offsetHeight + 560));
      element.scrollIntoView({ block: center ? "center" : "start", behavior: "instant" });
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(element);
    const drawer = element.closest('[data-mobile="true"]');
    drawer?.addEventListener("animationend", position);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      if (!inForm) root.style.overflow = overflow;
      observer.disconnect();
      drawer?.removeEventListener("animationend", position);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [step.target, inForm, last]);

  return createPortal(
    <Popover open onOpenChange={open => { if (!open) onClose(); }}>
      <div ref={backdrop} aria-hidden="true" className="pointer-events-auto fixed inset-0 z-[69]" />
      <PopoverAnchor
        ref={anchor}
        aria-hidden="true"
        className="pointer-events-none fixed z-[70] rounded-2xl border-2 border-white shadow-[0_0_0_100vmax_--alpha(var(--color-brand-ink)/60%)]"
      />
      <PopoverContent
        aria-label={label}
        side={side}
        sideOffset={14}
        collisionPadding={12}
        sticky="always"
        onOpenAutoFocus={event => {
          event.preventDefault();
          title.current?.focus({ preventScroll: true });
        }}
        onFocusOutside={event => event.preventDefault()}
        onPointerDownOutside={event => {
          if (target.current?.matches('[data-slot="sidebar-trigger"]')) return;
          if (target.current?.contains(event.target as Node)) event.preventDefault();
        }}
        className="z-[71] flex max-h-(--radix-popover-content-available-height) w-[min(368px,calc(100vw-24px))] flex-col overflow-y-auto overscroll-contain rounded-2xl border-0 bg-white p-4 text-sm text-brand-ink shadow-xl motion-reduce:animate-none sm:p-5 [@media(max-height:480px)]:p-3"
      >
        <div className="flex items-center justify-between gap-2 font-semibold text-brand-muted">
          <span>{label} · {index + 1} dari {steps.length}</span>
          <button type="button" onClick={onClose} className={`-my-3 min-h-11 hover:underline ${cmsFocusRing}`}>Lewati tur</button>
        </div>
        <div aria-live="polite" aria-atomic="true" className="min-h-8 overflow-y-auto overscroll-contain">
          <h2 ref={title} tabIndex={-1} className="mt-3 font-recoleta-alt text-xl font-bold leading-tight outline-none">{step.title}</h2>
          <p className="mt-2 leading-relaxed text-brand-muted">
            {mode === "start" && props.needsPhone ? "Lengkapi nomor WhatsApp di profil sebelum membuat undangan. Tekan Berikutnya untuk membuka petunjuk pengisian profil." : step.text}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-brand-line pt-3 [@media(max-height:600px)]:mt-1 [@media(max-height:600px)]:pt-1">
          <button type="button" disabled={!index} onClick={() => mode === "form" && index === 1 ? props.onSwitch() : setIndex(index - 1)}
            className={`flex min-h-11 items-center gap-2 font-semibold hover:underline disabled:cursor-default disabled:opacity-50 disabled:no-underline ${cmsFocusRing}`}>
            <IconArrowLeft size={16} aria-hidden="true" /> Sebelumnya
          </button>
          <button type="button" onClick={() => mode === "start" ? props.onSwitch() : last ? onClose() : setIndex(index + 1)}
            className={`flex min-h-11 items-center gap-2 rounded-xl bg-brand-green px-3 font-semibold text-white hover:bg-brand-green-dark ${cmsFocusRing}`}>
            {last ? "Selesai" : "Berikutnya"}
            {!last && <IconArrowRight size={16} aria-hidden="true" />}
          </button>
        </div>
      </PopoverContent>
    </Popover>,
    document.body,
  );
}
