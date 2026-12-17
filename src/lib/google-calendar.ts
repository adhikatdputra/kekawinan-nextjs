import dayjs from "dayjs";

type CalendarEvent = { name: string; time?: string | null; place?: string | null };

/**
 * Link that opens Google Calendar with the wedding filled in; "" without a valid date.
 * All-day on purpose: event times are free text ("09.00 s/d selesai"), and a wrongly
 * guessed hour is worse than none, so the original text goes in the description.
 */
export function googleCalendarUrl({
  couple,
  dateWedding,
  events,
  gmaps,
  invitationUrl,
}: {
  couple: string;
  dateWedding?: string | null;
  events: CalendarEvent[];
  gmaps?: string | null;
  invitationUrl?: string;
}) {
  // dayjs(null) is invalid, but dayjs(undefined) is today
  const day = dayjs(dateWedding || null);
  if (!day.isValid()) return "";

  // The reception is the last event, and the one most guests attend
  const place = events.filter((event) => event.place?.trim()).pop()?.place ?? "";
  const details = [
    ...events.map((event) => [event.name, event.time, event.place].map((part) => part?.trim()).filter(Boolean).join("\n")),
    gmaps && `Peta lokasi: ${gmaps}`,
    invitationUrl && `Buka undangan: ${invitationUrl}`,
  ];

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Pernikahan ${couple}`,
    // The end date is exclusive
    dates: `${day.format("YYYYMMDD")}/${day.add(1, "day").format("YYYYMMDD")}`,
    details: details.filter(Boolean).join("\n\n"),
    location: place.trim().replace(/\s*\n\s*/g, ", "),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
