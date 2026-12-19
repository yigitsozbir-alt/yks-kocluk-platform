import type { Metadata } from "next";
import { StudentDetail } from "@/components/coach/student-detail";
import { FULL_ROSTER, findStudent } from "@/data/roster";

// Ölçek örneğindeki ek öğrenciler de önceden üretilir: statik dışa aktarmada (önizleme) istek anında sayfa üretilemez;
// listelenmeyen bir kimlik 404 verir.
export function generateStaticParams() {
  return FULL_ROSTER.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: findStudent(id)?.name ?? "Öğrenci" };
}

// `?sekme=` burada okunmaz: sunucuda adres parametresi okumak sayfayı dinamik yapar ve statik dışa aktarmayı
// (önizleme) engeller. Sekme istemcide seçilir (StudentDetail → TabFromUrl).
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudentDetail id={id} />;
}
