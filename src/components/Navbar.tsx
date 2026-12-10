"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { ArrowUpRight, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { company, modelHref, models, nav } from "@/lib/content";
import { BawLogo } from "./BawLogo";

export function Logo() {
  return (
    <Link href="/" aria-label="BAW Automotive Polska — strona główna" className="flex items-center">
      <BawLogo className="h-5 w-auto text-brand" />
      <span className="ml-5 text-[10px] font-medium tracking-[0.32em] text-muted">AUTOMOTIVE POLSKA</span>
    </Link>
  );
}

/** Links to another site (the 212 brand site) open in a new tab */
const externalProps = (n: { href: string; external?: boolean }) =>
  n.external ? { target: "_blank", rel: "noopener" } : {};

export default function Navbar() {
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) => href.startsWith("/") && (pathname === href || pathname.startsWith(`${href}/`));

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 40);
    setHidden(y > prev && y > 400 && !open);
  });

  return (
    <>
      <motion.header
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          scrolled ? "border-b border-white/10 bg-ink/75 backdrop-blur-xl" : ""
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1280px] items-center justify-between px-5 transition-[height] duration-500 md:px-8 ${
            scrolled ? "h-[68px]" : "h-[88px]"
          }`}
        >
          <Logo />
          <nav className="hidden gap-9 text-sm font-medium lg:flex">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                {...externalProps(n)}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={`group relative inline-flex items-center gap-1 transition-colors hover:text-white ${isActive(n.href) ? "text-white" : "text-white/75"}`}
              >
                {n.label}
                {"external" in n && <ArrowUpRight className="size-3.5 text-brand" aria-hidden />}
                <span
                  className={`absolute -bottom-1.5 left-0 h-0.5 bg-brand transition-all duration-300 group-hover:w-full ${
                    isActive(n.href) ? "w-full" : "w-0"
                  }`}
                />
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-6 lg:flex">
            <a
              href={`tel:${company.phoneIntl}`}
              className="hidden items-center gap-2 text-sm font-semibold text-white/85 transition hover:text-white xl:inline-flex"
            >
              <Phone className="size-4 text-brand" />
              {company.phone}
            </a>
            <Link href="/kontakt" className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition hover:bg-brand-hover">
              Jazda próbna
            </Link>
          </div>
          <div className="flex items-center gap-1 lg:hidden">
            <a href={`tel:${company.phoneIntl}`} className="p-2" aria-label={`Zadzwoń: ${company.phone}`}>
              <Phone className="size-5" />
            </a>
            <button onClick={() => setOpen(true)} className="p-2" aria-label="Otwórz menu">
              <Menu />
            </button>
          </div>
        </div>
        <motion.div style={{ scaleX: progress }} className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-brand" />
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: "circle(0% at 100% 0%)" }}
            animate={{ clipPath: "circle(150% at 100% 0%)" }}
            exit={{ clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[60] flex flex-col bg-brand-dark px-6 py-6"
          >
            <div className="flex items-center justify-between">
              <BawLogo className="h-5 w-auto text-white" />
              <button onClick={() => setOpen(false)} className="p-2" aria-label="Zamknij menu">
                <X />
              </button>
            </div>
            <nav className="mt-12 flex flex-col gap-4 overflow-y-auto">
              {[...nav, { label: "Jazda próbna", href: "/kontakt" }].map((n, i) => (
                <motion.div
                  key={n.href}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.07, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link
                    href={n.href}
                    {...externalProps(n)}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-2 font-display text-4xl font-bold"
                  >
                    {n.label}
                    {"external" in n && <ArrowUpRight className="size-7 opacity-70" aria-hidden />}
                  </Link>
                  {n.href === "/modele" && (
                    <div className="mt-3 mb-2 flex flex-col gap-2 border-l border-white/25 pl-4">
                      {models.map((m) => (
                        <Link
                          key={m.slug}
                          href={modelHref(m.slug)}
                          onClick={() => setOpen(false)}
                          className="text-lg text-white/80"
                        >
                          {m.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </nav>
            <a href={`tel:${company.phoneIntl}`} className="mt-auto flex items-center gap-3 pt-8 text-xl font-semibold">
              <Phone className="size-5" />
              {company.phone}
              <span className="text-sm font-normal text-white/70">{company.hours}</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
