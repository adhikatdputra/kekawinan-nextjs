"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import undanganUserApi from "@/frontend/api/undangan-user";
import {
  UndanganTamu,
  UndanganDetail,
  UndanganUcapan,
} from "@/frontend/interface/undangan";
import { toast } from "react-hot-toast";
import Loading from "@/components/layouts/loading";
import NotFound from "@/components/card/not-found";
import UndanganDesktopBackdrop from "./undangan-desktop-backdrop";

// Lagi Testing -> Delete Soon
// import Theme16 from "@/components/theme/theme16";

interface ThemeComponentProps {
  undanganData: UndanganDetail;
  tamuData: UndanganTamu;
  ucapan: UndanganUcapan[];
  isPlayMusic: boolean;
  isSubmitting: boolean;
  onPlayMusic: () => void;
  onSubmitUcapan: (data: {
    name: string;
    attend: string;
    attendTotal: string;
    message: string;
  }) => void;
  giftLength: number;
  slug: string;
}

export default function UndanganView({
  slug,
  id_tamu,
  muted = false,
}: {
  slug: string;
  id_tamu: string;
  muted?: boolean;
}) {
  const router = useRouter();

  const [music, setMusic] = useState<string | null>(null);
  const [isPlayMusic, setIsPlayMusic] = useState(false);
  const [ucapan, setUcapan] = useState<UndanganUcapan[]>([]);

  const {
    data: undanganData,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["undangan-user-page", slug],
    queryFn: () => undanganUserApi.getUndangan(slug, id_tamu),
    select: (data) => data.data as UndanganDetail,
    // Data is prefetched/hydrated from the server. Never refetch on the client
    // — it would trigger an extra function invocation per visit for no benefit.
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const isDemo = id_tamu === "demo";

  const {
    data: tamu,
    refetch: refetchTamu,
    isError: isTamuError,
  } = useQuery({
    queryKey: ["undangan-user-tamu", id_tamu],
    queryFn: () => undanganUserApi.getTamu(id_tamu),
    select: (data) => data.data,
    enabled: !isDemo,
    retry: false,
  });

  const { mutate: submitUcapan, isPending: isSubmitting } = useMutation({
    mutationFn: undanganUserApi.createUcapan,
  });

  const { mutate: changeStatusUcapan } = useMutation({
    mutationFn: undanganUserApi.changeStatusUcapan,
    onSuccess: () => {
      refetchTamu();
    },
  });

  const onSubmitUcapan = (data: {
    name: string;
    attend: string;
    attendTotal: string;
    message: string;
  }) => {
    if (!isDemo) {
      const payload = {
        name: data.name,
        attend: data.attend,
        attendTotal: data.attendTotal || tamu?.maxInvite,
        message: data.message,
        undanganId: undanganData?.id ?? "",
        tamuId: id_tamu,
      };

      submitUcapan(payload, {
        onSuccess: (data) => {
          const res = data.data;
          if (res.success) {
            changeStatusUcapan(id_tamu);
            toast.success("Ucapan berhasil dikirim");
            refetch();
          } else {
            toast.error(res.message);
          }
        },
      });
      return;
    }

    toast.success("Ucapan berhasil dikirim");
    // Jika id_tamu adalah demo, maka tambahkan ucapan ke dalam array ucapan
    setUcapan([
      {
        name: data.name,
        attend: data.attend,
        attendTotal: parseInt(data.attendTotal),
        message: data.message,
      },
      ...ucapan,
    ]);
  };

  const handlePlayMusic = () => {
    // console.log("isPlayMusicBefore", isPlayMusic);
    const a = document.getElementById("music") as HTMLAudioElement;
    if (isPlayMusic) {
      a.pause();
      setIsPlayMusic(false);
    } else {
      a.play();
      setIsPlayMusic(true);
    }
  };

  const [ThemeComponent, setThemeComponent] =
    useState<React.ComponentType<ThemeComponentProps> | null>(null);

  // Handle page visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      const audioElement = document.getElementById("music") as HTMLAudioElement;

      if (document.hidden) {
        // Halaman tersembunyi - pause musik (tanpa ubah state isPlayMusic)
        if (audioElement && !audioElement.paused) {
          audioElement.pause();
        }
      } else {
        // Halaman terlihat kembali - hanya resume jika sebelumnya sedang play
        // (isPlayMusic=false berarti: cover belum dibuka, atau user sudah stop musik)
        if (audioElement && music && isPlayMusic) {
          audioElement.play().catch((error) => {
            console.log("Auto-play failed:", error);
          });
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [music, isPlayMusic]);

  useEffect(() => {
    const loadTheme = async () => {
      const name = undanganData?.theme?.componentName;
      if (!name) {
        setThemeComponent(null);
        return;
      }

      try {
        const component = await import(
          `@/components/theme/${name.toLowerCase()}`
        );
        // Show the theme as soon as it's loaded. A fixed 3s delay used to sit
        // here, which only held guests on the loading screen and hurt LCP.
        setThemeComponent(() => component.default);
      } catch (err) {
        console.error("Theme not found:", name);
        console.error("Error:", err);
        setThemeComponent(null);
      }
    };

    setMusic(undanganData?.content?.music ?? null);
    setUcapan(undanganData?.ucapan ?? []);

    loadTheme();
  }, [undanganData]);

  useEffect(() => {
    if (isError) {
      router.push("/");
    }
  }, [isError]);

  if (!undanganData)
    return (
      <NotFound
        title="Waduh, undanganmu nggak ada!"
        description="Mungkin kamu salah klik link ini, atau link ini sudah tidak ada."
      />
    );

  if (!isDemo && isTamuError)
    return (
      <NotFound
        title="Link undangan tidak valid!"
        description="Link undangan ini tidak ditemukan atau sudah tidak berlaku."
      />
    );

  const content = undanganData.content;
  const couple =
    content?.title?.trim() ||
    [content?.nameFemale, content?.nameMale].filter(Boolean).join(" & ");

  const fullWidth = undanganData.theme?.componentName?.toLowerCase() === "theme27";
  // Desktop: invitation column pinned to the right (so the theme's fixed
  // music/gift buttons sit on it), cover photo + names fill the left.
  // Below lg: the column stays centered as before.
  return (
    <>
      {/* Shown while the theme loads too, so the left half isn't blank */}
      {!fullWidth && <UndanganDesktopBackdrop
        componentName={undanganData.theme?.componentName}
        imgBg={content?.imgBg}
        couple={couple}
        dateWedding={content?.dateWedding}
      />}
      <div className={fullWidth ? "w-full" : "max-w-[450px] mx-auto lg:mr-0 lg:w-[450px] overflow-x-hidden"}>
        {ThemeComponent && undanganData ? (
          <ThemeComponent
            undanganData={undanganData}
            tamuData={tamu}
            ucapan={ucapan}
            isPlayMusic={isPlayMusic}
            isSubmitting={isSubmitting}
            onSubmitUcapan={onSubmitUcapan}
            onPlayMusic={handlePlayMusic}
            giftLength={undanganData?.kado?.length ?? 0}
            slug={slug}
          />
        ) : (
          <Loading />
        )}

        {music && <audio id="music" src={music} autoPlay={isPlayMusic} muted={muted} />}
      </div>
    </>
  );
}
