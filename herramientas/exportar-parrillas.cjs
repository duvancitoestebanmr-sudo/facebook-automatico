// ⚠ Desde el 6/12/2026 las páginas publican SOLO Reels, 3 al día: contenido/*.json se generó con
//   herramientas/convertir-a-reels.mts. Volver a exportar los Excel viejos borraría esos Reels.
// Convierte las parrillas de Excel de cada página en contenido/<pagina>.json, que lee la automatización.
// Uso (en tu PC): node herramientas/exportar-parrillas.cjs
// Cada publicación queda con la clave "AAAA-MM-DD HH:MM" (hora de Colombia).
const path = require("path");
const fs = require("fs");
const ExcelJS = require(path.join(__dirname, "..", "..", "automatizacion-reels", "node_modules", "exceljs"));

const CARPETA = path.join(__dirname, "..", "..");
const PARRILLAS = {
  reflexiones: "Calendario_Reflexiones_Diciembre_2026.xlsx",
  manualidades: "Calendario_Manualidades_Diciembre_2026.xlsx",
  mundo: "Calendario_Mundo_Increible_Diciembre_2026.xlsx",
};
const ANIO = 2026;

const texto = (v) => {
  if (v == null) return "";
  if (typeof v === "object" && v.richText) return v.richText.map((t) => t.text).join("");
  if (typeof v === "object" && "result" in v) return String(v.result ?? "");
  if (typeof v === "object" && v.text) return String(v.text);
  if (v instanceof Date) return v.toISOString();
  return String(v).trim();
};
const quitarComillas = (s) => s.replace(/^["“”]+|["“”]+$/g, "").trim();
// "Vie 04/12", "04/12" o una fecha de Excel → "2026-12-04"
const fecha = (v) => {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const m = texto(v).match(/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;
  return `${ANIO}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};
const hora = (v) => {
  const m = texto(v).match(/(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
};

// Lee una hoja como lista de objetos usando la fila de encabezados que contiene `columnaClave`
function filas(ws, columnaClave) {
  let encabezados = null;
  const salida = [];
  ws.eachRow((r) => {
    const vals = r.values.slice(1);
    if (!encabezados) {
      if (vals.map(texto).includes(columnaClave)) encabezados = vals.map(texto);
      return;
    }
    const o = {};
    encabezados.forEach((h, i) => (o[h] = vals[i]));
    salida.push(o);
  });
  return salida;
}

(async () => {
  for (const [clave, archivo] of Object.entries(PARRILLAS)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(CARPETA, archivo));
    const pubs = {};
    const k = (f, h) => `${f} ${h}`;

    for (const r of filas(wb.getWorksheet("Calendario"), "Formato")) {
      const f = fecha(r["Fecha"]);
      const h = hora(r["Hora"]);
      if (!f || !h) continue;
      pubs[k(f, h)] = {
        formato: texto(r["Formato"]).toLowerCase(), // imagen | carrusel | reel
        serie: texto(r["Serie"]),
        tema: texto(r["Tema"]),
        idea: texto(r["Idea / gancho"]),
        hashtags: texto(r["Hashtags"]),
      };
    }

    for (const r of filas(wb.getWorksheet("Imágenes y carruseles"), "Pieza")) {
      const f = fecha(r["Fecha"]);
      const h = hora(r["Hora"]);
      const p = f && h && pubs[k(f, h)];
      if (!p) continue;
      p.diapositivas ??= [];
      p.diapositivas.push({ pieza: texto(r["Pieza"]), texto: texto(r["Texto en la imagen / diapositiva"]), imagen: texto(r["Qué imagen usar"]) });
      if (texto(r["Descripción + hashtags"])) p.descripcion = texto(r["Descripción + hashtags"]);
    }

    for (const r of filas(wb.getWorksheet("Guiones"), "Narración (voz en off)")) {
      const f = fecha(r["Fecha"]);
      const h = hora(r["Hora"]);
      const p = f && h && pubs[k(f, h)];
      if (!p) continue;
      p.reel ??= { titulo: texto(r["Reel"]), duracion: texto(r["Duración"]), materiales: texto(r["Materiales"]) || undefined, escenas: [] };
      p.reel.escenas.push({
        tiempo: texto(r["Tiempo"]),
        visual: texto(r["Visual (qué se ve)"]),
        narracion: quitarComillas(texto(r["Narración (voz en off)"])),
        pantalla: texto(r["Texto en pantalla"]),
      });
      if (texto(r["Descripción + hashtags"])) p.descripcion = texto(r["Descripción + hashtags"]);
    }

    const destino = path.join(__dirname, "..", "contenido", `${clave}.json`);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, JSON.stringify(pubs, null, 2));
    const n = Object.values(pubs);
    const cuenta = (fmt) => n.filter((p) => p.formato === fmt).length;
    const incompletas = Object.entries(pubs).filter(([, p]) => (p.formato === "reel" ? !p.reel : !p.diapositivas)).map(([c]) => c);
    console.log(`${clave}: ${n.length} publicaciones (${cuenta("imagen")} imágenes, ${cuenta("carrusel")} carruseles, ${cuenta("reel")} reels)` + (incompletas.length ? ` · sin contenido: ${incompletas.join(", ")}` : ""));
  }
})();
