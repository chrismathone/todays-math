// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ③ — 읽은 글의 결정적 표기 맞춤(시험대 `normalize.py` · 2026-12-07).
 * 규칙마다 하나씩 잰다. 끼워 넣을 자리 «( ① )» · «(①» 는 건드리지 않는다.
 */
import { describe, expect, it } from "vitest";

import {
  normalizeEnglishExtractText,
  normalizeEnglishExtractValue,
} from "@/lib/english/extract/normalize";

describe("normalizeEnglishExtractText", () => {
  it("굽은 따옴표를 곧은 따옴표로", () => {
    expect(normalizeEnglishExtractText("“Yes,” she said. It’s ‘fine’.")).toBe(
      "\"Yes,\" she said. It's 'fine'.",
    );
  });

  it("말줄임 ⋯ · ··· · ... 을 … 하나로", () => {
    expect(normalizeEnglishExtractText("wait⋯ and··· then... so…")).toBe(
      "wait… and… then… so…",
    );
  });

  it("줄표(— –)는 앞뒤 띄어쓰기 없이 — 하나로 · 붙임표(-)는 그대로", () => {
    expect(
      normalizeEnglishExtractText("happen — through idea –a self-discovery"),
    ).toBe("happen—through idea—a self-discovery");
  });

  it("① ~ ⑤ 뒤의 띄어쓰기를 지운다(영문 · 밑줄 · 따옴표 앞)", () => {
    expect(
      normalizeEnglishExtractText('① vital ② <u>if</u> ③ "so" ⑤  ran'),
    ).toBe('①vital ②<u>if</u> ③"so" ⑤ran');
  });

  it("끼워 넣을 자리 «( ① )» 와 «(①» 는 그대로 둔다", () => {
    expect(normalizeEnglishExtractText("sky. ( ① ) The rain (① was")).toBe(
      "sky. ( ① ) The rain (① was",
    );
  });

  it("① 뒤가 한글이면 그대로 둔다(시험대와 같다)", () => {
    expect(normalizeEnglishExtractText("① 주제")).toBe("① 주제");
  });

  it("줄머리 각주 «* x» 를 «*x» 로 — 줄마다", () => {
    expect(
      normalizeEnglishExtractText("* foothold 발판\n** vagus nerve 미주 신경"),
    ).toBe("*foothold 발판\n**vagus nerve 미주 신경");
    // 줄 가운데의 별표는 각주 머리가 아니다
    expect(normalizeEnglishExtractText("a * b")).toBe("a * b");
  });

  it("문단 사이 빈 줄(\\n\\n)과 대화 줄바꿈은 그대로", () => {
    expect(normalizeEnglishExtractText("First.\n\nMany people\nM: Hi")).toBe(
      "First.\n\nMany people\nM: Hi",
    );
  });
});

describe("normalizeEnglishExtractValue", () => {
  it("칸 안의 모든 글자 — 배열 · 객체까지 맞추고 글자가 아닌 값은 그대로", () => {
    expect(
      normalizeEnglishExtractValue({
        passage: "“A” — b",
        options: ["① x", "it’s"],
        points: 2.7,
        figure: null,
        nested: { notes: ["* y"] },
      }),
    ).toEqual({
      passage: '"A"—b',
      options: ["①x", "it's"],
      points: 2.7,
      figure: null,
      nested: { notes: ["*y"] },
    });
  });
});
