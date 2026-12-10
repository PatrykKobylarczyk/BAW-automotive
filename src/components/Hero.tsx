"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { media } from "@/lib/content";
import { useIntroDone } from "@/lib/intro";
import { pageTitle, pageTop } from "@/lib/styles";
import { Eyebrow, MagneticButton, SplitText } from "./ui";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  // Gdy gra ekran startowy z logo, tekst Hero wchodzi dopiero, gdy ekran znika (a ten czeka na film).
  const ready = useIntroDone();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const videoY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const videoScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.25]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "60%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  return (
    <section ref={ref} className="grain relative flex min-h-svh items-start overflow-hidden">
      <motion.div style={{ y: videoY, scale: videoScale }} className="absolute inset-0">
        <video
          className="size-full object-cover"
          poster={media.heroFirstFrame}
          data-intro-wait
          preload="auto"
          autoPlay
          muted
          loop
          playsInline
        >
          {media.heroSources.map((s) => (
            <source key={s.src} {...s} />
          ))}
        </video>
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/10 to-ink" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />
      {/* Long eased fade into the page colour, solid well before the edge, so the video melts into the next section */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-[linear-gradient(to_bottom,rgb(10_11_14/0)_0%,rgb(10_11_14/.25)_25%,rgb(10_11_14/.6)_50%,rgb(10_11_14/.88)_72%,var(--color-ink)_90%)]" />

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className={`relative z-10 mx-auto w-full max-w-[1280px] px-5 pb-24 md:px-8 md:pb-32 ${pageTop}`}
      >
        <motion.div initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : undefined} transition={{ delay: 0.2, duration: 1 }}>
          <Eyebrow light>Oficjalny importer BAW w Polsce</Eyebrow>
        </motion.div>
        <SplitText
          as="h1"
          animateOnMount
          show={ready}
          delay={0.35}
          text="Moc w każdej klasie. Niezawodność w każdej trasie."
          className={`mt-5 mb-8 max-w-[17ch] ${pageTitle}`}
        />
        {/* Visible from the first paint (only slides in): this paragraph is the page's LCP element on phones, and
            text hidden with opacity 0 until JavaScript runs counted as painted only seconds later. */}
        <motion.p
          initial={{ y: 20 }}
          animate={ready ? { y: 0 } : undefined}
          transition={{ delay: 1.1, duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 max-w-[52ch] text-[clamp(16px,1.35vw,19px)] text-white/80"
        >
          Globalna marka obecna na ponad 60 rynkach — teraz także w Polsce. Od terenowego 212 po elektryczne Mini
          Trucki do miejskiej logistyki.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 1.3, duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap gap-4"
        >
          <MagneticButton href="/modele">Poznaj modele</MagneticButton>
          <MagneticButton href="/cennik" variant="ghost">
            Zobacz cennik
          </MagneticButton>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : undefined}
        transition={{ delay: 1.8 }}
        className="absolute right-8 bottom-10 z-10 hidden flex-col items-center gap-4 md:flex"
      >
        <span className="text-[11px] tracking-[0.3em] text-muted uppercase [writing-mode:vertical-rl]">Przewiń</span>
        <div className="relative h-16 w-px overflow-hidden bg-white/15">
          <motion.div
            className="absolute inset-x-0 top-0 h-1/2 bg-brand"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </motion.div>
    </section>
  );
}
