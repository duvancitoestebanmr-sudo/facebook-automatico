// Crea un Excel con la parrilla de SOLO Reels de las 4 páginas (una hoja por página), para revisarla.
// Uso: node --import tsx herramientas/parrillas-a-excel.mts "<archivo.xlsx>"
import { createRequire } from "module";
import { readFile } from "fs/promises";
import path from "path";

const require = createRequire(import.meta.url);
const ExcelJS = require(path.join(process.cwd(), "..", "automatizacion-reels", "node_modules", "exceljs"));
const destino = process.argv[2] ?? "Parrilla SOLO REELS.xlsx";
const cfg = JSON.parse(await readFile("config.json", "utf8")) as { paginas: { clave: string; nombre: string }[] };
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const wb = new ExcelJS.Workbook();
for (const pg of cfg.paginas) {
  const datos = JSON.parse(await readFile(`contenido/${pg.clave}.json`, "utf8")) as Record<string, any>;
  const ws = wb.addWorksheet(pg.nombre.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Fecha", width: 12 },
    { header: "Día", width: 11 },
    { header: "Hora", width: 8 },
    { header: "Serie", width: 22 },
    { header: "Tema", width: 34 },
    { header: "Gancho (lo primero que se oye)", width: 42 },
    { header: "Guion (voz · texto en pantalla)", width: 80 },
    { header: "Texto para publicar", width: 55 },
    { header: "Hashtags", width: 34 },
    { header: "Cambio", width: 14 },
  ];
  const cab = ws.getRow(1);
  cab.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cab.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E79" } };
  cab.alignment = { vertical: "middle", wrapText: true };
  for (const clave of Object.keys(datos).sort()) {
    if (clave < "2026-12-07") continue;
    const p = datos[clave];
    const [f, h] = clave.split(" ");
    const escenas: any[] = p.reel?.escenas ?? [];
    const fila = ws.addRow([
      `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`,
      DIAS[new Date(`${f}T12:00:00Z`).getUTCDay()],
      h,
      p.serie ?? "",
      p.tema,
      escenas[0]?.narracion ?? "",
      escenas.map((e, i) => `${i + 1}. ${e.narracion}${e.pantalla ? `  [${e.pantalla}]` : ""}`).join("\n"),
      p.descripcion ?? "",
      p.hashtags ?? "",
      p.convertido === "nuevo" ? "Nuevo" : p.convertido ? `Era ${p.convertido.replace("antes ", "")}` : "Igual",
    ]);
    fila.alignment = { vertical: "top", wrapText: true };
    if (p.convertido) fila.getCell(10).fill = { type: "pattern", pattern: "solid", fgColor: { argb: p.convertido === "nuevo" ? "FFE2EFDA" : "FFFFF2CC" } };
  }
}
await wb.xlsx.writeFile(destino);
console.log("Excel:", destino);
