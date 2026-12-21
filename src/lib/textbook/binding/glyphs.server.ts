import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * 교재 글꼴(Noto Sans KR TTF — 지면의 `TextbookPretendard`)에 글자가 있는지 — 글꼴 파일의 cmap 을 직접 읽는다.
 *
 * 표지 펼침에 원장님이 적는 글(연락처 · 소개 글)이 든다. 글꼴에 없는 글자는 운영 Chromium(Linux)에서 빈 네모로,
 * macOS 에서는 기기 글꼴(이름 없는 Type3)로 찍혔다(2026-12-21 실측 — «○»). PDF 를 찍기 전에 가른다.
 */
export function ttfCodepointTest(font: Uint8Array): (code: number) => boolean {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const sfnt = view.getUint32(0);
  if (sfnt !== 0x00010000 && sfnt !== 0x4f54544f)
    throw new Error("TrueType · OpenType 글꼴이 아닙니다.");
  const numTables = view.getUint16(4);
  let cmap = -1;
  for (let i = 0; i < numTables; i++) {
    const record = 12 + i * 16;
    const tag = String.fromCharCode(...font.subarray(record, record + 4));
    if (tag === "cmap") cmap = view.getUint32(record + 8);
  }
  if (cmap < 0) throw new Error("글꼴에 cmap 표가 없습니다.");
  const subtables = view.getUint16(cmap + 2);
  let format12 = -1;
  let format4 = -1;
  for (let i = 0; i < subtables; i++) {
    const record = cmap + 4 + i * 8;
    const platform = view.getUint16(record);
    const encoding = view.getUint16(record + 2);
    const offset = cmap + view.getUint32(record + 4);
    const format = view.getUint16(offset);
    const unicode =
      platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode) continue;
    if (format === 12 && format12 < 0) format12 = offset;
    if (format === 4 && format4 < 0) format4 = offset;
  }
  if (format12 >= 0) {
    const groups = view.getUint32(format12 + 12);
    const ranges: number[] = [];
    for (let i = 0; i < groups; i++) {
      const group = format12 + 16 + i * 12;
      if (view.getUint32(group + 8) === 0) continue;
      ranges.push(view.getUint32(group), view.getUint32(group + 4));
    }
    return (code) => {
      let lo = 0;
      let hi = ranges.length / 2 - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (code < ranges[mid * 2]) hi = mid - 1;
        else if (code > ranges[mid * 2 + 1]) lo = mid + 1;
        else return true;
      }
      return false;
    };
  }
  if (format4 < 0) throw new Error("글꼴에 유니코드 cmap 이 없습니다.");
  const segments = view.getUint16(format4 + 6) / 2;
  const ends = format4 + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const rangeOffsets = deltas + segments * 2;
  return (code) => {
    if (code > 0xffff) return false;
    for (let i = 0; i < segments; i++) {
      if (code > view.getUint16(ends + i * 2)) continue;
      const start = view.getUint16(starts + i * 2);
      if (code < start) return false;
      const delta = view.getUint16(deltas + i * 2);
      const rangeOffset = view.getUint16(rangeOffsets + i * 2);
      if (!rangeOffset) return ((code + delta) & 0xffff) !== 0;
      const glyph = view.getUint16(
        rangeOffsets + i * 2 + rangeOffset + (code - start) * 2,
      );
      return glyph !== 0;
    }
    return false;
  };
}

let tests: Promise<((code: number) => boolean)[]> | undefined;
/** 지면이 싣는 두 굵기(400 · 700) — `render/bundle.server.ts` 와 같은 파일 */
function textbookFontTests() {
  return (tests ??= Promise.all(
    [400, 700].map(async (weight) =>
      ttfCodepointTest(
        new Uint8Array(
          await readFile(
            path.join(
              process.cwd(),
              "public/textbook/editorial/fonts",
              `NotoSansKR-${weight}.ttf`,
            ),
          ),
        ),
      ),
    ),
  ));
}

/** 교재 글꼴(두 굵기 모두)에 없는 글자 — 겹침 없이 처음 나온 차례로. 빈칸 · 줄바꿈은 묻지 않는다 */
export async function missingTextbookGlyphs(
  texts: readonly string[],
): Promise<string[]> {
  const fonts = await textbookFontTests();
  const missing = new Set<string>();
  for (const text of texts)
    for (const ch of text) {
      if (/\s/.test(ch)) continue;
      const code = ch.codePointAt(0)!;
      if (!fonts.every((has) => has(code))) missing.add(ch);
    }
  return [...missing];
}
