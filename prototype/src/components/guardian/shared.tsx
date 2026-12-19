import { Banner } from "@/components/ui/banner";

/** Veli ekranlarındaki görünürlük sınırlarının prototipte yalnızca arayüzde olduğunu açıkça söyler. */
export function NoAccessControlNote({ className }: { className?: string }) {
  return (
    <Banner tone="prototype" title="Prototip: gerçek erişim denetimi yok" className={className}>
      Neyi görüp neyi göremeyeceğiniz burada yalnızca arayüzde gösteriliyor. Prototipte hesap, kimlik doğrulama ve sunucu tarafı yetkilendirme yoktur; bütün veriler sentetiktir. Gerçek üründe bu sınırlar sunucuda ve veritabanında uygulanacak.
    </Banner>
  );
}
