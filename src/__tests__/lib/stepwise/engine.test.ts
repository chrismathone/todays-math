import { describe, expect, it } from "vitest";
import {
  guidedStepsFor,
  mistakesFor,
  rng,
  buildAnswerItem,
  buildFindErrorItem,
  buildGuidedItem,
  buildWhyItem,
  applyKind,
  makeProblem,
  type Tier,
} from "@/lib/stepwise/generate";
import {
  eq,
  equivalent,
  evalSide,
  gt,
  linearOf,
  nt,
  sameForm,
  solutionOf,
  toLatex,
  xt,
} from "@/lib/stepwise/equation";
import { rat, ratEq, ratToNumber } from "@/lib/stepwise/rational";
import {
  objectParticle,
  toParticle,
  topicParticle,
  withParticle,
} from "@/lib/stepwise/josa";

const TIERS: Tier[] = [1, 2, 3, 4];
const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);

describe("problem generation", () => {
  it("is deterministic per seed", () => {
    for (const tier of TIERS) {
      const a = makeProblem(tier, 42);
      const b = makeProblem(tier, 42);
      expect(toLatex(a.eq)).toBe(toLatex(b.eq));
    }
  });

  it("varies with the seed", () => {
    for (const tier of TIERS) {
      const seen = new Set(
        SEEDS.slice(0, 40).map((s) => toLatex(makeProblem(tier, s).eq)),
      );
      expect(seen.size).toBeGreaterThan(20);
    }
  });

  it("has an integer solution that satisfies the original equation (checked by substitution)", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const p = makeProblem(tier, seed);
        expect(Number.isInteger(p.x)).toBe(true);
        // independent path: plug x into both sides
        const l = evalSide(p.eq.l, rat(p.x));
        const r = evalSide(p.eq.r, rat(p.x));
        expect(ratEq(l, r)).toBe(true);
        const sol = solutionOf(p.eq);
        expect(sol.kind).toBe("one");
      }
  });
});

