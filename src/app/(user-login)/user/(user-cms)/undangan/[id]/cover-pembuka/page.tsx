"use client";

import { useState, useEffect, useMemo } from "react";
import {
  CmsPageHeader,
  CmsSection,
  CmsField,
  CmsSaveBar,
  cmsInput,
  cmsFileInput,
  cmsSecondaryButton,
} from "@/components/pages/undangan/cms-ui";
import { SAVE_CONTENT_KEY } from "@/components/pages/undangan/trakteer-dialog";
import InvitationTour, { TourButton } from "@/components/pages/undangan/invitation-tour";
import { useParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import undanganContentApi from "@/frontend/api/undangan-content";
import uploadApi from "@/frontend/api/upload";
import { Input } from "@/components/ui/input";
import toast from "react-hot-toast";
import { Upload } from "lucide-react";
import ImageUpload from "@/components/ui/custom/image-uploader";
import Link from "next/link";
import { IconCalendar, IconX } from "@tabler/icons-react";
import { formatDateIdWithTime } from "@/helper/date";
import { useAuth } from "@/frontend/composable/useAuth";

import DateTimePicker from "react-datetime-picker";
import "react-datetime-picker/dist/DateTimePicker.css";
import "react-calendar/dist/Calendar.css";
import "react-clock/dist/Clock.css";

type ValuePiece = Date | null;
type Value = ValuePiece | [ValuePiece, ValuePiece];
type ApiError = { response?: { data?: { message?: string } } };

const MAX_MUSIC_SIZE_MB = 10;
// Extensions too: some phones report no audio type for M4A or OPUS files
const MUSIC_ACCEPT = "audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac";
const MAX_MUSIC_SIZE_BYTES = MAX_MUSIC_SIZE_MB * 1024 * 1024;

function formatFileSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export default function CoverPembukaPage() {
  const params = useParams();
  const id = params.id as string;

  const [showTour, setShowTour] = useState(false);

  // Form Data
  const [title, setTitle] = useState<string>("");
  const [img_thumbnail, setImgThumbnail] = useState<string>("");
  const [img_thumbnail_upload, setImgThumbnailUpload] = useState<File | null>(
    null
  );
  const [img_bg, setImgBg] = useState<string>("");
  const [img_bg_upload, setImgBgUpload] = useState<File | null>(null);
  const [stream_link, setStreamLink] = useState<string>("");
  const [music, setMusic] = useState<File | string | null>(null);
  // Stable URL: a new one on every render would restart the player
  const musicSrc = useMemo(
    () => (music instanceof File ? URL.createObjectURL(music) : music || ""),
    [music]
  );
  const [is_music, setIsMusic] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [date_wedding, setDateWedding] = useState<Value | null>(new Date());
  const { getUser } = useAuth();
  const isAdmin = getUser()?.level === "admin" || getUser()?.level === "superadmin";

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
        // The tour's backdrop would cover the dialog that opens after a save
        setShowTour(false);
        refetch();
      } else {
        toast.error(response.message);
      }
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err?.response?.data?.message ?? "Data gagal diubah");
    },
    onSettled: () => {
      setIsSaving(false);
    },
  });

  const handleMusicChange = (file: File | null) => {
    if (!file) {
      setMusic(null);
      return;
    }

    if (file.size > MAX_MUSIC_SIZE_BYTES) {
      toast.error(
        `Ukuran musik terlalu besar (${formatFileSize(file.size)}). Maksimal ${MAX_MUSIC_SIZE_MB}MB.`
      );
      setMusic(null);
      return;
    }

    setMusic(file);
    // Show the player, so it's clear the file was picked
    setIsMusic(true);
  };

  const handleUpdateUndanganContent = async (afterSave?: () => void) => {
    let imgThumbnailUrl = img_thumbnail;
    let imgBgUrl = img_bg;
    let musicUrl = undanganContent?.music || "";

    if (music instanceof File && music.size > MAX_MUSIC_SIZE_BYTES) {
      toast.error(
        `Ukuran musik terlalu besar (${formatFileSize(music.size)}). Maksimal ${MAX_MUSIC_SIZE_MB}MB.`
      );
      return;
    }

    setIsSaving(true);
    try {
      if (img_thumbnail_upload) {
        const res = await uploadApi.uploadImage(img_thumbnail_upload, "kekawinan/thumbnail");
        imgThumbnailUrl = res.data.data.url;
      }
      if (img_bg_upload) {
        const res = await uploadApi.uploadImage(img_bg_upload, "kekawinan/cover");
        imgBgUrl = res.data.data.url;
      }
      if (music instanceof File) {
        try {
          musicUrl = await uploadApi.uploadMusic(music);
        } catch {
          toast.error("Musik gagal diunggah. Cek koneksi, atau coba file MP3 atau M4A lain.");
          setIsSaving(false);
          return;
        }
      }

      updateUndanganContent({
        title,
        streamLink: stream_link,
        dateWedding: date_wedding ? new Date(date_wedding.toString()).toISOString() : null,
        imgThumbnail: imgThumbnailUrl,
        imgBg: imgBgUrl,
        music: musicUrl,
      }, {
        onSuccess: ({ data }) => { if (data.success) afterSave?.(); },
      });
    } catch (error) {
      const message = (error as ApiError)?.response?.data?.message;
      toast.error(
        message?.toLowerCase().includes("file size")
          ? "Ukuran foto terlalu besar. Maksimal 1MB."
          : message ?? "Gagal mengunggah foto"
      );
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (undanganContent) {
      setTitle(undanganContent.title || "");
      setImgThumbnail(undanganContent.imgThumbnail || "");
      setImgBg(undanganContent.imgBg || "");
      setStreamLink(undanganContent.streamLink || "");
      setMusic(undanganContent.music || null);
      if (undanganContent.music) {
        setIsMusic(true);
      }
      setDateWedding(
        undanganContent.dateWedding
          ? new Date(undanganContent.dateWedding)
          : new Date()
      );
    }
  }, [undanganContent]);

  return (
    <div className="flex flex-col gap-6 text-brand-ink">
      {showTour && <InvitationTour mode="cover" onClose={() => setShowTour(false)} />}
      <CmsPageHeader
        title="Cover pembuka"
        action={undanganContent && <TourButton label="Lihat panduan sampul" onClick={() => setShowTour(true)} />}
        description="Isi nama pengantin dan tanggal pernikahan. Pilih Simpan & lanjut untuk melengkapi data mempelai."
      />

      <CmsSection title="Tanggal & judul">
        <CmsField
          tourTarget="date"
          label="Tanggal pernikahan"
          htmlFor="date"
          hint={
            <>
              {date_wedding && (
                <span className="block font-bold text-brand-ink">
                  {formatDateIdWithTime(date_wedding.toString())} WIB
                </span>
              )}
              Undangan aktif setidaknya sampai 2 minggu setelah tanggal ini. Tanggal
              paling jauh 1 tahun sejak undangan dibuat.
            </>
          }
        >
          <div className="max-w-sm [&_.react-datetime-picker]:w-full max-[400px]:text-sm max-[360px]:text-xs
            max-[400px]:[&_.react-datetime-picker\_\_button]:px-0.5! max-[400px]:[&_.react-datetime-picker\_\_wrapper]:px-0!">
            <DateTimePicker
              onChange={setDateWedding}
              value={date_wedding}
              locale="id"
              format="dd MMMM yyyy HH:mm"
              // Batas 1 tahun sejak undangan dibuat (server juga mengecek)
              maxDate={
                !isAdmin && undanganContent?.createdAt
                  ? new Date(new Date(undanganContent.createdAt).getTime() + 365 * 24 * 60 * 60 * 1000)
                  : undefined
              }
              calendarIcon={<IconCalendar />}
              clearIcon={<IconX size={16} />}
            />
          </div>
        </CmsField>
        <CmsField
          tourTarget="title"
          label="Nama pengantin / judul undangan"
          htmlFor="title"
          hint="Contoh: Romeo & Juliet"
        >
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Romeo & Juliet"
            className={cmsInput}
          />
        </CmsField>
      </CmsSection>

      <CmsSection title="Foto">
        <div className="grid gap-6 lg:grid-cols-2">
          <CmsField
            tourTarget="thumbnail"
            label="Foto thumbnail"
            hint={
              <>
                Dipakai untuk ikon website dan cover amplop di awal undangan.
                Rasio 1:1, misalnya 300 × 300px.{" "}
                <Link href="/images/thumb.png" target="_blank" className="font-bold text-brand-green underline underline-offset-4">
                  Lihat contoh
                </Link>
              </>
            }
          >
            <ImageUpload
              placeholder="size-32 rounded-full bg-brand-mint"
              icon={Upload}
              iconSize={28}
              defaultValue={img_thumbnail}
              onChange={(file, imageUrl) => {
                if (file) {
                  setImgThumbnail(imageUrl as string);
                  setImgThumbnailUpload(file);
                }
              }}
            />
          </CmsField>
          <CmsField
            tourTarget="cover"
            label="Foto cover undangan"
            hint={
              <>
                Foto calon pengantin untuk cover undangan. Maksimal 1MB.{" "}
                <Link href="/images/cover.png" target="_blank" className="font-bold text-brand-green underline underline-offset-4">
                  Lihat contoh
                </Link>
              </>
            }
          >
            <ImageUpload
              placeholder="w-40 h-[200px] rounded-xl bg-brand-mint"
              icon={Upload}
              iconSize={28}
              defaultValue={img_bg}
              onChange={(file, imageUrl) => {
                if (file) {
                  setImgBg(imageUrl as string);
                  setImgBgUpload(file);
                }
              }}
            />
          </CmsField>
        </div>
      </CmsSection>

      <CmsSection title="Musik & streaming">
        <CmsField tourTarget="music" label="Musik latar" htmlFor="music" optional
          hint={`Format MP3, M4A, AAC, WAV, OGG, OPUS, atau FLAC. Maksimal ${MAX_MUSIC_SIZE_MB} MB.`}>
          {is_music ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <audio
                src={musicSrc}
                controls
                className="w-full max-w-sm"
              ></audio>
              <button type="button" className={cmsSecondaryButton} onClick={() => setIsMusic(false)}>
                Ganti musik
              </button>
            </div>
          ) : (
            <input
              type="file"
              accept={MUSIC_ACCEPT}
              id="music"
              onChange={(e) => {
                handleMusicChange(e.target.files?.[0] || null);
                e.target.value = "";
              }}
              className={cmsFileInput}
            />
          )}
        </CmsField>
        <CmsField
          tourTarget="stream"
          label="Link streaming"
          htmlFor="stream_link"
          optional
          hint="Kosongkan kalau acaranya tidak disiarkan."
        >
          <Input
            id="stream_link"
            type="url"
            value={stream_link}
            onChange={(e) => setStreamLink(e.target.value)}
            placeholder="https://"
            className={cmsInput}
          />
        </CmsField>
      </CmsSection>

      <CmsSaveBar
        tourTarget="cover-save"
        onSave={handleUpdateUndanganContent}
        pending={isSaving || isUpdating}
        disabled={!undanganContent}
        next={{ href: `/user/undangan/${id}/informasi-mempelai`, label: "Informasi mempelai" }}
      />
    </div>
  );
}
