import { IconMusic, IconMusicOff, IconGiftFilled, IconGiftCardFilled } from "@tabler/icons-react";
import Link from "next/link";

export const FloatingMusicGift = ({
  onPlayMusic,
  onOpenGift,
  isPlayMusic,
  bgColor = "bg-green-kwn",
  iconColor = "text-white",
  darkMode = false,
  aboveQr = false,
  giftLength,
  slug,
  tamuId,
}: {
  onPlayMusic?: () => void;
  onOpenGift?: () => void;
  aboveQr?: boolean;
  isPlayMusic: boolean;
  bgColor?: string;
  iconColor?: string;
  darkMode?: boolean;
  giftLength: number;
  slug: string;
  tamuId?: string;
}) => {
  return (
    <div className={`fixed right-4 z-[9999] ${aboveQr ? "bottom-20" : "bottom-6"}`}>
      <div className="flex flex-col items-center gap-4">
        {onPlayMusic && <button
          aria-label={isPlayMusic ? "Jeda musik" : "Putar musik"}
          onClick={onPlayMusic}
          className={`${
            darkMode ? "bg-white text-black rounded-full p-2" : "text-black"
          }`}
        >
          {isPlayMusic ? <IconMusic /> : <IconMusicOff />}
        </button>}
        {onOpenGift && <button
          aria-label="Buka hadiah pernikahan"
          onClick={onOpenGift}
          className={`${bgColor} ${iconColor} rounded-full p-2`}
        >
          <IconGiftFilled />
        </button>}
        {giftLength > 0 && (
          <Link href={tamuId ? `/${slug}/gift?id=${tamuId}` : `/${slug}/gift`} target="_blank"
            aria-label="Lihat daftar kado" className={`bg-green-950 ${iconColor} rounded-full p-2 -mt-1`}>
            <IconGiftCardFilled />
          </Link>
        )}
      </div>
    </div>
  );
};
