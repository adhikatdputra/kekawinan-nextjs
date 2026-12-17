// Wording of an invitation (salam, kutipan, nama acara) that the couple can choose and edit.
// Stored in UndanganContent.customText; null = the theme keeps its own built-in text, so
// invitations made before this feature never change by themselves.

export const INVITATION_TEXT_LIMITS = {
  greeting: 150,
  opening: 400,
  quote: 600,
  quoteSource: 100,
  ceremony: 60,
} as const;

type TextField = keyof typeof INVITATION_TEXT_LIMITS;

// Buddha and Khonghucu have no quote on purpose: no wording we could verify
export const INVITATION_STYLES = {
  ISLAM: {
    label: "Islam",
    greeting: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    opening: "Dengan rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote:
      "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu istri-istri dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya.",
    quoteSource: "Q.S. Ar-Rum: 21",
    ceremony: "Akad Nikah",
  },
  KRISTEN: {
    label: "Kristen",
    greeting: "Shalom",
    opening: "Dengan penuh syukur atas kasih karunia Tuhan, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote:
      "Demikianlah mereka bukan lagi dua, melainkan satu. Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia.",
    quoteSource: "Matius 19:6",
    ceremony: "Pemberkatan Nikah",
  },
  KATOLIK: {
    label: "Katolik",
    greeting: "Salam damai Kristus",
    opening: "Dengan penuh syukur atas berkat Tuhan, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote: "Dan di atas semuanya itu: kenakanlah kasih, sebagai pengikat yang mempersatukan dan menyempurnakan.",
    quoteSource: "Kolose 3:14",
    ceremony: "Pemberkatan Perkawinan",
  },
  HINDU: {
    label: "Hindu",
    greeting: "Om Swastyastu",
    opening:
      "Atas asung kerta wara nugraha Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote: "Wahai pasangan suami istri, semoga kalian tetap bersatu dan tidak pernah terpisahkan.",
    quoteSource: "Rg Weda X.85.42",
    ceremony: "Pawiwahan",
  },
  BUDDHA: {
    label: "Buddha",
    greeting: "Namo Buddhaya",
    opening: "Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote: "",
    quoteSource: "",
    ceremony: "Pemberkatan Pernikahan",
  },
  KHONGHUCU: {
    label: "Khonghucu",
    greeting: "Wei De Dong Tian",
    opening: "Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote: "",
    quoteSource: "",
    ceremony: "Upacara Li Yuan",
  },
  UMUM: {
    label: "Umum (tanpa unsur agama)",
    greeting: "Dengan hormat,",
    opening: "Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami.",
    quote: "",
    quoteSource: "",
    ceremony: "Upacara Pernikahan",
  },
} satisfies Record<string, { label: string } & Record<TextField, string>>;

export type InvitationStyle = keyof typeof INVITATION_STYLES;
export type InvitationText = { style: InvitationStyle } & Record<TextField, string>;

const isStyle = (value: unknown): value is InvitationStyle =>
  typeof value === "string" && Object.hasOwn(INVITATION_STYLES, value);

export function presetText(style: InvitationStyle): InvitationText {
  const { greeting, opening, quote, quoteSource, ceremony } = INVITATION_STYLES[style];
  return { style, greeting, opening, quote, quoteSource, ceremony };
}

/** Validates user input; returns an error message when it can't be stored */
export function parseInvitationText(input: unknown): InvitationText | string {
  const body = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  if (!isStyle(body.style)) return "Gaya teks tidak dikenal";

  const text = presetText(body.style);
  for (const field of Object.keys(INVITATION_TEXT_LIMITS) as TextField[]) {
    const value = body[field] ?? "";
    if (typeof value !== "string") return "Teks undangan tidak valid";
    text[field] = value.trim();
    if (text[field].length > INVITATION_TEXT_LIMITS[field]) {
      return `Teks maksimal ${INVITATION_TEXT_LIMITS[field]} karakter`;
    }
  }
  // Themes add the quotation marks themselves
  text.quote = text.quote.replace(/^["“”]+|["“”]+$/g, "").trim();
  if (!text.quote) text.quoteSource = "";
  // The event needs a title; everything else may be left empty
  if (!text.ceremony) text.ceremony = INVITATION_STYLES[text.style].ceremony;
  return text;
}

/** Invitations on the built-in text keep showing an event even when it's empty, as before */
export const showEvent = (text: InvitationText | null | undefined, time?: string | null, place?: string | null) =>
  !text || !!time || !!place;
