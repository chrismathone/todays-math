/**
 * D-100 ⑶ — 중등은 도형을 좌표평면에 올려 길이 · 넓이를 구하지 않는다(고1 공통수학2 «도형의 방정식»에서 허용).
 * gap2 중등 적재 계획 전부의 행에서 «도형(넓이 · 다각형)»과 «좌표평면(좌표 · 그래프 · 축 · 좌표쌍 · 그림의 x/y 축)»이
 * 한 발문에 같이 오면 막는다(총괄 msg_28878a36cbeb — 2차 r7 의 M3-121 `quad` 를 걷으며).
 *
 * D-109 ⑶ 처럼 «좌표라는 낱말이 없다»로 재지 않는다 — 이차함수의 그래프는 좌표를 쓰는 것이 정상이다.
 * 막는 것은 **교집합**이다: 도형이 있는 발문에는 좌표가 없다.
 *
 * 🔴 운영에 이미 실은 행은 여기서 고치지 않는다 — 걸리면 번호를 알리고 아래 `REPORTED` 에 적어 둔다.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";

/** 도형 — 넓이 · 다각형 · 부채꼴 */
const SHAPE =
  /넓이|삼각형|사각형|사다리꼴|평행사변형|마름모|오각형|육각형|부채꼴/;
/** 좌표평면 — 낱말 · 축 · 좌표쌍 «$(3, …» */
const COORD = /좌표|그래프|[xy]축|\$\(\s*-?[\d\\]/;
/** 그림에 x · y 축 라벨이 둘 다 있다 */
const axesInFigure = (spec: unknown) => {
  const s = JSON.stringify(spec ?? {});
  return /"\$x\$"/.test(s) && /"\$y\$"/.test(s);
};
export function coordShape(content: string, figureSpec?: unknown): boolean {
  const stem = content.split("\n")[0]!;
  return SHAPE.test(stem) && (COORD.test(stem) || axesInFigure(figureSpec));
}

/**
 * 운영에 이미 실린 gap2 유형 가운데 걸리는 것 — 그대로 둠(2026-12-26 총괄 결정).
 * 중1 «순서쌍과 좌표평면(응용)» 의 좌표평면 위 사각형의 넓이 — 1차 계획 `middle-load-plan.json`.
 */
const REPORTED = new Set(["gap-20261222|순서쌍과 좌표평면(응용)|M1-005"]);

/**
 * 낱말은 걸리지만 D-100 ⑶ 이 막는 «도형을 좌표평면에 올려 길이 · 넓이를 구하는 방식»이 아닌 것(2026-12-26 총괄 결정).
 * M2-118 직사각형은 평면 위에 없다 — 둘레는 식을 세우는 조건이고 묻는 것은 두 그래프의 교점이다.
 * M2-128 도형은 지나는 점의 범위로만 쓴다 — 묻는 것은 직선 y=ax 의 기울기다.
 * 묻는 줄이 길이 · 넓이 · 둘레로 바뀌면 이 목록에 있어도 막는다.
 */
const NOT_MEASURED = new Set([
  "gap-20261222|일차함수의 그래프와 연립방정식의 해|M2-118",
  "gap-20261222|일차함수의 그래프와 기울기|M2-128",
]);
const asksMeasure = (stem: string) =>
  /넓이|길이|둘레|거리/.test(stem.split(/(?<=[다라]\.|하자\.)\s/).at(-1)!);

const DIR = join(
  __dirname,
  "../../../docs/planning/tracks/reports/gap2-20261222",
);
const PLANS = readdirSync(DIR)
  .filter((f) => /^middle-load-plan.*\.json$/.test(f))
  .sort();

describe("좌표 · 도형 교집합 판정", () => {
  it("좌표평면 위 도형의 넓이를 잡는다(발문 · 그림 축)", () => {
    expect(
      coordShape(
        "좌표평면 위의 세 점 $A(0,\\,2)$, $B(3,\\,0)$, $C(5,\\,4)$를 꼭짓점으로 하는 삼각형 ABC의 넓이를 구하시오.",
      ),
    ).toBe(true);
    expect(
      coordShape(
        "그림과 같이 이차함수 $y=ax^{2}$의 그래프 위에 네 점 A, B, C, D가 있고 사각형 ABCD 의 넓이가 $8$일 때",
      ),
    ).toBe(true);
    expect(
      coordShape("그림에서 삼각형 OAB 의 넓이를 구하시오.", {
        labels: { ax: { text: "$x$" }, ay: { text: "$y$" } },
      }),
    ).toBe(true);
  });
  it("예외 목록에 있어도 묻는 것이 넓이 · 둘레면 막는다", () => {
    expect(
      asksMeasure("두 직사각형의 둘레는 $8$ cm이다. $p+q$의 값을 구하시오."),
    ).toBe(false);
    expect(
      asksMeasure("세 점은 다음과 같다. 삼각형 ABC의 넓이를 구하시오."),
    ).toBe(true);
  });
  it("음성 대조 — 도형만(반원 셋) · 좌표만(두 그래프와 수평선) · 수직선 위의 수는 걸리지 않는다", () => {
    expect(
      coordShape(
        "선분 AB 위의 점 C에 대하여 반원을 그렸다. 색칠한 부분의 넓이가 $6\\pi$일 때",
      ),
    ).toBe(false);
    expect(
      coordShape(
        "두 이차함수 $y=ax^{2}$, $y=bx^{2}$의 그래프와 $x$축에 평행한 직선이 만나는 점을 A, B, C라고 하자.",
      ),
    ).toBe(false);
    expect(
      coordShape(
        "모눈종이 위에 수직선과 정사각형 ABCD를 그렸다. 점 A에 대응하는 수는 $-1$이다.",
      ),
    ).toBe(false);
  });
});

describe("gap2 중등 적재 계획 — 도형이 있는 발문에는 좌표가 없다(D-100 ⑶)", () => {
  it.each(PLANS)("%s", (file) => {
    const plan = JSON.parse(readFileSync(join(DIR, file), "utf8")) as {
      seedBase: number;
      targets: Target[];
    };
    const hits: string[] = [];
    const reported: string[] = [];
    for (const t of plan.targets) {
      const seen = new Set<string>();
      for (const r of buildTargetRows(t, plan.seedBase) as {
        content: string;
        figureSpec?: unknown;
      }[]) {
        const stem = r.content.split("\n")[0]!;
        if (seen.has(stem)) continue;
        seen.add(stem);
        if (!coordShape(r.content, r.figureSpec)) continue;
        const keys =
          (t as { typeKeys?: readonly string[] }).typeKeys ?? ([] as string[]);
        const key = keys.join(",") || file;
        if (
          keys.length &&
          keys.every((k) => NOT_MEASURED.has(k)) &&
          !asksMeasure(stem)
        )
          continue;
        (keys.length && keys.every((k) => REPORTED.has(k))
          ? reported
          : hits
        ).push(`${key} — ${stem.slice(0, 60)}`);
      }
    }
    if (reported.length)
      console.info(`${file}: 알린 것(운영) ${reported.length}행`);
    expect(hits).toEqual([]);
  });
});
