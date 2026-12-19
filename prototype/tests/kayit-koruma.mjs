/**
 * Öğrenci kaydının korunması — birim testleri (tarayıcısız, Node). Kural: src/state/task-guard.ts.
 * Kullanıcı kararı (17.12.2026): koç kısmen ve atlandı görevleri de düzenleyip silebilir; öğrencinin girdiği ilerleme,
 * sonuç, süre ve geçmiş hiçbir koşulda kaybolmaz; düzenleme kaydı koruyamıyorsa işlem engellenir.
 *   R1  Öğrenci kaydı tanımı: durum işareti, sonuç, çalışma süresi, not (boşluktan ibaret not kayıt değildir).
 *   R2  Koç neyi düzenleyebilir: koçun eklediği bekleyen, kısmen ve atlandı görev; tamamlanan, öğrencinin ve kaldırılan görev değil.
 *   R3  Kilitler: işaretli görevde gün, ders, tür; sonuçlu görevde soru sayısı azalamaz; süresi girilmemiş işaretli görevde süre.
 *   R4  Çakışmalar: kaydı koruyan düzenleme geçer, korumayan her değişiklik ilgili alanla reddedilir.
 *   R5  Düzenlemenin uygulanması: yalnızca koçun alanları değişir; öğrencinin alanları görevin ŞU ANKİ hâlinden gelir.
 *   R6  Depo işlemleri (applyCoachAction): sil, kaldır, geri al, düzenle; reddedilen işlem listeyi değiştirmez (aynı dizi).
 *   R7  Eski anlık görüntü: form açıkken öğrenci işaretlediyse ya da not yazdıysa kayıt yine korunur.
 *   R8  Dosyayla değiştirme: yalnızca kaydı olmayan koç görevleri silinebilir.
 *   R9  Rastgele işlem dizileri (5000 işlem, sabit tohum): kaydı olan hiçbir görev kaybolmaz, kaydı hiç değişmez.
 *   R10 Etkin plan (src/state/selectors.ts): plandan kaldırılan görev plana, güne, haftaya, tamamlama oranına, çalışma
 *       süresine, çözülen soruya ve planlanan süreye girmez; "kaldırılanlar" listesinde kaydıyla durur; depoda kalır.
 *   R11 İki kapsam (kullanıcı kararı, 17.12.2026): etkin planın sayıları kaldırılan görevi saymaz; çalışma kaydı
 *       (workRecords) kaldırılan görevin gerçek sonucunu, süresini ve notunu aynen tutar. Kaldırma ve geri alma
 *       yalnızca etkin planı değiştirir; çalışma kaydı ve ondan hesaplanan toplam emek değişmez.
 * Veriler sentetiktir. Kullanım: node tests/kayit-koruma.mjs [çıktı.json]
 */
import fs from "node:fs";
import { register } from "node:module";

register("./_ts-kanca.mjs", import.meta.url);
const G = await import(new URL("../src/state/task-guard.ts", import.meta.url).href);
const OUT = process.argv[2];
const results = [];
const ok = (group, name, pass, detail = "") => {
  results.push({ group, name, pass: !!pass, detail: pass ? "" : String(detail).slice(0, 300) });
  console.log(`${pass ? "  ✓" : "  ✗"} ${group} · ${name}${pass ? "" : " — " + String(detail).slice(0, 300)}`);
};
const eq = (group, name, got, want) => ok(group, name, JSON.stringify(got) === JSON.stringify(want), `beklenen ${JSON.stringify(want)}, gelen ${JSON.stringify(got)}`);
const record = (t) => (t ? { status: t.status, result: t.result ?? null, actualMinutes: t.actualMinutes ?? null, note: t.note ?? null } : null);

