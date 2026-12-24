// Önizleme çıktısı için küçük, bağımlılıksız statik dosya sunucusu.
// Düz bir statik barındırmanın davranışını taklit eder; uygulama sunucusu (next start) DEĞİLDİR.
//   - /yol/            → yol/index.html
//   - /yol  (klasörse) → 301 /yol/
//   - /yol  (dosya değilse) → yol.html varsa onu verir
//   - bulunamazsa     → 404 durum koduyla 404.html
//   - `_headers` dosyasındaki "/*" bloğu bütün yanıtlara eklenir (Netlify biçimi)
//   - CSP_ZORLA=1: raporlama kipindeki CSP zorlanarak gönderilir; testler bu kipte de geçiyorsa CSP açılabilir demektir
//   - metin dosyaları (html, js, css, json, txt, svg) istemci kabul ediyorsa gzip ile sıkıştırılır. Statik barındırmalar
//     ve `next start` de sıkıştırır; sıkıştırmasız sunucuda yavaş ağ ölçümleri (network.cjs) gerçeği yansıtmaz.
//     Yalnızca gzip (varsayılan düzey) kullanılır; gerçek barındırmada tür ve oran farklı olabilir.
// Kullanım:  node tests/_static-server.cjs [klasör=onizleme-cikti] [port=3400]
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const dir = path.resolve(process.argv[2] || "onizleme-cikti");
const port = Number(process.argv[3] || 3400);
const host = process.env.HOST || "127.0.0.1";
if (!fs.existsSync(path.join(dir, "index.html"))) {
  console.error(`${dir} içinde index.html yok. Önce: npm run onizleme`);
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".webmanifest": "application/manifest+json",
};

// `_headers` içindeki "/*" bloğu
const extra = {};
try {
  let on = false;
  for (const line of fs.readFileSync(path.join(dir, "_headers"), "utf8").split(/\r?\n/)) {
    if (/^\S/.test(line)) on = line.trim() === "/*";
    else if (on && line.includes(":")) {
      const i = line.indexOf(":");
      const name = line.slice(0, i).trim();
      extra[process.env.CSP_ZORLA === "1" ? name.replace(/-Report-Only$/, "") : name] = line.slice(i + 1).trim();
    }
  }
} catch {}

const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};

// Sıkıştırılmış gövdeler bellekte tutulur; dosya değişirse (zaman ya da boyut) yeniden sıkıştırılır.
const COMPRESSIBLE = new Set([".html", ".js", ".css", ".json", ".txt", ".svg", ".webmanifest"]);
const gzCache = new Map();
function gzipped(file) {
  const st = fs.statSync(file);
  const key = `${st.mtimeMs}:${st.size}`;
  const hit = gzCache.get(file);
  if (hit && hit.key === key) return hit.buf;
  const buf = zlib.gzipSync(fs.readFileSync(file));
  gzCache.set(file, { key, buf });
  return buf;
}

function send(req, res, status, file) {
  const ext = path.extname(file).toLowerCase();
  const type = TYPES[ext] || "application/octet-stream";
  const immutable = file.includes(`${path.sep}_next${path.sep}static${path.sep}`);
  const headers = { "Content-Type": type, "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate", ...extra };
  if (COMPRESSIBLE.has(ext)) {
    headers.Vary = "Accept-Encoding";
    if (/\bgzip\b/.test(String(req.headers["accept-encoding"] || ""))) {
      const buf = gzipped(file);
      res.writeHead(status, { ...headers, "Content-Encoding": "gzip", "Content-Length": buf.length });
      res.end(req.method === "HEAD" ? undefined : buf);
      return;
    }
  }
  res.writeHead(status, headers);
  if (req.method === "HEAD") res.end();
  else fs.createReadStream(file).pipe(res);
}

// Başlangıçta bütün metin dosyalarını bir kez sıkıştır: ilk istek sıkıştırma süresini ödemesin (ölçümler bundan etkilenmesin).
(function warm(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) warm(p);
    else if (COMPRESSIBLE.has(path.extname(e.name).toLowerCase())) gzipped(p);
  }
})(dir);

http
  .createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    let rel;
    try {
      rel = decodeURIComponent(u.pathname);
    } catch {
      res.writeHead(400, extra).end();
      return;
    }
    const abs = path.join(dir, path.normalize(rel));
    if (!abs.startsWith(dir) || rel.split("/").includes("_headers")) {
      res.writeHead(403, extra).end();
      return;
    }
    if (rel.endsWith("/")) {
      const idx = path.join(abs, "index.html");
      if (isFile(idx)) return send(req, res, 200, idx);
    } else if (isFile(abs)) {
      return send(req, res, 200, abs);
    } else if (isDir(abs) && isFile(path.join(abs, "index.html"))) {
      res.writeHead(301, { Location: rel + "/" + u.search, ...extra }).end();
      return;
    } else if (isFile(abs + ".html")) {
      return send(req, res, 200, abs + ".html");
    }
    const nf = path.join(dir, "404.html");
    if (isFile(nf)) return send(req, res, 404, nf);
    res.writeHead(404, extra).end("404");
  })
  .listen(port, host, () => console.log(`Önizleme çıktısı: http://${host === "0.0.0.0" ? "localhost" : host}:${port}  (${dir})`));
