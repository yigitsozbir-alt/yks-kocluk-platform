/**
 * Tema ön betiği: seçili temayı <head> içinde, <body> oluşmadan ÖNCE <html>'e uygular.
 *
 * Neden: tema kitaplığının (next-themes) kendi betiği <body> içinde durur. Tarayıcı, stil dosyası yüklendikten sonra
 * o betik çalışmadan bir kare boyayabiliyor; koyu temada açılışların küçük bir bölümünde tek karelik açık renk görünüyor
 * (ölçüm, 11 Aralık 2026: 352 koyu yüklemede 1–8). Sınıf <head> içinde konduğunda gövde ilk andan itibaren doğru
 * renkle oluşur; sonradan çalışan kitaplık betiği aynı sonucu yeniden yazar, bir şey değişmez.
 *
 * Mantık kitaplığın betiğiyle aynıdır (anahtar, varsayılan "system", sistem tercihi, class + color-scheme). Anahtar tek
 * yerde dursun diye THEME_STORAGE_KEY buradan alınır (src/app/providers.tsx).
 * Yerleşim: src/app/early-scripts.tsx · Denetim: tests/hydration.cjs (statik denetim + kare ölçümü).
 */
export const THEME_STORAGE_KEY = "yks2-tema";

export const THEME_BOOT_SCRIPT =
  "try{var t=localStorage.getItem('" +
  THEME_STORAGE_KEY +
  "')||'system',m=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t;" +
  "if(m==='dark'||m==='light'){var e=document.documentElement;e.classList.remove('light','dark');e.classList.add(m);e.style.colorScheme=m}}catch(e){}";