/** Sentetik görevler (gerçek öğrenci verisi değildir). */
const base = { studentId: "s1", subject: "kim", type: "soru", topic: "Mol kavramı", targetQuestions: 25, targetMinutes: 40, source: "coach" };
const T = {
  bekliyor: { ...base, id: "a", date: "2026-12-09", status: "bekliyor" },
  kismen: { ...base, id: "b", date: "2026-12-07", status: "kismen", result: { d: 12, y: 4, b: 9 }, actualMinutes: 35, note: "Son 9 soruya vakit kalmadı." },
  kismenSuresiz: { ...base, id: "c", date: "2026-12-07", status: "kismen", result: { d: 10, y: 2, b: 0 } },
  atlandi: { ...base, id: "d", date: "2026-12-07", type: "konu", targetQuestions: undefined, status: "atlandi" },
  notlu: { ...base, id: "e", date: "2026-12-10", status: "bekliyor", note: "Kitabı okulda unuttum." },
  bosNot: { ...base, id: "f", date: "2026-12-10", status: "bekliyor", note: "   " },
  tamam: { ...base, id: "g", date: "2026-12-07", status: "tamamlandi", result: { d: 20, y: 3, b: 2 }, actualMinutes: 41 },
  ogrencinin: { ...base, id: "h", date: "2026-12-09", status: "bekliyor", source: "self" },
  taslak: { ...base, id: "i", date: "2026-12-14", status: "bekliyor", draft: true, review: ["Ders anlaşılmadı: “Felsefe”"] },
  kaldirilmis: { ...base, id: "j", date: "2026-12-07", status: "atlandi", removedAt: "2026-12-08T10:00:00.000Z" },
};
const editOf = (t, patch = {}) => ({ date: t.date, subject: t.subject, type: t.type, title: t.title, topic: t.topic, description: t.description, targetQuestions: t.targetQuestions, targetMinutes: t.targetMinutes, ...patch });

/* R1 */
{
  const g = "R1 kayıt";
  eq(g, "bekleyen, girişsiz görev: kayıt yok", G.hasStudentRecord(T.bekliyor), false);
  eq(g, "kısmen: kayıt var", G.hasStudentRecord(T.kismen), true);
  eq(g, "atlandı (yalnızca işaret): kayıt var", G.hasStudentRecord(T.atlandi), true);
  eq(g, "bekleyen ama notlu: kayıt var", G.hasStudentRecord(T.notlu), true);
  eq(g, "yalnızca boşluktan oluşan not: kayıt yok", G.hasStudentRecord(T.bosNot), false);
  eq(g, "yalnızca çalışma süresi (0 dk dahil): kayıt var", G.hasStudentRecord({ ...T.bekliyor, actualMinutes: 0 }), true);
  eq(g, "yalnızca sonuç: kayıt var", G.hasStudentRecord({ ...T.bekliyor, result: { d: 1, y: 0, b: 0 } }), true);
}

/* R2 */
{
  const g = "R2 düzenlenebilir";
  eq(g, "bekleyen koç görevi", G.coachCanEdit(T.bekliyor), true);
  eq(g, "kısmen", G.coachCanEdit(T.kismen), true);
  eq(g, "atlandı", G.coachCanEdit(T.atlandi), true);
  eq(g, "taslak", G.coachCanEdit(T.taslak), true);
  eq(g, "tamamlanan: hayır", G.coachCanEdit(T.tamam), false);
  eq(g, "öğrencinin kendi görevi: hayır", G.coachCanEdit(T.ogrencinin), false);
  eq(g, "plandan kaldırılmış: hayır", G.coachCanEdit(T.kaldirilmis), false);
  eq(g, "sil düğmesi: kayıtsız görev silinir", G.coachRemoveKind(T.bekliyor), "sil");
  eq(g, "sil düğmesi: kısmen görev kaldırılır", G.coachRemoveKind(T.kismen), "kaldir");
  eq(g, "sil düğmesi: atlandı görev kaldırılır", G.coachRemoveKind(T.atlandi), "kaldir");
  eq(g, "sil düğmesi: notlu bekleyen görev kaldırılır", G.coachRemoveKind(T.notlu), "kaldir");
  eq(g, "sil düğmesi: taslak silinir", G.coachRemoveKind(T.taslak), "sil");
}

