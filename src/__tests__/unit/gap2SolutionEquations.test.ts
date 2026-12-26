/**
 * gap2 의 모든 적재 계획(1차 · 2차 r2 ~ r6, 운영에 실은 것까지)의 해설 등식을 양변 셈으로 견준다(총괄 fix-mid5a).
 *
 * 정답만 따로 푸는 시험은 해설 중간의 틀린 등식을 못 잡는다(사다리꼴 해설의 △AMD 가 절반이었다).
 * 운영에 실은 행은 여기서 고치지 않는다 — 거짓이 나오면 번호를 알린다.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { checkSolutionEquations } from "../helpers/solutionEquations";

describe("해설 등식 검사기", () => {
  it("틀린 셈을 잡는다", () => {
    expect(checkSolutionEquations("$2\\times 3+4=11$이다.").false).toEqual([
      "2\\times 3+4 = 11",
    ]);
  });
  it("답의 문자는 항등식으로 — 절반이 된 넓이를 잡는다", () => {
    const sol =
      "넓이는 $\\dfrac{1}{2}(2x)(2x+2)=(x)(2x+2)=2x^{2}+2x$이고, $12x^{2}-(2x^{2}+2x)=10x^{2}+2x$이다.";
    const r = checkSolutionEquations(sol, "$10x^{2}+2x$");
    expect(r.false).toEqual(["12x^{2}-(2x^{2}+2x) = 10x^{2}+2x"]);
    expect(
      checkSolutionEquations("$(x)(2x+2)=2x^{2}+3x$", "$x$").false,
    ).toHaveLength(1);
  });
  it("해설이 정한 값은 넣어 본다 — 근이 둘이면 둘 다", () => {
    const ok =
      "$x^{2}-x-6=0$, $(x-3)(x+2)=0$이므로 $x=3$ 또는 $x=-2$이다. $2x+1=7$";
    expect(checkSolutionEquations(ok).false).toEqual([]);
    expect(checkSolutionEquations(`${ok}, $3x=10$`).false).toEqual(["3x = 10"]);
  });
  it("발문이 정한 문자도 넣는다", () => {
    const r = checkSolutionEquations(
      "$\\sqrt{430}=10a$",
      "$10a$",
      "$\\sqrt{4.3}=a$일 때",
    );
    expect(r.false).toEqual([]);
    expect(
      checkSolutionEquations("$\\sqrt{430}=100a$", "$100a$", "$\\sqrt{4.3}=a$")
        .false,
    ).toHaveLength(1);
  });
  it("단위가 다른 환산은 같은 단위로 바꿔 견준다", () => {
    const ok = "$1\\,\\mathrm{km}=100000\\,\\mathrm{cm}$";
    expect(checkSolutionEquations(ok).false).toEqual([]);
    expect(checkSolutionEquations(ok).checked).toBe(1);
    const wrong = "$1\\,\\mathrm{km}=10000\\,\\mathrm{cm}$";
    expect(checkSolutionEquations(wrong).false).toHaveLength(1);
  });
  it("값을 모르는 문자의 방정식 · 정의는 조건이라 견주지 않는다", () => {
    const r = checkSolutionEquations("$x+y=18$, $y=2x-1$, $ab=21$");
    expect(r.false).toEqual([]);
    expect(r.conditions).toBe(3);
  });
});

const DIR = join(
  __dirname,
  "../../../docs/planning/tracks/reports/gap2-20261222",
);
const PLANS = readdirSync(DIR)
  .filter((f) => /^middle-load-plan.*\.json$/.test(f))
  .sort();

describe("gap2 적재 계획의 해설 등식", () => {
  it.each(PLANS)("%s — 거짓 등식이 없다", (file) => {
    const plan = JSON.parse(readFileSync(join(DIR, file), "utf8")) as {
      seedBase: number;
      targets: Target[];
    };
    const bad: string[] = [];
    let checked = 0;
    let conditions = 0;
    let unreadable = 0;
    let no = 0;
    for (const t of plan.targets) {
      const seen = new Set<string>();
      for (const r of buildTargetRows(t, plan.seedBase)) {
        if (seen.has(r.solution)) continue;
        seen.add(r.solution);
        no += 1;
        const rep = checkSolutionEquations(
          r.solution,
          r.answer.startsWith("$") ? r.answer : "",
          r.content,
        );
        checked += rep.checked;
        conditions += rep.conditions;
        unreadable += rep.unreadable.length;
        for (const f of rep.false) bad.push(`#${no} ${f}`);
      }
    }
    // 못 견준 수를 남긴다 — 다음 유형에서 갑자기 늘면 보이게
    console.info(
      `${file}: 견준 등식 ${checked} · 조건이라 안 견줌 ${conditions} · 읽지 못한 조각 ${unreadable}`,
    );
    expect(bad).toEqual([]);
    expect(checked).toBeGreaterThan(0);
  });
});
