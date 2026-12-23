/**
 * 🔴 RED → 🟢 정답지도 판정한다 — 적대적 리뷰 ③ `[적대③-C]` (§5, §11-3).
 *
 * ## 왜 이 테스트가 있는가
 *
 * `assessOverflowRisk` 는 `problem.content` 만 읽고 **`solution` 은 한 글자도 안 봤다.**
 * 그런데 정답지에도 클립이 있다 — `.answerSolutions { overflow: hidden; column-count: 2 }`
 * 라, 높이를 넘긴 해설은 **3번째 단으로 밀려 지면 밖에서 사라진다.**
 * 세로로 조금 잘리는 게 아니라 **한 문항의 해설이 통째로 없어진다.**
 *
 * 실측(Chromium 인쇄 매체, 시험지 120개 × 25문항, 해설 있는 문항만):
 *   정답지 480장 중 해설이 잘린 장 **134장(27.9%)** · 그중 1쪽이 **95장**
 *   해설 3,000건 중 지면 밖으로 밀린 것 **256건(8.53%)**
 *
 * 1쪽이 유독 많은 이유는 「빠른 정답」 상자다 — 시험지 전 문항을 4열로 늘어놓으므로
 * 문항 수에 비례해 커지고(25문항이면 7행 = 345px), 그만큼 해설 칸이 좁아진다.
 *
 * ⚠️ **정원(장당 8건)은 안 건드린다.** 줄이면 정답지 장 수와 배치가 바뀌므로
 *    원장님 확정 대상이다(D-07, 절대 규칙 1·6). 여기서는 **알리기만** 한다.
 */
import { describe, expect, it } from "vitest";

import type { TestPrintProblem } from "@/components/print/types";
import { displayWidth } from "@/lib/math/displayWidth";
import { JASEUP_GEOMETRY, JASEUP_MEASURED_PX } from "@/lib/printGeometry";
import { generateMiddleProblem, registeredTypes } from "@/lib/middle/generate";
import { normalizeOcrText } from "@/lib/problem/parseProblemContent";
import {
  assessAnswerKeyRisk,
  estimateSolutionPx,
  quickAnswerBoxPx,
  quickAnswerSpan,
} from "@/lib/printOverflow";

const problem = (over: Partial<TestPrintProblem> = {}): TestPrintProblem => ({
  id: "p1",
  orderIndex: 0,
  content: "다음을 계산하시오.",
  answer: "1",
  solution: null,
  ...over,
});

/** 문항 n개짜리 시험지. 해설은 길이만 다르게 준다. */
function withSolutions(solutions: (string | null)[]): TestPrintProblem[] {
  return solutions.map((solution, index) =>
    problem({ id: `p${index + 1}`, orderIndex: index + 1, solution }),
  );
}

