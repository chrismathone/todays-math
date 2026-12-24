/**
 * 공통수학2 HC20201 «집합의 뜻과 표현»의 차시 시험(첫 검토의 막는 흠 · 고칠 흠이 되살아나지 않게).
 *
 * 1. 뒤 차시의 기호 n( ) 가 발문 · 해설 · 채점 기준 · 오답 설명 어디에도 없다(검토 4 — HC20202 의 기호).
 * 2. 합을 묻는 유형에서 «0 을 빠뜨림 · x 와 y 가 같은 짝을 뺌 · 같은 값을 두 번 셈»의 합이 정답과 다르다(검토 5).
 * 3. 연산으로 만든 집합 두 유형(A2 · A6)은 한 열쇠를 쓰고, 맞바꿈 · 평행이동 · 배수 · 부호 · x−y 를 지운다(검토 1).
 */
import { describe, expect, it } from "vitest";

import { lesson } from "@/lib/examStudy/families/high/common2/HC20201";
import {
  opTwin,
  sameDropped,
  made,
  SMALL,
} from "@/lib/examStudy/families/high/common2/HC20201/ops";
import { nums, sum } from "@/lib/examStudy/families/high/common2/sets/core";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

/** 유형의 `more`가 고를 수 있는 조건(시험 · 감사를 지난 것) */
function usable(s: HighSpec): unknown[][] {
  const more = s.more!;
  return [...more.each()]
    .map((a) => [...(a as unknown[])])
    .filter(
      (a) =>
        !more.test?.(...(a as never[])) && !more.audit?.(...(a as never[])),
    );
}
/** 문항에 찍히는 글 전부(발문 틀 · 해설 · 채점 기준 · 오답과 그 설명) */
function texts(s: HighSpec, args: unknown[]): string[] {
  // 고르는 쪽(`lookAt`)처럼 만들다 던지는 조건(그림의 칸이 모자람 등)은 문항이 되지 않는다 — 건너뛴다.
  let item: ReturnType<HighSpec["make"]>;
  try {
    item = s.make(...args);
  } catch {
    return [];
  }
  const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
  return [
    prompts[item.form ?? 0],
    ...item.steps.flatMap((l) =>
      typeof l === "string" ? [l] : l.slice(0, 4).map(String),
    ),
    ...(item.wrong ?? []).flatMap(([v, why]) => [String(v), why]),
    item.answer,
  ];
}

describe("HC20201", () => {
  it("뒤 차시의 기호 n( ) 를 쓰지 않는다", () => {
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of texts(s, a))
          expect(
            /\bn\s*\\?\(/.test(t),
            `${s.key} ${JSON.stringify(a)}\n${t}`,
          ).toBe(false);
  });

  it("«약수»는 «양의 약수» 또는 «정수인 약수»로 쓴다", () => {
    for (const s of lesson.specs)
      for (const a of usable(s))
        for (const t of texts(s, a))
          expect(/(?<!양)의 약수/.test(t), `${s.key}: ${t}`).toBe(false);
  });

  it("연산으로 만든 집합: 0 이 원소가 아니고 같은 짝을 빼도 합이 다르다", () => {
    for (const key of ["operation-set-pick", "operation-set-explain"]) {
      const s = lesson.specs.find((x) => x.key === key)!;
      const all = usable(s) as [number, number, number][];
      expect(all.length).toBeGreaterThan(0);
      for (const [op, i, j] of all) {
        const { values, set } = made(op, i, j);
        const right = sum(nums(set));
        expect(nums(set).includes(0)).toBe(false);
        expect(sum(values)).not.toBe(right);
        if (SMALL[i].some((x) => SMALL[j].includes(x)))
          expect(sameDropped(op, i, j)).not.toBe(right);
      }
    }
  });

  it("연산으로 만든 집합의 같은 문항 열쇠는 맞바꿈 · 평행이동 · 배수 · 부호 · 뺄셈을 지운다", () => {
    const at = (xs: number[]) => SMALL.findIndex((y) => y.join() === xs.join());
    // 맞바꿈
    expect(opTwin(0, at([1, 2, 4]), at([1, 3]))).toBe(
      opTwin(0, at([1, 3]), at([1, 2, 4])),
    );
    // 평행이동 · 배수
    expect(opTwin(0, at([1, 2, 3]), at([1, 3]))).toBe(
      opTwin(0, at([1, 3, 5]), at([2, 4])),
    );
    // x−y 는 B 의 부호를 바꾼 x+y — B 가 대칭이면 같은 꼴
    expect(opTwin(2, at([1, 2, 4]), at([1, 3, 5]))).toBe(
      opTwin(0, at([1, 2, 4]), at([1, 3, 5])),
    );
    // 곱: 부호 · 배수
    expect(opTwin(1, at([1, 2]), at([-1, 1]))).toBe(
      opTwin(1, at([2, 4]), at([-1, 1])),
    );
  });

  it("합을 묻는 단답 · 서술 유형은 0 이 든 집합을 쓰지 않는다(0 이 원소인지가 판단이 아닌 유형은 뺀다)", () => {
    // 이차부등식의 정수해(A3)와 분수의 값이 정수(A7)는 범위가 0 을 지나 0 이 들어가도 된다 — 0 이 원소인지가
    // 판단이 아니고, 두 유형 모두 음수인 원소를 가르는 판단이 답을 가른다(총괄 결정 msg_e82cc158d996 의 2).
    const keys = [
      "roster-sum-from-condition",
      "condition-to-roster-explain",
      "powers-of-i-roster",
      "abs-values-set",
    ];
    for (const key of keys) {
      const s = lesson.specs.find((x) => x.key === key)!;
      for (const a of usable(s)) {
        const item = s.make(...a);
        const roster = item.steps
          .map((l) => (typeof l === "string" ? l : l[0]))
          .join(" ")
          .match(/A=\\\{([^}]*)\\\}/);
        expect(roster, `${key} ${JSON.stringify(a)}`).not.toBeNull();
        expect(
          roster![1]
            .split(",")
            .map((x) => x.trim())
            .includes("0"),
          `${key} ${JSON.stringify(a)}`,
        ).toBe(false);
      }
    }
  });
});
