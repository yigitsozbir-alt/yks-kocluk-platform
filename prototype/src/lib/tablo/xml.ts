/**
 * XLSX parçaları için küçük XML okuyucu. Varlık tanımı (DTD) ve dış kaynak çözümlenmez; yalnızca
 * standart beş varlık ile sayısal karakter başvuruları açılır. Ad alanı önekleri atılır ("x:c" → "c").
 */

export interface XmlEl {
  name: string;
  attrs: Record<string, string>;
  children: (XmlEl | string)[];
}

const ENT: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    }
    return ENT[e] ?? m;
  });
}

function local(name: string): string {
  const i = name.indexOf(":");
  return i >= 0 ? name.slice(i + 1) : name;
}

const TOKEN = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<(\/?)([A-Za-z_][\w.:-]*)([^>]*?)(\/?)>|([^<]+)/g;
const ATTR = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

export function parseXml(src: string): XmlEl {
  const root: XmlEl = { name: "#root", attrs: {}, children: [] };
  const stack: XmlEl[] = [root];
  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(src))) {
    const top = stack[stack.length - 1]!;
    if (m[1] !== undefined) {
      top.children.push(m[1]);
    } else if (m[3] !== undefined) {
      const name = local(m[3]);
      if (m[2] === "/") {
        // Kapanış: eşleşen açılışa kadar yığından çık (bozuk iç içelikte toparlanır).
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i]!.name === name) {
            stack.length = i;
            break;
          }
        }
      } else {
        const attrs: Record<string, string> = {};
        ATTR.lastIndex = 0;
        let a: RegExpExecArray | null;
        while ((a = ATTR.exec(m[4] ?? ""))) attrs[a[1]!] = decodeEntities(a[2] ?? a[3] ?? "");
        const el: XmlEl = { name, attrs, children: [] };
        top.children.push(el);
        if (m[5] !== "/") stack.push(el);
      }
    } else if (m[6] !== undefined) {
      top.children.push(decodeEntities(m[6]));
    }
  }
  return root;
}

export function kids(el: XmlEl | undefined, name: string): XmlEl[] {
  if (!el) return [];
  return el.children.filter((c): c is XmlEl => typeof c !== "string" && c.name === name);
}

export function kid(el: XmlEl | undefined, name: string): XmlEl | undefined {
  return kids(el, name)[0];
}

/** Alt ağaçtaki her öğede (derinlik öncelikli) ilk eşleşen. */
export function find(el: XmlEl | undefined, name: string): XmlEl | undefined {
  if (!el) return undefined;
  for (const c of el.children) {
    if (typeof c === "string") continue;
    if (c.name === name) return c;
    const f = find(c, name);
    if (f) return f;
  }
  return undefined;
}

/** Öğenin metni; `skip` adlı alt öğeler (ör. Japonca okunuş "rPh") atlanır. */
export function textOf(el: XmlEl | undefined, skip: string[] = []): string {
  if (!el) return "";
  let s = "";
  for (const c of el.children) {
    if (typeof c === "string") s += c;
    else if (!skip.includes(c.name)) s += textOf(c, skip);
  }
  return s;
}

/** Önekli öznitelik ("r:id") ya da öneksiz ("id") değeri. */
export function attrLocal(el: XmlEl, name: string): string | undefined {
  if (name in el.attrs) return el.attrs[name];
  for (const k of Object.keys(el.attrs)) if (local(k) === name) return el.attrs[k];
  return undefined;
}

export function escXml(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
