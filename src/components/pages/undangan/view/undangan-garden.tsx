"use client";

import { useState, type ComponentProps } from "react";
import { motion, useReducedMotion } from "motion/react";
import { IconMapPin, IconVideo } from "@tabler/icons-react";
import type Theme16 from "@/components/theme/theme16";
import { formatDateId } from "@/helper/date";
import InvitationQuote from "@/components/card/invitation-quote";
import GardenGate from "@/components/card/garden-gate";
import LoveStoryAlbum from "@/components/card/love-story-album";
import LoveStoryPostcards from "@/components/card/love-story-postcards";
import GaleriEditorial from "@/components/card/galeri-editorial";
import GaleriCarousel from "@/components/card/galeri-carousel";
import SaveTheDate from "@/components/card/save-the-date";
import SaveToCalendar from "@/components/card/save-to-calendar";
import UcapanConfirm from "@/components/card/ucapan-confirm";
import DialogGift from "@/components/card/dialog-gift";
import { FloatingMusicGift } from "@/components/card/floating-music-gift";
import { FloatingQrButton } from "@/components/card/floating-qr-button";

const heading = "font-recoleta-alt text-4xl leading-tight text-garden-rose";
const action = "inline-flex min-h-12 items-center gap-2 rounded-full bg-garden-paper px-6 text-sm font-semibold text-garden-ivy hover:bg-garden-blush";

function FlowerBed() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative aspect-[3/1] overflow-hidden">
      <img src="/images/theme25/peoni.webp" alt="" loading="lazy" className="absolute -bottom-[55%] -left-[4%] w-[45%] mask-t-from-75%" />
      <img src="/images/theme25/hortensia.webp" alt="" loading="lazy" className="absolute -right-[4%] -bottom-[55%] w-[45%] mask-t-from-75%" />
    </div>
  );
}

export type GardenProps = ComponentProps<typeof Theme16>;