describe("「빠른 정답」의 긴 답은 옆 칸 번호를 덮지 않고 칸을 더 쓴다 (2026-12-23 고등 지면)", () => {
  it("짧은 답은 한 칸 그대로다 — 1행 4개", () => {
    for (const answer of [
      "③",
      "12",
      "$-\\frac{13}{24}$",
      "$2\\sqrt{3}$",
      "③, ④",
    ])
      expect(quickAnswerSpan(answer)).toBe(1);
  });
  it("한 칸에 안 들어가는 식은 두 칸, 그보다 길면 한 줄을 다 쓴다", () => {
    for (const answer of ["$y=-2x-8$", "$(3x+2)(x-2)$", "$3x^2-9x-30=0$"])
      expect(quickAnswerSpan(answer)).toBe(2);
    expect(quickAnswerSpan("$(4000+2000\\sqrt{2})\\,\\mathrm{cm}^{3}$")).toBe(
      4,
    );
  });
  it("글이 길어도 끊어 쓸 수 있으면 폭은 가장 긴 식이 정한다", () => {
    expect(quickAnswerSpan("결합법칙을 써서 차례를 바꾼다")).toBe(1);
    expect(quickAnswerSpan("⑴ $x=1$ ⑵ $y=-2x-8$ ⑶ $3$")).toBe(2);
  });
  it("칸이 모자라면 다음 줄로 넘어가므로 상자 높이 어림도 그 줄을 센다", () => {
    const wide = "$y=-2x-8$";
    expect(quickAnswerBoxPx(["1", "2", "3", wide])).toBeGreaterThan(
      quickAnswerBoxPx(["1", "2", "3", "4"]),
    );
  });
});
describe("[적대③-C] 「빠른 정답」 상자가 1쪽 해설 칸을 얼마나 먹는가", () => {
  const plain = (n: number) => Array.from({ length: n }, (_, i) => `${i % 5}`);

  it("짧은 정답만 있으면 4열 · 4문항마다 한 행이다", () => {
    // 실측(정답이 전부 한 글자 — 압축 후): 8문항 100.6px · 12문항 128.4px ·
    // 16문항 156.2px · 25문항 239.6px
    expect(quickAnswerBoxPx(plain(8))).toBeCloseTo(100.6, 0);
    expect(quickAnswerBoxPx(plain(12))).toBeCloseTo(128.4, 0);
    expect(quickAnswerBoxPx(plain(16))).toBeCloseTo(156.2, 0);
    expect(quickAnswerBoxPx(plain(25))).toBeCloseTo(239.6, 0);
  });

  /**
   * ⚠️ 여기서 한 번 크게 틀렸다. 처음에는 이 상자를 **문항 수만으로** 쟀다
   * (합성 정답 「1」 로 재서 25문항 = 344.7px 로 굳혔다). 그런데 실제 정답은
   * 수식이라 셀이 두세 줄이 되고, 실측 상자 높이가 **344~668px** 로 갈린다.
   * 그만큼 1쪽 해설 칸을 넓게 봐서 경고를 놓쳤다 —
   * **지면 실측은 실제 내용으로, 실제 지면 안에서 해야 한다.**
   */
  /**
   * 🔴 2026-09-19 — **표본이 우연히 길었다.** 예전 표본은 `"$\frac{-3+2\sqrt{5}}{7}$"` 를
   * 보통 따옴표로 적어서 `\f` 가 **폼피드**가 되고 `\s` 는 `s` 가 됐다. 그 손상된 글이
   * 폭 17(한 칸 16 초과 → 두 줄)이라 초록이었다. bf2a171e(2026-09-14, OCR 정규화
   * `normalizeMathgenText` 를 `normalizeOcrText` 에 태움)가 그 손상을 의도대로 `\frac`·`\sqrt`
   * 로 되살리자 바른 분수 폭 10(한 줄)이 되어 `100.6 > 100.6` 으로 빨개졌다 — 부동소수
   * 경계도, 자의 회귀도 아니다. 그래서 표본을 **정말로 긴 정답**(두 근)으로, `String.raw` 로
   * 바꾸고, 아래 두 단정으로 표본 자체를 잠근다(「변이가 초록이면 표본부터 의심하라」).
   */
  it("정답이 길면 셀이 접혀 상자가 커진다 — 문항 수만으로는 못 구한다", () => {
    const answer = String.raw`$x=\frac{-3+2\sqrt{5}}{7}$ 또는 $x=\frac{-3-2\sqrt{5}}{7}$`;
    // 표본이 정규화를 거쳐도 그대로다 — 손상된 글(폼피드 등)이 아니라 쓰려던 LaTeX 다
    expect(normalizeOcrText(answer)).toBe(answer);
    // 표본이 정말 한 칸 한 줄보다 길다 — 안 길면 아래 단정은 아무것도 안 지킨다
    expect(displayWidth(answer)).toBeGreaterThan(
      JASEUP_MEASURED_PX.quickAnswerCellUnits,
    );
    const long = Array.from({ length: 8 }, () => answer);
    expect(quickAnswerBoxPx(long)).toBeGreaterThan(quickAnswerBoxPx(plain(8)));
  });

  it("한 행의 높이는 그 행에서 **가장 높은 칸**이다", () => {
    const oneTall = ["1", "2", "3", "가".repeat(30)];
    const allShort = ["1", "2", "3", "4"];
    expect(quickAnswerBoxPx(oneTall)).toBeGreaterThan(
      quickAnswerBoxPx(allShort),
    );
    // 그 행 하나가 길어진 만큼만 커진다 — 네 칸이 다 길어도 같다.
    const allTall = Array.from({ length: 4 }, () => "가".repeat(30));
    expect(quickAnswerBoxPx(allTall)).toBe(quickAnswerBoxPx(oneTall));
  });

  it("문항이 없으면 상자도 없다", () => {
    expect(quickAnswerBoxPx([])).toBe(0);
  });
});

