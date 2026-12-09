import s from "./cars.module.css";

const SRC = "/auta/porownanie.html";

/** Car comparison: a self-contained static page (three.js from a CDN), embedded so the app's nav stays */
export default function CarsApp() {
  return (
    <main className={s.page}>
      <header className={s.head}>
        <div>
          <h1>Porównanie aut</h1>
          <p className={s.sub}>C5, Sportage, Tucson i DS 7 w jednej skali: rzuty, tabele, garaż i koszty</p>
        </div>
        <a className={s.full} href={SRC} target="_blank" rel="noopener">Pełny ekran</a>
      </header>
      <iframe className={s.frame} src={SRC + "?embed=1"} title="Porównanie aut 3D" />
    </main>
  );
}
