// Faz 1.3 — test betiklerinin ortak tarayıcı seçimi.
// BROWSER=chromium (varsayılan) | webkit | firefox
// Ör. Windows PowerShell:  $env:BROWSER="webkit"; node tests/flows.cjs
// Firefox "isMobile" seçeneğini desteklemez; contextOptions() bunu ve benzerlerini motora göre ayıklar.
const pw = require("playwright");

const engineName = (process.env.BROWSER || "chromium").toLowerCase();
if (!["chromium", "webkit", "firefox"].includes(engineName)) {
  console.error(`Bilinmeyen BROWSER değeri: ${engineName} (chromium | webkit | firefox)`);
  process.exit(2);
}
const engine = pw[engineName];

/** Bağlam seçeneklerini motorun desteklediği biçime getirir. */
function contextOptions(opts = {}) {
  const o = { ...opts };
  if (engineName === "firefox") delete o.isMobile;
  return o;
}

/** Klavyede bir sonraki odaklanabilir öğeye geçiş tuşu. WebKit'te bağlantılar yalnızca Alt+Tab ile odak alabilir
 *  (macOS davranışı); gerekirse TAB_KEY ortam değişkeniyle değiştirilebilir. */
const tabKey = process.env.TAB_KEY || (engineName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab");

module.exports = { engine, engineName, contextOptions, tabKey };
