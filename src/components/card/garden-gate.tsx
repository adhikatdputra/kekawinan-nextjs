"use client";

import { useRef } from "react";
import { IconChevronDown, IconMailOpened } from "@tabler/icons-react";
import { useReducedMotion } from "motion/react";

const butterflies = [
  {
    color: "#ed8b42", perch: "translate(55 516) rotate(28)", duration: "12s",
    path: "M55 516 C94 451 33 472 34 382 S22 264 49 193 S175 180 151 113 S43 66 36 151 S49 278 31 347 S92 453 136 511 S146 639 78 624 S28 561 55 516",
  },
  {
    color: "var(--butterfly-second, #6cacdf)", perch: "translate(346 572) rotate(-42)", duration: "14s",
    path: "M346 572 C304 526 365 496 366 412 S378 279 352 203 S226 171 252 104 S368 67 370 150 S348 283 367 356 S330 445 278 500 S221 620 272 650 S391 621 346 572",
  },
];

function Butterflies({ flying }: { flying: boolean }) {
  return (
    <svg key={flying ? "flight" : "perch"} aria-hidden="true" viewBox="0 0 400 800" preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full drop-shadow-sm">
      {butterflies.map(({ color, perch, path, duration }) => (
        <g key={color} transform={flying ? undefined : perch}>
          {flying && <animateMotion path={path} rotate="auto" dur={duration} repeatCount="indefinite" />}
          <g transform={flying ? "rotate(90)" : undefined} stroke="#37212a" strokeLinejoin="round">
            {[-1, 1].map(side => (
              <g key={side} transform={`scale(${side} 1)`}>
                <g className={flying ? "origin-top-left motion-safe:animate-[garden-wing_110ms_ease-in-out_infinite_alternate]" : undefined}>
                  <path d="M1 1Q16-8 18 5C17 13 12 10 11 16Q3 18 1 5Z" fill={color} strokeWidth="2.5" />
                  <path d="M1 2Q6-14 23-18C28-8 22 3 17 4L1 5Z" fill={color} strokeWidth="3" />
                  <path d="M1 2Q12-3 21-14M2 3L23-5M2 4L18 2M2 5L14 10M2 6L9 15" fill="none" strokeWidth=".8" />
                  <path d="M21-17L24-11L23-4L19 2M16 7L11 14" fill="none" stroke="ivory" strokeWidth="1.6" strokeDasharray="1.6 3" />
                </g>
                <path d="M0-5Q2-14 6-13" fill="none" />
              </g>
            ))}
            <ellipse cy="2" rx="1.6" ry="10" fill="#37212a" />
          </g>
        </g>
      ))}
    </svg>
  );
}

function AmoraGate({ opened }: { opened: boolean }) {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[3%] top-0 bottom-[10%] flex perspective-[850px]">
        {["origin-left", "origin-right"].map((hinge, i) => (
          <div key={hinge} className={`relative h-full w-1/2 motion-safe:transition-transform motion-safe:duration-[2600ms] motion-safe:ease-in-out ${hinge}
            ${opened ? (i ? "rotate-y-[105deg]" : "-rotate-y-[105deg]") : ""}`}>
            <img src="/images/theme25/gerbang.svg" alt="" className={`size-full ${i ? "-scale-x-100" : ""}`} />
            <img src="/images/theme25/sulur.webp" alt="" className={`absolute top-[11%] w-[62%] ${i ? "-right-[27%] -scale-x-100" : "-left-[27%]"}`} />
          </div>
        ))}
      </div>
      <img src="/images/theme25/peoni.webp" alt="" className="pointer-events-none absolute -bottom-4 -left-[6%] w-[52%]" />
      <img src="/images/theme25/hortensia.webp" alt="" className="pointer-events-none absolute -right-[5%] -bottom-4 w-[53%]" />
    </>
  );
}

function TuscanGate({ opened }: { opened: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className={`absolute inset-0 motion-safe:transition-transform motion-safe:delay-700 motion-safe:duration-[2400ms] motion-safe:ease-in-out ${opened ? "scale-[1.65]" : ""}`}>
        {["-left-[27%]", "-right-[27%] -scale-x-100"].map(side => (
          <img key={side} src="/images/theme26/pilastro.webp" alt="" className={`absolute top-[1%] h-[90%] w-[64%] ${side}`} />
        ))}
        {/* Each hinge clips half of the same transparent gate, excluding the outer margins. */}
        <div className={`absolute inset-x-[10%] top-0 bottom-[9%] flex perspective-[850px]
          motion-safe:transition-opacity motion-safe:delay-[1400ms] motion-safe:duration-[850ms] ${opened ? "opacity-0" : ""}`}>
          {["origin-left", "origin-right"].map((hinge, i) => (
            <div key={hinge} className={`relative h-full w-1/2 overflow-hidden motion-safe:transition-transform motion-safe:duration-[2600ms] motion-safe:ease-in-out ${hinge}
              ${opened ? (i ? "-rotate-y-[102deg]" : "rotate-y-[102deg]") : ""}`}>
              <img src="/images/theme26/gerbang.webp" alt="" className={`absolute h-full w-[232%] max-w-none ${i ? "-right-[16%]" : "-left-[16%]"}`} />
            </div>
          ))}
        </div>
      </div>
      <img src="/images/theme26/vasi.webp" alt="" className={`absolute bottom-0 left-1/2 w-[112%] max-w-none origin-bottom -translate-x-1/2
        ${opened ? "motion-safe:animate-[tuscan-bloom_3.6s_ease-in-out_both]" : ""}`} />
    </div>
  );
}

