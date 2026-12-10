import type React from "react";

import { BAW_LOGO_PATHS } from "./BawLogo";
import IntroController from "./IntroController";

/**
 * Ekran startowy z logo BAW, tylko na stronie głównej: kontur rysuje się i wypełnia kolorem marki, potem przelot
 * przez logo odsłania stronę. Animacja to sam CSS (działa przed hydratacją, bez mignięcia strony), a treść strony
 * renderuje się pod spodem od razu, więc ekran nie opóźnia LCP. Skrypt inline w <head> decyduje, czy intro gra:
 * raz na sesję karty, tylko na "/", nigdy przy prefers-reduced-motion. Kiedy ekran znika, decyduje IntroController:
 * po skończeniu animacji logo i starcie filmu w Hero, najpóźniej po ok. 3 s.
 */
export const INTRO_SCRIPT = `try{var d=document.documentElement;if(location.pathname==="/"&&!sessionStorage.getItem("baw-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="play";sessionStorage.setItem("baw-intro","1")}}catch(e){}`;

export default function LogoIntro() {
  return (
    <div id="baw-intro" aria-hidden className="baw-intro">
      <div className="baw-intro-glow" />
      <div className="baw-intro-mark">
        <svg viewBox="56.17 61.52 77.36 16.19" className="baw-intro-logo">
          {BAW_LOGO_PATHS.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </svg>
      </div>
      <IntroController />
    </div>
  );
}
