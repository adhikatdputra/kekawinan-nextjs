"use client";

import { useState } from "react";
import { IconHeart, IconHeartFilled, IconMap, IconMusic, IconMusicOff, IconPlayerPlayFilled, IconX } from "@tabler/icons-react";
import { FloatingQrButton } from "@/components/card/floating-qr-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import VillageMap, { characters, type Character } from "@/components/pages/undangan/village/village-map";
import VillageContent, { type Invitation } from "@/components/pages/undangan/village/village-content";
import { places, type Place } from "@/components/pages/undangan/village/world";
import { formatDateId } from "@/helper/date";

const rsvp = places.find(spot => spot.id === "rsvp")!;
const hud = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-village-wood bg-village-paper px-3 font-bold text-village-wood shadow-md";
type Panel = "pilih" | "menu" | "selesai" | Place;

function Fireworks() {
  return <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full motion-reduce:hidden" viewBox="0 0 320 180">
    {[ [58, 60], [264, 96], [193, 35], [96, 128] ].map(([x, y], i) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="motion-safe:animate-[village-firework_1.65s_ease-out_infinite]" style={{ animationDelay: `-${i * .4}s` }}>
          {Array.from({ length: 16 }, (_, j) => <path key={j} transform={`rotate(${j * 22.5})`}
            d={j % 2 ? "M0 26v11" : "M0 33v15"} stroke="currentColor" strokeWidth="3" strokeLinecap="round"
            className={j % 2 ? "text-white" : "text-brand-yellow"} />)}
        </g>
      </g>
    ))}
  </svg>;
}

