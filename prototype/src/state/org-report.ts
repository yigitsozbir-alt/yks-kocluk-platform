/**
 * Kurum raporu: öğrenci ölçümlerinden toplu ve isimsiz sayılar. React'e bağlı değildir.
 *
 * Yalnızca küçük grubu gizlemek yetmez: gizli grubun sayısı, görünen toplamdan görünen öteki gruplar çıkarılarak
 * bulunabilir. Bu yüzden bir grup ancak iki koşulla gösterilir: grupta en az `min` öğrenci vardır ve o grup da görününce
 * görünen sayılardan `min` kişiden küçük hiçbir grubun (ya da küçük grupların birleşiminin) toplamı hesaplanamaz.
 * Rapordaki bütün görünümler (kurum geneli, sınıf, alan, sınıf × alan) birlikte ele alınır; kişi üçüne de bakabilir.
 *
 * Kapsam: aynı anda yayımlanan sayılar. Raporun iki ayrı tarihteki halini karşılaştırmaya karşı koruma sağlamaz.
 * Sunucuda her ölçü kendi paydasıyla da denetlenmelidir (ör. net değişimi yalnızca iki denemesi olanlardan hesaplanırsa).
 */
import { hashSeed, rng } from "@/data/roster";
import type { OrgStudentRow } from "@/data/org";

export type ReportPeriod = "week" | "month";

/** Bir öğrencinin dönem ölçümleri. Yalnızca grup sayılarına girer; tek başına hiçbir ekrana verilmez. */
export interface Metric {
  grade: string;
  field: string;
  completion: number;
  active: boolean;
  examTaken: boolean;
  tytChange: number;
}

export interface ReportStats {
  n: number;
  completion: number;
  active: number;
  exam: number;
  tyt: number;
}

/** `grade` ya da `field` null ise o boyutta toplamdır. `stats` null ise grup gizlidir: öğrenci sayısı da verilmez. */
export interface ReportGroup {
  key: string;
  grade: string | null;
  field: string | null;
  stats: ReportStats | null;
}

export interface OrgReport {
  total: ReportGroup;
  byGrade: ReportGroup[];
  byField: ReportGroup[];
  byBoth: ReportGroup[];
}

export const GRADE_ORDER = ["9", "10", "11", "12", "Mezun"];
export const FIELD_ORDER = ["SAY", "EA", "SÖZ", "DİL"];

/**
 * Her öğrenci için kimliğinden türetilen sentetik ölçümler. Rapor yalnızca bunların grup ortalamasını
 * gösterir; satır düzeyinde hiçbir öğrenci, ad veya kimlik ekrana çıkmaz.
 */
export function orgMetrics(students: OrgStudentRow[], period: ReportPeriod): Metric[] {
  return students
    .filter((s) => s.status === "active")
    .map((s) => {
      const r = rng(hashSeed(`${s.id}-rapor-${period}`));
      return {
        grade: s.grade,
        field: s.field,
        completion: Math.min(1, 0.4 + r() * 0.55),
        active: r() < (period === "week" ? 0.86 : 0.93),
        examTaken: r() < (period === "week" ? 0.48 : 0.82),
        tytChange: Math.round(((r() - 0.3) * (period === "week" ? 6 : 12)) * 4) / 4,
      };
    });
}

function statsOf(xs: Metric[]): ReportStats {
  return {
    n: xs.length,
    completion: xs.reduce((s, x) => s + x.completion, 0) / xs.length,
    active: xs.filter((x) => x.active).length / xs.length,
    exam: xs.filter((x) => x.examTaken).length / xs.length,
    tyt: xs.reduce((s, x) => s + x.tytChange, 0) / xs.length,
  };
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

/**
 * Sınıf × alan hücrelerinin toplamlarından hangilerinin hâlâ bilinmediğini tutan yönler (görünen sayıların denklem
 * sisteminin boş uzayı). Bir hücre birleşimi bütün yönlere dikse toplamı görünen sayılardan hesaplanabilir. Gruplar iç
 * içe olduğundan katsayılar hep -1, 0 ya da 1 kalır; karşılaştırmalar kesindir.
 */
function withPublished(unknown: number[][], cells: number[]): number[][] {
  const pivot = unknown.find((d) => dot(d, cells) !== 0);
  if (!pivot) return unknown;
  const scale = dot(pivot, cells);
  return unknown.filter((d) => d !== pivot).map((d) => d.map((x, i) => x - (dot(d, cells) / scale) * pivot[i]!));
}

/** `min` kişiden küçük bir hücre birleşiminin toplamı hesaplanabiliyor mu? */
function revealsSmallGroup(unknown: number[][], sizes: number[], min: number): boolean {
  const search = (from: number, size: number, sums: number[]): boolean =>
    sizes.some((n, cell) => {
      if (cell < from || size + n >= min) return false;
      const next = sums.map((s, d) => s + unknown[d]![cell]!);
      return next.every((s) => s === 0) || search(cell + 1, size + n, next);
    });
  return search(0, 0, unknown.map(() => 0));
}

export function orgReport(list: Metric[], min: number): OrgReport {
  const members = (grade: string | null, field: string | null) => list.filter((m) => (grade === null || m.grade === grade) && (field === null || m.field === field));
  const group = (grade: string | null, field: string | null): ReportGroup => ({ key: `${grade ?? ""}|${field ?? ""}`, grade, field, stats: null });
  const grades = GRADE_ORDER.filter((g) => members(g, null).length);
  const fields = FIELD_ORDER.filter((f) => members(null, f).length);
  const total = group(null, null);
  const byGrade = grades.map((g) => group(g, null));
  const byField = fields.map((f) => group(null, f));
  const byBoth = grades.flatMap((g) => fields.filter((f) => members(g, f).length).map((f) => group(g, f)));

  // Önce toplamlar, sonra büyükten küçüğe sınıf × alan grupları denenir; küçük bir grubu ele verecek olan gizli kalır.
  const sizes = byBoth.map((c) => members(c.grade, c.field).length);
  const bySize = byBoth.map((c, i) => ({ c, n: sizes[i]! })).sort((a, b) => b.n - a.n);
  let unknown: number[][] = byBoth.map((_, i) => byBoth.map((__, j) => (i === j ? 1 : 0)));
  for (const g of [total, ...byGrade, ...byField, ...bySize.map((x) => x.c)]) {
    const xs = members(g.grade, g.field);
    if (xs.length < min) continue;
    const next = withPublished(unknown, byBoth.map((c) => ((g.grade === null || c.grade === g.grade) && (g.field === null || c.field === g.field) ? 1 : 0)));
    if (revealsSmallGroup(next, sizes, min)) continue;
    unknown = next;
    g.stats = statsOf(xs);
  }
  return { total, byGrade, byField, byBoth };
}
