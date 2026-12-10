"use client";

import { useState } from "react";
import s from "./cars.module.css";

const VIEWS = {
  cmp: { src: "/auta/porownanie.html", title: "Porównanie aut" },
  map: { src: "/auta/mapa.html", title: "Auto na mapie" },
} as const;
type View = keyof typeof VIEWS;

/** Car pages: self-contained static pages (three.js from a CDN), embedded so the app's nav stays */
export default function CarsApp() {
  const [view, setView] = useState<View>("cmp");
  const v = VIEWS[view];
  return (
    <main className={s.page}>
      <header className={s.bar}>
        <h1>{v.title}</h1>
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
