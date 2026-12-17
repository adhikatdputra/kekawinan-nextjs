"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { preload } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { IconChevronDown, IconMailOpened, IconMapPin, IconVideo } from "@tabler/icons-react";
import type Theme16 from "@/components/theme/theme16";
import { formatDateId } from "@/helper/date";
import DialogGift from "@/components/card/dialog-gift";
import { FloatingMusicGift } from "@/components/card/floating-music-gift";
import { FloatingQrButton } from "@/components/card/floating-qr-button";
import GaleriCarousel from "@/components/card/galeri-carousel";
import GaleriEditorial from "@/components/card/galeri-editorial";
import LoveStoryAlbum from "@/components/card/love-story-album";
import InvitationQuote from "@/components/card/invitation-quote";
import LoveStoryPostcards from "@/components/card/love-story-postcards";
import SaveTheDate from "@/components/card/save-the-date";
import SaveToCalendar from "@/components/card/save-to-calendar";
import UcapanConfirm from "@/components/card/ucapan-confirm";

const designs = {
  minang: {
    art: "/images/theme22",
    landscape: "gadang",
    ornament: "suntiang",
    textile: "bg-[url('/images/theme22/songket.webp')]",
    palette: "adat-minang",
    giftButton: "bg-minang-maroon",
    greeting: "Selamat datang",
    ceremony: "Akad Nikah",
    thanks: "Terima kasih",
  },
  toba: {
    art: "/images/theme23",
    landscape: "toba",
    ornament: "gorga",
    textile: "bg-[url('/images/theme23/ulos.webp')]",
    palette: "adat-toba isolate",
    giftButton: "bg-toba-red",
    greeting: "Horas!",
    ceremony: "Upacara Pernikahan",
    thanks: "Mauliate",
  },
  jogja: {
    art: "/images/theme24",
    landscape: "tamansari",
    ornament: "merpati",
    textile: "bg-[url('/images/theme24/kawung.webp')]",
    palette: "adat-jogja isolate",
    giftButton: "bg-jogja-teal",
    greeting: "Sugeng rawuh",
    ceremony: "Akad Nikah",
    thanks: "Matur nuwun",
  },
};
type Variant = keyof typeof designs;
export type InvitationProps = ComponentProps<typeof Theme16>;

const heading = "font-recoleta-alt text-4xl leading-tight";
const label = "text-[10px] font-semibold uppercase tracking-[.25em]";
const button = "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-adat-trim bg-adat-paper px-6 text-sm font-semibold text-adat-accent hover:bg-adat-trim focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-adat-trim";


function CoupleName({ name }: { name: string }) {
  const size = name.length > 18 ? "text-[clamp(1.65rem,8vw,2.2rem)]" : "text-[clamp(2rem,11vw,3.25rem)]";
  return <h1 className={`font-recoleta-alt leading-[1.08] text-balance ${size}`}>{name}</h1>;
}