describe("[적대③-C] 해설 한 건의 지면 높이", () => {
  it("해설이 없으면 「등록되지 않았습니다」 한 줄만큼은 먹는다", () => {
    expect(estimateSolutionPx(null)).toBeGreaterThan(0);
    expect(estimateSolutionPx(null)).toBeLessThan(
      JASEUP_MEASURED_PX.answerSolutionsFull / 4,
    );
  });

  /**
   * ⚠️ 같은 글자를 되풀이한 문자열을 쓰면 안 된다 — 렌더러 정규화의
   *    `dropDuplicatedTail`(OCR 이 꼬리를 두 번 저장한 결함 제거)이 절반을 지운다.
   *    판정이 그걸 그대로 따라가는 게 맞고, 그래서 시험 데이터는 안 되풀이돼야 한다.
   */
  const varied = (n: number) =>
    Array.from({ length: n }, (_, i) => `${i}단계 계산한다.`).join(" ");

  it("길수록 높다 — 폭 총합이 아니라 단 폭으로 접은 줄 수다", () => {
    const short = estimateSolutionPx(varied(2));
    const long = estimateSolutionPx(varied(60));
    expect(long).toBeGreaterThan(short * 5);
  });

  /**
   * ⚠️ 손상된 입력. DB 해설은 OCR 이 수식마다 빈 줄을 넣어 문단이 100개가 넘는 것이
   *    있다. 그런데 렌더러(`normalizeOcrText`)는 **개행을 전부 공백으로 녹인다** —
   *    문단으로 세면 실측 309px 짜리를 2,098px 로 본다(실제로 그렇게 틀렸다).
   *    판정은 렌더러와 **같은 정규화**를 태워야 한다.
   */
  it("OCR 이 넣은 빈 줄은 문단이 아니다 — 렌더러와 같은 정규화를 쓴다", () => {
    const flowing = "가".repeat(40) + " " + "나".repeat(40);
    const chopped = "가".repeat(40) + "\n\n" + "나".repeat(40);
    expect(estimateSolutionPx(chopped)).toBe(estimateSolutionPx(flowing));
  });
});

describe("[적대③-C] 정답지 쪽에서 사라질 해설을 짚는다", () => {
  it("짧은 해설만 있으면 경고하지 않는다", () => {
    expect(
      assessAnswerKeyRisk(withSolutions(Array(25).fill("간단히 계산한다."))),
    ).toEqual([]);
  });

  /**
   * 25문항 시험지의 1쪽은 「빠른 정답」 상자(7행 345px)가 얹혀 해설 칸이 604px 뿐이다.
   * 2단이라 1,208px 어치가 한계인데, 8건이 전부 긴 해설이면 넘는다.
   */
  it("1쪽은 빠른 정답 상자만큼 좁다 — 같은 해설이 2쪽에서는 들어간다", () => {
    // 1쪽 1단에 빠른 정답 상자가 얹혀 1단 칸이 좁다.
    // 그래서 같은 해설이 1쪽에서만 밀린다.
    const medium = Array.from(
      { length: 12 },
      (_, i) => `${i}단계에서 양변을 정리하면 값이 나온다.`,
    ).join(" ");
    const risks = assessAnswerKeyRisk(
      withSolutions(Array.from({ length: 25 }, () => medium)),
    );
    expect(risks.some((r) => r.page === 1)).toBe(true);
    expect(risks.find((r) => r.page === 1)!.numbers.length).toBeGreaterThan(
      risks.find((r) => r.page === 2)?.numbers.length ?? 0,
    );
  });

  it("사라지는 것은 그 쪽의 **뒷** 문항이다 — 앞에서부터 단을 채운다", () => {
    const long = Array.from(
      { length: 60 },
      (_, i) => `${i}단계에서 양변을 정리하면 값이 나온다.`,
    ).join(" ");
    const risks = assessAnswerKeyRisk(
      withSolutions(Array.from({ length: 8 }, () => long)),
    );
    const lost = risks[0]!.numbers;
    expect(lost.at(-1)).toBe(8);
    expect(lost).not.toContain(1);
  });

  it("정원(장당 8건)은 안 건드린다 — 알리기만 한다", () => {
    expect(JASEUP_GEOMETRY.answerEntriesPerPage).toBe(8);
  });

  it("해설이 통째로 없는 시험지도 경고하지 않는다", () => {
    expect(assessAnswerKeyRisk(withSolutions(Array(25).fill(null)))).toEqual(
      [],
    );
  });
});

