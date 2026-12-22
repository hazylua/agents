import { DEFAULT_IGNORE, matchesAny } from "./comments.mjs";
import { literalsIn, PLACEHOLDER } from "./literals.mjs";
import { addedLines } from "./patch.mjs";

const LANGUAGES = {
  ts: "script",
  mts: "script",
  js: "script",
  mjs: "script",
  tsx: "jsx",
  jsx: "jsx",
  astro: "astro",
  html: "html",
  rs: "rust",
};

const TESTS = ["**/*.test.*", "**/*.spec.*", "**/*.d.ts", "**/*.config.*", "**/build.rs", "**/tests.rs", "**/test/**", "**/tests/**", "**/e2e/**"];

const TEXT_NAMES = new Set(
  "alt aria-label aria-description aria-placeholder aria-roledescription aria-valuetext ariaLabel caption description emptyText heading helpText hint innerText label legend message note placeholder subtitle textContent title tooltip".split(" "),
);
const CODE_NAMES = new Set(
  "class className style id href src d viewBox pattern accept media sizes srcset integrity".split(" "),
);
const TEXT_CALLS = new Set("alert confirm prompt createTextNode setStatus label button heading small_button checkbox field fieldset segmented sidebar text_input dialog on_hover_text with_title".split(" "));
const DEVELOPER_CALL =
  /(?:^|\.)(?:\w*Error|(?:console|log|logger|tracing)\.\w+|(?:debug|info|warn|error|trace|panic|anyhow|bail|ensure|unreachable|todo|unimplemented|assert\w*|debug_assert\w*|e?println?|writeln)!|context|with_context|describe|expect|expect_err|querySelector(?:All)?|closest|matches|prepare)$/;
const SQL = /^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|WITH|PRAGMA|BEGIN)\b/;
const MESSAGE_KEY = /^[\w-]+(?:\.[\w-]+)+$/;
const HAS_WORD = /\p{L}{2,}/u;
const LOWERCASE_WORD = /(?:^|[\s(])\p{Ll}[\p{Ll}'’]+(?=[\s.,:;!?…)]|$)/u;
const STYLE_RULE = /\{[^{}]*:[^{}]*;[^{}]*\}/;
const FILE_OR_HOST = /^[\w-]+(?:\.[\w-]+)+$/;
const HAS_TAG = /<\/[a-z][\w-]*>|<[a-z][\w-]*(?:\s[^<>]*=[^<>]*|\s*\/)>/i;

const languageOf = (filename) => LANGUAGES[filename.split(".").pop()?.toLowerCase() ?? ""];
const withoutEntities = (text) => text.replace(/&#?\w+;/g, " ");
const collapse = (text) => text.replace(/\s+/g, " ").trim();

function isSentence(text) {
  if (SQL.test(text) || /[{}=;|\\<>]|\/\//.test(text)) return false;
  if (!/^["'“(]?(?:\p{Lu}|\uFFFC[ ,:.])/u.test(text)) return false;
  return text.includes(" ") && LOWERCASE_WORD.test(text.slice(1));
}

function isText(literal, text) {
  if (!HAS_WORD.test(text) || STYLE_RULE.test(text) || FILE_OR_HOST.test(text)) return false;
  if (literal.kind === "text") return true;
  if (literal.calls.some((call) => DEVELOPER_CALL.test(call))) return false;
  if (literal.isNameQuoted && MESSAGE_KEY.test(literal.name)) return false;
  const name = literal.name.split(".").pop();
  if (CODE_NAMES.has(name)) return false;
  const isCapitalized = /^["'“(]?\p{Lu}(?!\p{Lu}+(?:_|$))/u.test(text);
  if (TEXT_NAMES.has(name) || TEXT_CALLS.has(literal.calls[0]?.split(".").pop())) {
    return isCapitalized || (text.includes(" ") && LOWERCASE_WORD.test(text));
  }
  return literal.kind === "string" && isSentence(text);
}

function textsIn(literal, language) {
  if (literal.kind !== "string" || language === "rust" || !HAS_TAG.test(literal.text)) {
    const text = language === "rust" ? literal.text.replace(/\{[^{}]*\}/g, PLACEHOLDER) : withoutEntities(literal.text);
    return isText(literal, collapse(text)) ? [{ text: collapse(text), start: literal.start, end: literal.end }] : [];
  }
  const at = (offset) => literal.offsets?.[offset] ?? literal.start + 1 + offset;
  return literalsIn(literal.text, "html").flatMap((inner) =>
    textsIn(inner, "html").map((found) => ({ ...found, start: at(found.start), end: at(found.end - 1) + 1 })),
  );
}

function lineFinder(source) {
  const breaks = [...source.matchAll(/\n/g)].map((match) => match.index);
  return (offset) => {
    let low = 0;
    let high = breaks.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (breaks[middle] < offset) low = middle + 1;
      else high = middle;
    }
    return low + 1;
  };
}

export function hardCodedText(source, filename) {
  const language = languageOf(filename);
  if (!language) return [];
  const lineAt = lineFinder(source);
  return literalsIn(source, language)
    .flatMap((literal) => textsIn(literal, language))
    .sort((a, b) => a.start - b.start)
    .map(({ text, start, end }) => ({
      line: lineAt(start),
      endLine: lineAt(Math.max(start, end - 1)),
      text: text.replaceAll(PLACEHOLDER, "{…}"),
    }));
}

export function canHoldText(file, { messages = [], ignore = [] } = {}) {
  return (
    file.status !== "removed" &&
    Boolean(languageOf(file.filename)) &&
    !matchesAny(file.filename, [...DEFAULT_IGNORE, ...TESTS, ...messages, ...ignore])
  );
}

export function hardCodedProblems(file, source) {
  const added = new Set(addedLines(file.patch).map(({ line }) => line));
  return hardCodedText(source, file.filename)
    .filter(({ line, endLine }) => {
      for (let l = line; l <= endLine; l++) if (added.has(l)) return true;
      return false;
    })
    .map((found) => ({ file: file.filename, ...found }));
}
