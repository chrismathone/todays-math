// @vitest-environment node
/**
 * 교재 그림 자리 · 뺄 문항 판정 — 원장님 2026-12-17 «너무 큰 그림은 억지로 넣지 마» · «보기 우측에만 그림».
 * 칸 배치(slot-v6) · 크기 등급 재기가 같은 함수를 쓴다 — 여기 상수 · 차례가 바뀌면 그쪽도 같이 바뀐다.
 */
import { describe, expect, it } from "vitest";

import * as placement from "@/lib/textbook/render/figurePlacement";
import { EDITORIAL_CSS } from "@/lib/textbook/render/editorialCss";
import { LECTURE_CHECK_CSS } from "@/lib/textbook/render/lectureCheckCss";
import { RECOVERY_FRAME_CSS } from "@/lib/textbook/render/recoveryFrameCss";
import {
  TEXTBOOK_FIGURE_GAP_MM,
  TEXTBOOK_SLOT_HEIGHT_MM,
  TEXTBOOK_SLOT_MAX_ROWS,
  TEXTBOOK_SLOT_TEXT_MM,
  TEXTBOOK_QR_COLUMN_MM,
  splitTextbookChoiceLines,
  textbookFigureTextWidthMm,
  textbookChoiceLineWidthMm,
  textbookFigureExclusion,
  textbookFigurePlace,
} from "@/lib/textbook/render/figurePlacement";

describe("[교재 그림 자리] 차례: ① 보기 오른쪽 → ③ 발문 아래 (② 오른쪽 40mm 열은 걷었다 — 독립 검수 12-17)", () => {
  it("상수는 칸 판의 값이다 — 칸 글 폭 81 · 사이 3 · 칸 높이 118 · 두 칸까지", () => {
    expect(TEXTBOOK_SLOT_TEXT_MM).toBe(81);
    expect(TEXTBOOK_FIGURE_GAP_MM).toBe(3);
    expect(TEXTBOOK_SLOT_HEIGHT_MM).toBe(118);
    expect(TEXTBOOK_SLOT_MAX_ROWS).toBe(2);
  });

  it("① 가장 긴 보기 + 3 + 그림 ≤ 81 이면 보기 오른쪽 — 경계 81 은 들어간다", () => {
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: 50,
        longestChoiceMm: 28,
      }),
    ).toBe("choices-right");
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: 50,
        longestChoiceMm: 28.01,
      }),
    ).toBe("below"); // ① 81.01 > 81
  });

  it("② 는 없다 — 오른쪽 열 상수 · 자리 이름이 걷혔다(«문제는 그대로 유지하고 보기 우측에만 그림»)", () => {
    expect("TEXTBOOK_FIGURE_SIDE_COLUMN_MM" in placement).toBe(false);
  });

  it("보기 오른쪽이 모자라면 좁은 그림(≤ 40mm)도 아래 — 발문 폭을 바꾸지 않는다", () => {
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: 40,
        longestChoiceMm: 60,
      }),
    ).toBe("below");
    // 검수 탐침 꼴: 운영 판 반 단 86 − QR 27 = 59 · 그림 32.16 · 긴 보기 → 글 칸이 짓눌리던 자리
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: 32.16,
        longestChoiceMm: 60,
        textWidthMm: 59,
      }),
    ).toBe("below");
  });

  it("보기 줄을 못 가르면(null) 아래", () => {
    for (const w of [30, 45])
      expect(
        textbookFigurePlace({
          multipleChoice: true,
          figureWidthMm: w,
          longestChoiceMm: null,
        }),
      ).toBe("below");
  });

  it("③ 주관식 · 폭 모름은 늘 아래", () => {
    expect(
      textbookFigurePlace({
        multipleChoice: false,
        figureWidthMm: 20,
        longestChoiceMm: 10,
      }),
    ).toBe("below");
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: null,
        longestChoiceMm: 10,
      }),
    ).toBe("below");
  });

  it("글 폭을 넘겨 받으면 그 폭으로 판다(칸 판이 아닌 단에서)", () => {
    expect(
      textbookFigurePlace({
        multipleChoice: true,
        figureWidthMm: 50,
        longestChoiceMm: 33,
        textWidthMm: 86,
      }),
    ).toBe("choices-right");
  });
});

