"use client";

import { useState, useEffect, useRef } from "react";
import {
  CmsPageHeader,
  CmsSection,
  CmsField,
  CmsSaveBar,
  cmsInput,
  cmsTextarea,
  cmsFocusRing,
} from "@/components/pages/undangan/cms-ui";
import { SAVE_CONTENT_KEY } from "@/components/pages/undangan/trakteer-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { IconRestore } from "@tabler/icons-react";
import {
  WHATSAPP_MESSAGE_MAX_LENGTH,
  WHATSAPP_MESSAGE_VARIABLES,
  defaultWhatsappMessage,
  renderWhatsappMessage,
} from "@/lib/whatsapp-message";
import {
  INVITATION_STYLES,
  INVITATION_TEXT_LIMITS,
  presetText,
  type InvitationStyle,
  type InvitationText,
} from "@/lib/invitation-text";
import undanganApi from "@/frontend/api/undangan";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import undanganContentApi from "@/frontend/api/undangan-content";
import toast from "react-hot-toast";
import { useAuth } from "@/frontend/composable/useAuth";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Select value for "no custom text": the theme's own wording
const THEME_TEXT = "THEME";

// WhatsApp only understands *bold*, so the preview shows just that
function WhatsappPreview({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*\n]+\*)/g).map((part, i) =>
        /^\*[^*\n]+\*$/.test(part) ? <strong key={i}>{part.slice(1, -1)}</strong> : part
      )}
    </>
  );
}

