/**
 * ESLint kuralının kendisi: izinleri doğrudan okuyan kod hata verir, ortak denetimi kullanan kod vermez.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";

const kok = join(dirname(fileURLToPath(import.meta.url)), "../..");
const eslint = new ESLint({ cwd: kok });

const hatalar = async (yol, kod) => {
  const [sonuc] = await eslint.lintText(kod, { filePath: join(kok, yol) });
  assert.ok(!sonuc.messages.some((m) => m.fatal), `örnek kod okunamadı: ${JSON.stringify(sonuc.messages)}`);
  return sonuc.messages.filter((m) => m.ruleId === "no-restricted-syntax").length;
};

const IZIN_OKUYAN = {
  "nokta ile": 'export const f = (rel: { scopes: Record<string, string> }) => rel.scopes["messages"] === "on";',
  "köşeli ayraçla": 'export const f = (rel: { scopes: Record<string, string> }) => rel["scopes"];',
  "parçalayarak": "export const f = ({ scopes }: { scopes: Record<string, string> }) => scopes;",
};

for (const [ad, kod] of Object.entries(IZIN_OKUYAN)) {
  test(`paylaşım iznini ${ad} okuyan kod ekranda, öğrenci tarafında ve durum katmanında hata verir`, async () => {
    for (const yol of ["src/components/coach/ornek.tsx", "src/components/student/ornek.tsx", "src/state/ornek.ts", "src/app/koc/ornek.tsx"]) assert.ok((await hatalar(yol, kod)) > 0, yol);
  });
}

test("izin denetiminin kendisi ve sentetik veri paylaşım iznini okuyabilir", async () => {
  for (const yol of ["src/state/access.ts", "src/data/ornek.ts"]) assert.equal(await hatalar(yol, IZIN_OKUYAN["nokta ile"]), 0, yol);
});

test("koç ekranı, izin sormayan kaynakları kullanamaz", async () => {
  for (const kod of [
    'import { examsOf } from "@/state/selectors";\nexport const f = examsOf;',
    'import { examsOf as hepsi } from "@/state/selectors";\nexport const f = hepsi;',
    "export const f = (s: { lastActivity: string }) => s.lastActivity;",
    "export const f = (s: { weekHistory: number[] }) => s.weekHistory;",
  ])
    assert.ok((await hatalar("src/components/coach/ornek.tsx", kod)) > 0, kod);
});

test("doğru kullanım hata vermez", async () => {
  const dogru = 'import { can, DEMO_COACH } from "@/state/access";\nimport type { State } from "@/state/reducer";\nexport const f = (state: State) => can(state, DEMO_COACH, "messages.write", { studentId: "elif" });';
  for (const yol of ["src/components/coach/ornek.tsx", "src/components/student/ornek.tsx"]) assert.equal(await hatalar(yol, dogru), 0, yol);
  // Kendi denemelerini gören öğrenci ve kurumun ilişki listesi bu yasağın dışındadır.
  assert.equal(await hatalar("src/components/student/ornek.tsx", 'import { examsOf } from "@/state/selectors";\nexport const f = examsOf;'), 0);
});
