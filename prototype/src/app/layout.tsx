import type { Metadata, Viewport } from "next";
import "./globals.css";
import { interLatin, interLatinExt } from "./fonts";
import { Providers } from "./providers";
import { EarlyScripts } from "./early-scripts";

export const metadata: Metadata = {
  title: { default: "YKS Koçluk 2.0 · Prototip", template: "%s · YKS Koçluk 2.0 (prototip)" },
  description: "Faz 1.0 etkileşimli arayüz prototipi. Tüm veriler sentetiktir; gerçek hesap, ödeme veya yapay zekâ bağlantısı yoktur.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    // Tarayıcı çubuğu rengi = --bg-canvas (tokens.css). Meta etiketi CSS değişkeni alamaz;
    // eşleşmeyi tests/tokens.mjs denetler.
    { media: "(prefers-color-scheme: light)", color: "#f7f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d12" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${interLatin.variable} ${interLatinExt.variable}`} suppressHydrationWarning>
      {/*
        Bu kök düzende bilerek <head> YOKTUR. Erken betikler (tema, ?palet=, ?tani=1) <EarlyScripts> ile sunucu HTML'inin
        <head> bölümüne React ağacının dışında eklenir; neden ve kurallar: ./early-scripts.tsx.
        Kısaca: <head>'e React'in sırayla devralacağı bir çocuk (satır içi <script>, <style> vb.) EKLEME — barındırmanın
        <head> içine eklediği satır sonu + yorum hydration'ı bozar (React #418).
      */}
      <body className="font-sans antialiased">
        <EarlyScripts />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
