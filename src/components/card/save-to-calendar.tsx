import type { CSSProperties, ReactNode } from "react";
import { IconCalendarPlus } from "@tabler/icons-react";
import type { UndanganContent } from "@/frontend/interface/undangan";
import { googleCalendarUrl } from "@/lib/google-calendar";

/** Opens Google Calendar with the wedding filled in. Renders nothing without a wedding date. */
export default function SaveToCalendar({
  content,
  slug,
  tamuId,
  ceremony = "Akad Nikah",
  className,
  style,
  children,
}: {
  content?: UndanganContent | null;
  slug: string;
  tamuId?: string;
  /** The theme's own name for the first event */
  ceremony?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const href = googleCalendarUrl({
    couple: content?.title?.trim() || [content?.nameFemale, content?.nameMale].filter(Boolean).join(" & ") || "Mempelai",
    dateWedding: content?.dateWedding,
    events: [
      { name: content?.customText?.ceremony ?? ceremony, time: content?.akadTime, place: content?.akadPlace },
      { name: "Resepsi", time: content?.resepsiTime, place: content?.resepsiPlace },
    ].filter((event) => event.time || event.place),
    gmaps: content?.gmaps,
    invitationUrl: tamuId && `https://kekawinan.com/${slug}/${tamuId}`,
  });
  if (!href) return null;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      {children ?? (
        <>
          <IconCalendarPlus size={17} aria-hidden="true" /> Simpan ke Calendar
        </>
      )}
    </a>
  );
}