describe("[교재 그림 자리] 글 폭 — 칸 판은 81 · 옛 판은 그 판의 실제 단 폭(문항 QR 이 있으면 QR 열을 뺀다)", () => {
  it("QR 열은 24 + 사이 3", () => {
    expect(TEXTBOOK_QR_COLUMN_MM).toBe(27);
  });
  it("판이 글 폭을 주면 그 값(칸 판 — QR 이 열을 차지하지 않는다)", () => {
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        layoutTextWidthMm: 81,
        columnWidthMm: 86,
      }),
    ).toBe(81);
  });
  it("옛 판은 단 폭에서 — 운영 판 반 단 86 은 QR 이 있으면 59 · 없으면 86 · 전체 폭 179 는 152", () => {
    expect(textbookFigureTextWidthMm({ hasQr: true, columnWidthMm: 86 })).toBe(
      59,
    );
    expect(textbookFigureTextWidthMm({ hasQr: false, columnWidthMm: 86 })).toBe(
      86,
    );
    expect(textbookFigureTextWidthMm({ hasQr: true, columnWidthMm: 179 })).toBe(
      152,
    );
  });
  it("단 폭을 모르면 칸 글 폭에서 — QR 이 있으면 54 · 없으면 81", () => {
    expect(textbookFigureTextWidthMm({ hasQr: true })).toBe(54);
    expect(textbookFigureTextWidthMm({ hasQr: false })).toBe(81);
  });
});

describe("[교재 그림] 줄이지 않는다 — 안 들어가면 교재에서 뺀다", () => {
  it("그림 폭이 칸 글 폭을 넘으면 «폭 초과» — 81 은 들어간다", () => {
    expect(
      textbookFigureExclusion({ figureWidthMm: 81, problemHeightMm: 100 }),
    ).toBeNull();
    expect(
      textbookFigureExclusion({ figureWidthMm: 81.01, problemHeightMm: 100 }),
    ).toBe("폭 초과");
  });

  it("문항 높이가 두 칸(2 × 118)을 넘으면 «두 칸 초과» · 높이를 모르면 폭만 본다", () => {
    expect(
      textbookFigureExclusion({ figureWidthMm: 60, problemHeightMm: 236 }),
    ).toBeNull();
    expect(
      textbookFigureExclusion({ figureWidthMm: 60, problemHeightMm: 236.01 }),
    ).toBe("두 칸 초과");
    expect(
      textbookFigureExclusion({ figureWidthMm: 60, problemHeightMm: null }),
    ).toBeNull();
  });
});

describe("[교재 그림] 보기 줄 가르기 · 보기 폭 어림", () => {
  it("첫 보기 줄부터 끝까지가 다 보기 줄이면 가른다", () => {
    expect(
      splitTextbookChoiceLines(
        "그림에서 $x$ 의 값은?\n\n① 3\n② 4\n③ 5\n④ 6\n⑤ 7",
      ),
    ).toEqual({
      prompt: "그림에서 $x$ 의 값은?",
      choices: ["① 3", "② 4", "③ 5", "④ 6", "⑤ 7"],
    });
  });

  it("한 줄에 보기 여럿이어도 줄 단위로 둔다", () => {
    expect(
      splitTextbookChoiceLines("값은?\n① 1 ② 2 ③ 3\n④ 4 ⑤ 5")?.choices,
    ).toEqual(["① 1 ② 2 ③ 3", "④ 4 ⑤ 5"]);
  });

  it("보기 뒤에 글이 더 있거나 보기 줄이 없으면 null", () => {
    expect(
      splitTextbookChoiceLines("값은?\n① 1\n② 2\n단, 답은 하나"),
    ).toBeNull();
    expect(splitTextbookChoiceLines("값을 구하시오.")).toBeNull();
    expect(splitTextbookChoiceLines("① 로 시작하는 발문\n① 1")).toBeNull();
  });

  it("보기 폭은 표시 폭에 비례하고 한글 한 자가 숫자 두 자 폭이다", () => {
    const one = textbookChoiceLineWidthMm("① 12");
    const two = textbookChoiceLineWidthMm("① 1234");
    expect(two).toBeGreaterThan(one);
    expect(textbookChoiceLineWidthMm("① 가")).toBeCloseTo(
      textbookChoiceLineWidthMm("① 12"),
      5,
    );
  });
});

