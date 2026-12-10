/** Same-origin proxy for the aerial photo under /auta/mapa.html, used only when the map server sends no CORS headers (WebGL needs them).
 *  Fixed upstreams and a validated bounding box, so it cannot be used to fetch arbitrary URLs. */
const PX = 2048;

const GEO = ["HighResolution", "StandardResolution"].map((r) => `https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/${r}`);
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export";

function bbox(v: string | null): number[] | null {
  const n = (v ?? "").split(",").map(Number);
  return n.length === 4 && n.every(Number.isFinite) && n[0] < n[2] && n[1] < n[3] ? n : null;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const src = q.get("src");
  const b = bbox(q.get("bbox"));
  if (!b) return new Response("bad bbox", { status: 400 });
  let urls: string[];
  if (src === "geo") {
    // EPSG:4326, lon/lat order (WMS 1.1.1); Poland only, at most ~0.01° across
    const inPl = b[0] > 13.5 && b[2] < 24.5 && b[1] > 48.5 && b[3] < 55.2;
    if (!inPl || b[2] - b[0] > 0.012 || b[3] - b[1] > 0.008) return new Response("bad bbox", { status: 400 });
    const p = new URLSearchParams({ SERVICE: "WMS", REQUEST: "GetMap", VERSION: "1.1.1", LAYERS: "Raster", STYLES: "", SRS: "EPSG:4326", BBOX: b.join(","), WIDTH: String(PX), HEIGHT: String(PX), FORMAT: "image/jpeg" });
    urls = GEO.map((u) => `${u}?${p}`);
  } else if (src === "esri") {
    // EPSG:3857 metres, at most 1 km across
    if (b[2] - b[0] > 1000 || b[3] - b[1] > 1000 || Math.abs(b[0]) > 2.1e7 || Math.abs(b[1]) > 2.1e7) return new Response("bad bbox", { status: 400 });
    const p = new URLSearchParams({ bbox: b.join(","), bboxSR: "3857", imageSR: "3857", size: `${PX},${PX}`, format: "jpg", f: "image" });
    urls = [`${ESRI}?${p}`];
  } else return new Response("bad src", { status: 400 });

  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { "user-agent": "auta-mapa/1.0" } });
      const type = r.headers.get("content-type") ?? "";
      if (r.ok && type.startsWith("image/")) {
        return new Response(r.body, { headers: { "content-type": type, "cache-control": "public, max-age=604800", "access-control-allow-origin": "*" } });
      }
    } catch {
      // try the next upstream
    }
  }
  return new Response("upstream failed", { status: 502 });
}
