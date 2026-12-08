// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ② 쪽 잘라내기 지시문 — 문항마다 도표 · 그림 상자(`figures`)도 묻는다(2026-12-08 원장님
 * «수학의 도형 엔진을 빌려오면 … 도표같은건 그려낼수 있을텐데»). 시험대에서 잰 문장(29/29)은 그대로 두고 한 줄 · 출력
 * 예시만 더했다 — 받는 쪽은 `segment.ts` 가 문항 상자 안으로 자른다.
 */
import { describe, expect, it } from "vitest";

import { buildEnglishPagePrompt } from "@/lib/english/extract/pagePrompt";

describe("buildEnglishPagePrompt — 문항 안의 도형 상자", () => {
  const prompt = buildEnglishPagePrompt("시험지.pdf");

  it("문항마다 도표 · 그래프 · 그림의 bbox 를 figures 로 묻고, 글 상자 · 보기 표는 도형이 아니라고 적는다", () => {
    expect(prompt).toMatch(/- figures: .*도표.*그래프.*그림.*bbox/);
    expect(prompt).toMatch(/figures[^\n]*보기 표[^\n]*도형이 아니다/);
    expect(prompt).toMatch(/figures[^\n]*없으면 \[\]/);
  });

  it("출력 예시의 문항에 figures 칸이 있고, 머리(groups)에는 없다", () => {
    const example = JSON.parse(
      /출력 형식\(이 형식 하나만\): (\{.*\})/.exec(prompt)![1],
    ) as {
      groups: Record<string, unknown>[];
      problems: Record<string, unknown>[];
    };
    expect(example.problems[0].figures).toEqual([]);
    expect(example.groups[0]).not.toHaveProperty("figures");
  });

  it("시험대에서 잰 문장은 그대로다(영역 경계 · 영역이 아닌 것)", () => {
    expect(prompt).toContain(
      "다음 문항 번호 줄이나 다음 공통 발문([n~m] 줄, ※ 줄)이 시작하기 전까지 그 문항에 딸린 인쇄물을 모두 담는다: 발문, 상자 속 주어진 문장·요약문, 지문, (A)(B)(C)(D) 문단, 각주(* 낱말: 뜻), 보기 ①~⑤, (A)(B)(C) 머리줄이 있는 보기 표, 도표·그림.",
    );
    expect(prompt).toContain("영역이 아닌 것(어디에도 넣지 않는다)");
  });
});
