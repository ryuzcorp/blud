/// The outlines of Geist (https://vercel.com/font) for the pictures of shared links, which blud draws by itself. Blood cannot read fonts.
import opentype, { type Font } from "opentype.js";
import { readFileSync } from "node:fs";

/// Latin with its extensions, Cyrillic, punctuation and arrows.
const RANGES = [
  [0x20, 0x7e],
  [0xa0, 0x17f],
  [0x400, 0x45f],
  [0x2010, 0x204f],
  [0x2190, 0x2193],
] as const;

/// Pairs of these are moved closer to each other where the font says so. It shows in large type.
const KERNED = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,-_:"];

function load(weight: string): Font {
  const bytes = readFileSync(`node_modules/geist/dist/fonts/geist-sans/Geist-${weight}.ttf`);
  return opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
}

/// A line for each character: its code, its width in thousandths of the size of the font, and its outline as in SVG. After those come
/// lines with `k`, the codes of two characters, and by how much they are moved.
export function outlines(weight: string): string {
  const font = load(weight);
  const scale = 1000 / font.unitsPerEm;
  const lines: string[] = [];
  for (const [from, to] of RANGES) {
    for (let code = from; code <= to; code++) {
      const char = String.fromCodePoint(code);
      if (font.charToGlyphIndex(char) === 0) continue;
      const glyph = font.charToGlyph(char);
      lines.push(`${code} ${Math.round((glyph.advanceWidth ?? 0) * scale)} ${glyph.getPath(0, 0, 1000).toPathData(0)}`);
    }
  }
  for (const left of KERNED) {
    for (const right of KERNED) {
      const moved = Math.round(font.getKerningValue(font.charToGlyph(left), font.charToGlyph(right)) * scale);
      if (moved !== 0) lines.push(`k ${left.codePointAt(0)} ${right.codePointAt(0)} ${moved}`);
    }
  }
  return lines.join("\n");
}
