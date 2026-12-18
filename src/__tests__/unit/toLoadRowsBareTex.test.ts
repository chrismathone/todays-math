// @vitest-environment node
/**
 * 일반 적재(`toLoadRows` — `load-classified.ts`)도 수식 밖 TeX 명령을 거른다 — DB CHECK `problem_no_bare_tex`.
 * 합칠 수 있는 꼴(«$l$\parallel $m$»)은 합쳐 싣고, 못 합치는 꼴은 까닭을 달아 건너뛴다(적재 묶음 전체가 23514 로 죽지 않게).
 */
import { describe, expect, it } from "vitest";

import { toLoadRows } from "@/lib/import/toLoadRows";
import type { ImportDraft } from "@/lib/import/types";

const draft = (externalId: string, over: Partial<ImportDraft> = {}) =>
  ({
    externalId,
    unitId: "11111111-1111-4111-8111-111111111111",
    source: "past_exam",
    sourceFile: "2024 ○○중 2-1 기말(완료).hwp",
    difficulty: "기본",
    problemType: "계산",
    content: "두 직선 $l$\\parallel $m$ 일 때 $x$ 의 값은?",
    answer: "$40$",
    solution: "$l$\\parallel $m$ 이므로 엇각이 같다.",
    directUseAllowed: true,
    ...over,
  }) as ImportDraft & { unitId: string };

const USER = "22222222-2222-4222-8222-222222222222";

describe("toLoadRows — 수식 밖 TeX 명령", () => {
  it("합칠 수 있으면 합쳐 싣는다(본문 · 해설 · 정답)", () => {
    const { rows, skipped } = toLoadRows(
      [draft("ok", { answer: "$a$\\perp $b$" })],
      USER,
    );
    expect(skipped).toEqual([]);
    expect(rows[0]).toMatchObject({
      content: "두 직선 $l \\parallel m$ 일 때 $x$ 의 값은?",
      answer: "$a \\perp b$",
      solution: "$l \\parallel m$ 이므로 엇각이 같다.",
    });
  });

  it("못 합치면 건너뛰고 칸과 명령을 알린다", () => {
    const { rows, skipped } = toLoadRows(
      [
        draft("bad-content", { content: "답은 \\frac 이다" }),
        draft("bad-solution", { solution: "$a$ 와 \\parallel $b$" }),
        draft("clean", { content: "$x$ 의 값은?", solution: null }),
      ],
      USER,
    );
    expect(rows.map((row) => row.externalId)).toEqual(["clean"]);
    expect(skipped).toEqual([
      {
        externalId: "bad-content",
        reason:
          "본문의 수식 밖에 TeX 명령 \\frac 이 남았습니다(problem_no_bare_tex).",
      },
      {
        externalId: "bad-solution",
        reason:
          "해설의 수식 밖에 TeX 명령 \\parallel 이 남았습니다(problem_no_bare_tex).",
      },
    ]);
  });
});
