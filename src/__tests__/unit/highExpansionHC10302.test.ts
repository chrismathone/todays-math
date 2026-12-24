// @vitest-environment node
/**
 * HC10302(순열) 확장 판 x1을 지킨다. 공통 시험(`highExpansion.test.ts`)이 검산 · 변조 · 겹침 · 상한을 본다.
 */
import { describe, expect, it } from "vitest";
import { machine } from "@/lib/examStudy/families/high/more";

describe("HC10302 확장 판 x1 — 표기 검사", () => {
  it("순열 · 조합의 수의 앞 첨자 자리 «{}_»는 지나가고, 아래첨자가 없는 빈 묶음은 여전히 막는다", () => {
    for (const ok of [
      "${}_{5}\\mathrm{P}_{2}=5\\times 4=20$",
      "${}_{n}\\mathrm{P}_{3}=2\\times {}_{n}\\mathrm{P}_{2}+4\\times {}_{n}\\mathrm{P}_{1}$",
      "${}_{6}\\mathrm{C}_{2}=15$",
    ])
      expect(machine(ok), ok).toEqual([]);
    for (const bad of ["$x^{}+1$", "$f()=3$", "${}+2$", "$a{}b$"])
      expect(machine(bad).some((m) => m.startsWith("빈 묶음")), bad).toBe(true);
  });
});
