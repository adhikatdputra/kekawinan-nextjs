"use client";

import { useRef, useState } from "react";
import { IconArrowLeft, IconArrowRight, IconMapPin, IconRipple } from "@tabler/icons-react";
import { useReducedMotion } from "motion/react";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { LoveStory } from "@/frontend/interface/undangan";
import "swiper/css";

const arrow = "grid size-11 place-items-center rounded-full border border-current/40 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-30";

export default function LoveStoryPostcards({ loveStories, stamp, seal }: { loveStories: LoveStory[]; stamp: string; seal?: string }) {
  const swiper = useRef<SwiperInstance | null>(null);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  if (!loveStories.length) return null;

  return (
    <div className="text-adat-accent [overflow-wrap:anywhere]">
      {loveStories.length > 1 && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <button type="button" className={arrow} aria-label="Cerita sebelumnya" disabled={active === 0}
            onClick={() => swiper.current?.slidePrev()}>
            <IconArrowLeft size={20} aria-hidden="true" />
          </button>
          <p aria-live="polite" aria-atomic="true" className="text-xs font-semibold tracking-wider tabular-nums">
            {seal ? "Surat" : "Kartu pos"} {active + 1} dari {loveStories.length}
          </p>
          <button type="button" className={arrow} aria-label="Cerita berikutnya" disabled={active === loveStories.length - 1}
            onClick={() => swiper.current?.slideNext()}>
            <IconArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
      <Swiper modules={[A11y]} autoHeight spaceBetween={20} speed={reduced ? 0 : 450}
        onSwiper={instance => { swiper.current = instance; }}
        onSlideChange={instance => setActive(instance.activeIndex)}
        a11y={{ slideLabelMessage: "Cerita {{index}} dari {{slidesLength}}" }}>
        {loveStories.map((story, index) => (
          <SwiperSlide key={story.id} aria-hidden={active !== index}>
            <article className="border border-adat-line/60 bg-brand-cream p-2 text-left outline outline-offset-[-6px] outline-adat-line/30">
              {story.image && (
                <img src={story.image} alt={`Kenangan ${story.waktu || index + 1}`} width={640} height={480}
                  loading="lazy" className="aspect-[4/3] w-full object-cover" />
              )}
              <div className="px-3 py-5">
                <div className="flex items-center justify-between gap-3 border-b border-adat-line/40 pb-4">
                  <div>
                    <h3 className="font-recoleta-alt text-2xl leading-tight">{story.waktu || `Kenangan ${index + 1}`}</h3>
                    {story.lokasi && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs">
                        <IconMapPin size={14} className="shrink-0" aria-hidden="true" />{story.lokasi}
                      </p>
                    )}
                  </div>
                  <div aria-hidden="true" className="relative shrink-0 rotate-6 border-2 border-dotted border-adat-line p-1">
                    <img src={stamp} alt="" width={56} height={40} className={seal ? "h-16 object-cover object-bottom" : "bg-adat-accent p-1"} />
                    <IconRipple size={35} stroke={1} className="absolute -bottom-3 -left-4 -rotate-12 text-adat-line" />
                  </div>
                </div>
                <p className="mt-4 text-[15px] leading-7 whitespace-pre-line text-adat-ink">{story.story}</p>
              </div>
              {seal && (
                <div aria-hidden="true" className="relative mb-2 grid place-items-center">
                  <svg viewBox="0 0 300 52" preserveAspectRatio="none" className="absolute inset-0 size-full text-adat-line/60">
                    <path d="M0 1L150 34L300 1M0 52L105 24M300 52L195 24" fill="none" stroke="currentColor" />
                  </svg>
                  <img src={seal} alt="" width={52} height={52} className="relative drop-shadow-sm" />
                </div>
              )}
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