export default function SettingPage() {
  const params = useParams();
  const id = params.id as string;

  // Form Data
  const [text, setText] = useState<InvitationText | null>(null);
  // null = the built-in message, which follows the text style
  const [customMessage, setWhatsappMessage] = useState<string | null>(null);
  const defaultMessage = defaultWhatsappMessage(text);
  const whatsappMessage = customMessage ?? defaultMessage;
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();

  // Same key as the sidebar, so this reuses its request (permalink for the preview)
  const { data: undangan } = useQuery({
    queryKey: ["undangan-detail", id],
    queryFn: () => undanganApi.getUndanganDetail(id),
    select: (data) => data.data.data,
  });

  const user = useAuth().getUser();
  const canSetPrivate =
    !!undangan && (undangan.userId === user?.id || user?.level === "admin" || user?.level === "superadmin");

  const { mutate: setPrivate, isPending: isSavingPrivate } = useMutation({
    mutationFn: (isPrivate: boolean) => undanganApi.setPrivate(id, isPrivate),
    onSuccess: (_, isPrivate) => {
      toast.success(isPrivate ? "Undangan sekarang privat" : "Undangan sekarang terbuka untuk umum");
      return queryClient.invalidateQueries({ queryKey: ["undangan-detail", id] });
    },
    onError: () => {
      toast.error("Pengaturan privasi gagal diubah");
    },
  });

  const { data: undanganContent, refetch } = useQuery({
    queryKey: ["undangan-content", id],
    queryFn: () => undanganContentApi.getUndanganContent(id),
    select: (data) => data.data.data,
  });

  const { mutate: updateUndanganContent, isPending: isUpdating } = useMutation({
    mutationKey: SAVE_CONTENT_KEY,
    mutationFn: (body: object) =>
      undanganContentApi.updateUndanganContent(id, body),
    onSuccess: (data) => {
      const response = data.data;
      if (response.success) {
        toast.success("Data berhasil diubah");
        refetch();
        // The guest list builds WhatsApp messages from undangan-detail
        queryClient.invalidateQueries({ queryKey: ["undangan-detail", id] });
      } else {
        toast.error(response.message);
      }
    },
    onError: () => {
      toast.error("Data gagal diubah");
    },
  });

  const handleUpdateUndanganContent = () => {
    // Until the saved content arrives the form still holds the defaults, and
    // saving then would wipe a custom message
    if (!undanganContent) return;
    if (whatsappMessage.length > WHATSAPP_MESSAGE_MAX_LENGTH) {
      toast.error(`Pesan WhatsApp maksimal ${WHATSAPP_MESSAGE_MAX_LENGTH} karakter`);
      return;
    }
    updateUndanganContent({
      customText: text,
      // Saving the untouched default as empty keeps the invitation on the built-in text
      whatsappMessage: whatsappMessage.trim() === defaultMessage.trim() ? "" : whatsappMessage,
    });
  };

  const insertVariable = (key: string) => {
    const el = messageRef.current;
    const token = `{${key}}`;
    if (!el) {
      setWhatsappMessage(whatsappMessage + token);
      return;
    }
    const start = el.selectionStart ?? whatsappMessage.length;
    const end = el.selectionEnd ?? start;
    setWhatsappMessage(whatsappMessage.slice(0, start) + token + whatsappMessage.slice(end));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  useEffect(() => {
    if (undanganContent) {
      setText(undanganContent.customText ?? null);
      setWhatsappMessage(undanganContent.whatsappMessage || null);
    }
  }, [undanganContent]);

  const preview = renderWhatsappMessage(whatsappMessage, {
    nama_tamu: "Budi Santoso",
    pengantin: undanganContent?.title?.replace("&", "dan") || "Romeo dan Juliet",
    tanggal: undanganContent?.resepsiTime || "3 Desember 2026 • 19.00 WIB",
    lokasi: undanganContent?.resepsiPlace || "Gedung Serbaguna",
    link: `https://kekawinan.com/${undangan?.permalink ?? "undangan"}/id-tamu`,
  });
  const isDefault = whatsappMessage.trim() === defaultMessage.trim();
  const tooLong = whatsappMessage.length > WHATSAPP_MESSAGE_MAX_LENGTH;

  return (
    <div className="flex flex-col gap-6 text-brand-ink">
      <CmsPageHeader
        title="Pengaturan"
        description="Atur privasi, gaya teks undangan, dan pesan WhatsApp yang dikirim ke tamu."
      />

      <CmsSection title="Privasi undangan">
        <div className="flex items-start gap-3">
          <Checkbox
            id="is_private"
            checked={undangan?.isPrivate ?? true}
            onCheckedChange={(checked) => setPrivate(checked === true)}
            disabled={!canSetPrivate || isSavingPrivate}
            aria-describedby="is_private_hint"
            className="mt-0.5 size-5 border-brand-muted bg-white data-[state=checked]:border-brand-green data-[state=checked]:bg-brand-green"
          />
          <div className="grid gap-1">
            <label htmlFor="is_private" className="text-sm font-bold">
              Hanya bisa dibuka lewat link pribadi tamu
            </label>
            <p id="is_private_hint" className="text-[13px] leading-relaxed text-brand-muted">
              Link umum kekawinan.com/{undangan?.permalink ?? "undangan"} hanya terbuka untuk kalian dan
              kolaborator yang sedang masuk. Matikan kalau mau menyebar satu link umum.{" "}
              {undangan && !canSetPrivate
                ? "Hanya pemilik undangan yang bisa mengubah ini."
                : "Perubahan langsung tersimpan."}
            </p>
          </div>
        </div>
      </CmsSection>

      <CmsSection
        title="Gaya teks undangan"
        description="Pilih gaya untuk mengisi salam, kutipan, dan nama acara, lalu ubah sesuai keinginan kalian."
      >
        <CmsField
          label="Gaya"
          htmlFor="text_style"
          hint={
            text
              ? "Mengganti gaya akan mengisi ulang teks di bawah."
              : "Teks mengikuti bawaan tema. Sebagian besar tema memakai teks bernuansa Islam."
          }
        >
          <Select
            value={text?.style ?? THEME_TEXT}
            onValueChange={(value) => setText(value === THEME_TEXT ? null : presetText(value as InvitationStyle))}
            disabled={!undanganContent}
          >
            <SelectTrigger
              id="text_style"
              className="h-11! w-full max-w-[280px] rounded-xl border-brand-line bg-white text-brand-ink"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={THEME_TEXT}>Bawaan tema</SelectItem>
              {Object.entries(INVITATION_STYLES).map(([value, { label }]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CmsField>

        {text && (
          <div className="grid gap-5 xl:grid-cols-2 xl:gap-6">
            <div className="grid content-start gap-5">
              <CmsField
                label="Nama acara pertama"
                htmlFor="text_ceremony"
                hint="Acara sebelum resepsi, misalnya Akad Nikah atau Pemberkatan Nikah."
              >
                <Input
                  id="text_ceremony"
                  value={text.ceremony}
                  maxLength={INVITATION_TEXT_LIMITS.ceremony}
                  onChange={(e) => setText({ ...text, ceremony: e.target.value })}
                  className={cmsInput}
                />
              </CmsField>
              <CmsField label="Salam pembuka" htmlFor="text_greeting" optional>
                <Input
                  id="text_greeting"
                  value={text.greeting}
                  maxLength={INVITATION_TEXT_LIMITS.greeting}
                  onChange={(e) => setText({ ...text, greeting: e.target.value })}
                  className={cmsInput}
                />
              </CmsField>
              <CmsField label="Kalimat undangan" htmlFor="text_opening" optional>
                <Textarea
                  id="text_opening"
                  value={text.opening}
                  maxLength={INVITATION_TEXT_LIMITS.opening}
                  onChange={(e) => setText({ ...text, opening: e.target.value })}
                  className={cmsTextarea}
                />
              </CmsField>
            </div>
            <div className="grid content-start gap-5">
              <CmsField
                label="Kutipan"
                htmlFor="text_quote"
                optional
                hint="Ayat, doa, atau kalimat favorit kalian. Tanda kutip ditambahkan otomatis."
              >
                <Textarea
                  id="text_quote"
                  value={text.quote}
                  maxLength={INVITATION_TEXT_LIMITS.quote}
                  onChange={(e) => setText({ ...text, quote: e.target.value })}
                  className={`${cmsTextarea} min-h-36`}
                />
              </CmsField>
              <CmsField label="Sumber kutipan" htmlFor="text_quote_source" optional>
                <Input
                  id="text_quote_source"
                  value={text.quoteSource}
                  maxLength={INVITATION_TEXT_LIMITS.quoteSource}
                  onChange={(e) => setText({ ...text, quoteSource: e.target.value })}
                  placeholder="Nama kitab, ayat, atau penulis"
                  className={cmsInput}
                />
              </CmsField>
            </div>
          </div>
        )}
      </CmsSection>

      <CmsSection
        title="Pesan WhatsApp untuk tamu"
        description="Teks ini dipakai saat kamu mengirim atau menyalin undangan dari halaman Tamu undangan."
      >
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="grid content-start gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="whatsapp-message" className="text-sm font-bold">
                Isi pesan
              </label>
              {!isDefault && (
                <button
                  type="button"
                  onClick={() => setWhatsappMessage(null)}
                  className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-green underline underline-offset-4 ${cmsFocusRing}`}
                >
                  <IconRestore size={16} aria-hidden="true" />
                  Kembalikan teks bawaan
                </button>
              )}
            </div>
            <Textarea
              id="whatsapp-message"
              ref={messageRef}
              value={whatsappMessage}
              onChange={(e) => setWhatsappMessage(e.target.value)}
              rows={16}
              aria-describedby="whatsapp-message-help"
              aria-invalid={tooLong || undefined}
              className={`${cmsTextarea} min-h-[320px] leading-relaxed`}
            />
            <div id="whatsapp-message-help" className="grid gap-2">
              <p className={`text-right text-[13px] tabular-nums ${tooLong ? "font-bold text-brand-rose" : "text-brand-muted"}`}>
                {whatsappMessage.length}/{WHATSAPP_MESSAGE_MAX_LENGTH} karakter
              </p>
              <p className="text-[13px] text-brand-muted">
                Klik untuk menyisipkan data otomatis di posisi kursor. Tulis{" "}
                <code className="rounded bg-white px-1">*teks*</code> untuk huruf tebal.
              </p>
              <div className="flex flex-wrap gap-2">
                {WHATSAPP_MESSAGE_VARIABLES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => insertVariable(v.key)}
                    className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-line bg-white px-3 text-[13px] transition-colors hover:bg-brand-mint ${cmsFocusRing} focus-visible:outline-offset-2`}
                  >
                    <code className="font-bold text-brand-green">{`{${v.key}}`}</code>
                    <span className="text-brand-muted">{v.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid content-start gap-3">
            <p className="text-sm font-bold">Contoh yang diterima tamu</p>
            <div className="rounded-2xl bg-[#e7ddd3] p-3 sm:p-4">
              <div className="ml-auto max-w-[92%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-[#111b21]">
                <WhatsappPreview text={preview} />
              </div>
            </div>
            <p className="text-[13px] text-brand-muted">
              Nama tamu dan link di atas hanya contoh. Saat dikirim, isinya mengikuti tiap tamu.
            </p>
          </div>
        </div>
      </CmsSection>

      <CmsSaveBar onSave={handleUpdateUndanganContent} pending={isUpdating} disabled={!undanganContent} />
    </div>
  );
}
