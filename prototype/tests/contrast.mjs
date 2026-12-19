import fs from "node:fs";
// Faz 1.2: renk token'ları src/styles/tokens.css içinde. Ayrıntılı denetim: tests/tokens.mjs
const css = fs.readFileSync(process.argv[2] ?? "src/styles/tokens.css", "utf8");
function block(sel) {
  const i = css.indexOf(sel + " {"); const j = css.indexOf("\n}", i);
  const vars = {}; for (const m of css.slice(i, j).matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)) vars[m[1]] = m[2];
  return vars;
}
const L = (hex) => { const c = [1,3,5].map(k => parseInt(hex.slice(k,k+2),16)/255).map(v => v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
const ratio = (a,b) => { const x=L(a), y=L(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
const light = block(":root"); const dark = { ...light, ...block(".dark") };
const checks = [];
const T = (fg,bgs,min) => bgs.forEach(bg => checks.push([fg,bg,min]));
T("text-primary",["bg-canvas","bg-surface","bg-subtle","bg-surface-raised","bg-hover"],4.5);
T("text-secondary",["bg-canvas","bg-surface","bg-subtle","bg-surface-raised"],4.5);
T("text-muted",["bg-canvas","bg-surface","bg-subtle","bg-surface-raised"],4.5);
T("text-link",["bg-surface","bg-canvas"],4.5);
T("text-inverse",["bg-inverse"],4.5);
T("action-primary-fg",["action-primary","action-primary-hover","action-primary-active"],4.5);
T("action-primary-subtle-fg",["action-primary-subtle"],4.5);
T("text-muted",["action-primary-subtle"],4.5);
T("action-secondary-fg",["action-secondary","action-secondary-hover","action-secondary-active"],4.5);
T("action-danger-fg",["action-danger","action-danger-hover","action-danger-active"],4.5);
T("action-primary",["bg-surface","bg-canvas"],3);
T("border-strong",["bg-surface","bg-canvas","bg-subtle"],3);
T("focus-ring",["bg-surface","bg-canvas","bg-subtle"],3);
for (const f of ["success","warning","danger","info"]) { T(`feedback-${f}`,[`feedback-${f}-bg`,"bg-surface","bg-canvas"],4.5); T(`feedback-${f}-solid`,["bg-surface"],3); }
for (const c of ["student","coach","org","guardian"]) T(`context-${c}`,[`context-${c}-bg`,"bg-surface","bg-canvas","bg-subtle"],4.5);
for (const s of ["mat","geo","fiz","kim","bio","tur","tar","cog","other"]) T(`subject-${s}`,["bg-surface","bg-canvas","bg-subtle"],4.5);
for (const s of ["chart-series-1","chart-series-2","chart-series-3","chart-series-4","chart-series-5","chart-neutral"]) T(s,["bg-surface"],3);
T("chart-axis",["bg-surface"],4.5);
T("chart-series-1-muted",["bg-surface","bg-surface-raised","bg-canvas"],3); // Faz 1.2.1: geçmiş dönem çubuğu (WCAG 1.4.11)
T("feedback-solid-fg",["feedback-success-solid"],3);
let fails = 0;
for (const [name, v] of [["AÇIK", light], ["KOYU", dark]]) {
  let low = [];
  for (const [fg,bg,min] of checks) { const r = ratio(v[fg], v[bg]); if (r < min) { fails++; low.push(`  ✗ ${fg} / ${bg}: ${r.toFixed(2)} < ${min}`); } }
  const all = checks.map(([fg,bg,min]) => ratio(v[fg],v[bg]));
  console.log(`${name}: ${checks.length} çift, en düşük ${Math.min(...all).toFixed(2)}, başarısız ${low.length}`); low.forEach(l => console.log(l));
}
process.exitCode = fails ? 1 : 0;