/* R3 */
{
  const g = "R3 kilitler";
  eq(g, "kısmen (süreli, sonuçlu)", G.lockedFields(T.kismen), { date: true, subject: true, type: true, questionsFloor: 25, minutes: false });
  eq(g, "kısmen, süre girilmemiş: süre de kilitli", G.lockedFields(T.kismenSuresiz).minutes, true);
  eq(g, "atlandı: gün, ders, tür kilitli; soru alt sınırı yok", G.lockedFields(T.atlandi), { date: true, subject: true, type: true, questionsFloor: null, minutes: false });
  eq(g, "bekleyen: kilit yok", G.lockedFields(T.bekliyor), { date: false, subject: false, type: false, questionsFloor: null, minutes: false });
  eq(g, "notlu bekleyen: kilit yok (not göreve bağlı kalır)", G.lockedFields(T.notlu), { date: false, subject: false, type: false, questionsFloor: null, minutes: false });
}

/* R4 */
{
  const g = "R4 çakışma";
  const fields = (t, p) => G.coachEditConflicts(t, editOf(t, p)).map((c) => c.field);
  eq(g, "kısmen: başlık, konu, açıklama ve süre değişebilir", fields(T.kismen, { title: "Mol tekrarı", topic: "Mol — eksikler", description: "Son 9 soruyu bitir.", targetMinutes: 50 }), []);
  eq(g, "kısmen: soru sayısı artabilir", fields(T.kismen, { targetQuestions: 30 }), []);
  eq(g, "kısmen: gün değişemez", fields(T.kismen, { date: "2026-12-09" }), ["date"]);
  eq(g, "kısmen: ders değişemez", fields(T.kismen, { subject: "fiz" }), ["subject"]);
  eq(g, "kısmen: tür değişemez (sonuç gizlenirdi)", fields(T.kismen, { type: "konu", targetQuestions: undefined }), ["type", "questions"]);
  eq(g, "kısmen: soru sayısı azalamaz", fields(T.kismen, { targetQuestions: 20 }), ["questions"]);
  eq(g, "kısmen, süre girilmemiş: süre değişemez", fields(T.kismenSuresiz, { targetMinutes: 60 }), ["minutes"]);
  eq(g, "atlandı: konu değişebilir", fields(T.atlandi, { topic: "Mol — yeniden" }), []);
  eq(g, "atlandı: gün değişemez", fields(T.atlandi, { date: "2026-12-11" }), ["date"]);
  eq(g, "notlu bekleyen: gün ve ders değişebilir", fields(T.notlu, { date: "2026-12-11", subject: "fiz" }), []);
  eq(g, "tamamlanan: düzenleme reddedilir", fields(T.tamam, { topic: "x" }), ["task"]);
  eq(g, "öğrencinin görevi: reddedilir", fields(T.ogrencinin, { topic: "x" }), ["task"]);
  eq(g, "kaldırılmış görev: reddedilir", fields(T.kaldirilmis, { topic: "x" }), ["task"]);
  const msg = G.coachEditConflicts(T.kismen, editOf(T.kismen, { targetQuestions: 3 }))[0]?.message ?? "";
  ok(g, "neden metni öğrencinin girdiği sayıyı içermez (paylaşım kapalı olabilir)", !/\b(12|4|9|25)\b/.test(msg), msg);
}

/* R5 */
{
  const g = "R5 uygulama";
  const e = editOf(T.kismen, { title: "Mol tekrarı", topic: "Mol — eksikler", description: "Son 9 soruyu bitir.", targetMinutes: 50 });
  const out = G.applyCoachEdit(T.kismen, e);
  eq(g, "öğrencinin alanları aynen kalır", record(out), record(T.kismen));
  eq(g, "kimlik, öğrenci, kaynak aynı", [out.id, out.studentId, out.source], [T.kismen.id, T.kismen.studentId, T.kismen.source]);
  eq(g, "koçun alanları değişir", [out.title, out.topic, out.description, out.targetMinutes], ["Mol tekrarı", "Mol — eksikler", "Son 9 soruyu bitir.", 50]);
  const d = G.applyCoachEdit(T.taslak, editOf(T.taslak, { subject: "fel" }));
  eq(g, "taslakta “seçim gerekiyor” notu kayıtla kalkar, taslak kalır", [d.review, d.draft], [undefined, true]);
}

