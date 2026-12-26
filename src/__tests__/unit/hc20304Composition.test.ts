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
