/**
 * Faz 1.3 (İP-4) — gerçek cihaz testleri için tanılama kaydı. Yalnızca adres çubuğunda ?tani=1 ile açılır;
 * o sekmede (sessionStorage) sayfalar arasında açık kalır, ?tani=0 ile kapanır. Açık değilse hiçbir şey yapmaz.
 *
 * <head> içinde, uygulama JS'inden ÖNCE çalışır; böylece hydration sırasında oluşan hatalar da yakalanır:
 *   - window "error" (betik hataları ve yüklenemeyen kaynaklar), "unhandledrejection", console.error
 *   - destekleyen tarayıcılarda ilk yüklemenin LCP ve CLS değerleri (PerformanceObserver)
 * Kayıt window.__tani içinde tutulur, hatalar sekme kapanana dek sessionStorage'da saklanır (en çok 50).
 * Hiçbir veri cihaz dışına gönderilmez; ekranda gösterilir ve kullanıcı isterse kopyalar.
 *
 * Bu dosya bilerek "use client" İÇERMEZ (bkz. palette/boot-script.ts ve Faz 1.2.1 React #418 dersi).
 * Yerleşim: React ağacının dışında, src/app/early-scripts.tsx ile (neden: o dosya ve palette/boot-script.ts).
 * Görünür panel: ./diagnostic-panel.tsx
 */
export const DIAG_BOOT_SCRIPT =
  "(function(){try{var k='yks2-tani',q=new URLSearchParams(location.search).get('tani');" +
  "if(q==='1')sessionStorage.setItem(k,'1');else if(q==='0'){sessionStorage.removeItem(k);sessionStorage.removeItem(k+'-hata')}" +
  "if(sessionStorage.getItem(k)!=='1')return;" +
  "var T=window.__tani={hatalar:[],lcp:null,cls:0,destek:{},bildir:null,ic:false};" +
  "try{T.hatalar=JSON.parse(sessionStorage.getItem(k+'-hata')||'[]')}catch(e){}" +
  "function kaydet(tur,m){if(T.ic)return;T.ic=true;try{T.hatalar.push({t:new Date().toTimeString().slice(0,8),sayfa:location.pathname,tur:tur,m:String(m).slice(0,300)});" +
  "if(T.hatalar.length>50)T.hatalar.shift();sessionStorage.setItem(k+'-hata',JSON.stringify(T.hatalar));if(T.bildir)T.bildir()}catch(e){}T.ic=false}" +
  "addEventListener('error',function(e){var t=e.target;if(t&&t!==window&&t.tagName)kaydet('kaynak',t.tagName.toLowerCase()+' '+(t.src||t.href||''));" +
  "else kaydet('hata',(e.message||'')+(e.filename?' @'+e.filename.split('/').pop()+':'+e.lineno:''))},true);" +
  "addEventListener('unhandledrejection',function(e){var r=e.reason;kaydet('söz',r&&r.message?r.message:r)});" +
  "var ce=console.error;console.error=function(){try{kaydet('konsol',Array.prototype.map.call(arguments,function(a){return a&&a.message?a.message:String(a)}).join(' '))}catch(e){}return ce.apply(console,arguments)};" +
  "function izle(tip,f){try{var s=window.PerformanceObserver&&PerformanceObserver.supportedEntryTypes;if(!s||s.indexOf(tip)<0){T.destek[tip]=false;return}T.destek[tip]=true;" +
  "new PerformanceObserver(function(l){l.getEntries().forEach(f);if(T.bildir)T.bildir()}).observe({type:tip,buffered:true})}catch(e){T.destek[tip]=false}}" +
  "izle('largest-contentful-paint',function(e){T.lcp=Math.round(e.startTime)});" +
  "izle('layout-shift',function(e){if(!e.hadRecentInput)T.cls+=e.value})" +
  "}catch(e){}})();";