describe("[교재 그림 자리] 블록 안의 틀을 뺀다 — 대표예제 여백 · 강의 뒤 번호 열(재검수 12-17)", () => {
  it("뺄 값은 CSS 와 짝이다 — CSS 를 바꾸면 여기가 운다", () => {
    const worked = /\.tb-problem-worked\{[^}]*padding:3mm ([\d.]+)mm[;}]/.exec(
      EDITORIAL_CSS,
    );
    expect(Number(worked?.[1])).toBe(placement.TEXTBOOK_WORKED_PADDING_X_MM);
    const pair =
      /\.tb-recovery \.tb-problem\[data-example-role="example"\]\{[^}]*padding:3mm ([\d.]+)mm[;}]/.exec(
        RECOVERY_FRAME_CSS,
      );
    expect(Number(pair?.[1])).toBe(
      placement.TEXTBOOK_EXAMPLE_PAIR_PADDING_X_MM,
    );
    const lecture =
      /\.tb-after-lecture \.tb-problem:not\(\.tb-problem-answer-beside\)\{display:grid;grid-template-columns:auto minmax\(0,1fr\);gap:0 ([\d.]+)mm;/.exec(
        LECTURE_CHECK_CSS,
      );
    expect(Number(lecture?.[1])).toBe(placement.TEXTBOOK_AFTER_LECTURE_GAP_MM);
    // 번호 열은 auto — 값은 Chromium 실측(두 자리 9.03 · 세 자리 9.36 · 대표예제 표지 11.57)보다 넉넉히. 실측 단정은 통합 시험
    expect(placement.TEXTBOOK_AFTER_LECTURE_NUMBER_MM).toBe(12);
  });

  it("대표예제는 좌우 여백 4mm × 2 · 묶음 대표예제는 3.8mm × 2 를 뺀다 — 반 단 86 + QR 이면 51 · 51.4", () => {
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        columnWidthMm: 86,
        frame: { worked: "plain", afterLecture: false },
      }),
    ).toBe(51);
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        columnWidthMm: 86,
        frame: { worked: "pair", afterLecture: false },
      }),
    ).toBeCloseTo(51.4, 9);
    expect(
      textbookFigureTextWidthMm({
        hasQr: false,
        columnWidthMm: 86,
        frame: { worked: "plain", afterLecture: false },
      }),
    ).toBe(78);
  });

  it("강의 뒤 문항은 번호 열 12 + 사이 2 를 뺀다 — 반 단 86 + QR 이면 45(실측 발문 47.65) · QR 없으면 72", () => {
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        columnWidthMm: 86,
        frame: { worked: "none", afterLecture: true },
      }),
    ).toBe(45);
    expect(
      textbookFigureTextWidthMm({
        hasQr: false,
        columnWidthMm: 86,
        frame: { worked: "none", afterLecture: true },
      }),
    ).toBe(72);
    // 강의 뒤 대표예제는 둘 다
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        columnWidthMm: 86,
        frame: { worked: "plain", afterLecture: true },
      }),
    ).toBe(37);
  });

  it("정답 옆 배치 — 여백은 두 단 바깥에서 · 강의 뒤 번호 열은 없다(격자가 풀린다)", () => {
    // (179 − 8 − 7) ÷ 2 = 82 · QR 27 → 55
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        columnWidthMm: 179,
        frame: { worked: "plain", afterLecture: true, answerBeside: true },
      }),
    ).toBe(55);
  });

  it("판이 글 폭을 줘도(칸 판) 틀은 뺀다", () => {
    expect(
      textbookFigureTextWidthMm({
        hasQr: true,
        layoutTextWidthMm: 81,
        frame: { worked: "plain", afterLecture: true },
      }),
    ).toBe(59);
  });
});
