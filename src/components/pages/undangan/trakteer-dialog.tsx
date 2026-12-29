"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IconExternalLink } from "@tabler/icons-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BrandCharacter } from "@/components/pages/home/brand-visual";
import { cmsFocusRing, cmsSecondaryButton } from "@/components/pages/undangan/cms-ui";
import { useAuth } from "@/frontend/composable/useAuth";
import { TRAKTEER_URL } from "@/frontend/constants/contact";
import { withinDailyLimit } from "@/lib/daily-limit";

/** mutationKey of the editor's "Simpan" buttons; a successful save opens the dialog */
export const SAVE_CONTENT_KEY = ["save-undangan-content"];

export default function TrakteerDialog({
  open,
  onOpenChange,
  title,
  closeLabel = "Tutup",
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel?: string;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90svh] overflow-y-auto rounded-2xl text-brand-ink motion-reduce:animate-none sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <BrandCharacter character="gift" className="mx-auto w-24" />
        <DialogHeader className="sm:text-center">
          <DialogTitle className="font-recoleta-alt text-2xl leading-tight">{title}</DialogTitle>
          <DialogDescription className="leading-relaxed text-brand-muted">
            Kalau Kekawinan membantu persiapan kalian, yuk dukung kami lewat Trakteer agar kami bisa terus mengembangkan fitur undangan.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-center">
          <DialogClose className={cmsSecondaryButton}>{closeLabel}</DialogClose>
          <DialogClose asChild>
            <a href={TRAKTEER_URL} target="_blank" rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 ${cmsFocusRing}`}>
              Dukung kami di Trakteer <IconExternalLink size={17} aria-hidden="true" />
              <span className="sr-only">(buka di tab baru)</span>
            </a>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const MAX_PER_DAY = 3;
const TrakteerOpenContext = createContext(false);

/** True while the after-save dialog is open, so a page tour can wait for it */
export const useTrakteerOpen = () => useContext(TrakteerOpenContext);

/** Wraps the editor layout, so the dialog stays open when "Simpan & lanjut" changes the page */
export function TrakteerAfterSave({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const userId = useAuth().getUser()?.id;

  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (
          event.type === "updated" &&
          event.action.type === "success" &&
          event.mutation.options.mutationKey?.[0] === SAVE_CONTENT_KEY[0] &&
          withinDailyLimit(`kekawinan:trakteer:${userId}`, MAX_PER_DAY)
        ) {
          setOpen(true);
        }
      }),
    [queryClient, userId]
  );

  return (
    <TrakteerOpenContext value={open}>
      {children}
      <TrakteerDialog open={open} onOpenChange={setOpen} title="Perubahan tersimpan!" />
    </TrakteerOpenContext>
  );
}