function Opening({ couple, date, variant }: { couple: string; date: string; variant: Variant }) {
  const { art, landscape, ornament } = designs[variant];
  const targetId = `${variant}-mempelai`;
  const [finished, setFinished] = useState(false);
  const scene = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    scene.current?.focus({ preventScroll: true });
    scene.current?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <section ref={scene} tabIndex={-1} aria-label="Pembukaan undangan"
      className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-adat-paper pt-16 pb-[80%] text-center outline-none">
      <img src={`${art}/${landscape}.webp`} alt="" width={900} height={1350}
        className="absolute bottom-0 -z-20 w-full origin-bottom mask-t-from-65% motion-safe:animate-[adat-house_2.9s_ease-in-out_both]" />
      {["absolute inset-0", "absolute inset-0 -scale-x-100"].map(side => (
        <div key={side} aria-hidden="true" className={`pointer-events-none -z-10 ${side}`}>
          <img src={`${art}/ranting.webp`} alt="" width={660} height={990}
            className={`absolute origin-top-left motion-safe:animate-[adat-canopy_3.5s_ease-in-out_both] ${variant === "jogja" ? "top-0 -left-[6%] w-[59%]" : "-top-4 -left-[9%] w-[57%]"}`} />
          <img src={`${art}/bunga.webp`} alt="" width={500} height={750}
            className={`absolute -bottom-5 -left-[6%] origin-bottom-left motion-safe:animate-[adat-flowers_1.6s_ease-out_1.7s_both] ${variant === "minang" ? "w-[61%]" : "w-[47%]"}`} />
        </div>
      ))}
      <div className="w-[76%] rounded-t-full border border-adat-line bg-adat-paper/90 px-5 pt-10 pb-7 text-adat-accent outline outline-offset-4 outline-adat-line/60 motion-safe:animate-[adat-arch_1.1s_ease-out_2.8s_both]">
        <img src={`${art}/${ornament}.webp`} alt="" width={504} height={336} className={variant === "minang" ? "mx-auto w-24" : "mx-auto -my-3 w-32"} />
        <p className={`mt-4 ${label} motion-safe:animate-[adat-rise_.7s_ease-out_3.4s_both]`}>Pernikahan</p>
        <div className="my-4 motion-safe:animate-[adat-rise_.9s_ease-out_3.7s_both]">
          <CoupleName name={couple} />
        </div>
        <p className="text-sm tracking-wide motion-safe:animate-[adat-rise_.8s_ease-out_4s_both]"
          onAnimationEnd={() => setFinished(true)}>{date}</p>
      </div>
      <div className="absolute bottom-7">
        {finished || reduced ? (
          <a href={`#${targetId}`} aria-label="Lihat mempelai"
            className="grid size-12 place-items-center rounded-full border border-adat-trim bg-adat-accent text-adat-paper"
            onClick={event => {
              const target = document.getElementById(targetId);
              if (!target) return;
              event.preventDefault();
              target.focus({ preventScroll: true });
              target.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
            }}>
            <IconChevronDown aria-hidden="true" />
          </a>
        ) : (
          <button type="button" className="min-h-11 rounded-sm bg-adat-accent px-5 text-sm text-adat-paper"
            onClick={() => {
              scene.current?.getAnimations({ subtree: true }).forEach(animation => animation.finish());
              scene.current?.focus({ preventScroll: true });
              setFinished(true);
            }}>
            Lewati animasi
          </button>
        )}
      </div>
    </section>
  );
}