/* R6 */
{
  const g = "R6 depo";
  const list = Object.values(T);
  const same = (name, action) => ok(g, name, G.applyCoachAction(list, action) === list, "liste değişti");
  same("kısmen görev silinmez", { type: "task/coachDelete", id: "b" });
  same("atlandı görev silinmez", { type: "task/coachDelete", id: "d" });
  same("notlu bekleyen görev silinmez", { type: "task/coachDelete", id: "e" });
  same("tamamlanan görev silinmez", { type: "task/coachDelete", id: "g" });
  same("öğrencinin görevi silinmez", { type: "task/coachDelete", id: "h" });
  same("tamamlanan görev kaldırılamaz", { type: "task/coachRemove", id: "g", at: "2026-12-08T12:00:00Z" });
  same("öğrencinin görevi kaldırılamaz", { type: "task/coachRemove", id: "h", at: "2026-12-08T12:00:00Z" });
  same("kaydı korumayan düzenleme uygulanmaz", { type: "task/coachEdit", id: "b", edit: editOf(T.kismen, { date: "2026-12-09" }) });
  same("tamamlanan görevin düzenlemesi uygulanmaz", { type: "task/coachEdit", id: "g", edit: editOf(T.tamam, { topic: "x" }) });
  same("olmayan görev", { type: "task/coachDelete", id: "yok" });
  same("kaldırılmamış görevi geri alma bir şey değiştirmez", { type: "task/coachRestore", id: "b" });

  const del = G.applyCoachAction(list, { type: "task/coachDelete", id: "a" });
  eq(g, "kayıtsız bekleyen koç görevi silinir", [del.length, del.some((t) => t.id === "a")], [list.length - 1, false]);
  const delDraft = G.applyCoachAction(list, { type: "task/coachDelete", id: "i" });
  eq(g, "taslak silinir", delDraft.some((t) => t.id === "i"), false);

  const rem = G.applyCoachAction(list, { type: "task/coachRemove", id: "b", at: "2026-12-08T12:00:00Z" });
  const rb = rem.find((t) => t.id === "b");
  eq(g, "kısmen görev kaldırılır: listede kalır, kayıt aynı", [rem.length, rb?.removedAt, record(rb)], [list.length, "2026-12-08T12:00:00Z", record(T.kismen)]);
  const back = G.applyCoachAction(rem, { type: "task/coachRestore", id: "b" });
  const bb = back.find((t) => t.id === "b");
  eq(g, "geri alınır: removedAt kalkar, kayıt aynı", [bb?.removedAt, record(bb)], [undefined, record(T.kismen)]);
  const rem2 = G.applyCoachAction(list, { type: "task/coachRemove", id: "d", at: "2026-12-08T12:00:00Z" });
  eq(g, "atlandı görev kaldırılır, işaret korunur", record(rem2.find((t) => t.id === "d")), record(T.atlandi));

  const ed = G.applyCoachAction(list, { type: "task/coachEdit", id: "d", edit: editOf(T.atlandi, { topic: "Mol — yeniden", targetMinutes: 30 }) });
  const ad = ed.find((t) => t.id === "d");
  eq(g, "atlandı görevin düzenlemesi uygulanır, işaret korunur", [ad?.topic, ad?.targetMinutes, record(ad)], ["Mol — yeniden", 30, record(T.atlandi)]);
}

