// Saca (una sola vez) el permiso para que el robot suba videos al canal de YouTube.
// Uso: node --import tsx herramientas/youtube-permiso.mts [ruta/al/client_secret_XXXX.json]
// Abre el navegador: entra con la cuenta del canal y acepta. Guarda los 3 datos en youtube-secretos.txt
// (ese archivo NO se sube a GitHub: copia cada valor como secreto del repositorio y luego bórralo).
import { createServer } from "node:http";
import { exec } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";

// Con el archivo JSON, o sin él: pregunta los dos datos y los pegas tú.
const iId = process.argv.indexOf("--id");
const archivo = iId > 0 ? undefined : process.argv[2];
let client_id = "";
let client_secret = "";
if (archivo) {
  const json = JSON.parse(await readFile(archivo, "utf8"));
  ({ client_id, client_secret } = json.installed ?? json.web ?? {});
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  client_id = iId > 0 ? process.argv[iId + 1] : (await rl.question("Pega el ID de cliente y presiona Enter: ")).trim();
  for (;;) {
    client_secret = (await rl.question("Pega aqui el SECRETO (empieza por GOCSPX) y presiona Enter: ")).trim();
    if (client_secret.startsWith("GOCSPX-")) break;
    console.log("Eso no es el secreto. Copia el texto que empieza por GOCSPX (no el que termina en .com) y pegalo otra vez.");
  }
  rl.close();
}
if (!client_id?.endsWith(".apps.googleusercontent.com") || !client_secret) {
  console.error("Faltan datos: el ID termina en .apps.googleusercontent.com y el secreto no puede estar vacío.");
  process.exit(1);
}

const PUERTO = 8765;
const redirect = `http://127.0.0.1:${PUERTO}`;
const url =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id,
    redirect_uri: redirect,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/youtube.upload",
    access_type: "offline",
    prompt: "consent",
  });

const codigo = await new Promise<string>((ok, mal) => {
  const srv = createServer((req, res) => {
    const q = new URL(req.url ?? "/", redirect).searchParams;
    const c = q.get("code");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(c ? "<h2>Listo. Ya puedes cerrar esta pestaña y volver.</h2>" : `<h2>No se dio el permiso: ${q.get("error") ?? "?"}</h2>`);
    srv.close();
    c ? ok(c) : mal(new Error(q.get("error") ?? "sin código"));
  }).listen(PUERTO, "127.0.0.1", () => {
    console.log("Se abrirá el navegador. Entra con la cuenta del canal de YouTube y acepta.\nSi no se abre, copia este enlace:\n" + url);
    exec(process.platform === "win32" ? `start chrome "${url}"` : `xdg-open "${url}"`);
  });
});

const r = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ code: codigo, client_id, client_secret, redirect_uri: redirect, grant_type: "authorization_code" }),
});
const d = (await r.json()) as { refresh_token?: string; error?: string; error_description?: string };
if (!d.refresh_token) throw new Error(`Google no devolvió el permiso: ${d.error} ${d.error_description ?? ""}`);
await writeFile("youtube-secretos.txt", `YT_CLIENT_ID\n${client_id}\n\nYT_CLIENT_SECRET\n${client_secret}\n\nYT_REFRESH_TOKEN\n${d.refresh_token}\n`);
console.log("\nListo: los 3 datos quedaron en youtube-secretos.txt (cópialos como secretos en GitHub y luego borra el archivo).");
