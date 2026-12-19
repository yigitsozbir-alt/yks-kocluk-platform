import type { NextConfig } from "next";
import path from "node:path";

// Önizleme derlemesi (scripts/onizleme.mjs): ONIZLEME=1 ile sunucusuz, düz dosyalardan oluşan bir çıktı üretilir.
// Normal derleme (`npm run build` + `npm start`) bundan etkilenmez.
const ONIZLEME = process.env.ONIZLEME === "1";

// Prototip yapılandırması: harici ağ çağrısı ve görsel CDN'i yoktur. Tek ortam değişkeni yukarıdaki ONIZLEME'dir.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(ONIZLEME
    ? {
        // Statik dışa aktarma: çıktı `onizleme-cikti/` klasörüne yazılır.
        output: "export" as const,
        distDir: "onizleme-cikti",
        // Her sayfa `yol/index.html` olarak üretilir; uzantısız adres çözümlemesine güvenmeden her statik sunucuda açılır.
        trailingSlash: true,
      }
    : {}),
  poweredByHeader: false,
  devIndicators: false,
  // Eski uygulamanın kök klasörüyle karışmaması için izleme kökü bu klasördür.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