/* R7 */
{
  const g = "R7 eski anlık görüntü";
  // Koç formu açtığında görev bekliyordu; kaydetmeden önce öğrenci "kısmen" işaretledi ve sonuç, süre, not girdi.
  const snap = T.bekliyor;
  const now = { ...T.bekliyor, status: "kismen", result: { d: 8, y: 2, b: 0 }, actualMinutes: 20, note: "Yarısını yaptım." };
  const list = [now];
  const moved = G.applyCoachAction(list, { type: "task/coachEdit", id: "a", edit: editOf(snap, { date: "2026-12-11" }) });
  ok(g, "öğrenci işaretledikten sonra gün değişikliği reddedilir", moved === list, "uygulandı");
  const fixed = G.applyCoachAction(list, { type: "task/coachEdit", id: "a", edit: editOf(snap, { topic: "Mol — temel" }) });
  eq(g, "kaydı koruyan düzenleme uygulanır ve öğrencinin yeni kaydı kalır", [fixed[0].topic, record(fixed[0])], ["Mol — temel", record(now)]);
  // Bu arada öğrenci görevi tamamladıysa düzenleme hiç uygulanmaz.
  const done = [{ ...T.bekliyor, status: "tamamlandi", actualMinutes: 40 }];
  ok(g, "öğrenci bu arada tamamladıysa düzenleme reddedilir", G.applyCoachAction(done, { type: "task/coachEdit", id: "a", edit: editOf(snap, { topic: "x" }) }) === done, "uygulandı");
  // Öğrenci not yazdıysa "sil" artık silmez.
  const noted = [{ ...T.bekliyor, note: "Soru kitabı bitti." }];
  ok(g, "öğrenci bu arada not yazdıysa silme reddedilir", G.applyCoachAction(noted, { type: "task/coachDelete", id: "a" }) === noted, "silindi");
}

/* R8 */
{
  const g = "R8 dosyayla değiştirme";
  const list = Object.values(T);
  const ids = [...G.importRemovableIds(list, "s1", list.map((t) => t.id))].sort();
  eq(g, "yalnızca kaydı olmayan koç görevleri (bekleyen, boş notlu, taslak)", ids, ["a", "f", "i"]);
  eq(g, "başka öğrencinin görevi seçilmez", [...G.importRemovableIds([{ ...T.bekliyor, studentId: "s2" }], "s1", ["a"])], []);
}

