import { describe, expect, it } from "vitest";
import { equivalent, solutionOf, toLatex } from "@/lib/stepwise/equation";
import { rat, ratEq } from "@/lib/stepwise/rational";
import { WORD_KINDS, buildWordItem, type WordPick } from "@/lib/stepwise/word";

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7919 + 13);
const picks = (stages: ReturnType<typeof buildWordItem>["stages"]) =>
  stages.filter((s): s is WordPick => s.stage !== "solve");

describe("활용 문제", () => {
  it("is deterministic and varies with the seed", () => {
    for (const k of WORD_KINDS) {
      expect(JSON.stringify(buildWordItem(k, 5, new Set()))).toBe(
        JSON.stringify(buildWordItem(k, 5, new Set())),
      );
      const stories = new Set(
        SEEDS.slice(0, 30).map((s) => buildWordItem(k, s, new Set()).story),
      );
      expect(stories.size).toBeGreaterThan(15);
    }
  });

  it("runs represent → equation → solve steps → answer, and the equation solves to x", () => {
    for (const k of WORD_KINDS)
      for (const seed of SEEDS) {
        const it = buildWordItem(k, seed, new Set());
        const kinds = it.stages.map((s) => s.stage);
        expect(kinds[0]).toBe("represent");
        expect(kinds[1]).toBe("equation");
        expect(kinds.at(-1)).toBe("answer");
        expect(kinds.slice(2, -1).every((s) => s === "solve")).toBe(true);
        const sol = solutionOf(it.eq);
        expect(sol.kind === "one" && ratEq(sol.x, rat(it.x))).toBe(true);
        expect(Number.isInteger(it.x) && it.x > 0).toBe(true);
        expect(Number.isInteger(it.answer) && it.answer > 0).toBe(true);
        // 풀이 단계는 바른 식에서 시작해 x = 해로 끝난다
        let prev = it.eq;
        for (const s of it.stages) {
          if (s.stage !== "solve") continue;
          expect(toLatex(s.step.before)).toBe(toLatex(prev));
          prev = s.step.choices[s.step.answerIndex]!.eq;
          expect(equivalent(it.eq, prev)).toBe(true);
        }
        expect(toLatex(prev)).toBe(`x = ${it.x}`);
      }
  });

  it("each pick has four distinct choices; the wrong ones carry a clue and a reason", () => {
    const positions = new Set<number>();
    for (const k of WORD_KINDS)
      for (const seed of SEEDS) {
        for (const p of picks(buildWordItem(k, seed, new Set()).stages)) {
          expect(p.choices).toHaveLength(4);
          expect(new Set(p.choices.map((c) => c.text)).size).toBe(4);
          positions.add(p.answerIndex);
          p.choices.forEach((c, i) => {
            if (i === p.answerIndex) return;
            expect(c.tag).toBeTruthy();
            expect(c.reason).toBeTruthy();
          });
        }
      }
    expect(positions.size).toBe(4);
  });

  it("the right equation is the only one with the right meaning", () => {
    for (const k of WORD_KINDS)
      for (const seed of SEEDS) {
        const it = buildWordItem(k, seed, new Set());
        const eqPick = picks(it.stages).find((p) => p.stage === "equation")!;
        expect(eqPick.eqs).toHaveLength(4);
        eqPick.eqs!.forEach((e, i) => {
          expect(equivalent(e, it.eq)).toBe(i === eqPick.answerIndex);
          expect(eqPick.choices[i]!.text).toBe(`$${toLatex(e)}$`);
        });
      }
  });

  it("the answer choice holds the asked value", () => {
    for (const k of WORD_KINDS)
      for (const seed of SEEDS) {
        const it = buildWordItem(k, seed, new Set());
        const ans = picks(it.stages).find((p) => p.stage === "answer")!;
        expect(ans.choices[ans.answerIndex]!.text).toContain(`$${it.answer}$`);
      }
  });

  it("never puts a mismatched particle after a number or a noun", () => {
    const texts: string[] = [];
    for (const k of WORD_KINDS)
      for (const seed of SEEDS.slice(0, 60)) {
        const it = buildWordItem(k, seed, new Set());
        texts.push(it.story);
        for (const p of picks(it.stages))
          texts.push(
            p.prompt,
            p.line,
            ...p.choices.flatMap((c) => [c.text, c.reason ?? ""]),
          );
      }
    for (const t of texts) {
      expect(t).not.toMatch(/[2459]\$?(을|은|과|으로|이라는)(?![가-힣])/);
      expect(t).not.toMatch(/[0136]\$?(를|는|와|라는)(?![가-힣])/);
      // 받침 없는 이름(사과 · 배 · 우유 · 주스)과 받침 있는 이름(연필 · 볼펜 · 공책 · 필통)
      expect(t).not.toMatch(/(사과|배|우유|주스)(을|은|과)(?![가-힣])/);
      expect(t).not.toMatch(/(연필|볼펜|공책|필통)(를|는|와)(?![가-힣])/);
    }
  });
});
