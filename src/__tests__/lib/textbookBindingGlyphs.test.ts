// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  missingTextbookGlyphs,
  ttfCodepointTest,
} from "@/lib/textbook/binding/glyphs.server";

const font = (weight: 400 | 700) =>
  readFileSync(
    path.join(
      process.cwd(),
      "public/textbook/editorial/fonts",
      `NotoSansKR-${weight}.ttf`,
    ),
  );

/**
 * 교재 글꼴에 없는 글자는 운영 Chromium(Linux)에서 빈 네모로, 이 기계(macOS)에서는 기기 글꼴(이름 없는 Type3)로 찍혔다
 * (2026-12-21 실측 — «○»). 찍기 전에 글꼴 파일의 cmap 으로 가른다.
 */
describe("교재 글꼴 cmap", () => {
  it("한글 · 영문 · 숫자 · 가운뎃점 · 줄표는 있고 «○» · 그림 글자는 없다", () => {
    const has = ttfCodepointTest(font(400));
    for (const ch of ["가", "힣", "A", "z", "0", "·", "—", "-", "(", "%", " "])
      expect(has(ch.codePointAt(0)!), ch).toBe(true);
    for (const ch of ["○", "😀", "☎"])
      expect(has(ch.codePointAt(0)!), ch).toBe(false);
  });
  it("400 · 700 두 굵기가 같은 글자를 갖는다(표본)", () => {
    const regular = ttfCodepointTest(font(400));
    const bold = ttfCodepointTest(font(700));
    for (const code of [
      0x20, 0x41, 0xb7, 0x2014, 0x25cb, 0xac00, 0xd7a3, 0x1f600,
    ])
      expect(bold(code), code.toString(16)).toBe(regular(code));
  });
  it("TTF 가 아니면 던진다", () => {
    expect(() => ttfCodepointTest(Buffer.from("not a font"))).toThrow();
  });
});

describe("표지 펼침에 실을 글 — 없는 글자를 겹침 없이 알린다", () => {
  it("없는 글자만, 처음 나온 차례로", async () => {
    expect(
      await missingTextbookGlyphs(["02-000-0000 · ○○시 ○○구", "개념 ☎ 풀이"]),
    ).toEqual(["○", "☎"]);
  });
  it("다 있으면 빈 목록", async () => {
    expect(
      await missingTextbookGlyphs([
        "중2 부등식과 연립방정식",
        "M2-1·B",
        "02-000-0000 · 서울시",
      ]),
    ).toEqual([]);
  });
});
