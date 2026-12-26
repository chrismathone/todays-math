/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 늘린 판 x1 (2026-12-26, 총괄 msg_7fe050ace1b0).
 *
 * 공개한 서른 유형(`c29a` ~ `c29e`)은 고치지 않는다. 공개한 유형마다 공개한 다섯 조건의 수를 조금 옮긴 조건을 골라
 * `<키>~2` 로 늘린다(`../xwide.ts` — HC10228 확장 판과 같은 고르는 법). 늘릴 수와 까닭은 `COUNT` 에 적는다.
 */
import type { HighCase, HighExpansion } from "../../spec";
import { capped, cellCounts, retext, wideTable } from "../xwide";
import { conditionLessons } from ".";

const LESSON = conditionLessons.find((l) => l.lesson === "HC10229")!;

/** 유형마다 늘릴 수(없으면 다섯). */
/**
 * 유형마다 고를 수 있는 수(`expansion-dump.ts --probe`, 2026-12-26). 까닭은 모두 같다 — 공개한 다섯 조건을 ±1~5 옮긴
 * 3,000개 가운데 검산(성립 조건 · 보기 · 열쇠)을 지나고 공개 문항 · 서로와 같은 판단이 아닌 것이 이만큼뿐이다
 * (범위의 끝 · 축의 자리가 한 칸만 움직여도 갈래가 바뀌거나 평행이동으로 같은 문항이 된다).
 */
const CAP: Record<string, number> = {
  // 독립 검토(HC10229x · 2026-12-26)에서 남은 문항이 없는 유형 — 공개 문항과 셈까지 같음 · 정답지 한 쪽을 넘음
  "half-line-constant-minimum": 0,
  "letter-leading-has-solution-closed-range-written": 0,
  "line-through-origin-between-parabolas-written": 0,
  "has-solution-closed-range-integer-minimum": 0,
  "downward-closed-range-written": 0,
  "open-range-endpoint-extreme": 0,
  "half-line-no-solution-maximum": 1,
  "judge-always-some-both-on-range": 0,
  "letter-leading-fixed-axis-range-ends": 1,
  "range-end-from-extreme-constant": 3,
  "half-line-moving-axis-written": 0,
  "moving-axis-vertex-quadratic-range-ends": 0,
  "holds-on-one-range-not-other-integer-count": 1,
  "moving-window-least-constant-equation-product": 0,
  "linear-factor-sign-change-forces-root-sum": 1,
  // 운영 길(얼린 앞 차시의 열쇠 뒤)에서 다시 잰 것
  "linear-coefficient-endpoints-integer-count": 3,
  "parabola-below-line-slope-written": 2,
  "two-variables-max-below-min-extreme": 2,
  "moving-window-outside-roots-written": 2,
  "constant-quadratic-in-k-integer-count": 3,
  // 독립 검토 뒤 못 박은 조건 수(x1FinalArgs.json)
  "parabola-below-parabola-on-range": 1,
  "both-signs-on-range-integer-count": 2,
  "integer-x-only-constant-extreme": 1,
  "graph-between-two-lines-written": 2,
  "absolute-split-range-minimum": 2,
};

/** 칸마다 일곱(4 · 3)을 늘리되, 고를 수 있는 수에서 멈춘다. */
const COUNT: Record<string, number> = capped(cellCounts(LESSON, 4, 3), CAP);

export const x229: HighExpansion = {
  lesson: "HC10229",
  same: {},
  extra: [],
  more: wideTable(LESSON, {
    salt: 2290,
    count: COUNT,
    // 독립 검토(HC10229x · 2026-12-26 «생성기의 글»). 늘린 판에서만 고친다 — 공개한 판의 글은 그대로.
    patch: {
      // 15 · 39 · 41: 분수를 감싼 괄호가 분수보다 작게 찍힌다.
      "two-variables-max-below-min-extreme": ((item: HighCase) =>
        retext(item, (t) =>
          t.replace(
            /([a-z])\((-?\\dfrac\{\d+\}\{\d+\})\)/g,
            "$1\\left($2\\right)",
          ),
        )) as never,
      // 59: 양 끝의 값이 같으면 «$3\le t\le 3$» 대신 한 값으로 적는다.
      "substitution-quadratic-in-quadratic-written": ((item: HighCase) =>
        retext(item, (t) =>
          t.replace(
            /\$t\$의 범위를 양 끝에서의 값만으로 잡아 \$([^$]+?)\\le t\\le ([^$]+?)\$로 보았다\./g,
            (all, lo: string, hi: string) =>
              lo === hi
                ? `양 끝에서의 값만 보아 $t$의 값을 $${lo}$ 하나로 보았다.`
                : all,
          ),
        )) as never,
    },
  }),
};
