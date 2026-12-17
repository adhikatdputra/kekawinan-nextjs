import type { ComponentProps } from "react";
import type Theme16 from "@/components/theme/theme16";
import DialogGift from "@/components/card/dialog-gift";
import GaleriEditorial from "@/components/card/galeri-editorial";
import InvitationQuote from "@/components/card/invitation-quote";
import LoveStoryAlbum from "@/components/card/love-story-album";
import SaveTheDate from "@/components/card/save-the-date";
import SaveToCalendar from "@/components/card/save-to-calendar";
import UcapanConfirm from "@/components/card/ucapan-confirm";
import { IconGift, IconMapPin, IconVideo, IconWallet } from "@tabler/icons-react";
import { useState } from "react";
import { formatDateId } from "@/helper/date";
import type { Place } from "./world";

export type Invitation = ComponentProps<typeof Theme16>;

export default function VillageContent({ place, invitation, couple, onRsvp }: {
  place: Place["id"];
  invitation: Invitation;
  couple: string;
  onRsvp: () => void;
}) {
  const { undanganData, tamuData, ucapan, onSubmitUcapan, isSubmitting, slug, giftLength } = invitation;
  const { content: c, gallery, loveStories, gifts } = undanganData;
  const text = c?.customText;
  const [accounts, setAccounts] = useState(false);
  const link = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-green px-5 py-2 font-semibold text-white";

  switch (place) {
    case "undangan":
      return <article className="space-y-5 rounded-xl border border-village-honey bg-brand-cream px-4 py-6 text-center whitespace-pre-line shadow-sm">
        <p className="text-sm">Kepada Yth.<br /><strong className="font-recoleta-alt text-2xl font-normal">{tamuData?.name || "Tamu Spesial"}</strong></p>
        {text?.greeting && <p>{text.greeting}</p>}
        <p>{text?.opening ?? "Dengan penuh syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada pernikahan kami."}</p>
        <img src="/images/theme27/manten.webp" alt="" className="mx-auto size-28" />
        <h3 className="font-recoleta-alt text-3xl">{couple}</h3>
        {c?.dateWedding && <p className="font-semibold">{formatDateId(c.dateWedding)}</p>}
        {text?.quote && <InvitationQuote text={text} />}
      </article>;
    case "mempelai":
      return <div className="space-y-5 text-center whitespace-pre-line">
        {[
          { name: c?.nameFemale, image: c?.imgFemale, role: "Putri", order: c?.femaleNo, father: c?.fatherFemale, mother: c?.motherFemale },
          { name: c?.nameMale, image: c?.imgMale, role: "Putra", order: c?.maleNo, father: c?.fatherMale, mother: c?.motherMale },
        ].map(person => (
          <article key={person.role}>
            {person.image && <img src={person.image} alt={person.name || person.role} className="mx-auto mb-3 max-h-72 rounded-3xl border-4 border-white shadow-md" />}
            <h3 className="font-recoleta-alt text-2xl">{person.name || `Mempelai ${person.role}`}</h3>
            {(person.father || person.mother) && <p className="mt-2 text-sm">{person.role} {person.order} dari<br />
              {[person.father && `Bapak ${person.father}`, person.mother && `Ibu ${person.mother}`].filter(Boolean).join(" & ")}
            </p>}
          </article>
        ))}
      </div>;
    case "acara":
      return <div className="flex flex-col items-center gap-5 text-center">
        {c?.dateWedding && <div className="-mx-4 w-[calc(100%+2rem)] [&_span]:text-[min(7vw,2rem)] [&_span:last-child]:text-xs">
          <SaveTheDate targetDate={c.dateWedding} primaryColor="text-brand-green" secondaryColor="text-village-wood" cardBg="bg-transparent" accentBg="bg-village-honey" />
        </div>}
        {[
          { name: text?.ceremony ?? "Akad Nikah", time: c?.akadTime, address: c?.akadPlace },
          { name: "Resepsi", time: c?.resepsiTime, address: c?.resepsiPlace },
        ].map((event, i) => (event.time || event.address) && (
          <article key={i} className="space-y-1 whitespace-pre-line">
            <h3 className="font-recoleta-alt text-2xl">{event.name}</h3>
            <p className="font-semibold">{event.time}</p>
            <p>{event.address}</p>
          </article>
        ))}
        <div className="flex flex-wrap justify-center gap-3">
          {c?.gmaps && <a className={link} href={c.gmaps} target="_blank" rel="noopener noreferrer"><IconMapPin size={18} /> Lihat lokasi</a>}
          {c?.streamLink && <a className={link} href={c.streamLink} target="_blank" rel="noopener noreferrer"><IconVideo size={18} /> Siaran langsung</a>}
          <SaveToCalendar content={c} slug={slug} tamuId={tamuData?.id} className={link} />
        </div>
      </div>;
    case "foto":
      return <GaleriEditorial galeri={gallery} layout="album" frameClassName="rounded-xl bg-white pb-4 shadow-md" />;
    case "cerita":
      return <LoveStoryAlbum loveStories={loveStories} />;
    case "rsvp":
      return <div className="[&>div]:p-0 [&_h1]:sr-only">
        <UcapanConfirm tamu={tamuData} onSubmit={({ data }) => onSubmitUcapan(data)} isLoading={isSubmitting}
          bgColor="bg-transparent" bgButton="bg-brand-green" colorButton="text-white" labelColor="text-village-wood" />
      </div>;
    case "ucapan":
      return <div className="space-y-5">
        <button onClick={onRsvp} className={link}>RSVP dan kirim ucapan</button>
        {!ucapan?.length && <p>Belum ada ucapan. Yuk, tulis doa pertama untuk kedua mempelai.</p>}
        {ucapan?.map((item, i) => <article key={i} className="border-t border-village-wood/20 pt-4">
          <h3 className="font-recoleta-alt text-xl">{item.name}</h3>
          <p className="mt-1 whitespace-pre-line">{item.message}</p>
        </article>)}
      </div>;
    case "hadiah":
      return <div className="grid gap-4">
        {giftLength > 0 && <a className={link} target="_blank" rel="noopener noreferrer"
          href={`/${slug}/gift${tamuData?.id ? `?id=${encodeURIComponent(tamuData.id)}` : ""}`}><IconGift /> Lihat daftar kado</a>}
        {!!gifts?.length && <>
          <button className={link} onClick={() => setAccounts(true)}><IconWallet /> Lihat rekening</button>
          <DialogGift gifts={gifts} isOpen={accounts} setIsOpen={setAccounts} giftLength={0} slug={slug} buttonBg="bg-brand-green" />
        </>}
      </div>;
  }
}
