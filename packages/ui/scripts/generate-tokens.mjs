/**
 * generate-tokens.mjs — 디자인 토큰 → CSS 변수 변환 스크립트 (소유: publisher)
 *
 * 단일 출처(Single Source of Truth): docs/design/tokens.json (소유: designer)
 * 이 스크립트는 tokens.json을 읽어 src/styles/tokens.css 를 생성한다.
 * 생성된 tokens.css 를 직접 수정하지 말 것 — 토큰 변경은 디자이너가 tokens.json 에서 하고,
 * 퍼블리셔가 `pnpm --filter @common-market/ui tokens` 로 재생성한다.
 *
 * 변환 규칙
 * - {a.b.c} 참조는 토큰 트리에서 재귀 해석
 * - { px, rem } 형태 값은 rem 사용 (tokens.json $meta: root 16px 기준)
 * - 키 이름은 camelCase → kebab-case, 접두사 --cm-
 * - color.semantic.* 이 퍼블리셔의 1차 바인딩 대상. 원시 스케일(brand/neutral/status)도
 *   내보내지만 design-system.md 2장 원칙(시맨틱 우선)에 따라 예외적으로만 사용한다.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const tokensPath = resolve(here, "../../../docs/design/tokens.json");
const outPath = resolve(here, "../src/styles/tokens.css");

const tokens = JSON.parse(readFileSync(tokensPath, "utf8"));

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** 토큰 트리에서 "a.b.c" 경로 값 조회 */
function getPath(path) {
  return path.split(".").reduce((node, key) => {
    if (node == null) throw new Error(`토큰 경로 없음: ${path}`);
    return node[key];
  }, tokens);
}

/** 값 해석: {ref} → 재귀 해석, {px,rem} → rem, 숫자/문자 그대로 */
function resolveValue(value) {
  if (typeof value === "string") {
    const m = value.match(/^\{(.+)\}$/);
    if (m) return resolveValue(getPath(m[1]));
    return value;
  }
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object" && "rem" in value) return value.rem;
  throw new Error(`해석 불가 토큰 값: ${JSON.stringify(value)}`);
}

/** 참조 문자열 → var(--cm-...) (textStyle 프리셋용) */
function refToVar(value, prefixMap) {
  if (typeof value === "number") return String(value);
  const m = String(value).match(/^\{(.+)\}$/);
  if (!m) return resolveValue(value);
  const path = m[1];
  for (const [from, to] of Object.entries(prefixMap)) {
    if (path.startsWith(from)) {
      return `var(--cm-${to}-${kebab(path.slice(from.length))})`;
    }
  }
  return resolveValue(value);
}

/** 객체를 평탄화하여 CSS 변수 라인 배열로 */
function emitGroup(obj, varPrefix, lines) {
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith("$")) continue;
    if (value && typeof value === "object" && !("px" in value) && !("rem" in value)) {
      emitGroup(value, `${varPrefix}-${kebab(key)}`, lines);
    } else {
      lines.push(`  ${varPrefix}-${kebab(key)}: ${resolveValue(value)};`);
    }
  }
}

const lines = [];

lines.push("  /* --- color: 원시 스케일 (시맨틱 우선 — 예외 사용 시 design-system.md에 사례 등록) --- */");
emitGroup(tokens.color.brand, "--cm-color-brand", lines);
emitGroup(tokens.color.neutral, "--cm-color-neutral", lines);
emitGroup(tokens.color.status, "--cm-color-status", lines);

lines.push("");
lines.push("  /* --- color: 시맨틱 (퍼블리셔 1차 바인딩 대상) --- */");
for (const group of ["text", "bg", "border", "action", "feedback", "badge"]) {
  emitGroup(tokens.color.semantic[group], `--cm-color-${kebab(group)}`, lines);
}

lines.push("");
lines.push("  /* --- typography --- */");
emitGroup(tokens.typography.fontFamily, "--cm-font-family", lines);
emitGroup(tokens.typography.fontWeight, "--cm-font-weight", lines);
emitGroup(tokens.typography.fontSize, "--cm-font-size", lines);
emitGroup(tokens.typography.lineHeight, "--cm-line-height", lines);

lines.push("");
lines.push("  /* --- spacing (4px 배수, rem) --- */");
emitGroup(tokens.spacing, "--cm-space", lines);

lines.push("");
lines.push("  /* --- radius --- */");
emitGroup(tokens.radius, "--cm-radius", lines);

lines.push("");
lines.push("  /* --- shadow --- */");
emitGroup(tokens.shadow, "--cm-shadow", lines);

lines.push("");
lines.push("  /* --- size --- */");
emitGroup(tokens.size.control, "--cm-size-control", lines);
emitGroup(tokens.size.container, "--cm-container", lines);

lines.push("");
lines.push("  /* --- motion --- */");
emitGroup(tokens.motion.duration, "--cm-duration", lines);
emitGroup(tokens.motion.easing, "--cm-easing", lines);
emitGroup(tokens.motion.spinner, "--cm-spinner", lines);

lines.push("");
lines.push("  /* --- z-index --- */");
emitGroup(tokens.zIndex, "--cm-z", lines);

/* textStyle 프리셋 → .cm-text-* 클래스 */
const prefixMap = {
  "typography.fontSize.": "font-size",
  "typography.fontWeight.": "font-weight",
  "typography.lineHeight.": "line-height",
};
const presetLines = [];
for (const [name, style] of Object.entries(tokens.typography.textStyle)) {
  if (name.startsWith("$")) continue;
  presetLines.push(
    `.cm-text-${kebab(name)} {`,
    `  font-size: ${refToVar(style.size, prefixMap)};`,
    `  font-weight: ${refToVar(style.weight, prefixMap)};`,
    `  line-height: ${refToVar(style.lineHeight, prefixMap)};`,
    `}`
  );
}

const header = `/*
 * tokens.css — 자동 생성 파일. 직접 수정 금지.
 * 단일 출처: docs/design/tokens.json (v${tokens.$meta.version}, ${tokens.$meta.date})
 * 재생성: packages/ui/scripts/generate-tokens.mjs  (pnpm --filter @common-market/ui tokens)
 */`;

const css = `${header}
:root {
${lines.join("\n")}
}

/* --- textStyle 프리셋 (tokens.json typography.textStyle) --- */
${presetLines.join("\n")}
`;

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, css, "utf8");
console.log(`generated: ${outPath}`);
