"use client";

import { useEffect, useState } from "react";
import {
  UndanganDetail,
  UndanganTamu,
  UndanganUcapan,
} from "@/frontend/interface/undangan";
import { Badge } from "../ui/badge";
import { Button, buttonVariants } from "../ui/button";
import {
  IconDeviceTvOld,
  IconBrandSnowflake,
  IconMapPin,
} from "@tabler/icons-react";

import DialogGift from "@/components/card/dialog-gift";
import Galeri from "@/components/card/galeri";
import LoveStoryTimeline from "@/components/card/love-story-timeline";
import { FloatingMusicGift } from "../card/floating-music-gift";
import { FloatingQrButton } from "@/components/card/floating-qr-button";

import CountdownTimer from "@/components/card/counting-down";
import UcapanConfirm from "@/components/card/ucapan-confirm";
import { motion } from "motion/react";
import InvitationQuote from "@/components/card/invitation-quote";
import { showEvent } from "@/lib/invitation-text";
import SaveToCalendar from "@/components/card/save-to-calendar";
import { cn } from "@/lib/utils";
import { formatDateId } from "@/helper/date";
import { nl2br } from "@/helper/text";
import Link from "next/link";

export default function Theme8({
  onPlayMusic,
  onSubmitUcapan,
  isPlayMusic,
  isSubmitting,
  undanganData,
  tamuData,
  ucapan,
  giftLength,
  slug,
}: {
  onPlayMusic: () => void;
  isPlayMusic: boolean;
  undanganData: UndanganDetail;
  tamuData: UndanganTamu;
  isSubmitting: boolean;
  onSubmitUcapan: (data: {
    name: string;
    attend: string;
    attendTotal: string;
    message: string;
  }) => void;
  ucapan: UndanganUcapan[];
  giftLength: number;
  slug: string;
}) {
  const text = undanganData?.content?.customText;
  const [undangan, setUndangan] = useState<UndanganDetail | null>(null);
  const [tamu, setTamu] = useState<UndanganTamu | null>(null);
  const [isCoverUndangan, setIsCoverUndangan] = useState(true);
  const [isOpenGift, setIsOpenGift] = useState(false);

  useEffect(() => {
    setUndangan(undanganData);
  }, [undanganData]);

  useEffect(() => {
    setTamu(tamuData);
  }, [tamuData]);

  if (isCoverUndangan) {
    return (
      <div
        className="relative h-screen p-6 py-8 flex flex-col justify-between items-center bg-cover bg-center"
        style={{
          backgroundImage: `url(${undanganData?.content?.imgBg})`,
        }}
      >
        {Array(10)
          .fill(null)
          .map((_, i) => (
            <div className="snowflake z-9" key={i}>
              <IconBrandSnowflake size={20} className="text-green-soft-kwn" />
            </div>
          ))}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-black to-theme8-primary opacity-80"></div>
        <div className="relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.2,
            }}
            viewport={{ once: false }}
          >
            <Badge className="text-xs rounded-full bg-white text-black px-4">
              Undangan Pernikahan
            </Badge>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.4,
            }}
            viewport={{ once: false }}
          >
            <h1 className="text-center text-4xl font-glitten text-white mt-4">
              {undanganData?.content?.title}
            </h1>
          </motion.div>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{
            duration: 1,
            ease: "easeInOut",
            delay: 0.6,
          }}
          viewport={{ once: false }}
          className="flex flex-col gap-6 relative z-10 w-full mb-12"
        >
          <div className="bg-white p-4 rounded-2xl text-center w-[80%] mx-auto border border-dashed border-theme8-primary">
            <p>Kepada Yth.</p>
            <p className="text-xs">Bapak/Ibu/Saudara/i</p>
            <p className="font-semibold text-lg mt-2">
              {tamuData?.name || "Tamu Spesial"}
            </p>
          </div>
          <div className="text-center">
            <Button
              className="bg-white text-black hover:bg-white hover:text-black animate-bounce"
              onClick={() => {
                setIsCoverUndangan(false);
                onPlayMusic();
              }}
            >
              Lihat Undangan
            </Button>
          </div>
        </motion.div>
        <FloatingQrButton
          tamu={tamu}
          tamuId={tamu?.id ?? ""}
          slug={slug}
          content={undangan?.content ?? null}
          bgColor="bg-theme8-primary"
          iconColor="text-white"
        />
      </div>
    );
  }

  return (
    <div className="relative bg-black">
      {/* Cover Undangan */}
      <div className="relative h-screen flex flex-col items-center justify-between text-white">
        <div className="flex flex-col gap-3 items-center mt-6 relative p-6 py-8">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.2,
            }}
            viewport={{ once: false }}
          >
            <Badge className="text-xs rounded-full bg-white text-black px-4">
              Undangan Pernikahan
            </Badge>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.4,
            }}
            viewport={{ once: false }}
          >
            <h2 className="text-center text-4xl  font-recoleta-alt font-bold">
              {undangan?.content?.title}
            </h2>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.7,
            }}
            viewport={{ once: false }}
          >
            <p className="text-center">
              {formatDateId(undangan?.content?.dateWedding ?? "")}
            </p>
          </motion.div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{
            duration: 1,
            ease: "easeInOut",
            delay: 0.2,
          }}
          viewport={{ once: false }}
          className="relative w-full rounded-t-full overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-black to-transparent opacity-50"></div>
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.4,
            }}
            viewport={{ once: false }}
            className="absolute -bottom-3 -right-4 w-[200px]"
          >
            <img
              src="/images/theme5/flower2.png"
              alt=""
              className="w-[200px]"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.4,
            }}
            viewport={{ once: false }}
            className="absolute -bottom-3 -left-4 w-[200px]"
          >
            <img
              src="/images/theme5/flower1.png"
              alt=""
              className="w-[200px]"
            />
          </motion.div>
          <div className="absolute top-8 left-0 w-full p-6 py-6">
            <p className="text-white text-center text-xs mt-8">
              {text ? (
                <InvitationQuote text={text} />
              ) : (
                <>
                  “Maha Suci Allah SWT yang telah menciptakan <br />
                  makhluk-Nya berpasang-pasangan“
                  <br />– Q.S. Yasin:36
                </>
              )}
            </p>
          </div>
          <div className="w-full">
            <img
              src={undangan?.content?.imgBg}
              alt=""
              className="w-full h-[600px] object-cover rounded-t-full"
            />
          </div>
        </motion.div>
      </div>
      {/* Informasi Mempelai */}
      <div className="py-16 px-6 text-white relative z-10">
        <div className="flex flex-col gap-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.2,
            }}
            viewport={{ once: false }}
          >
            <Badge className="text-xs rounded-full bg-theme8-primary text-white px-4">
              Undangan Pernikahan
            </Badge>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.4,
            }}
            viewport={{ once: false }}
          >
            {(!text || text.style === "ISLAM") && (
              <img
                src="/images/theme1/bismillah.png"
                alt=""
                className="h-12 mx-auto contrast-0"
              />
            )}
            <p className="font-semibold mt-4 text-sm">
              {text?.greeting ?? "Assalamu'alaikum Warahmatullahi Wabarakatuh"}
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.6,
            }}
            viewport={{ once: false }}
          >
            <p className="text-sm">
              {text?.opening ?? "Dengan rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu dan teman-teman untuk menghadiri pernikahan kami,"}
            </p>
          </motion.div>
          <div className="px-4">
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: 1,
                ease: "easeInOut",
                delay: 0.7,
              }}
              className="flex flex-col gap-6 w-full text-center py-12 px-6 mt-8 bg-gradient-to-b from-theme8-primary to-theme8-secondary text-white rounded-4xl"
            >
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                  delay: 0.8,
                }}
                viewport={{ once: false }}
              >
                <img
                  src={undangan?.content?.imgFemale}
                  alt=""
                  className="w-[150px] h-[150px] object-cover rounded-full mx-auto"
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 100 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                  delay: 0.8,
                }}
                viewport={{ once: false }}
              >
                <h6 className="font-recoleta-alt text-xl font-bold">
                  {undangan?.content?.nameFemale}
                </h6>
                <p className="text-sm pt-1">
                  Putri {undangan?.content?.femaleNo} dari pasangan
                  <br />
                  Bpk. {undangan?.content?.fatherFemale} dan Ibu{" "}
                  {undangan?.content?.motherFemale}
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{
                  duration: 2,
                  ease: "easeInOut",
                  delay: 0.9,
                }}
                viewport={{ once: false }}
              >
                <p className="font-black text-4xl">&</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                  delay: 0.8,
                }}
                viewport={{ once: false }}
              >
                <img
                  src={undangan?.content?.imgMale}
                  alt=""
                  className="w-[150px] h-[150px] object-cover rounded-full mx-auto"
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 100 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                  delay: 0.8,
                }}
                viewport={{ once: false }}
              >
                <h6 className="font-recoleta-alt text-xl font-bold">
                  {undangan?.content?.nameMale}
                </h6>
                <p className="text-sm pt-1">
                  Putra {undangan?.content?.maleNo} dari pasangan
                  <br />
                  Bpk. {undangan?.content?.fatherMale} dan Ibu{" "}
                  {undangan?.content?.motherMale}
                </p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Informasi Resepsi */}
      <div className="relative bg-gradient-to-b from-theme8-primary to-theme8-secondary pb-12">
        <div className="py-[380px] -mt-[400px] px-6 bg-[url('/images/theme5/bg-1.png')] bg-cover bg-center">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{
              duration: 1,
              ease: "easeInOut",
              delay: 0.2,
            }}
            viewport={{ once: false }}
          >
            <CountdownTimer
              targetDate={undangan?.content?.dateWedding ?? ""}
              textHeadingColor="text-white"
              bgColor="bg-theme8-primary"
            />
          </motion.div>
        </div>
        <div className="relative z-10 -mt-[380px] px-6">
          <div className="py-10 flex flex-col gap-6">
            <div className="py-6">
              <div className="bg-[#EEEEEE] px-4 py-8 rounded-bl-[70px] rounded-tr-[70px]">
                <motion.div
                  initial={{ opacity: 0, y: 100 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 1,
                    ease: "easeInOut",
                    delay: 0.4,
                  }}
                  viewport={{ once: false }}
                >
                  <img
                    src="/images/theme2/hand.svg"
                    alt=""
                    className="w-[140px] mx-auto"
                  />
                </motion.div>
                {showEvent(text, undangan?.content?.akadTime, undangan?.content?.akadPlace) && (
                  <motion.div
                    initial={{ opacity: 0, y: 100 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 1,
                      ease: "easeInOut",
                      delay: 0.6,
                    }}
                    viewport={{ once: false }}
                    className="py-6"
                  >
                    <p className="text-center text-xl font-recoleta-alt uppercase font-semibold mb-1">
                      {text?.ceremony ?? "Akad Nikah"}
                    </p>
                    <p className="text-center text-sm font-medium font-recoleta text-theme8-secondary">
                      {undangan?.content?.akadTime}
                    </p>
                    <div
                      className="text-center text-sm mt-2"
                      dangerouslySetInnerHTML={{
                        __html: nl2br(undangan?.content?.akadPlace),
                      }}
                    />
                  </motion.div>
                )}
                <motion.div
                  initial={{ opacity: 0, y: 100 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 1,
                    ease: "easeInOut",
                    delay: 0.6,
                  }}
                  viewport={{ once: false }}
                >
                  <img
                    src="/images/theme2/line.svg"
                    alt=""
                    className="w-[200px] mx-auto"
                  />
                </motion.div>
                {showEvent(text, undangan?.content?.resepsiTime, undangan?.content?.resepsiPlace) && (
                  <motion.div
                    initial={{ opacity: 0, y: 100 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 1,
                      ease: "easeInOut",
                      delay: 0.7,
                    }}
                    viewport={{ once: false }}
                    className="py-6"
                  >
                    <p className="text-center text-xl font-recoleta-alt uppercase font-semibold mb-1">
                      Resepsi Nikah
                    </p>
                    <p className="text-center text-sm font-medium font-recoleta-alt text-theme8-secondary">
                      {undangan?.content?.resepsiTime}
                    </p>
                    <div
                      className="text-center text-sm mt-2"
                      dangerouslySetInnerHTML={{
                        __html: nl2br(undangan?.content?.resepsiPlace),
                      }}
                    />
                  </motion.div>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-6 items-center">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{
                duration: 1,
                ease: "easeInOut",
                delay: 0.9,
              }}
              viewport={{ once: false }}
              className="flex flex-col gap-6 items-center"
            >
              <Link
                href={undangan?.content?.gmaps ?? ""}
                target="_blank"
              >
                <Button className="bg-theme8-primary hover:bg-theme8-primary text-white hover:text-white font-semibold">
                  <IconMapPin size={16} />
                  <span>Lihat di Google Maps</span>
                </Button>
              </Link>
              <SaveToCalendar content={undanganData?.content} slug={slug} tamuId={tamuData?.id}
                className={cn(buttonVariants(), "bg-theme8-primary hover:bg-theme8-primary text-white hover:text-white font-semibold")} />
            </motion.div>
            {undangan?.content?.streamLink && (
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                  delay: 1.2,
                }}
                viewport={{ once: false }}
              >
                <p className="text-sm text-white font-semibold text-center pb-3">
                  {text ? "Siaran langsung acara:" : "Virtual Akad session:"}
                </p>
                <Link
                  href={undangan?.content?.streamLink ?? ""}
                  target="_blank"
                >
                  <Button className="bg-theme8-primary hover:bg-theme8-primary text-white hover:text-white font-semibold">
                    <IconDeviceTvOld size={16} />
                    <span>Live Streaming</span>
                  </Button>
                </Link>
              </motion.div>
            )}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{
                duration: 1,
                ease: "easeInOut",
                delay: 1.3,
              }}
              viewport={{ once: false }}
            >
              <p className="text-sm text-white text-center pb-3">
                Sebuah kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu
                dan teman-teman berkenan hadir dan memberikan doa restu.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Love Story */}
      <LoveStoryTimeline
        loveStories={undanganData.loveStories ?? []}
        bgImage={undangan?.content?.imgBg}
        accentColor="bg-theme8-primary"
        headingColor="text-white"
        textColor="text-white"
      />
      {/* Galeri */}
      <div className="py-16 bg-gray-900">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{
            duration: 1,
            ease: "easeInOut",
            delay: 0.2,
          }}
          viewport={{ once: false }}
          className="pb-8"
        >
          <h2 className="text-3xl font-medium text-center font-glitten text-white">
            Galeri Kami
          </h2>
        </motion.div>
        <Galeri
          galeri={undanganData.gallery}
          view={2}
          color="#FFFFFF"
        />
      </div>
      {/* Reservasi Ucapan Doa */}
      <UcapanConfirm
        tamu={tamu ?? tamuData}
        isLoading={isSubmitting}
        onSubmit={({ data }) => {
          onSubmitUcapan(data);
        }}
        bgColor="bg-black"
        fontHeading="font-glitten"
        bgButton="bg-theme8-primary"
        colorButton="text-white"
        colorHeading="text-white"
        labelColor="text-white"
      />
      {/* Ucapan Doa List */}
      <div className="py-16 px-6 bg-gradient-to-b from-black to-theme8-primary border-t border-white/20">
        <div className="flex flex-col mb-8 items-center justify-center text-white">
          <h3 className="font-glitten text-3xl">Doa Terbaik</h3>
          <p className="text-sm">untuk {undangan?.content?.title}</p>
        </div>
        <div className="flex flex-col gap-6">
          {ucapan?.length === 0 && (
            <div className="text-center text-sm text-white">
              Jadilah yang pertama untuk mengirimkan
              <br />
              doa ke calon pengantin
            </div>
          )}
          {ucapan?.map((item, index) => (
            <div
              className="bg-white border-l-3 border-theme8-primary rounded-br-4xl p-4 flex flex-col gap-3 bg-gradient-to-br from-white to-theme8-primary/15"
              key={index}
            >
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-theme8-primary rounded-full flex items-center justify-center font-semibold text-white">
                  {item.name.charAt(0)}
                </div>
                <div className="flex-wrap">
                  <h6 className="font-semibold font-recoleta-alt mb-2 mt-1">
                    {item.name}
                  </h6>
                </div>
              </div>
              <div>
                <div
                  className="text-sm"
                  dangerouslySetInnerHTML={{
                    __html: nl2br(item.message),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center justify-center mt-8 gap-1 bg-white py-2 rounded-2xl">
          <img
            src="/images/kekawinan-logo.png"
            alt=""
            className="w-[40%] mx-auto"
          />
          <p className="text-xs text-center text-green-kwn">
            Part of CTRL Spark
          </p>
        </div>
      </div>

      {/* Floating Music Gift */}
      <FloatingMusicGift
        onPlayMusic={onPlayMusic}
        isPlayMusic={isPlayMusic}
        onOpenGift={() => setIsOpenGift(true)}
        bgColor="bg-theme8-primary"
        darkMode={true}
        giftLength={giftLength}
        slug={slug}
        tamuId={tamu?.id}
      />

      {/* Open Dialog Gift */}
      <DialogGift
        gifts={undanganData.gifts}
        isOpen={isOpenGift}
        setIsOpen={setIsOpenGift}
        giftLength={giftLength}
        slug={slug}
            buttonBg="bg-theme8-primary"
      />
    </div>
  );
}
