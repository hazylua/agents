export const PLACEHOLDER = "\uFFFC";

const VOID_OR_RAW = new Set(["script", "style"]);
const NOT_PROSE_TAGS = new Set(["code", "kbd", "pre", "samp", "var", "svg", "math"]);
const VOID_TAGS = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const BEFORE_EXPRESSION = new Set("return typeof case in of delete void throw new else do await yield default extends".split(" "));
const IDENTIFIER = /[\p{L}\p{N}_$]/u;
const CLOSER = { "(": ")", "[": "]", "{": "}" };

const newFrame = (open, call = "", outer = null) => ({ open, call, outer, key: "", isKeyQuoted: false, ternaries: 0 });

function callsAround(frame) {
  const calls = [];
  for (let f = frame; f; f = f.outer) {
    if (f.call) calls.push(f.call);
    if (f.open === "{" && !f.isBody) break;
  }
  return calls;
}

function scanner(source, { jsx = false, rust = false } = {}) {
  const found = [];
  const emit = (literal) => found.push(literal);

  function skipTo(end, from) {
    const at = source.indexOf(end, from);
    return at === -1 ? source.length : at + end.length;
  }

  function skipBlockComment(from) {
    if (!rust) return skipTo("*/", from + 2);
    let depth = 0;
    let i = from;
    do {
      if (source.startsWith("/*", i)) {
        depth++;
        i += 2;
      } else if (source.startsWith("*/", i)) {
        depth--;
        i += 2;
      } else i++;
    } while (depth && i < source.length);
    return i;
  }

  function readQuoted(from) {
    const quote = source[from];
    let text = "";
    let i = from + 1;
    while (i < source.length && source[i] !== quote) {
      if (source[i] === "\\") {
        if (source[i + 1] === "\n") {
          i += 2;
          while (rust && /\s/.test(source[i] ?? "")) i++;
          continue;
        }
        const escaped = source[i + 1] ?? "";
        text += /[nrt]/.test(escaped) ? " " : escaped;
        i += 2;
      } else if (source[i] === "\n" && !rust) break;
      else text += source[i++];
    }
    return { text, end: i + 1 };
  }

  function readTemplate(from, frame) {
    let text = "";
    let i = from + 1;
    const offsets = [];
    while (i < source.length && source[i] !== "`") {
      if (source.startsWith("${", i)) {
        const end = readCode(i + 2, "}", newFrame("(", "", frame));
        offsets.push(i);
        text += PLACEHOLDER;
        i = end;
        continue;
      }
      offsets.push(i);
      if (source[i] === "\\") {
        text += /[nrt]/.test(source[i + 1]) ? " " : (source[i + 1] ?? "");
        i += 2;
      } else text += source[i++];
    }
    return { text, end: i + 1, offsets };
  }

  function readRegex(from) {
    let inClass = false;
    let i = from + 1;
    while (i < source.length && source[i] !== "\n") {
      if (source[i] === "\\") i++;
      else if (source[i] === "[") inClass = true;
      else if (source[i] === "]") inClass = false;
      else if (source[i] === "/" && !inClass) break;
      i++;
    }
    i++;
    while (/[a-z]/.test(source[i] ?? "")) i++;
    return i;
  }

  function readRustQuote(from) {
    const char = source.slice(from).match(/^'(?:\\(?:u\{[^}]*\}|x..|.)|[^\\'])'/su);
    return char ? from + char[0].length : from + 1;
  }

  function skipRustAttribute(from) {
    let depth = 0;
    let i = from + 1;
    while (i < source.length) {
      if (source[i] === '"') {
        i = readQuoted(i).end;
        continue;
      }
      if (source[i] === "[") depth++;
      if (source[i] === "]" && --depth === 0) return i + 1;
      i++;
    }
    return i;
  }

  function emitString(text, start, end, frame, offsets) {
    emit({ kind: "string", name: frame.key, isNameQuoted: frame.isKeyQuoted, calls: callsAround(frame), text, start, end, offsets });
  }

  function readCode(from, until, outerFrame = null) {
    let frame = outerFrame ?? newFrame("");
    const base = frame;
    let i = from;
    let previous = "";
    let chain = "";
    let isTestCode = false;
    const significant = (token) => {
      previous = token;
    };
    const expectsExpression = () =>
      previous === "" || BEFORE_EXPRESSION.has(previous) || /^[^\p{L}\p{N}_$)\]}"]/u.test(previous);

    while (i < source.length) {
      const char = source[i];
      if (/\s/.test(char)) {
        i++;
        continue;
      }
      if (source.startsWith("//", i)) {
        i = skipTo("\n", i);
        continue;
      }
      if (source.startsWith("/*", i)) {
        i = skipBlockComment(i);
        continue;
      }
      if (rust && char === "#" && /^#!?\[/.test(source.slice(i, i + 3))) {
        const end = skipRustAttribute(i);
        if (/^#\[(cfg\(test\)|test)\]/.test(source.slice(i, end))) isTestCode = true;
        i = end;
        continue;
      }
      const raw = rust && source.slice(i, i + 12).match(/^b?r(#*)"/);
      if (raw) {
        const start = i + raw[0].length;
        const end = skipTo(`"${raw[1]}`, start);
        if (!isTestCode) emitString(source.slice(start, end - raw[1].length - 1), i, end, frame);
        i = end;
        significant('"');
        continue;
      }
      if (char === '"' || (char === "'" && !rust)) {
        const { text, end } = readQuoted(i);
        const isKey = /^\s*:/.test(source.slice(end, end + 8)) && frame.open === "{" && !frame.ternaries;
        if (!isTestCode && !isKey) emitString(text, i, end, frame);
        chain = "";
        i = end;
        significant('"');
        if (isKey) {
          previous = "key";
          chain = text;
        }
        continue;
      }
      if (char === "'") {
        i = readRustQuote(i);
        significant('"');
        continue;
      }
      if (char === "`" && !rust) {
        const { text, end, offsets } = readTemplate(i, frame);
        emitString(text, i, end, frame, offsets);
        i = end;
        significant('"');
        continue;
      }
      if (char === "/" && !rust && expectsExpression()) {
        i = readRegex(i);
        significant('"');
        continue;
      }
      if (jsx && char === "<" && expectsExpression() && /^<(>|[\p{L}])/u.test(source.slice(i, i + 2))) {
        const isGeneric = /^<\p{L}[\w$]*\s*(,|extends\b)/u.test(source.slice(i, i + 80));
        if (!isGeneric) {
          i = readElement(i, frame);
          significant(")");
          continue;
        }
      }
      if (IDENTIFIER.test(char)) {
        let end = i;
        while (end < source.length && IDENTIFIER.test(source[end])) end++;
        const word = source.slice(i, end);
        chain = previous === "." ? `${chain}.${word}` : word;
        i = end;
        if (rust && source[i] === "!" && source[i + 1] !== "=") {
          chain += "!";
          i++;
        }
        significant(word);
        continue;
      }
      if (until && char === until && frame === base) return i + 1;
      if (CLOSER[char]) {
        const isCall = char === "(" && !expectsExpression();
        const call = isCall || (rust && chain.endsWith("!")) ? chain : "";
        const isBody = char === "{" && (previous === ">" || previous === "|" || previous === ")");
        frame = { ...newFrame(char, call, frame), isBody, key: char === "{" ? "" : frame.key, wasTest: isTestCode };
        i++;
        chain = "";
        significant(char);
        continue;
      }
      if (char === ")" || char === "]" || char === "}") {
        if (frame !== base && frame.outer) {
          const closed = frame;
          frame = frame.outer;
          if (closed.open === "{" && closed.wasTest && !frame.wasTest) isTestCode = false;
          if (closed.open === "{") frame.ternaries = frame.open === "{" || frame.open === "" ? 0 : frame.ternaries;
        }
        i++;
        if (char !== ")") chain = "";
        significant(char);
        continue;
      }
      if (source.startsWith("?.", i)) {
        i += 2;
        significant(".");
        continue;
      }
      if (source.startsWith("??", i)) {
        i += 2;
        significant("?");
        continue;
      }
      if (source.startsWith("::", i)) {
        i += 2;
        significant(".");
        continue;
      }
      if (/^(=>|==|!=|<=|>=|&&|\|\|)/.test(source.slice(i, i + 2))) {
        i += 2;
        significant(source[i - 1]);
        continue;
      }
      if (char === "?" && !rust && !/^\?\s*[:,)]/.test(source.slice(i, i + 4))) frame.ternaries++;
      else if (char === ":" && frame.ternaries) frame.ternaries--;
      else if (char === ":" || char === "=") {
        frame.key = chain;
        frame.isKeyQuoted = previous === "key";
      }
      else if (char === "," || char === ";") {
        frame.key = frame.open === "(" || frame.open === "[" ? (frame.outer?.key ?? "") : "";
        frame.isKeyQuoted = false;
        frame.ternaries = 0;
        if (char === ";" && frame.open !== "(") isTestCode = isTestCode && Boolean(frame.wasTest);
      }
      i++;
      significant(char);
    }
    return i;
  }

  function readTag(from, { braces, frame }) {
    let i = from + 1;
    const name = source.slice(i).match(/^[^\s/>]*/)[0];
    let isProse = !NOT_PROSE_TAGS.has(name.toLowerCase());
    i += name.length;
    while (i < source.length) {
      const char = source[i];
      if (char === ">") return { name, isProse, end: i + 1, closed: false };
      if (source.startsWith("/>", i)) return { name, isProse, end: i + 2, closed: true };
      if (braces && source.startsWith("/*", i)) {
        i = skipTo("*/", i);
        continue;
      }
      if (braces && source.startsWith("//", i)) {
        i = skipTo("\n", i);
        continue;
      }
      if (braces && char === "{") {
        i = readCode(i + 1, "}", newFrame("(", "", frame));
        continue;
      }
      const attribute = source.slice(i, i + 200).match(/^[^\s=/>{"']+/)?.[0];
      if (!attribute) {
        i++;
        continue;
      }
      i += attribute.length;
      const equals = source.slice(i).match(/^\s*=\s*/);
      if (!equals) continue;
      i += equals[0].length;
      const quote = source[i];
      if (braces && quote === "{") i = readCode(i + 1, "}", { ...newFrame("(", "", frame), key: attribute });
      else if (braces && quote === "`") {
        const { text, end, offsets } = readTemplate(i, frame);
        emit({ kind: "attribute", name: attribute, calls: [], text, start: i, end, offsets });
        i = end;
      } else if (quote === '"' || quote === "'") {
        const end = skipTo(quote, i + 1);
        if (attribute === "translate" && source.slice(i + 1, end - 1) === "no") isProse = false;
        emit({ kind: "attribute", name: attribute, calls: [], text: source.slice(i + 1, end - 1), start: i, end });
        i = end;
      } else i += source.slice(i).match(/^[^\s>]*/)[0].length;
    }
    return { name, isProse, end: i, closed: true };
  }

  function readElement(from, frame) {
    const tag = readTag(from, { braces: true, frame });
    return tag.closed ? tag.end : readMarkup(tag.end, { braces: true, frame, tags: [tag] });
  }

  function readMarkup(from, { braces, frame = null, tags = [] }) {
    const nested = tags.length > 0;
    let i = from;
    let text = "";
    let start = i;
    const flush = () => {
      if (text.trim() && tags.every((tag) => tag.isProse)) {
        const lead = text.length - text.trimStart().length;
        emit({ kind: "text", name: "", calls: [], text: text.trim(), start: start + lead, end: i });
      }
      text = "";
    };
    while (i < source.length) {
      if (source.startsWith("<!--", i)) {
        flush();
        i = skipTo("-->", i);
        start = i;
        continue;
      }
      if (source.startsWith("</", i)) {
        flush();
        const name = source.slice(i + 2).match(/^[^\s>]*/)[0];
        i = skipTo(">", i);
        start = i;
        const at = tags.findLastIndex((tag) => tag.name === name);
        if (at !== -1) tags.length = at;
        if (nested && tags.length === 0) return i;
        continue;
      }
      if (/^<([\p{L}!>])/u.test(source.slice(i, i + 2))) {
        flush();
        const tag = readTag(i, { braces, frame });
        i = tag.end;
        const name = tag.name.toLowerCase();
        if (!tag.closed && VOID_OR_RAW.has(name)) {
          const close = source.toLowerCase().indexOf(`</${name}`, i);
          const end = close === -1 ? source.length : close;
          if (name === "script" && !/\btype=["']?(application|importmap)/.test(source.slice(start, i))) {
            found.push(...shifted(literalsIn(source.slice(i, end), "script"), i));
          }
          i = skipTo(">", end);
        } else if (!tag.closed && !name.startsWith("!") && !VOID_TAGS.has(name)) {
          tags.push(tag);
        }
        start = i;
        continue;
      }
      if (braces && source[i] === "{") {
        flush();
        i = readCode(i + 1, "}", newFrame("(", "", frame));
        start = i;
        continue;
      }
      text += source[i++];
    }
    flush();
    return i;
  }

  return { found, readCode, readMarkup };
}

const shifted = (literals, by) =>
  literals.map((literal) => ({ ...literal, start: literal.start + by, end: literal.end + by, offsets: literal.offsets?.map((o) => o + by) }));

export function literalsIn(source, language) {
  if (language === "astro") {
    const frontmatter = source.match(/^\s*---\n([\s\S]*?)\n---/);
    const bodyStart = frontmatter?.[0].length ?? 0;
    const scan = scanner(source, { jsx: true });
    scan.readMarkup(bodyStart, { braces: true });
    const codeStart = frontmatter ? source.indexOf("---") + 3 : 0;
    const code = frontmatter ? shifted(literalsIn(source.slice(codeStart, bodyStart - 3), "script"), codeStart) : [];
    return [...code, ...scan.found];
  }
  const scan = scanner(source, { jsx: language === "jsx", rust: language === "rust" });
  if (language === "html") scan.readMarkup(0, { braces: false });
  else scan.readCode(0, "");
  return scan.found;
}
