// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  noteCharEm,
  v2NotePolicyAllows,
  v2NoteProblem,
} from "@/lib/examReport/v2Note";
import { noteGlyphFont } from "@/lib/examReport/v2NoteGlyphs";
import { woff2Codepoints } from "../helpers/woff2Cmap";

/**
 * 성적표 v2 한마디 — 받는 글자는 실은 글꼴(Pretendard ∪ Report Symbols)의 cmap 안이다.
 * 운영 PDF 렌더러(Sparticuz Chromium)에는 대체 글꼴이 없어 글리프가 없으면 □ 로 찍힌다(2026-12-09 검토).
 */
const font = (name: string) =>
  woff2Codepoints(readFileSync(path.join(process.cwd(), "public/fonts", name)));
const PRETENDARD = font("PretendardVariable.woff2");
const SYMBOLS = font("ReportSymbols-subset.woff2");

describe("성적표 v2 한마디 — 실은 글꼴의 글리프", () => {
  it("받는 글자는 모두 실은 글꼴에 글리프가 있다 — 대체 글꼴에 기대는 글자 0", () => {
    const missing: string[] = [];
    let accepted = 0;
    for (let cp = 0x20; cp <= 0x10ffff; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue;
      if (v2NoteProblem(String.fromCodePoint(cp)) !== null) continue;
      accepted++;
      if (!PRETENDARD.has(cp) && !SYMBOLS.has(cp))
        missing.push(cp.toString(16));
    }
    expect(missing).toEqual([]);
    expect(accepted).toBeGreaterThan(18_000);
  });

  it("동그라미 · 괄호 글자 묶음(㉠ ① ⑴ ㈀ ⒜ ❶ …)은 한자를 두른 것만 빼고 받는다", () => {
    const blocks: [number, number][] = [
      [0x2460, 0x24ff],
      [0x2776, 0x2793],
      [0x3200, 0x321e],
      [0x3260, 0x327f],
    ];
    const refused: string[] = [];
    for (const [a, b] of blocks)
      for (let cp = a; cp <= b; cp++)
        if (v2NoteProblem(String.fromCodePoint(cp)) !== null)
          refused.push(String.fromCodePoint(cp));
    expect(refused).toEqual([]);
  });

  it("범위 표는 «글자 규칙 ∩ 글꼴 cmap» 그대로다 — 글꼴을 바꾸면 만드는 도구를 다시 돌린다", () => {
    const wrong: string[] = [];
    for (let cp = 0x20; cp <= 0x10ffff; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue;
      const policy = v2NotePolicyAllows(String.fromCodePoint(cp));
      const want = !policy
        ? null
        : PRETENDARD.has(cp)
          ? "pretendard"
          : SYMBOLS.has(cp)
            ? "symbols"
            : null;
      // 글자 규칙 밖의 글자는 표에 없어도 있어도 v2NoteProblem 이 거절한다 — 규칙 안만 견준다.
      if (policy && noteGlyphFont(cp) !== want) wrong.push(cp.toString(16));
    }
    expect(wrong).toEqual([]);
  });

  it("원장님이 이름으로 집은 기호는 실은 글꼴로 찍힌다 · 기호 글꼴의 글자는 1.5em 이상으로 센다", () => {
    for (const ch of "♥✔☺❤★♪☀☁☂☎♠♣♦✿❀✗✘⇒∠∴∵⊥∥≡㉠㉡㉢①②③⑴⑵㈀⒜❶➊㉑㊱") {
      expect(v2NoteProblem(ch), ch).toBeNull();
      expect(noteGlyphFont(ch.codePointAt(0)!), ch).not.toBeNull();
    }
    for (const cp of SYMBOLS)
      if (noteGlyphFont(cp) === "symbols")
        expect(noteCharEm(String.fromCodePoint(cp))).toBeGreaterThanOrEqual(
          1.5,
        );
  });
});
