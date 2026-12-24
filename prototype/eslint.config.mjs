import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

/*
 * Bir öğrencinin verisini kimin görebileceği tek yerde sorulur: src/state/access.ts. Paylaşım izinleri ekranlarda
 * yeniden yorumlanırsa koşullardan biri (ilişki bitti mi, veli onayı bekliyor mu) er geç unutulur.
 */
const readsScopes = ["MemberExpression[property.name='scopes']", "MemberExpression[property.value='scopes']", "ObjectPattern > Property[key.name='scopes']"].map((selector) => ({
  selector,
  message: "Paylaşım izinlerini doğrudan okuma; can(), access() ya da coachAccess() kullan (src/state/access.ts).",
}));
const skipsAccess = [
  { selector: "MemberExpression[property.name=/^(lastActivity|weekHistory)$/]", message: "Koç ekranında öğrencinin etkinliğini ve geçmişini useCoachRows() ile al; paylaşım kapalıysa boş gelir." },
  { selector: "ImportSpecifier[imported.name='examsOf']", message: "examsOf izin sormaz; koç ekranında visibleExams() kullan." },
];

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { files: ["src/**/*.{ts,tsx}"], ignores: ["src/state/access.ts", "src/data/**"], rules: { "no-restricted-syntax": ["error", ...readsScopes] } },
  { files: ["src/components/coach/**/*.{ts,tsx}"], rules: { "no-restricted-syntax": ["error", ...readsScopes, ...skipsAccess] } },
  { ignores: ["node_modules/**", ".next/**", ".next-normal/**", "out/**", "onizleme-cikti/**", "next-env.d.ts", "tests/**", "scripts/**"] },
];

export default eslintConfig;