describe("guided item", () => {
  it("each correct step keeps the equation equivalent and ends at x = solution", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const item = buildGuidedItem(tier, seed, new Set());
        let prev = item.problem.eq;
        for (const step of item.steps) {
          expect(toLatex(step.before)).toBe(toLatex(prev));
          const correct = step.choices[step.answerIndex]!;
          expect(equivalent(prev, correct.eq)).toBe(true);
          prev = correct.eq;
        }
        const last = item.steps[item.steps.length - 1]!;
        expect(toLatex(last.choices[last.answerIndex]!.eq)).toBe(
          `x = ${item.problem.x}`,
        );
      }
  });

  it("offers four distinct solution lines; every wrong one is a wrong result of the same action", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const item = buildGuidedItem(tier, seed, new Set());
        for (const step of item.steps) {
          if (step.ask === "why") continue;
          expect(step.choices).toHaveLength(4);
          expect(
            new Set(step.choices.map((c) => `${c.act}|${toLatex(c.eq)}`)).size,
          ).toBe(4);
          const right = step.choices[step.answerIndex]!;
          expect(right.claimed).toBe(step.kind);
          expect(toLatex(right.eq)).toBe(
            toLatex(applyKind(step.before, step.kind)),
          );
          expect(right.act).toMatch(/면$/);
          step.choices.forEach((c, i) => {
            if (i === step.answerIndex) return;
            expect(c.reason && c.reason.length).toBeTruthy();
            expect(c.tag && c.tag.length).toBeTruthy();
            // 검토 2026-11-26 — 한 일은 넷 다 같고(이름만 틀린 줄 · 다른 일을 한 줄 없음), 오답은 바른 식과 해가 다르다
            expect(c.act).toBe(right.act);
            expect(c.claimed).toBe(step.kind);
            expect(equivalent(step.before, c.eq)).toBe(false);
          });
        }
      }
  });

  it("says the right sign rule when dividing", () => {
    let seen = 0;
    for (const tier of TIERS)
      for (const seed of SEEDS)
        for (const step of buildGuidedItem(tier, seed, new Set()).steps) {
          if (step.kind !== "divide") continue;
          const L = linearOf(step.before.l);
          const R = linearOf(step.before.r);
          for (const c of step.choices)
            if (c.tag === "나눌 때 부호") {
              seen++;
              const same = L.a.n < 0 === R.b.n < 0;
              expect(c.reason).toContain(same ? "같은 두 수" : "다른 두 수");
            }
        }
    expect(seen).toBeGreaterThan(50);
  });

  it("places the answer in varied positions", () => {
    const positions = new Set<number>();
    for (const seed of SEEDS.slice(0, 60))
      for (const s of buildGuidedItem(2, seed, new Set()).steps)
        positions.add(s.answerIndex);
    expect(positions.size).toBe(4);
  });

  it("auto-fills mastered step kinds but always asks at least one step", () => {
    const all = new Set([
      "distribute",
      "combine",
      "moveConst",
      "moveX",
      "divide",
    ] as const);
    for (const seed of SEEDS.slice(0, 80)) {
      const item = buildGuidedItem(2, seed, new Set(["divide"]));
      for (const s of item.steps)
        expect(s.autoFilled).toBe(s.kind === "divide");
      const full = buildGuidedItem(4, seed, all);
      expect(full.steps.some((s) => !s.autoFilled)).toBe(true);
    }
  });

  it("asks for the next line and names a rule on every choice", () => {
    const item = buildGuidedItem(2, 5, new Set());
    for (const s of item.steps) {
      expect(s.prompt).toBe(
        s.ask === "why" ? "이 줄이 나온 까닭은?" : "다음 줄은?",
      );
      for (const c of s.choices)
        expect(["분배법칙", "동류항 계산", "등식의 성질"]).toContain(c.rule);
    }
  });

  it("asks the reason for the bracket step; no wrong reason produces the shown line", () => {
    let steps = 0;
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        for (const step of buildGuidedItem(tier, seed, new Set()).steps) {
          expect(step.ask).toBe(step.kind === "distribute" ? "why" : "next");
          if (step.ask !== "why") continue;
          steps++;
          const shown = applyKind(step.before, "distribute");
          expect(step.choices).toHaveLength(4);
          expect(new Set(step.choices.map((c) => c.act)).size).toBe(4);
          const right = step.choices[step.answerIndex]!;
          expect(sameForm(right.eq, shown)).toBe(true);
          expect(right.act).toMatch(/괄호 안 모든 항에 곱하면$/);
          // 넷은 «x항에 곱했나 × 수에 곱했나»의 네 조합
          const acts = step.choices.map((c) => c.act).join(" / ");
          expect(acts).toMatch(/x항에만 곱하면/);
          expect(acts).toMatch(/숫자에만 곱하면/);
          expect(acts).toMatch(/곱하지 않고 괄호만 풀면/);
          step.choices.forEach((c, i) => {
            if (i === step.answerIndex) return;
            // 그 일을 실제로 한 결과가 보여 준 줄과 다르다 — 맞는 까닭을 오답으로 내지 않는다
            expect(sameForm(c.eq, shown)).toBe(false);
            expect(c.reason).toContain(toLatex(c.eq));
          });
        }
      }
    expect(steps).toBeGreaterThan(300);
  });

  it("can ask the bracket step as a next line (recheck of applying it)", () => {
    for (const seed of SEEDS.slice(0, 60)) {
      const item = buildGuidedItem(3, seed, new Set(), {
        distributeAsk: "next",
      });
      for (const st of item.steps)
        if (st.kind === "distribute" && st.choices.length > 1)
          expect(st.ask).toBe("next");
    }
  });

  it("works on brackets with the number first (word problem «13 − x»)", () => {
    // 700(13 − x): «숫자에만 곱하면»의 줄은 13 에만 곱한 줄이어야 한다(검토 2026-11-26 — 51% 가 x항에 곱한 줄을 보였다)
    const e = eq([xt(500), gt(700, [nt(13), xt(-1)])], [nt(7300)]);
    const steps = guidedStepsFor(e, rng(1), new Set())!;
    const st = steps.find((x) => x.kind === "distribute")!;
    expect(st.ask).toBe("why");
    const only = st.choices.find((c) => c.act.endsWith("숫자에만 곱하면"))!;
    expect(toLatex(only.eq)).toBe("500x + 9100 - x = 7300");
    const xOnly = st.choices.find((c) => c.act.endsWith("x항에만 곱하면"))!;
    expect(toLatex(xOnly.eq)).toBe("500x + 13 - 700x = 7300");
  });

  it("offers wrong lines when like x-terms are combined (word problem «500x − 700x»)", () => {
    const e = eq([xt(500), nt(9100), xt(-700)], [nt(7300)]);
    const ms = mistakesFor(e, "combine").map((m) => toLatex(m.eq));
    expect(ms).toContain("1200x + 9100 = 7300");
    expect(ms).toContain("200x + 9100 = 7300");
    expect(ms).toContain("500x + 9100 = 7300");
  });
});