/* R9 */
{
  const g = "R9 rastgele";
  let seed = 20261217;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const STATUSES = ["bekliyor", "bekliyor", "kismen", "atlandi", "tamamlandi"];
  const days = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];
  let tasks = [];
  for (let i = 0; i < 40; i++) {
    const status = pick(STATUSES);
    const type = pick(["soru", "soru", "konu", "tekrar", "deneme"]);
    const q = type === "soru" || type === "deneme" ? 10 + Math.floor(rnd() * 40) : undefined;
    const t = { id: `r${i}`, studentId: "s1", date: pick(days), subject: pick(["mat", "fiz", "kim", "tur"]), type, topic: `Konu ${i}`, targetQuestions: q, targetMinutes: 20 + Math.floor(rnd() * 60), status, source: rnd() < 0.8 ? "coach" : "self" };
    if ((status === "kismen" || status === "tamamlandi") && type === "soru") t.result = { d: Math.floor(rnd() * 10), y: Math.floor(rnd() * 5), b: Math.floor(rnd() * 5) };
    if ((status === "kismen" || status === "tamamlandi") && rnd() < 0.7) t.actualMinutes = 10 + Math.floor(rnd() * 50);
    if (rnd() < 0.3) t.note = `Not ${i}`;
    if (rnd() < 0.15) t.draft = status === "bekliyor" && !t.note ? true : undefined;
    tasks.push(t);
  }
  // Her kaydın ilk hâli: koçun hiçbir işlemi bunu değiştiremez ya da yok edemez.
  const truth = new Map(tasks.filter(G.hasStudentRecord).map((t) => [t.id, JSON.stringify(record(t))]));
  let applied = 0;
  let rejected = 0;
  let firstBad = "";
  for (let n = 0; n < 5000; n++) {
    const t = pick(tasks.length ? tasks : [{ id: "yok" }]);
    const kind = pick(["edit", "edit", "edit", "delete", "remove", "restore"]);
    const edit = editOf(t, {
      date: rnd() < 0.3 ? pick(days) : t.date,
      subject: rnd() < 0.2 ? pick(["mat", "fiz", "kim", "bio"]) : t.subject,
      type: rnd() < 0.15 ? pick(["soru", "konu", "tekrar", "deneme"]) : t.type,
      topic: rnd() < 0.5 ? `Yeni konu ${n}` : t.topic,
      targetQuestions: rnd() < 0.3 ? Math.floor(rnd() * 60) : t.targetQuestions,
      targetMinutes: rnd() < 0.3 ? 5 + Math.floor(rnd() * 100) : t.targetMinutes,
    });
    const action =
      kind === "edit"
        ? { type: "task/coachEdit", id: t.id, edit }
        : kind === "delete"
          ? { type: "task/coachDelete", id: t.id }
          : kind === "remove"
            ? { type: "task/coachRemove", id: t.id, at: `2026-12-08T12:00:${String(n % 60).padStart(2, "0")}Z` }
            : { type: "task/coachRestore", id: t.id };
    const next = G.applyCoachAction(tasks, action);
    if (next === tasks) rejected++;
    else applied++;
    tasks = next;
    for (const [id, rec] of truth) {
      const now = tasks.find((x) => x.id === id);
      if (!now || JSON.stringify(record(now)) !== rec) {
        firstBad ||= `${n}. işlem (${action.type} ${action.id}) sonrası ${id}: ${now ? JSON.stringify(record(now)) : "YOK"} ≠ ${rec}`;
      }
    }
    if (firstBad) break;
  }
  ok(g, `5000 işlemden sonra ${truth.size} kaydın hiçbiri kaybolmadı ya da değişmedi`, !firstBad, firstBad);
  ok(g, `işlemlerin bir kısmı uygulandı, bir kısmı reddedildi (uygulanan ${applied}, reddedilen ${rejected})`, applied > 100 && rejected > 100, `uygulanan ${applied}, reddedilen ${rejected}`);
  const hasDeleted = tasks.length < 40;
  ok(g, "kaydı olmayan görevler silinebildi (kural fazla katı değil)", hasDeleted, `kalan ${tasks.length}`);
}

/* R10 */
{
  const g = "R10 sayımlar";
  const S = await import(new URL("../src/state/selectors.ts", import.meta.url).href);
  const W = S.CURRENT_WEEK;
  const mk = (id, date, status, extra = {}) => ({ ...base, id, date, status, ...extra });
  const tasks = [
    mk("p1", "2026-12-07", "tamamlandi", { result: { d: 20, y: 3, b: 2 }, actualMinutes: 41 }),
    mk("p2", "2026-12-07", "kismen", { result: { d: 12, y: 4, b: 9 }, actualMinutes: 35, note: "Son 9 soruya vakit kalmadı.", removedAt: "2026-12-08T10:00:00.000Z" }),
    mk("p3", "2026-12-07", "atlandi", { note: "Okul gezisi vardı.", removedAt: "2026-12-08T10:05:00.000Z" }),
    mk("p4", "2026-12-07", "bekliyor"),
    mk("p5", "2026-12-09", "bekliyor"),
    mk("p6", "2026-12-14", "bekliyor", { draft: true }),
  ];
  const state = { tasks };
  const ids = (l) => l.map((t) => t.id).join(",");
  eq(g, "hafta başı 7 Aralık (örnek veriyle aynı)", W, "2026-12-07");
  eq(g, "plandaki görevler: kaldırılanlar ve taslak yok", ids(S.studentTasks(state, "s1")), "p1,p4,p5");
  eq(g, "haftanın görevleri", ids(S.tasksInWeek(state, "s1", W)), "p1,p4,p5");
  eq(g, "günün görevleri (7 Aralık)", ids(S.tasksOnDay(state, "s1", "2026-12-07")), "p1,p4");
  const week = S.tasksInWeek(state, "s1", W);
  eq(g, "tamamlanan görev sayısı", S.doneCount(week), 1);
  eq(g, "bugüne kadarki tamamlama oranı (kaldırılanla 0,375 olurdu)", S.weekCompletionSoFar(state, "s1"), 0.5);
  eq(g, "çalışma süresi (kaldırılanla 76 dk olurdu)", S.studyMinutes(week), 41);
  eq(g, "çözülen soru (kaldırılanla 39 olurdu)", S.solvedQuestions(week), 23);
  eq(g, "planlanan süre", S.plannedMinutes(week), 120);
  eq(g, "kaldırılanlar listesi: tarih sırasıyla, kayıtlarıyla", S.removedTasks(state, "s1", W).map((t) => [t.id, record(t)]), [["p2", record(tasks[1])], ["p3", record(tasks[2])]]);
  eq(g, "başka haftanın kaldırılanları listeye girmez", S.removedTasks(state, "s1", "2026-12-14").length, 0);
  eq(g, "depoda (veri indirmenin kaynağı) kaldırılan görevler kayıtlarıyla duruyor", state.tasks.filter((t) => t.removedAt).map(record), [record(tasks[1]), record(tasks[2])]);
  // Denetim: aynı görevlerde removedAt olmasaydı sayılırlardı (testin ayırt edici olduğunu gösterir).
  const plain = { tasks: tasks.map(({ removedAt, ...t }) => t) };
  eq(g, "denetim: removedAt olmasa haftada 5 görev sayılırdı", S.tasksInWeek(plain, "s1", W).length, 5);
}