/**
 * 🔴 **없던 축** — 「어느 유형의 해설이 한 단을 넘는가」를 아무도 안 세고 있었다.
 *
 * 2026-09-02, 확대 갈래 3차 물결이 낸 `1-1|일차방정식의 활용|53V` 의 해설이
 * **최대 1242px**(한 단 964.8px)였다. 등록 1,411유형 가운데 **그 하나뿐**이었고,
 * 2위는 854px 였다. 넘치면 세로로 잘리는 게 아니라 **같은 쪽 다른 문항의 해설이
 * 통째로 사라진다**(이 파일 머리말).
 *
 * 위의 `[적대③-C]` 검사들은 **손으로 지은 해설 문자열**만 본다. 그래서 「우리 엔진이
 * 실제로 무엇을 내놓는가」라는 축이 통째로 밖이었고, 그 축이 없으니 변이시킬 수도 없었다.
 * 원장님이 종이에서 찾아 주실 때까지 아무도 몰랐을 부류다.
 *
 * 실측 기준선(2026-09-02):
 *   · 중등 등록 유형 1,411 — 여덟 판씩(11,000판 남짓), 한 단 초과 **0** (53V 를 고친 뒤)
 *     이 쓸기는 1.3초 걸린다. 판을 늘리는 것이 이 가드의 재현율이므로 줄이지 말 것.
 *   · 초등 — 소단원 360 × 문형 × 씨앗 3 = 7,404판, 한 단 초과 **0** · 최대 405px
 *     (초4 2-5-3 꺾은선그래프). 초등은 여기서 안 쓸고 이 숫자만 남긴다 —
 *     쓸면 7,404판이라 관문이 느려지고, 초등 문형은 확대 갈래처럼 자주 늘지 않는다.
 *     늘리는 물결이 오면 그때 이 쓸기에 초등을 더할 것.
 */
describe("[지면] 등록된 중등 유형의 해설이 정답지 한 단을 넘지 않는다", () => {
  const COLUMN = JASEUP_MEASURED_PX.answerSolutionsFull;

  it("자가 살아 있다 — 일부러 큰 해설은 넘는다고 답한다", () => {
    // 눈금이 없으면 「0건」이 «깨끗»인지 «못 셈»인지 안 갈린다.
    const huge = Array.from(
      { length: 80 },
      (_, i) => `${i + 1}단계를 계산한다.`,
    ).join("\n");
    expect(estimateSolutionPx(huge)).toBeGreaterThan(COLUMN);
    expect(estimateSolutionPx("$x=1$이다.")).toBeLessThan(COLUMN);
  });

  it("모든 유형이 한 단 안에 들어온다", () => {
    const types = registeredTypes();
    // 분모가 줄면 이 검사는 조용히 눈이 먼다 — 모집단부터 못 박는다.
    expect(types.length).toBeGreaterThan(1300);

    const over: string[] = [];
    let measured = 0;
    let worst = { key: "", px: 0 };
    for (const e of types) {
      // ⚠️ 씨앗을 둘만 쓰면 **이 검사를 만들게 한 그 결함을 못 잡는다.** 53V 는
      //    판의 51.5% 가 한 단을 넘었는데, 두 판만 보면 23.5% 확률로 둘 다 안 넘는다 —
      //    실제로 처음에 그렇게 짰다가 초록이 나왔다. 여덟 판이면 0.4% 다.
      //    「몇 판을 보는가」가 곧 이 가드의 재현율이다.
      for (const [seed, variant] of [
        [20260902, 0],
        [777, 1],
        [31337, 2],
        [900001, 0],
        [4242, 1],
        [58008, 2],
        [123456, 0],
        [70707, 1],
      ] as [number, number][]) {
        let px: number;
        try {
          px = estimateSolutionPx(
            generateMiddleProblem(e.key, seed, variant).solution,
          );
        } catch {
          continue; // 그 씨앗으로 못 만드는 유형은 건너뛴다 (attempt 소진)
        }
        measured += 1;
        if (px > worst.px) worst = { key: e.key, px };
        if (px > COLUMN) over.push(`${e.key} ${Math.round(px)}px`);
      }
    }
    // 「몇 판을 실제로 쟀는가」를 같이 못 박는다 — 전부 건너뛰어도 초록이면 장식이다.
    expect(measured).toBeGreaterThan(9000);
    expect(
      over,
      `해설이 한 단(${COLUMN}px)을 넘는 유형 — 같은 쪽 다른 해설이 사라진다. ` +
        `가장 큰 것 ${worst.key} ${Math.round(worst.px)}px`,
    ).toEqual([]);
  });
});