export default function UndanganGarden({
  variant,
  undanganData, tamuData, onPlayMusic, isPlayMusic, onSubmitUcapan, isSubmitting, ucapan, giftLength, slug,
}: GardenProps & { variant: "amora" | "tuscan" }) {
  const tuscan = variant === "tuscan";
  const [opened, setOpened] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const reduced = useReducedMotion();
  const reveal = reduced ? {} : {
    initial: { opacity: 0, y: 22 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.85, ease: "easeOut" as const },
  };
  const c = undanganData.content;
  const text = c?.customText;
  const couple = c?.title?.trim() || [c?.nameFemale, c?.nameMale].filter(Boolean).join(" & ") || "Mempelai";
  const date = c?.dateWedding && Number.isFinite(Date.parse(c.dateWedding)) ? formatDateId(c.dateWedding) : "";
  const people = [
    { role: "Putri", name: c?.nameFemale, photo: c?.imgFemale, order: c?.femaleNo, father: c?.fatherFemale, mother: c?.motherFemale },
    { role: "Putra", name: c?.nameMale, photo: c?.imgMale, order: c?.maleNo, father: c?.fatherMale, mother: c?.motherMale },
  ];
  const events = [
    { name: text?.ceremony ?? "Akad Nikah", time: c?.akadTime, place: c?.akadPlace },
    { name: "Resepsi", time: c?.resepsiTime, place: c?.resepsiPlace },
  ].filter(event => event.time || event.place);

  return (
    <main className={`isolate overflow-hidden bg-garden-paper font-maison text-[15px] leading-relaxed text-garden-ink [overflow-wrap:anywhere] ${tuscan ? "garden-tuscan" : ""}`}>
      <GardenGate tuscan={tuscan} couple={couple} guest={tamuData?.name || "Tamu Spesial"} date={date} opened={opened}
        onOpen={() => {
          setOpened(true);
          if (c?.music && !isPlayMusic) onPlayMusic();
        }} />
      {opened && (
        <>
          <section id="garden-mempelai" tabIndex={-1} className="relative px-8 py-16 text-center outline-none">
            <motion.div {...reveal}>
              <h2 className={heading}>Kedua Mempelai</h2>
              {text?.greeting && <p className="mt-5">{text.greeting}</p>}
              <p className="mt-5">{text?.opening ?? "Dengan penuh syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami."}</p>
              {text?.quote && <p className="mt-5"><InvitationQuote text={text} /></p>}
            </motion.div>
            {people.map(person => (
              <motion.article {...reveal} key={person.role} className="mt-12">
                {person.photo && (
                  <div className="relative mx-auto mb-14 w-[80%] rounded-[2rem] border border-garden-gold bg-white p-1.5">
                    <img src={person.photo} alt={person.name || person.role} width={620} loading="lazy"
                      className="h-auto w-full rounded-[25px] object-contain" />
                    <img src={tuscan ? "/images/theme26/bingkai.webp" : "/images/theme25/bingkai.webp"} width={840} height={560} alt="" loading="lazy"
                      className="pointer-events-none absolute bottom-0 left-1/2 max-h-[110%] w-[124%] max-w-none -translate-x-1/2 translate-y-[14%]" />
                  </div>
                )}
                <h3 className="font-recoleta-alt text-3xl leading-tight text-garden-rose">{person.name || `Mempelai ${person.role}`}</h3>
                {(person.father || person.mother) && (
                  <p className="mt-3 text-sm leading-7">
                    {person.role} {person.order} dari<br />
                    {[person.father && `Bapak ${person.father}`, person.mother && `Ibu ${person.mother}`].filter(Boolean).join(" & ")}
                  </p>
                )}
              </motion.article>
            ))}
          </section>

          <section className={`bg-garden-ivy text-center text-garden-paper ${tuscan ? "pb-14" : ""}`}>
            {tuscan ? (
              <img src="/images/theme26/portico.webp" width={900} height={600} loading="lazy" alt="" className="mb-6 w-full mask-b-from-70%" />
            ) : (
              <img src="/images/theme25/kanopi.webp" width={900} height={600} loading="lazy" alt="" className="-mb-[26%] w-full" />
            )}
            {date && c && <SaveTheDate targetDate={c.dateWedding} primaryColor="text-garden-blush"
              secondaryColor="text-garden-paper" cardBg="bg-transparent" accentBg="bg-garden-blush" />}
            <SaveToCalendar content={c} slug={slug} tamuId={tamuData?.id} className={`mt-8 mb-10 ${action}`} />
            {events.map(event => (
              <motion.article {...reveal} key={event.name} className="mx-10 border-t border-garden-blush/40 py-8">
                <h3 className="font-recoleta-alt text-3xl text-garden-blush">{event.name}</h3>
                <p className="mt-3 font-semibold whitespace-pre-line">{event.time}</p>
                <p className="mt-2 whitespace-pre-line">{event.place}</p>
              </motion.article>
            ))}
            <div className="flex flex-col items-center gap-3">
              {c?.gmaps && <a className={action} href={c.gmaps} target="_blank" rel="noopener noreferrer"><IconMapPin size={17} aria-hidden="true" /> Lihat lokasi</a>}
              {c?.streamLink && <a className={action} href={c.streamLink} target="_blank" rel="noopener noreferrer"><IconVideo size={17} aria-hidden="true" /> Siaran langsung</a>}
            </div>
            {!tuscan && <FlowerBed />}
          </section>

          {!!undanganData.loveStories?.length && (
            <section className="px-8 py-16">
              <h2 className={`mb-9 text-center ${heading}`}>Cerita Kami</h2>
              {tuscan ? (
                <LoveStoryPostcards loveStories={undanganData.loveStories} stamp="/images/theme26/villa.webp" seal="/images/theme26/sigillo.svg" />
              ) : (
                <LoveStoryAlbum loveStories={undanganData.loveStories} tapeClassName="bg-brand-pink-deep/80"
                  accentClassName="text-garden-rose" frameClassName="border-garden-gold/50 bg-white" textClassName="text-garden-ink" />
              )}
            </section>
          )}
          {!!undanganData.gallery?.length && (
            <motion.section {...reveal} className={`bg-garden-blush pt-12 text-center ${tuscan ? "pb-10" : ""}`}>
              <h2 className={`mb-8 ${heading}`}>Potret Kami</h2>
              {tuscan ? (
                <GaleriEditorial galeri={undanganData.gallery} layout="album" label={`Album ${couple}`}
                  className="mx-6 gap-4 [&>button:nth-child(3n+2)]:-rotate-2 [&>button:nth-child(3n)]:rotate-2"
                  frameClassName="border-tuscan-gold/60 bg-brand-cream pb-4 shadow-sm" />
              ) : (
                <>
                  <GaleriCarousel layout="spotlight" galeri={undanganData.gallery} frameClassName="border-garden-gold bg-garden-paper" label={`Galeri ${couple}`} />
                  <FlowerBed />
                </>
              )}
            </motion.section>
          )}
          <UcapanConfirm tamu={tamuData} isLoading={isSubmitting} onSubmit={({ data }) => onSubmitUcapan(data)}
            bgColor="bg-garden-paper" fontHeading="font-recoleta-alt" bgButton="bg-garden-ivy"
            colorButton="text-garden-paper" colorHeading="text-garden-rose" labelColor="text-garden-ink" />
          {!!ucapan?.length && (
            <section className="bg-garden-blush px-8 py-10">
              <h2 className="mb-4 font-recoleta-alt text-3xl text-garden-rose">Titipan Doa</h2>
              {ucapan.map((item, index) => (
                <article key={index} className="border-t border-garden-rose/20 py-5">
                  <h3 className="font-recoleta-alt text-xl text-garden-rose">{item.name}</h3>
                  <p className="mt-2 whitespace-pre-line">{item.message}</p>
                </article>
              ))}
            </section>
          )}
          <motion.footer {...reveal} className="text-center">
            {c?.imgBg && <img src={c.imgBg} alt={couple} width={680} height={850} loading="lazy"
              className="-mb-7 aspect-[4/5] w-full object-cover mask-b-from-75%" />}
            <div className="px-8 pt-14">
              <h2 className={heading}>Terima kasih</h2>
              <p className="mt-4">Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i.</p>
              <p className="mt-6 font-recoleta-alt text-2xl">{couple}</p>
              <a href="https://kekawinan.com" className="relative z-10 mx-auto mt-6 block w-fit">
                <img src="/images/kekawinan-logo.png" alt="Kekawinan" width={112} height={28} loading="lazy" />
              </a>
            </div>
            <img src={tuscan ? "/images/theme26/tramonto.webp" : "/images/theme25/padang.webp"} alt="" width={900} height={600} loading="lazy" className="-mt-[14%] w-full mask-t-from-65%" />
          </motion.footer>
          <FloatingMusicGift onPlayMusic={c?.music ? onPlayMusic : undefined} isPlayMusic={isPlayMusic}
            onOpenGift={undanganData.gifts?.length ? () => setGiftOpen(true) : undefined} aboveQr={!!tamuData}
            darkMode bgColor="bg-garden-ivy" giftLength={giftLength} slug={slug} tamuId={tamuData?.id} />
          <DialogGift gifts={undanganData.gifts} isOpen={giftOpen} setIsOpen={setGiftOpen}
            giftLength={giftLength} slug={slug} buttonBg={tuscan ? "bg-tuscan-rust" : "bg-garden-ivy"} />
        </>
      )}
      <FloatingQrButton tamu={tamuData} tamuId={tamuData?.id ?? ""} slug={slug} content={c}
        bgColor="bg-garden-ivy" iconColor="text-garden-paper" />
    </main>
  );
}