function FallingPetals() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {[8, 76, 24, 91, 13, 65, 36, 81].map((left, i) => (
        <span key={left} className={`absolute top-0 h-3 w-2 rounded-[80%_10%_70%_40%] motion-safe:animate-[tuscan-petal_8s_linear_infinite_both] ${i % 3 ? "bg-tuscan-pink" : "bg-tuscan-orange"}`}
          style={{ left: `${left}%`, animationDelay: `${i * 1.1}s`, animationDuration: `${7 + i % 4}s` }} />
      ))}
    </div>
  );
}

interface GardenGateProps {
  tuscan?: boolean;
  couple: string;
  date: string;
  guest: string;
  opened: boolean;
  onOpen: () => void;
}

export default function GardenGate({ couple, date, guest, opened, onOpen, tuscan = false }: GardenGateProps) {
  const scene = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const titleOffset = tuscan ? "translate-y-[clamp(0px,30svh_-_50%,14svh)]" : "translate-y-[clamp(0px,34svh_-_50%,16svh)]";
  return (
    <section ref={scene} tabIndex={-1} aria-label="Gerbang taman" className="relative isolate flex min-h-svh flex-col overflow-hidden text-center outline-none">
      <img src={tuscan ? "/images/theme26/villa.webp" : "/images/theme25/taman.webp"} alt="" fetchPriority="high"
        className={`absolute inset-x-0 bottom-0 -z-20 w-full object-cover motion-safe:transition-transform motion-safe:duration-[3600ms] ${opened ? "scale-110" : ""} ${tuscan ? "h-[90%] origin-bottom" : "h-full"}`} />
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-garden-paper via-garden-paper/90 via-30% to-transparent to-55%" />
      <img src={tuscan ? "/images/theme26/kanopi.webp" : "/images/theme25/kanopi.webp"} alt=""
        className={`pointer-events-none absolute inset-x-0 top-0 w-full origin-top ${tuscan && opened ? "motion-safe:animate-[tuscan-canopy_3.6s_ease-in-out_both]" : ""}`} />
      <header className={`relative flex flex-col items-center justify-center ${tuscan ? "min-h-[32svh] px-[18%] pt-[22%] pb-2" : "min-h-[39svh] px-[12%] pt-[29%] pb-4"}
        motion-safe:transition-transform motion-safe:delay-1000 motion-safe:duration-[1600ms] motion-safe:ease-in-out
        ${opened ? titleOffset : ""}`}>
        {tuscan && (
          <img src="/images/theme26/ranting.webp" alt="" width={720} height={480}
            className={`pointer-events-none absolute top-0 left-1/2 w-[84%] -translate-x-1/2 motion-safe:transition-transform motion-safe:delay-1000 motion-safe:duration-[1600ms] motion-safe:ease-in-out ${opened ? "-translate-y-[64%]" : "-translate-y-full"}`} />
        )}
        <p className="text-[10px] font-semibold uppercase tracking-[.27em] text-garden-ivy">Undangan Pernikahan</p>
        <h1 className={`my-3 font-recoleta-alt leading-[1.08] text-balance text-garden-rose ${couple.length > 18 ? "text-4xl" : "text-[clamp(2.2rem,11vw,3.2rem)]"}`}>{couple}</h1>
        {date && <p className="text-sm tracking-wide">{date}</p>}
      </header>
      <div className="relative flex flex-1 items-center justify-center pt-[12svh] pb-[17svh]">
        {tuscan ? <TuscanGate opened={opened} /> : <AmoraGate opened={opened} />}
        <div inert={opened} className={`relative isolate motion-safe:transition-opacity motion-safe:duration-500 ${opened ? "opacity-0" : ""}
          ${tuscan ? "w-[62%] max-w-64 px-6 py-10 drop-shadow-md" : "w-[70%] max-w-72 rounded-[45%_45%_1rem_1rem/2rem_2rem_1rem_1rem] border border-garden-gold bg-brand-cream px-4 pt-7 pb-5 outline outline-offset-[-6px] outline-garden-gold/40"}`}>
          {tuscan && <img src="/images/theme26/plakat.svg" alt="" className="absolute inset-0 -z-10 size-full" />}
          <p className="text-xs">{tuscan ? "Kepada Yth." : "Kepada Yth. Bapak/Ibu/Saudara/i"}</p>
          <p className="mt-2 mb-4 font-recoleta-alt text-2xl leading-tight text-garden-rose">{guest}</p>
          <button type="button" disabled={opened} onClick={() => {
            scene.current?.focus({ preventScroll: true });
            scene.current?.scrollIntoView({ behavior: "instant" });
            onOpen();
          }} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-garden-ivy px-5 text-sm font-semibold text-garden-paper ${tuscan ? "hover:bg-tuscan-espresso" : "hover:bg-brand-ink"}`}>
            {!tuscan && <IconMailOpened size={18} aria-hidden="true" />} Buka Undangan
          </button>
        </div>
      </div>
      {tuscan && opened && !reduced && <FallingPetals />}
      <Butterflies flying={opened && !reduced} />
      {opened && (
        <a href="#garden-mempelai" aria-label="Lihat mempelai" className="absolute bottom-8 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full border border-garden-gold bg-garden-ivy text-brand-cream motion-safe:animate-[adat-rise_.6s_ease-out_1.8s_both]"
          onClick={event => {
            const target = document.getElementById("garden-mempelai");
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
            target.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
          }}>
          <IconChevronDown aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
