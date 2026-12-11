/**
 * 학부모 A4 «선생님 한마디»는 네 줄까지(원장님 2026-12-11) — 줄 셈(`noteFit.ts`)이 A4 칸의 실측과 맞는가.
 * 실측(Chromium 인쇄 매체 · 제품 글꼴 · 2026-12-11): 칸 폭 654px · 네 줄에 보통 문장 304자 · 띄어쓰기 없는 한글 240자 ·
 * 영어 문장 497자 · 한글 · 영어 · 숫자 섞인 글 365자.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PRACTICE_NOTE_FONT_PX,
  PRACTICE_NOTE_LINES,
  acceptNoteInput,
  practiceNoteFits,
  practiceNoteLines,
} from "@/components/english/listening/practice-teacher/noteFit";

const SENT =
  "11월에는 숙제를 거의 빠짐없이 했고 한 번에 맞히는 비율이 꾸준히 올랐습니다. 세부 정보 문항에서 같은 문장을 여러 번 다시 듣는 버릇이 보입니다. ".repeat(
    8,
  );
const SOLID = "가나다라마바사아자차카타파하".repeat(40);
const ENG =
  "Listen for the main idea first, then check the details in the script. ".repeat(
    10,
  );
const MIX = "세부 정보 문항(detail)에서 2번 다시 들음 · 70점 합격. ".repeat(12);
/** 셈이 네 줄로 받는 가장 긴 앞부분의 글자 수 */
const modelMax = (src: string) => {
  let n = 0;
  while (n < src.length && practiceNoteFits(src.slice(0, n + 1))) n++;
  return n;
};

describe("A4 한마디 네 줄 — 줄 셈", () => {
  it("빈 글 0줄 · 줄바꿈은 새 줄 · 앞뒤 공백은 지면처럼 뗀다", () => {
    expect(practiceNoteLines("")).toBe(0);
    expect(practiceNoteLines("  \n \n")).toBe(0);
    expect(practiceNoteLines("잘했습니다.")).toBe(1);
    expect(practiceNoteLines("가\n나\n다\n라")).toBe(4);
    expect(practiceNoteLines("가\r\n나\r\n다\r\n라\n")).toBe(4);
    expect(practiceNoteFits("가\n나\n다\n라")).toBe(true);
    expect(practiceNoteFits("가\n나\n다\n라\n마")).toBe(false);
    expect(practiceNoteLines("가\n\n나")).toBe(3);
  });

  it("실측보다 많이 받지 않고(넘침 0), 실측의 9할 넘게는 받는다(칸을 비워 둔 채 막지 않는다)", () => {
    const sent = modelMax(SENT);
    const solid = modelMax(SOLID);
    const eng = modelMax(ENG);
    const mix = modelMax(MIX);
    expect(eng).toBeLessThanOrEqual(497);
    expect(eng).toBeGreaterThanOrEqual(Math.floor(497 * 0.9));
    expect(mix).toBeLessThanOrEqual(365);
    expect(mix).toBeGreaterThanOrEqual(Math.floor(365 * 0.9));
    expect(sent).toBeLessThanOrEqual(304);
    expect(sent).toBeGreaterThanOrEqual(Math.floor(304 * 0.9));
    expect(solid).toBeLessThanOrEqual(240);
    expect(solid).toBeGreaterThanOrEqual(Math.floor(240 * 0.9));
    // teacher-ui.md §12 에 적은 값
    expect({ sent, solid, eng, mix }).toEqual({
      sent: 288,
      solid: 232,
      eng: 478,
      mix: 345,
    });
  });

  it("넘는 입력만 막는다 — 지우기 · 줄이기는 옛 글이 넘쳐 있어도 받는다", () => {
    const four = "가\n나\n다\n라";
    expect(acceptNoteInput(four, `${four}\n마`)).toEqual({
      value: four,
      refused: true,
    });
    expect(acceptNoteInput("가", "가나")).toEqual({
      value: "가나",
      refused: false,
    });
    const six = "가\n나\n다\n라\n마\n바";
    expect(acceptNoteInput(six, "가\n나\n다\n라\n마")).toEqual({
      value: "가\n나\n다\n라\n마",
      refused: false,
    });
    expect(acceptNoteInput(six, `${six}\n사`).refused).toBe(true);
  });

  it("지면 CSS 가 셈과 같은 조판이다 — 12.5px · 띄어쓰기에서만 줄 바꿈 · 넷째 줄에서 끊음", () => {
    const css = readFileSync(
      path.join(
        process.cwd(),
        "src/components/english/listening/practice-teacher/reportPaper.module.css",
      ),
      "utf8",
    );
    const rule = css.match(/\.anote p \{([^}]*)\}/)![1]!;
    expect(rule).toContain(`font-size: ${PRACTICE_NOTE_FONT_PX}px`);
    expect(rule).toContain("word-break: keep-all");
    expect(rule).toContain("white-space: pre-wrap");
    expect(rule).toContain(`-webkit-line-clamp: ${PRACTICE_NOTE_LINES}`);
  });
});
