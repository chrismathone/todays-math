import { describe, expect, it } from "vitest";
import {
  segmentUprightText,
  UPRIGHT_CELL_MAX_CHARS,
  verticalTextHtml,
} from "@/lib/textbook/binding/verticalText";

/**
 * 원장님 지적(2026-12-21) «세로(세운 글)일 때 숫자 2의 위치가 이상하네. 중2 라는 글자에서».
 * Chromium 의 `text-combine-upright` 는 앞뒤 글에 따라 숫자가 칸 가운데에서 밀렸다(시안 «H1 확정판» 견줌 그림) —
 * 붙은 영문 · 숫자 묶음을 1em 칸에 직접 넣는다.
 */
describe("세운 글 — 숫자 · 영문 묶음 나누기", () => {
  it("«중2»: 한글 다음 한 자 숫자는 빈칸 없이 한 칸", () => {
    expect(segmentUprightText("중2 부등식")).toEqual([
      { kind: "text", text: "중" },
      { kind: "cell", text: "2", scale: 1 },
      { kind: "gap" },
      { kind: "text", text: "부등식" },
    ]);
  });
  it("두 · 세 자는 한 칸에 폭을 줄여 넣는다", () => {
    const [cell, unit] = segmentUprightText("12권");
    expect(cell).toMatchObject({ kind: "cell", text: "12" });
    expect(cell.kind === "cell" && cell.scale).toBeCloseTo(0.776, 3);
    expect(unit).toEqual({ kind: "text", text: "권" });
    const three = segmentUprightText("제100회")[1];
    expect(three).toMatchObject({ kind: "cell", text: "100" });
    expect(three.kind === "cell" && three.scale).toBeLessThan(0.6);
  });
  it(`${UPRIGHT_CELL_MAX_CHARS}자를 넘는 묶음은 한 칸에 넣지 않고 눕힌다`, () => {
    expect(UPRIGHT_CELL_MAX_CHARS).toBe(3);
    expect(segmentUprightText("M2-1·B")).toEqual([
      { kind: "sideways", text: "M2-1·B" },
    ]);
    expect(segmentUprightText("2026년")).toEqual([
      { kind: "sideways", text: "2026" },
      { kind: "text", text: "년" },
    ]);
  });
  it("가운뎃점 하나도 한 칸 가운데 · 빈칸은 여러 개여도 좁은 틈 하나", () => {
    expect(segmentUprightText("2학년 ·  1학기")).toEqual([
      { kind: "cell", text: "2", scale: 1 },
      { kind: "text", text: "학년" },
      { kind: "gap" },
      { kind: "cell", text: "·", scale: 1 },
      { kind: "gap" },
      { kind: "cell", text: "1", scale: 1 },
      { kind: "text", text: "학기" },
    ]);
  });
});

describe("세로 글 HTML — 미리보기와 PDF 가 같은 함수", () => {
  it("세운 글: 칸 · 눕힘 · 틈을 표지로 싸고, 한글과 칸 사이에 빈칸 글자를 넣지 않는다", () => {
    const html = verticalTextHtml("중2 부등식 M2-1·B", "upright");
    expect(html).toBe(
      '중<span class="tb-bind-cell"><span>2</span></span><span class="tb-bind-gap"></span>부등식<span class="tb-bind-gap"></span><span class="tb-bind-side">M2-1·B</span>',
    );
    expect(html).not.toMatch(/\s<span|<\/span>\s/);
  });
  it("줄인 칸은 가로 폭만 줄인다", () => {
    expect(verticalTextHtml("12권", "upright")).toBe(
      '<span class="tb-bind-cell"><span style="transform:scaleX(0.776)">12</span></span>권',
    );
  });
  it("눕힌 글은 글을 그대로 둔다(빈칸 포함)", () => {
    expect(verticalTextHtml("중2 부등식", "sideways")).toBe("중2 부등식");
  });
  it("원고 글은 어느 방향이든 이스케이프한다", () => {
    expect(verticalTextHtml("<b>R&D</b>", "sideways")).toBe(
      "&lt;b&gt;R&amp;D&lt;/b&gt;",
    );
    const up = verticalTextHtml("<i>R&D", "upright");
    expect(up).not.toContain("<i>");
    expect(up).toContain("&lt;");
    expect(up).toContain("R&amp;D");
  });
});
