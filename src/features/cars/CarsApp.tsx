"use client";

import { useState } from "react";
import s from "./cars.module.css";

const VIEWS = {
  cmp: { src: "/auta/porownanie.html", title: "Porównanie aut", sub: "C5, Sportage, Tucson i DS 7 w jednej skali: rzuty, tabele, garaż i koszty" },
  map: { src: "/auta/mapa.html", title: "Auto na mapie", sub: "Jedno auto na zdjęciu lotniczym, ze ścianami i ogrodzeniem w 3D" },
} as const;
type View = keyof typeof VIEWS;

/** Car pages: self-contained static pages (three.js from a CDN), embedded so the app's nav stays */
export default function CarsApp() {
  const [view, setView] = useState<View>("cmp");
  const v = VIEWS[view];
  return (
    <main className={s.page}>
      <header className={s.head}>
        <div>
          <h1>{v.title}</h1>
          <p className={s.sub}>{v.sub}</p>
        </div>
        <div className={s.tools}>
          <div className={s.tabs} role="group" aria-label="Widok">
            {(Object.keys(VIEWS) as View[]).map((k) => (
              <button key={k} type="button" className={s.tab} aria-pressed={view === k} onClick={() => setView(k)}>
                {k === "cmp" ? "Porównanie" : "Na mapie"}
              </button>
            ))}
          </div>
          <a className={s.full} href={v.src} target="_blank" rel="noopener">Pełny ekran</a>
        </div>
      </header>
      <iframe key={view} className={s.frame} src={v.src + "?embed=1"} title={v.title} />
    </main>
  );
}
