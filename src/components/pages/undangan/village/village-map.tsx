"use client";

import { useEffect, useRef, useState } from "react";
import { IconArrowUp, IconChevronUp, IconHeartFilled } from "@tabler/icons-react";
import { board, camera, couple, desk, keys, mailbox, move, nearest, start, type Direction, type Place } from "./world";

const pad = [
  ["up", "Atas", "col-start-2", ""],
  ["left", "Kiri", "row-start-2", "-rotate-90"],
  ["right", "Kanan", "row-start-2 col-start-3", "rotate-90"],
  ["down", "Bawah", "row-start-3 col-start-2", "rotate-180"],
] as const;

export const characters = {
  pria: "bg-[url('/images/theme27/tamu.webp')]",
  wanita: "bg-[url('/images/theme27/putri.webp')]",
};

export type Character = keyof typeof characters;

function Animals() {
  return <>
    {[
      [487, 559, 63, 0, 9], [575, 603, 49, 0, 7], [393, 350, 103, 100, 16],
      [470, 922, 59, 50, 10], [990, 926, 66, 50, 13],
    ].map(([x, y, size, row, duration], i) => (
      <div key={x} className="absolute motion-safe:animate-[village-roam_linear_infinite]"
        style={{ left: x, top: y, animationDuration: `${duration}s`, animationDelay: `-${duration * (i % 2 ? .65 : .15)}s` }}>
        <div className="bg-[url('/images/theme27/satwa.webp')] bg-size-[300%_300%] drop-shadow-sm motion-safe:animate-[village-feed_1.8s_steps(1)_infinite]"
          style={{ width: size, height: size, backgroundPositionY: `${row}%`, animationDelay: `-${i * .73}s` }} />
      </div>
    ))}
  </>;
}