export default function UndanganAdat({
  variant,
  undanganData, tamuData, onPlayMusic, isPlayMusic, onSubmitUcapan, isSubmitting, ucapan, giftLength, slug,
}: InvitationProps & { variant: Variant }) {
  const { art, landscape, ornament, textile, palette, giftButton, greeting, ceremony, thanks } = designs[variant];
  const jogja = variant === "jogja";
  const fabric = `${textile} bg-adat-accent bg-center bg-size-[auto_150%] text-adat-paper`;
  const border = <div aria-hidden="true" className={`aspect-[5/1] w-full bg-cover bg-top ${textile}`} />;
  const [opened, setOpened] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const reduced = useReducedMotion();
  const reveal = reduced ? {} : {
    initial: { opacity: 0, y: 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.1 },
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
    { name: text?.ceremony ?? ceremony, time: c?.akadTime, place: c?.akadPlace },
    { name: "Resepsi", time: c?.resepsiTime, place: c?.resepsiPlace },
  ].filter(event => event.time || event.place);

  preload(`${art}/${landscape}.webp`, { as: "image", fetchPriority: "low" });
  preload(`${art}/ranting.webp`, { as: "image", fetchPriority: "low" });

  return (
    <main className={`${palette} overflow-hidden bg-adat-paper font-maison text-[15px] leading-relaxed text-adat-ink [overflow-wrap:anywhere]`}>
      {!opened ? (
        <section className={`relative isolate flex min-h-svh flex-col text-center ${fabric}`}>
          {border}
          <div className="mx-4 flex flex-1 flex-col items-center justify-center border-x border-adat-trim/50 px-6 py-8">
            <img src={`${art}/${ornament}.webp`} alt="" fetchPriority="high" width={504} height={336}
              className={`w-[min(45vw,21svh,190px)] motion-safe:animate-[adat-arch_1s_ease-out_both] ${variant === "toba" ? "-my-5" : ""}`} />
            <p className={`mt-5 text-adat-trim ${label}`}>Undangan Pernikahan</p>
            <div className="mt-4 w-full motion-safe:animate-[adat-rise_1s_ease-out_both]">
              <CoupleName name={couple} />
            </div>
            {date && <p className="mt-4 text-sm tracking-wider text-adat-trim">{date}</p>}
            <div className="mt-8 w-full max-w-64 border-t border-adat-trim/45 pt-6">
              <p className="text-xs">Kepada Yth. Bapak/Ibu/Saudara/i</p>
              <p className="mt-2 mb-6 font-recoleta-alt text-2xl">{tamuData?.name || "Tamu Spesial"}</p>
            </div>
            <button type="button" className={button} onClick={() => {
              setOpened(true);
              if (c?.music && !isPlayMusic) onPlayMusic();
            }}>
              <IconMailOpened size={18} aria-hidden="true" /> Buka Undangan
            </button>
          </div>
          <div className="rotate-180">{border}</div>
        </section>
      ) : (
        <>
          <Opening couple={couple} date={date} variant={variant} />
          <section id={`${variant}-mempelai`} tabIndex={-1} className="text-center outline-none">
            {border}
            <motion.div {...reveal} className="px-8 pt-14">
              <p className={label}>{greeting}</p>
              <h2 className={`mt-3 text-adat-accent ${heading}`}>Kedua Mempelai</h2>
              {text?.greeting && <p className="mt-5">{text.greeting}</p>}
              <p className="mt-5">{text?.opening ?? "Dengan penuh syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami."}</p>
              {text?.quote && <p className="mt-5"><InvitationQuote text={text} /></p>}
            </motion.div>
            <div className="space-y-14 px-8 py-14">
              {people.map((person, i) => (
                <motion.article {...reveal} key={person.role}>
                  {person.photo && (
                    <div className={`relative mx-auto w-[72%] ${jogja ? "mb-12" : "mb-8"}`}>
                      <img src={person.photo} alt={person.name || person.role} loading="lazy" width={470} height={588}
                        className="aspect-[4/5] w-full rounded-full object-cover outline outline-offset-4 outline-adat-line" />
                      {jogja ? (
                        <img src={`${art}/ronce.webp`} alt="" width={720} height={480} loading="lazy"
                          className="pointer-events-none absolute -bottom-[10%] left-1/2 w-[118%] max-w-none -translate-x-1/2" />
                      ) : (
                        <motion.img src={`${art}/bunga.webp`} alt="" width={500} height={750}
                          initial={reduced ? false : { rotate: i ? 24 : -24, opacity: 0 }}
                          whileInView={{ rotate: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.3 }}
                          className={`absolute -bottom-3 w-[63%] origin-bottom ${i ? "-right-[18%] -scale-x-100" : "-left-[18%]"}`} />
                      )}
                    </div>
                  )}
                  <h3 className="font-recoleta-alt text-3xl leading-tight text-adat-accent">{person.name || `Mempelai ${person.role}`}</h3>
                  {(person.father || person.mother) && (
                    <p className="mt-3 text-sm leading-7">
                      {person.role} {person.order} dari<br />
                      {[person.father && `Bapak ${person.father}`, person.mother && `Ibu ${person.mother}`].filter(Boolean).join(" & ")}
                    </p>
                  )}
                </motion.article>
              ))}
            </div>
          </section>

          <section className={`text-center ${fabric}`}>
            {border}
            <div className="py-10">
              {date && c && <SaveTheDate targetDate={c.dateWedding} primaryColor="text-adat-trim"
                secondaryColor="text-adat-paper" cardBg="bg-transparent" accentBg="bg-adat-trim" />}
              {events.map(event => (
                <motion.article {...reveal} key={event.name} className="mx-9 border-b border-adat-trim/40 py-9">
                  <h3 className="font-recoleta-alt text-3xl text-adat-trim">{event.name}</h3>
                  <p className="mt-3 font-semibold whitespace-pre-line">{event.time}</p>
                  <p className="mt-2 whitespace-pre-line">{event.place}</p>
                </motion.article>
              ))}
              <div className="mt-7 flex flex-col items-center gap-2">
                {c?.gmaps && <a href={c.gmaps} className={button} target="_blank" rel="noopener noreferrer"><IconMapPin size={17} aria-hidden="true" /> Lihat lokasi</a>}
                <SaveToCalendar content={c} slug={slug} tamuId={tamuData?.id} ceremony={ceremony} className={button} />
                {c?.streamLink && <a href={c.streamLink} className="inline-flex min-h-12 items-center gap-2 underline underline-offset-4" target="_blank" rel="noopener noreferrer"><IconVideo size={17} aria-hidden="true" /> Siaran langsung</a>}
              </div>
            </div>
            <div className="rotate-180">{border}</div>
          </section>

          {!!undanganData.loveStories?.length && (
            <section className="px-8 pt-16">
              <h2 className={`mb-10 text-center text-adat-accent ${heading}`}>Cerita Kami</h2>
              {jogja ? (
                <LoveStoryPostcards loveStories={undanganData.loveStories} stamp={`${art}/${ornament}.webp`} />
              ) : (
                <LoveStoryAlbum loveStories={undanganData.loveStories} frameClassName="border-adat-line/40 bg-brand-cream"
                  accentClassName="text-adat-accent" textClassName="text-adat-ink" tapeClassName="bg-adat-trim/60" />
              )}
            </section>
          )}
          {!!undanganData.gallery?.length && (
            <motion.section {...reveal} viewport={{ once: true, amount: variant === "minang" ? 0.1 : "some" }}
              className={jogja ? `mt-16 border-y-4 border-double border-adat-line py-10 text-center ${fabric}` : "px-6 pt-16 text-center"}>
              <h2 className={`mb-8 ${jogja ? "text-adat-trim" : "text-adat-accent"} ${heading}`}>{variant === "toba" ? "Album Kami" : jogja ? "Potret Kami" : "Galeri"}</h2>
              {variant === "toba" ? (
                <GaleriEditorial galeri={undanganData.gallery} layout="album" label={`Album ${couple}`}
                  frameClassName="border-adat-line/40 bg-brand-cream p-1" />
              ) : (
                <GaleriCarousel galeri={undanganData.gallery} layout={jogja ? "spotlight" : "thumbnails"}
                  frameClassName={jogja ? "border-adat-trim bg-adat-paper p-1.5" : "border-adat-line bg-brand-cream"} label={`Galeri ${couple}`} />
              )}
            </motion.section>
          )}
          <UcapanConfirm tamu={tamuData} isLoading={isSubmitting} onSubmit={({ data }) => onSubmitUcapan(data)}
            bgColor="bg-adat-paper" fontHeading="font-recoleta-alt" bgButton="bg-adat-accent"
            colorButton="text-adat-paper" colorHeading="text-adat-accent" labelColor="text-adat-ink" />
          {!!ucapan?.length && (
            <section className="bg-brand-cream px-8 py-12">
              <h2 className={`mb-5 text-center text-adat-accent ${heading}`}>Titipan Doa</h2>
              {ucapan.map((item, index) => (
                <article key={index} className="border-b border-adat-line/30 py-5">
                  <h3 className="font-recoleta-alt text-xl text-adat-accent">{item.name}</h3>
                  <p className="mt-2 whitespace-pre-line">{item.message}</p>
                </article>
              ))}
            </section>
          )}
          <motion.footer {...reveal} className="relative isolate overflow-hidden px-8 pb-[83%] text-center">
            {c?.imgBg && (
              <div className="-mx-8 -mb-8">
                <img src={c.imgBg} alt={couple} width={680} height={850} loading="lazy"
                  className="aspect-[4/5] w-full object-cover mask-b-from-75%" />
              </div>
            )}
            <img src={`${art}/${landscape}.webp`} alt="" width={900} height={1350} loading="lazy"
              className="absolute inset-x-0 bottom-0 -z-10 w-full mask-t-from-60%" />
            <h2 className={`pt-16 text-adat-accent ${heading}`}>{thanks}</h2>
            <p className="mt-4">Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i.</p>
            <p className="mt-6 font-recoleta-alt text-2xl">{couple}</p>
            <a href="https://kekawinan.com" className="mx-auto mt-6 block w-fit">
              <img src="/images/kekawinan-logo.png" alt="Kekawinan" width={112} height={28} loading="lazy" />
            </a>
          </motion.footer>
          <FloatingMusicGift onPlayMusic={c?.music ? onPlayMusic : undefined} isPlayMusic={isPlayMusic}
            onOpenGift={undanganData.gifts?.length ? () => setGiftOpen(true) : undefined}
            aboveQr={!!tamuData} darkMode bgColor="bg-adat-accent" giftLength={giftLength} slug={slug} tamuId={tamuData?.id} />
          <DialogGift gifts={undanganData.gifts} isOpen={giftOpen} setIsOpen={setGiftOpen}
            giftLength={giftLength} slug={slug} buttonBg={giftButton} />
        </>
      )}
      <FloatingQrButton tamu={tamuData} tamuId={tamuData?.id ?? ""} slug={slug} content={c}
        bgColor="bg-adat-accent" iconColor="text-adat-paper" />
    </main>
  );
}