export default function Theme27(props: Invitation) {
  const { undanganData, tamuData, giftLength, isPlayMusic, onPlayMusic, slug } = props;
  const c = undanganData.content;
  const couple = c?.title?.trim() || [c?.nameFemale, c?.nameMale].filter(Boolean).join(" & ") || "Mempelai";
  const guest = tamuData?.name || "Tamu Spesial";
  const [character, setCharacter] = useState<Character>();
  const [panel, setPanel] = useState<Panel>();
  const [qr, setQr] = useState(false);
  const [visited, setVisited] = useState<Place["id"][]>([]);
  const [celebrated, setCelebrated] = useState(false);
  const giftLabel = giftLength && undanganData.gifts?.length ? "Kado & Rekening" : giftLength ? "Kado" : "Rekening";
  const destinations = places.filter(spot => {
    if (spot.id === "foto") return undanganData.gallery?.length;
    if (spot.id === "cerita") return undanganData.loveStories?.length;
    if (spot.id === "hadiah") return giftLength || undanganData.gifts?.length;
    return true;
  }).map(spot => spot.id === "hadiah" ? { ...spot, label: giftLabel } : spot);
  const label = (spot: Place) => spot.id === "rsvp" ? "RSVP & Kirim Ucapan" : spot.label;
  const visit = (spot: Place) => {
    setVisited(previous => previous.includes(spot.id) ? previous : [...previous, spot.id]);
    setPanel(spot);
  };
  const close = () => {
    if (visited.length === destinations.length && !celebrated) {
      setCelebrated(true);
      setPanel("selesai");
    } else setPanel(undefined);
  };
  const title = panel === "pilih" ? "Pilih karaktermu" : panel === "menu" ? "Menu Undangan"
    : panel === "selesai" ? "Semua hati terkumpul!" : panel && label(panel);

  return (
    <main className="relative isolate h-dvh overflow-hidden bg-brand-green-dark text-village-wood [overflow-wrap:anywhere]">
      {!character ? (
        <div className="relative grid h-full place-items-center overflow-y-auto">
          <img src="/images/theme27/desa.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover brightness-75 blur-xs" />
          <section className="relative flex min-h-full w-full max-w-[max(56.25dvh,21rem)] flex-col items-center justify-between overflow-hidden text-center shadow-2xl sm:min-h-[min(92dvh,56rem)] sm:max-w-[min(90vw,32rem)] sm:rounded-[2rem] sm:border-4 sm:border-village-paper">
            <img src="/images/theme27/sampul.webp" alt="" fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover object-[50%_40%]" />
            <header className="w-full bg-linear-to-b from-brand-sky/80 via-brand-sky/55 to-transparent px-5 pt-[max(4dvh,env(safe-area-inset-top))] pb-14">
              <p className="text-[clamp(.62rem,3vw,.75rem)] font-bold tracking-[.18em] uppercase">Undangan Pernikahan</p>
              <h1 className={`mt-5 mb-2 font-recoleta-alt leading-[1.05] text-balance drop-shadow-[0_2px_0_var(--color-village-paper)] ${couple.length > 20 ? "text-3xl" : "text-[clamp(2rem,5.6dvh,3.4rem)]"}`}>{couple}</h1>
              {c?.dateWedding && <p className="text-sm font-bold">{formatDateId(c.dateWedding)}</p>}
            </header>
            <div className="flex w-full flex-col items-center bg-linear-to-t from-village-wood via-village-wood/80 to-transparent px-5 pt-16 pb-[max(1rem,env(safe-area-inset-bottom))] text-white">
              <p className="text-sm font-semibold">Kepada Yth.</p>
              <p className="mb-3 font-recoleta-alt text-2xl">{guest}</p>
              <button className="village-action gap-2 text-lg" onClick={() => {
                setPanel("pilih");
                if (c?.music && !isPlayMusic) onPlayMusic();
              }}><IconPlayerPlayFilled size={19} /> Mulai Petualangan</button>
              <button className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={() => setPanel("menu")}>Buka Menu Undangan</button>
            </div>
          </section>
        </div>
      ) : (
        <VillageMap character={character} destinations={destinations} visited={visited} paused={!!panel || qr} onVisit={visit} />
      )}
      <div className="pointer-events-none absolute inset-x-3 top-[max(.75rem,env(safe-area-inset-top))] flex items-center justify-end gap-2 sm:inset-x-6 sm:top-6 [&>*]:pointer-events-auto">
        {character && <button className={`${hud} mr-auto`} onClick={() => setPanel("menu")} aria-label={`${visited.length} dari ${destinations.length} hati. Lihat tujuan`}>
          <IconHeartFilled className="text-rose-600" /> {visited.length}/{destinations.length}
        </button>}
        {c?.music && <button className={`${hud} w-11 px-0 ${!character ? "mr-auto" : ""}`} onClick={onPlayMusic} aria-label={isPlayMusic ? "Jeda musik" : "Putar musik"}>
          {isPlayMusic ? <IconMusic /> : <IconMusicOff />}
        </button>}
        {tamuData?.id && <FloatingQrButton tamu={tamuData} tamuId={tamuData.id} content={c} slug={slug}
          wrapperClassName="flex" bgColor="bg-brand-green" onOpenChange={setQr} />}
        {character && <button className={hud} onClick={() => setPanel("menu")}><IconMap size={20} /> Menu</button>}
      </div>

      <Dialog open={!!panel} onOpenChange={open => { if (!open) close(); }}>
        <DialogContent key={typeof panel === "object" ? panel.id : panel} showCloseButton={false} aria-describedby={undefined}
          className="max-h-[90dvh] gap-0 overflow-y-auto overscroll-contain rounded-3xl border-[3px] border-village-wood bg-village-paper p-0 text-village-wood [overflow-wrap:anywhere] sm:max-w-md motion-reduce:animate-none">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-village-wood/20 bg-village-paper py-2 pr-2 pl-5">
            <DialogTitle className="font-recoleta-alt text-2xl font-normal">{title}</DialogTitle>
            <button className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-village-wood/10" aria-label="Tutup" onClick={close}><IconX /></button>
          </div>
          <div className="min-w-0 p-5">
            {panel === "pilih" && <div className="text-center">
              <p>Selamat datang, {guest}! Kunjungi {destinations.length} tempat di desa untuk mengumpulkan hati dari kami.</p>
              <div className="my-5 grid grid-cols-2 gap-3">
                {(["pria", "wanita"] as const).map(option => (
                  <button key={option} className="rounded-2xl border-2 border-village-wood bg-brand-cream pb-2 font-bold shadow-[0_4px_0_var(--color-village-wood)] hover:bg-brand-yellow"
                    onClick={() => { setCharacter(option); setPanel(undefined); }}>
                    <span aria-hidden className={`mx-auto block aspect-square w-full max-w-40 bg-size-[300%_300%] ${characters[option]}`} />
                    {option === "pria" ? "Pria" : "Wanita"}
                  </button>
                ))}
              </div>
              <p className="text-sm">Tahan tombol arah di layar atau gunakan panah dan WASD. Dekati tujuan, lalu pilih Buka atau tekan E.</p>
            </div>}
            {panel === "menu" && <>
              <p className="mb-3 text-sm">Pilih tujuan untuk langsung membuka isinya.</p>
              <div className="divide-y divide-village-wood/15">
                {destinations.map(spot => <button key={spot.id} onClick={() => visit(spot)}
                  className="flex min-h-12 w-full items-center gap-3 text-left font-semibold hover:text-brand-leaf">
                  {visited.includes(spot.id) ? <IconHeartFilled aria-label="Sudah dibuka" className="text-rose-600" /> : <IconHeart aria-hidden />}
                  {label(spot)}
                </button>)}
              </div>
              {character && <button className="mt-4 min-h-11 underline underline-offset-4" onClick={() => setPanel("pilih")}>Ganti karakter</button>}
            </>}
            {panel === "selesai" && <div className="text-center">
              <div className="relative mb-4 overflow-hidden rounded-2xl">
                <img src="/images/theme27/sampul.webp" alt="" className="aspect-video w-full object-cover object-[50%_54%]" />
                <Fireworks />
              </div>
              <p>Terima kasih, {guest}, sudah berkeliling desa dan merayakan hari bahagia kami.</p>
              <p className="mt-3 font-recoleta-alt text-2xl">{couple}</p>
            </div>}
            {typeof panel === "object" && <VillageContent place={panel.id} invitation={props} couple={couple} onRsvp={() => visit(rsvp)} />}
            {panel !== "pilih" && <button onClick={close} className="village-action mt-6 w-full">
              {visited.length === destinations.length && !celebrated ? "Lihat kejutan" : character ? "Kembali ke desa" : "Kembali ke sampul"}
            </button>}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