describe("sameForm", () => {
  it("ignores term order and side swap, not values", () => {
    const a = eq([xt(3), nt(18)], [nt(30)]);
    expect(sameForm(a, eq([nt(18), xt(3)], [nt(30)]))).toBe(true);
    expect(sameForm(a, eq([nt(30)], [xt(3), nt(18)]))).toBe(true);
    expect(sameForm(a, eq([xt(3), nt(-18)], [nt(30)]))).toBe(false);
    expect(sameForm(a, eq([xt(3)], [nt(12)]))).toBe(false);
  });
});

describe("find-error item", () => {
  it("has exactly one line that breaks equivalence, and it is the answer", () => {
    for (const seed of SEEDS) {
      const item = buildFindErrorItem(4, seed);
      expect(item.lines.length).toBeGreaterThanOrEqual(3);
      expect(item.lines.length).toBeLessThanOrEqual(4);
      let prev = item.problem.eq;
      const broken: number[] = [];
      item.lines.forEach((line, i) => {
        if (!equivalent(prev, line)) broken.push(i);
        prev = line;
      });
      expect(broken).toEqual([item.answerIndex]);
      expect(item.reason.length).toBeGreaterThan(0);
      expect(item.notes).toHaveLength(item.lines.length);
      // the wrong path ends at a wrong value
      const last = item.lines[item.lines.length - 1]!;
      expect(toLatex(last)).not.toBe(`x = ${item.problem.x}`);
    }
  });

  it("places the error on varied lines", () => {
    const pos = new Set(
      SEEDS.slice(0, 80).map((s) => buildFindErrorItem(4, s).answerIndex),
    );
    expect(pos.size).toBeGreaterThanOrEqual(3);
  });
});

describe("answer item", () => {
  it("has four distinct values and exactly one solves the equation", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const item = buildAnswerItem(tier, seed);
        expect(item.choices).toHaveLength(4);
        expect(new Set(item.choices.map((c) => c.latex)).size).toBe(4);
        const solving = item.choices.filter((c) =>
          ratEq(
            evalSide(item.problem.eq.l, c.value),
            evalSide(item.problem.eq.r, c.value),
          ),
        );
        expect(solving).toHaveLength(1);
        expect(ratToNumber(item.choices[item.answerIndex]!.value)).toBe(
          item.problem.x,
        );
      }
  });
});

describe("why item", () => {
  it("exactly one listed operation turns the line into the next line", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS.slice(0, 120)) {
        const item = buildWhyItem(tier, seed);
        expect(item.choices).toHaveLength(4);
        expect(new Set(item.choices.map((c) => c.text)).size).toBe(4);
        const producing = item.choices.filter(
          (c) => toLatex(c.apply(item.before)) === toLatex(item.after),
        );
        expect(producing).toHaveLength(1);
        expect(producing[0]).toBe(item.choices[item.answerIndex]);
      }
  });
});

describe("josa", () => {
  it("picks 을/를 and 으로/로 by the Korean reading of the last digit", () => {
    expect(objectParticle("3")).toBe("을");
    expect(objectParticle("2")).toBe("를");
    expect(objectParticle("10")).toBe("을");
    expect(objectParticle("2x")).toBe("를");
    expect(toParticle("3")).toBe("으로");
    expect(toParticle("7")).toBe("로");
    expect(toParticle("2")).toBe("로");
    expect(toParticle("6")).toBe("으로");
    expect(withParticle("3")).toBe("과");
    expect(withParticle("2")).toBe("와");
    expect(topicParticle("5")).toBe("는");
    expect(topicParticle("1")).toBe("은");
  });

  it("never hardcodes a particle right after a number in generated text", () => {
    const texts: string[] = [];
    for (const tier of TIERS)
      for (const seed of SEEDS.slice(0, 60)) {
        for (const s of buildGuidedItem(tier, seed, new Set()).steps) {
          texts.push(s.prompt);
          s.choices.forEach((c) => {
            texts.push(c.act);
            if (c.reason) texts.push(c.reason);
          });
        }
        texts.push(...buildWhyItem(tier, seed).choices.map((c) => c.text));
      }
    // 숫자로 끝나는 수식 뒤의 조사가 소리와 맞는가: 받침 없는 2·4·5·9 뒤에 을/은/과/으로 금지, 받침 있는 0·3·6 뒤에 를/는/와 금지
    for (const t of texts) {
      expect(t).not.toMatch(/[2459]\$(을|은|과|으로)/);
      expect(t).not.toMatch(/[0136]\$(를|는|와)(?![가-힣])/);
      expect(t).not.toMatch(/[178]\$으로/);
      expect(t).not.toMatch(/[036]\$로/);
    }
  });
});
