import { fillTable } from "../../lib/examStudy/families/high/common2/HC20304/fillTable";
import { describe, it, expect } from "vitest";
import {
  reassociate,
  witness,
} from "../../lib/examStudy/families/high/common2/HC20304/reassociate";
describe("HC20304 세 함수 조건의 결정성", () => {
  it("조건에 맞는 세 함수의 묶음을 다르게 골라도 묻는 값이 같다", () => {
    for (const args of reassociate.more!.each()) {
      const item = reassociate.make(...(args as never[]));
      const [l, r, p, q, t] = item.slots;
      const y = witness(
        item.form!,
        String(l),
        String(r),
        Number(p),
        Number(q),
        Number(t),
      );
      expect(item.answer).toBe("$" + y + "$");
    }
  });
  it("이전의 조건은 가운데 함수를 바꾸면 답이 바뀐다", () => {
    for (const [A, B, u, v, t] of [
      ["3x+2", "2x+1", -4, 5, -10],
      ["-2x+3", "3x+1", -1, -5, 5],
      ["-3x+4", "2x+1", -1, -3, 7],
    ] as const) {
      expect(() => witness(1, A, B, u, v, t)).toThrow(/선택/);
    }
  });
});

it("HC20304 합성 순서를 바꾼 값과 음수에서 절댓값을 빠뜨린 결과를 대조한다", () => {
  const cases = [
    [(x: number) => x * x - 3 * x, (x: number) => -2 * x + 1, 2, 13],
    [(x: number) => Math.abs(2 * x - 3), (x: number) => x * x + x - 9, -2, -30],
    [
      (x: number) => Math.abs(x + 2),
      (x: number) => Math.abs(2 * x - 9),
      -4,
      14,
    ],
  ] as const;
  for (const [f, g, t, answer] of cases) {
    expect(f(g(t)) - g(f(t))).toBe(answer);
    expect(g(f(t)) - f(g(t))).not.toBe(answer);
  }
  const [, g] = cases[1];
  expect(17 - g(-7)).toBe(-16);
  const [F, G] = cases[2];
  expect(F(-17) - 5).toBe(10);
  expect(19 - G(-2)).toBe(6);
  expect(F(-17) - G(-2)).toBe(2);
});
it("HC20304 일대일대응 표에서 안쪽 g를 생략하면 입력이 달라진다", () => {
  let seen = 0;
  for (const args of fillTable.more!.each()) {
    const item = fillTable.make(...(args as Parameters<typeof fillTable.make>));
    const table = item.slots.slice(0, 4).map(Number);
    const xs = [2, 4, 7, 13];
    let i = 0;
    const stem = (fillTable.prompt as readonly string[])[
      item.form!
    ]!.replaceAll("@", () => String(item.slots[i++]));
    for (const [, u] of stem.matchAll(/\(f\\circ g\)\((\d+)\)/g)) {
      expect(table[xs.indexOf(Number(u))]).not.toBe(Number(u));
      seen++;
    }
  }
  expect(seen).toBe(9);
});
