import type React from "react";

import { BAW_LOGO_PATHS } from "./BawLogo";
import IntroController from "./IntroController";

/** Wariant animacji, gdy adres nie wybiera innego (?intro=a|b|c na podglądzie, do porównania). */
const DEFAULT_STYLE = "a";

/**
 * Ekran startowy z logo BAW, tylko na stronie głównej. Animacja to sam CSS (działa przed hydratacją, bez mignięcia
 * strony), a treść strony renderuje się pod spodem od razu, więc ekran nie opóźnia LCP. Skrypt inline w <head>
 * decyduje, czy intro gra: raz na sesję karty, tylko na "/", nigdy przy prefers-reduced-motion. `?intro=a|b|c`
 * wymusza dany wariant za każdym razem (do porównania na podglądzie). Kiedy ekran znika, decyduje IntroController:
 * po skończeniu animacji logo i starcie filmu w Hero, najpóźniej po ok. 3 s.
 */
export const INTRO_SCRIPT = `try{var d=document.documentElement,q=new URLSearchParams(location.search).get("intro"),f=/^[abc]$/.test(q||"");if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&location.pathname==="/"&&(f||!sessionStorage.getItem("baw-intro"))){d.dataset.intro="play";d.dataset.introStyle=f?q:"${DEFAULT_STYLE}";sessionStorage.setItem("baw-intro","1")}}catch(e){}`;

const paths = BAW_LOGO_PATHS.map((d, i) => <path key={i} d={d} pathLength={1} style={{ "--i": i } as React.CSSProperties} />);

export default function LogoIntro() {
  return (
    <div id="baw-intro" aria-hidden className="baw-intro">
      <div className="baw-intro-glow" />
      <div className="baw-intro-mark">
        <svg viewBox="56.17 61.52 77.36 16.19" className="baw-intro-logo">
          {paths}
        </svg>
        {/* Wypełniona kopia logo, odsłaniana maską (wariant A) */}
        <svg viewBox="56.17 61.52 77.36 16.19" className="baw-intro-solid">
          {paths}
        </svg>
        <span className="baw-intro-sheen" />
      </div>
      <span className="baw-intro-line" />
      <IntroController />
    </div>
  );
}