export default function VillageMap({ character, destinations, visited, paused, onVisit }: {
  character: Character;
  destinations: Place[];
  visited: Place["id"][];
  paused: boolean;
  onVisit: (spot: Place) => void;
}) {
  const view = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 390, height: 844 });
  const [position, setPosition] = useState(start);
  const [facing, setFacing] = useState<Direction>("down");
  const [stride, setStride] = useState(0);
  const action = useRef<HTMLButtonElement>(null);
  const control = useRef<(direction?: Direction) => void>(() => {});

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(view.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;
    let frame = 0;
    let active: Direction | undefined;
    let previous = 0;
    let rest: ReturnType<typeof setTimeout>;
    let distanceWalked = 0;
    const step = (now: number) => {
      if (!active) return;
      const distance = Math.max(0, Math.min(50, now - previous)) * .275;
      const direction = active;
      setPosition(p => move(p, direction, distance));
      distanceWalked += distance;
      setStride([1, 0, 2, 0][Math.floor(distanceWalked / 26) % 4]);
      previous = now;
      frame = requestAnimationFrame(step);
    };
    const steer = (direction?: Direction) => {
      if (direction === active) return;
      cancelAnimationFrame(frame);
      active = direction;
      clearTimeout(rest);
      if (direction) {
        setFacing(direction);
        distanceWalked = 0;
        setStride(1);
        setPosition(p => move(p, direction, 12));
        previous = performance.now();
        frame = requestAnimationFrame(step);
      } else rest = setTimeout(() => setStride(0), 90);
    };
    control.current = steer;
    const stop = () => steer();
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const direction = keys.get(e.key.toLowerCase());
      if (direction) {
        e.preventDefault();
        if (!e.repeat) steer(direction);
      } else if (!e.repeat && (e.key.toLowerCase() === "e" || (e.key === "Enter" && e.target === document.body))) {
        action.current?.click();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (keys.get(e.key.toLowerCase()) === active) stop();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", stop);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      setStride(0);
      control.current = () => {};
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", stop);
    };
  }, [paused]);

  const { x, y, zoom } = camera(position, size.width, size.height);
  const closest = nearest(position, destinations);
  const nearby = Math.hypot(closest.x - position.x, closest.y - position.y) <= 130;
  const waving = nearby && closest.id === "mempelai";
  const behindMail = Math.abs(position.x - mailbox.x) < 61 && position.y < mailbox.y + 80;
  const next = destinations.filter(spot => !visited.includes(spot.id));
  const target = next.length ? nearest(position, next) : closest;
  const angle = Math.atan2(target.x - position.x, position.y - target.y);
  const row = facing === "down" ? 0 : facing === "up" ? 100 : 50;

  return (
    <div ref={view} className="absolute inset-0 overflow-hidden select-none" aria-label="Desa pernikahan">
      <div aria-hidden="true" className="pointer-events-none absolute h-[1024px] w-[1536px] origin-top-left bg-[url('/images/theme27/desa.webp')] bg-cover"
        style={{ transform: `translate3d(${x}px,${y}px,0) scale(${zoom})` }}>
        <Animals />
        <div className="absolute -translate-x-1/2 -translate-y-full" style={{ left: couple.x, top: couple.y }}>
          <div className="absolute inset-x-6 bottom-0 h-4 rounded-[50%] bg-village-wood/35 blur-[3px]" />
          <img src={waving ? "/images/theme27/dadah.webp" : "/images/theme27/manten.webp"} alt=""
            className={`size-[142px] drop-shadow-md ${waving ? "motion-safe:animate-[village-wave_.48s_steps(1)_infinite]" : ""}`} />
          {waving && <img src="/images/theme27/sapa.webp" alt=""
            className="absolute inset-0 size-full opacity-0 drop-shadow-md motion-safe:animate-[village-wave_.48s_steps(1)_-.24s_infinite]" />}
        </div>
        <div className="absolute -translate-x-1/2 -translate-y-full" style={{ left: board.x, top: board.y }}>
          <div className="absolute inset-x-5 bottom-0 h-4 rounded-[50%] bg-village-wood/35 blur-[3px]" />
          <img src="/images/theme27/papan.webp" alt="" className="size-[142px] drop-shadow-md" />
        </div>
        <div className={`absolute -translate-x-1/2 -translate-y-full ${behindMail ? "opacity-40" : ""}`} style={{ left: mailbox.x, top: mailbox.y }}>
          <div className="absolute inset-x-7 bottom-0 h-3 rounded-[50%] bg-village-wood/35 blur-[3px]" />
          <img src="/images/theme27/surat.webp" alt="" className="size-[104px] drop-shadow-md" />
        </div>
        <div className="absolute -translate-x-1/2 -translate-y-full" style={{ left: desk.x, top: desk.y }}>
          <div className="absolute inset-x-3 bottom-0 h-5 rounded-[50%] bg-village-wood/35 blur-[3px]" />
          <img src="/images/theme27/among.webp" alt="" className="size-[148px] drop-shadow-md" />
        </div>
        {destinations.map(spot => (
          <div key={spot.id} className={`absolute flex -translate-x-1/2 flex-col items-center ${spot.id === "undangan" && behindMail ? "opacity-40" : ""}`} style={{ left: spot.sign[0], top: spot.sign[1] }}>
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-village-wood bg-village-paper px-4 py-2 text-lg font-bold whitespace-nowrap text-village-wood shadow-md">
              {visited.includes(spot.id) && <IconHeartFilled size={19} className="text-rose-600" />}{spot.label}
            </div>
            <span className="size-0 border-x-8 border-t-10 border-x-transparent border-t-village-wood" />
          </div>
        ))}
        <div className="absolute" style={{ transform: `translate3d(${position.x}px,${position.y}px,0)` }}>
          <div className="absolute -top-2 -left-6 h-4 w-12 rounded-[50%] bg-village-wood/30 blur-[2px]" />
          <div className={`absolute -top-[107px] -left-14 size-28 bg-size-[300%_300%] drop-shadow-md ${characters[character]} ${facing === "left" ? "-scale-x-100" : ""} ${stride ? "motion-safe:-translate-y-1" : ""}`}
            style={{ backgroundPosition: `${stride * 50}% ${row}%` }} />
        </div>
      </div>
      <div className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-3 grid touch-none grid-cols-[repeat(3,46px)] grid-rows-[repeat(3,46px)] rounded-full bg-village-wood/30 sm:left-6">
        {pad.map(([direction, label, cell, rotation]) => (
          <button key={direction} aria-label={label} className={`${cell} grid place-items-center rounded-2xl border-2 border-village-wood bg-village-paper text-village-wood shadow-[0_3px_0_var(--color-village-wood)] active:translate-y-1 active:bg-brand-yellow active:shadow-none`}
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId);
              control.current(direction);
            }}
            onLostPointerCapture={() => control.current()}
            onContextMenu={e => e.preventDefault()}
            onClick={e => {
              if (!e.detail) {
                setFacing(direction);
                setPosition(p => move(p, direction, 32));
              }
            }}>
            <IconChevronUp className={rotation} stroke={3} />
          </button>
        ))}
      </div>
      <div className="absolute right-3 bottom-[max(2.25rem,env(safe-area-inset-bottom))] flex max-w-[46%] flex-col items-end gap-2 sm:right-6" aria-live="polite">
        {(!nearby || (next.length > 0 && visited.includes(closest.id))) && (
          <div className="flex items-center gap-2 rounded-2xl border-2 border-village-wood bg-village-paper px-3 py-2 text-sm font-bold text-village-wood shadow-md">
            <IconArrowUp aria-hidden className="shrink-0" style={{ transform: `rotate(${angle}rad)` }} />
            <div><p className="text-xs font-medium">Dekati</p>{target.label}</div>
          </div>
        )}
        {nearby && (
          <button ref={action} className="village-action flex-col gap-0" onClick={() => onVisit(closest)}>
            <span className="text-xs font-bold">Buka<span className="hidden sm:inline"> (E)</span></span>
            {closest.label}
          </button>
        )}
      </div>
    </div>
  );
}
