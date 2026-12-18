// @vitest-environment node
/**
 * 적재기 · 스캔 다시 그리기 싣기(`scripts/qa/scan-redraw/apply.ts`)가 함께 쓰는 잠금 까닭(`holdReasons.ts`)이
 * 수식 밖 TeX 명령을 본다 — DB CHECK `problem_no_bare_tex` 가 거절할 글을 «출제 가능»으로 열지 않는다.
 */
import { describe, expect, it } from "vitest";

import {
  leftoverNote,
  rowHoldReasons,
  usableSolution,
} from "../../../scripts/import/textbook/holdReasons";

const SOLUTION = "엇각의 크기가 같으므로 $x=40^{\\circ}$ 이다.";

describe("holdReasons — 수식 밖 TeX 명령", () => {
  it("본문 · 정답에 남으면 «남은 표기 수식 밖 \\cmd»", () => {
    expect(leftoverNote("본문", "두 직선 $l$ 와 \\parallel $m$")).toBe(
      "본문에 남은 표기 수식 밖 \\parallel",
    );
    expect(leftoverNote("정답", "$l \\parallel m$")).toBeNull();
  });

  it("해설에 남으면 쓸 수 없는 해설", () => {
    expect(usableSolution(SOLUTION)).toBe(true);
    expect(usableSolution(`${SOLUTION} 답은 \\frac 이다`)).toBe(false);
  });

  it("실린 행 — 수식 밖 명령이 있으면 열지 않는 까닭이 나온다 · 합친 글은 통과", () => {
    const row = {
      content: "두 직선 $l$\\parallel $m$ 일 때 $x$ 의 크기는?",
      answer: "$40^{\\circ}$",
      solution: SOLUTION,
      figureUrls: [],
    };
    expect(rowHoldReasons(row)).toContain(
      "본문에 남은 표기 수식 밖 \\parallel",
    );
    expect(
      rowHoldReasons({
        ...row,
        content: "두 직선 $l \\parallel m$ 일 때 $x$ 의 크기는?",
      }),
    ).toEqual([]);
  });
});
