// @vitest-environment node
/** 늘린 판 차시를 올리기 전 검사(`preflight.ts`)의 연립부등식 판정. 차시 전체 검사는 그 명령으로 돈다. */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { chainFaults } from "../../../scripts/qa/high-items/adoption/preflight";

describe("연립부등식의 차례", () => {
  it("작은 끝이 오른쪽이거나 큰 수부터 쓰면 짚는다", () => {
    expect(chainFaults("3<x<1")).toHaveLength(1);
    expect(chainFaults("2\\le x-1<-1")).toHaveLength(1);
    expect(chainFaults("\\dfrac{1}{2}<x\\leq -\\dfrac{1}{3}")).toHaveLength(1);
    expect(chainFaults("-\\dfrac{1}{2}<x\\leq \\dfrac{1}{3}")).toHaveLength(0);
    expect(chainFaults("\\dfrac{3}{2}<x\\leq \\dfrac{1}{3}")).toHaveLength(1);
    expect(chainFaults("3>x>1")).toHaveLength(1);
  });
  it("바른 차례 · 연립부등식이 아닌 부등식은 짚지 않는다", () => {
    expect(chainFaults("-3<x<1")).toEqual([]);
    expect(chainFaults("1\\le 2x+1<5")).toEqual([]);
    // 모순을 보이는 식: 가운데에 문자가 없다.
    expect(chainFaults("(x-1)^2\\le -1<0")).toEqual([]);
    expect(chainFaults("2\\le -1<0")).toEqual([]);
    // 끝이 지수 · 괄호 뒤의 수다.
    expect(chainFaults("x^2<x<1")).toEqual([]);
  });
});
