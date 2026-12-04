import { describe, expect, it } from "vitest";
import { preprocessMathText } from "@/lib/math/textPreprocess";

/**
 * 원장님 2026-12-04 «16번» — «넓이를 $S$라 할 때»의 S 가 점 라벨처럼 정자로 찍혔다.
 * 홀로 쓰인 대문자는 기본이 점·도형 라벨(정자)이고, **양을 이름 붙인 자리**만 기울인다.
 */
const upright = (letter: string, out: string) =>
  out.includes(`\\mathrm{${letter}}`);

describe("양의 이름인 홀 대문자는 기울인다", () => {
  it("넓이를 S라 하면 S 는 기울이고, 같은 문항의 다른 S 도 같게", () => {
    const out = preprocessMathText(
      "곡선과 $x$축으로 둘러싸인 부분의 넓이를 $S$라 할 때, $S$의 값은?",
    );
    expect(upright("S", out)).toBe(false);
    expect(out.match(/\{S\}/g)?.length).toBe(2);
  });

  it("부피 · 개수 · 확률 · 합도 양이다", () => {
    for (const noun of ["부피", "개수", "확률", "합"])
      expect(upright("V", preprocessMathText(`그 ${noun}를 $V$라 하자.`))).toBe(
        false,
      );
  });

  it("점 · 교점 · 원 의 이름은 그대로 정자", () => {
    expect(
      upright("P", preprocessMathText("두 곡선의 교점을 $P$라 할 때")),
    ).toBe(true);
    expect(upright("A", preprocessMathText("점 $A$에서 그은 접선"))).toBe(true);
    expect(upright("O", preprocessMathText("원 $O$의 반지름"))).toBe(true);
  });

  it("더 가까운 명사가 정한다 — «넓이가 최대인 점을 P»는 점", () => {
    expect(
      upright(
        "P",
        preprocessMathText("삼각형의 넓이가 최대가 되는 점을 $P$라 할 때"),
      ),
    ).toBe(true);
    expect(
      upright("S", preprocessMathText("삼각형 $ABC$의 넓이를 $S$라 할 때")),
    ).toBe(false);
  });

  it("문장이 끝나면 앞 문장의 명사를 안 본다", () => {
    expect(
      upright("A", preprocessMathText("넓이는 4이다. $A$에서 그은 선분")),
    ).toBe(true);
  });

  it("한 문항에서 같은 글자가 점으로도 쓰이면 손대지 않는다", () => {
    const out = preprocessMathText("점 $S$를 지나고, 넓이를 $S$라 하자.");
    expect(out.match(/\\mathrm\{S\}/g)?.length).toBe(2);
  });

  it("여러 글자 라벨 · 첨자 붙은 글자는 이 규칙 밖", () => {
    const out = preprocessMathText("넓이를 $S_1$, 삼각형 $ABC$");
    expect(out).toContain("S_1");
    expect(upright("ABC", out)).toBe(true);
  });
});