/* R11 */
{
  const g = "R11 iki kapsam";
  const S = await import(new URL("../src/state/selectors.ts", import.meta.url).href);
  const W = S.CURRENT_WEEK;
  const mk = (id, date, status, extra = {}) => ({ ...base, id, date, status, ...extra });
  // Başlangıç: hiçbir görev kaldırılmamış. q2 kısmen (35 dk, 16 soru, notlu), q3 atlandı (notlu).
  const start = [
    mk("q1", "2026-12-07", "tamamlandi", { result: { d: 20, y: 3, b: 2 }, actualMinutes: 41 }),
    mk("q2", "2026-12-07", "kismen", { result: { d: 12, y: 4, b: 9 }, actualMinutes: 35, note: "Son 9 soruya vakit kalmadı." }),
    mk("q3", "2026-12-08", "atlandi", { note: "Okul gezisi vardı." }),
    mk("q4", "2026-12-08", "bekliyor"),
    mk("q5", "2026-12-14", "bekliyor", { draft: true }),
    mk("q6", "2026-12-07", "tamamlandi", { studentId: "s2", result: { d: 5, y: 0, b: 0 }, actualMinutes: 10 }),
    mk("q7", "2026-12-01", "tamamlandi", { result: { d: 8, y: 2, b: 0 }, actualMinutes: 20, source: "self" }),
  ];
  const ids = (l) => l.map((t) => t.id).join(",");
  const recs = (l) => l.map((t) => [t.id, record(t)]);
  const active = (tasks) => {
    const week = S.tasksInWeek({ tasks }, "s1", W);
    return { ids: ids(week), gorev: week.length, tamamlanan: S.doneCount(week), dk: S.studyMinutes(week), soru: S.solvedQuestions(week), planlananDk: S.plannedMinutes(week) };
  };
  const work = (tasks) => {
    const all = S.workRecords({ tasks }, "s1");
    return { ids: ids(all), dk: S.studyMinutes(all), soru: S.solvedQuestions(all) };
  };
  const at = "2026-12-08T12:00:00.000Z";

  // Çalışma kaydının tanımı
  eq(g, "çalışma kaydı: kaydı olan görevler, tarih sırasıyla; kayıtsız, taslak ve başka öğrencinin görevi yok", ids(S.workRecords({ tasks: start }, "s1")), "q7,q1,q2,q3");
  eq(g, "çalışma kaydı aralıkla: yalnızca o günler (uçlar dahil)", ids(S.workRecords({ tasks: start }, "s1", { start: "2026-12-07", end: "2026-12-07" })), "q1,q2");
  eq(g, "çalışma kaydı aralıkla: kayıt olmayan aralık boş", S.workRecords({ tasks: start }, "s1", { start: "2026-12-09", end: "2026-12-13" }).length, 0);
  const before = recs(S.workRecords({ tasks: start }, "s1"));
  eq(g, "kaldırmadan önce etkin hafta", active(start), { ids: "q1,q2,q3,q4", gorev: 4, tamamlanan: 1, dk: 76, soru: 39, planlananDk: 160 });
  eq(g, "kaldırmadan önce toplam emek (çalışma kaydından)", work(start), { ids: "q7,q1,q2,q3", dk: 96, soru: 49 });

  // Koç kısmen ve atlandı görevi plandan kaldırır.
  const rem1 = G.applyCoachAction(start, { type: "task/coachRemove", id: "q2", at });
  const rem2 = G.applyCoachAction(rem1, { type: "task/coachRemove", id: "q3", at });
  ok(g, "iki kaldırma da uygulandı", rem1 !== start && rem2 !== rem1 && rem2.filter((t) => t.removedAt).length === 2);
  eq(g, "ETKİN PLAN: kaldırılanlar görev sayısına, süreye ve soruya girmez", active(rem2), { ids: "q1,q4", gorev: 2, tamamlanan: 1, dk: 41, soru: 23, planlananDk: 80 });
  eq(g, "ÇALIŞMA KAYDI: kaldırılan görevlerin sonucu, süresi ve notu aynen duruyor", recs(S.workRecords({ tasks: rem2 }, "s1")), before);
  eq(g, "ÇALIŞMA KAYDI: toplam emek kaldırmayla değişmez (35 dk ve 16 soru hâlâ sayılır)", work(rem2), { ids: "q7,q1,q2,q3", dk: 96, soru: 49 });
  eq(g, "iki kapsamın farkı tam olarak kaldırılan görevin emeği", { dk: S.studyMinutes(S.workRecords({ tasks: rem2 }, "s1", { start: W, end: "2026-12-13" })) - active(rem2).dk, soru: S.solvedQuestions(S.workRecords({ tasks: rem2 }, "s1", { start: W, end: "2026-12-13" })) - active(rem2).soru }, { dk: 35, soru: 16 });
  eq(g, "kaldırılanlar listesi (ekran) kaydıyla gösterir", recs(S.removedTasks({ tasks: rem2 }, "s1", W)), [["q2", record(start[1])], ["q3", record(start[2])]]);

  // Geri alma yalnızca etkin planı değiştirir.
  const back = G.applyCoachAction(rem2, { type: "task/coachRestore", id: "q2" });
  eq(g, "geri alınan görev etkin plana ve sayılara döner", active(back), { ids: "q1,q2,q4", gorev: 3, tamamlanan: 1, dk: 76, soru: 39, planlananDk: 120 });
  eq(g, "geri almada çalışma kaydı yine aynı", recs(S.workRecords({ tasks: back }, "s1")), before);

  // Kaydı olmayan görev kaldırılırsa (ya da silinirse) çalışma kaydına hiç girmez.
  const remEmpty = G.applyCoachAction(start, { type: "task/coachRemove", id: "q4", at });
  eq(g, "kaydı olmayan görev kaldırılınca çalışma kaydına girmez", ids(S.workRecords({ tasks: remEmpty }, "s1")), "q7,q1,q2,q3");
  // Başka öğrencinin kaydı karışmaz.
  eq(g, "başka öğrencinin çalışma kaydı ayrı", ids(S.workRecords({ tasks: rem2 }, "s2")), "q6");
}

const pass = results.filter((r) => r.pass).length;
console.log(`\nkayit-koruma: ${pass}/${results.length} geçti`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ pass, total: results.length, results }, null, 2));
process.exit(pass === results.length ? 0 : 1);
