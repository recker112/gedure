const UNORDERED_RE = /^[-*]\s+(.*)$/;
const ORDERED_RE = /^\d+\.\s+(.*)$/;
const HEADING_RE = /^(#{1,3})\s+(.*)$/;
const QUOTE_RE = /^>\s?(.*)$/;

/**
 * Valida que una URL sea segura: solo `http://`, `https://` o ruta relativa
 * interna `/` (rechazando protocol-relative `//`, `javascript:`, `data:`, etc.).
 */
export function isSafeUrl(raw) {
  if (typeof raw !== "string") return false;
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/^[\s\u0000-\u001F\u007F]+|[\s\u0000-\u001F\u007F]+$/g, "");
  if (!cleaned) return false;
  if (cleaned.startsWith("/")) {
    return !cleaned.startsWith("//");
  }
  return /^https?:\/\//i.test(cleaned);
}

/**
 * Divide un documento Markdown básico en bloques estructurados.
 */
export function parseMarkdownBlocks(markdown) {
  const lines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const headingMatch = HEADING_RE.exec(line);
    if (headingMatch) {
      blocks.push({ type: "heading", level: headingMatch[1].length, text: headingMatch[2] });
      i += 1;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const items = [];
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        items.push(QUOTE_RE.exec(lines[i])[1]);
        i += 1;
      }
      blocks.push({ type: "quote", lines: items });
      continue;
    }

    if (UNORDERED_RE.test(line)) {
      const items = [];
      while (i < lines.length && UNORDERED_RE.test(lines[i])) {
        items.push(UNORDERED_RE.exec(lines[i])[1]);
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (ORDERED_RE.test(line)) {
      const items = [];
      while (i < lines.length && ORDERED_RE.test(lines[i])) {
        items.push(ORDERED_RE.exec(lines[i])[1]);
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const paragraph = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !HEADING_RE.test(lines[i]) &&
      !QUOTE_RE.test(lines[i]) &&
      !UNORDERED_RE.test(lines[i]) &&
      !ORDERED_RE.test(lines[i])
    ) {
      paragraph.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", lines: paragraph });
  }

  return blocks;
}
