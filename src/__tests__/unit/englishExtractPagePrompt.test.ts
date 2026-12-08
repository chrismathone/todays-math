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

/*
 * 쪽 방향(2026-12-08 원장님 «수학 «문제 추출»에만 있는 두 기능을 영어에도» ① 거꾸로 스캔된 쪽). 영어는 쪽 나누기(②)가 번호표를
 * 찍은 쪽 그림 위에서 일어나 뒤집힌 쪽은 ② 부터 쓸모가 없다 — 그래서 수학처럼 문항 읽기에서가 아니라 쪽 인식 응답에서 받는다.
 * 문장은 수학 쪽 인식의 방향 규칙(`sourcePrompts.ts` PAGE ORIENTATION)과 같은 뜻이다. 기존 문장은 고치지 않고 더하기만 한다.
 */
describe("buildEnglishPagePrompt — 쪽 방향(upsideDown)", () => {
  const prompt = buildEnglishPagePrompt("시험지.pdf");
  const lines = prompt.split("\n");

  it("인쇄된 글자가 180도 뒤집힌 쪽만 upsideDown: true · 옆으로 누운 쪽 · 손글씨 · 모르면 false 라고 묻는다", () => {
    const orientation = lines.find((line) => line.startsWith("쪽 방향:"));
    expect(orientation).toBeDefined();
    expect(orientation).toMatch(/180도/);
    expect(orientation).toMatch(/upsideDown: true/);
    expect(orientation).toMatch(/90도[^\n]*false/);
    expect(orientation).toMatch(/손글씨/);
    expect(orientation).toMatch(/확실하지 않으면 false/);
    // 뒤집혀 있어도 영역은 평소처럼 찾는다 — 화면이 쪽을 돌려 한 번 더 보낸다
    expect(orientation).toMatch(/평소처럼/);
  });

  it("출력 객체의 맨 위에 upsideDown 을 더하는 예시는 따로 한 줄 — 시험대에서 잰 출력 형식 줄은 그대로다", () => {
    const format = lines.find((line) =>
      line.startsWith("출력 형식(이 형식 하나만): "),
    );
    expect(format).toBeDefined();
    expect(format).not.toContain("upsideDown");
    const added = lines.find(
      (line) => line.includes("upsideDown") && line.includes("출력 객체"),
    );
    expect(added).toBeDefined();
    // 칸 하나만 더한 꼴 — 맨 위에 upsideDown, 그 뒤는 출력 형식 줄과 같은 차례
    expect(added).toContain('{"upsideDown":false,"detectionOnly":true,');
    expect(added).toMatch(/나머지 칸은 위 출력 형식 그대로/);
  });

  it("새 줄은 출력 형식 줄 뒤에 더했다 — 앞의 잰 문장 차례가 그대로다", () => {
    const format = lines.findIndex((line) =>
      line.startsWith("출력 형식(이 형식 하나만): "),
    );
    const orientation = lines.findIndex((line) => line.startsWith("쪽 방향:"));
    expect(orientation).toBeGreaterThan(format);
    expect(lines.at(-1)).toMatch(/^<source-name-data>/);
  });
});
