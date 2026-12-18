/**
 * 수식 라벨 안의 소문자 이어짐은 변수 곱(기울임)이다 — 2026-12-19 스캔 다시 그리기 9차.
 *
 * 종전 `toTex` 는 `$…$` 안의 영문 두 글자 이상을 전부 `\mathrm` 으로 묶어 `$y=ax$` 의 `ax` 를
 * 정자체로 찍었다(b0037 · b0039 — 그리는 쪽이 `a{x}` 로 우회). 이제 대문자가 든 이어짐(점 이름)과
 * 단위 · 함수 낱말(`MATH_WORDS`)만 정자체다. `$` 없는 글 라벨은 그대로다.
 */
import { describe, expect, it } from "vitest";

import { MATH_WORDS, toTex } from "@/lib/figure/labelTex";
import { typesetLabel } from "@/lib/figure/mathjaxLabel";

describe("수식 라벨의 소문자 변수 곱", () => {
  it("$y=ax$ 의 ax 는 묶지 않는다", () => {
    expect(toTex("$y=ax$")).toBe("y=ax");
    expect(toTex("$ab+cd$")).toBe("ab+cd");
    expect(toTex("$xy^2$")).toBe("xy^2");
  });

  it("$y=ax$ 는 $y=a{x}$ 우회와 같은 기울임 글리프로 조판된다", () => {
    const direct = typesetLabel("$y=ax$")!;
    const detour = typesetLabel("$y=a{x}$")!;
    expect(direct).not.toBeNull();
    expect(direct.widthEm).toBeCloseTo(detour.widthEm, 3);
    // 정자체(\mathrm{ax})와는 폭이 다르다 — 옛 출력과 갈린다.
    expect(direct.widthEm).not.toBeCloseTo(typesetLabel("$y=\\mathrm{ax}$")!.widthEm, 3);
  });

  it("점 이름 · 대문자가 든 이어짐 · 단위 · 함수 이름은 그대로 정자체", () => {
    expect(toTex("$AB$")).toBe("\\mathrm{AB}");
    expect(toTex("$PQ=3$")).toBe("\\mathrm{PQ}=3");
    expect(toTex("$5 mL$")).toBe("5\\,\\mathrm{mL}");
    expect(toTex("$5 cm$")).toBe("5\\,\\mathrm{cm}");
    for (const word of ["cm", "km", "kg", "min", "sin", "log"]) {
      expect(MATH_WORDS.has(word)).toBe(true);
      expect(toTex(`$${word}$`)).toBe(`\\mathrm{${word}}`);
    }
  });

  it("$ 없는 글 라벨은 예전 그대로(낱말은 정자체)", () => {
    expect(toTex("y=ax")).toBe("y=\\mathrm{ax}");
    expect(toTex("5 cm")).toBe("5\\,\\mathrm{cm}");
    expect(toTex("Ages 8")).toBe("\\mathrm{Ages}\\,8");
  });
});
