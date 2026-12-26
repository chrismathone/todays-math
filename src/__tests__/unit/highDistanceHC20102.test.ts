/**
 * 공통수학2 HC20102 «두 점 사이의 거리(2)»의 차시 시험(재검토 HC20102a 로 세움).
 *
 * 1. axis-four-points: 오답 설명마다 그 실수를 끝까지 한 값(`axisFourSlips` — 정답의 셈을 쓰지 않고 판별식과 점의 수를
 *    실수대로 바꾸어 센다)이 보기의 값과 같다. 원점의 보기는 C 가 아니라 C+1 이다(막는 흠 1). 원점 겹침 꼴이 셋 있고
 *    그 답은 원점의 값 + 1 이다(고칠 흠 2).
 */
import { describe, expect, it } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20102";
import { axisFourSlips } from "@/lib/examStudy/families/high/common2/HC20102/axis-four-points";
import type { AxisArgs } from "@/lib/examStudy/families/high/common2/HC20102/axis-count";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const spec = (key: string) => lesson.specs.find((x) => x.key === key)!;
const argsOf = (s: HighSpec) =>
  [...s.more!.each()].map((a) => [...(a as unknown[])]);
const num = (v: unknown) => Number(String(v).replace(/\$/g, ""));

describe("HC20102 axis-four-points", () => {
  const s = spec("axis-four-points");
  // 오답 설명의 말 → 그 실수의 함수
  const by: [string, keyof ReturnType<typeof axisFourSlips>][] = [
    ["한 개뿐이라 모두 세 개인데", "stop"],
    ["의 방정식만 보고", "small"],
    ["원점이 두 축에 함께 있는 것을 보지 않아", "twice"],
    ["원점이 겹치지 않으려면", "pastOrigin"],
    ["판별식에서 이차항의 계수 $2$를 빠뜨려", "noTwo"],
    ["완전제곱식으로 고칠 때", "unFactored"],
    ["반으로 나누지 않고", "halfB"],
    ["를 더한", "sum"],
  ];

  it("오답 설명대로 끝까지 푼 값이 그 보기다", () => {
    for (const a of argsOf(s)) {
      const item = s.make(...a);
      const slips = axisFourSlips(...(a as AxisArgs));
      for (const [v, why] of item.wrong ?? []) {
        const hit = by.find(([w]) => String(why).includes(w));
        expect(hit, String(why)).toBeDefined();
        expect(num(v), `${JSON.stringify(a)} ${why}`).toBe(slips[hit![1]]);
      }
    }
  });

  it("원점 겹침 꼴이 셋이고 답은 원점의 값 + 1 이다", () => {
    const meet = argsOf(s).filter((a) => {
      const [a1, a2, b1, b2] = a as AxisArgs;
      const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
      return num(s.make(...a).answer) === K + 1;
    });
    expect(meet).toHaveLength(3);
    for (const a of meet) {
      const slips = axisFourSlips(...(a as AxisArgs));
      // 원점을 두 번 세면 원점의 값에서 멈춘다 — 확인하지 않으면 틀린다
      expect(slips.twice).toBe(num(s.make(...a).answer) - 1);
    }
  });
});
