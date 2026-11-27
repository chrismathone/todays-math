import { describe, expect, it } from "vitest";
import {
  buildDistributeValueItem,
  buildMoveMeaningItem,
  buildSubstituteItem,
} from "@/lib/stepwise/concept";
import type { Tier } from "@/lib/stepwise/generate";

const TIERS: Tier[] = [1, 2, 3, 4];
const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 13);
const nums = (t: string) =>
  [...t.matchAll(/\$(-?\d+)\$/g)].map((x) => Number(x[1]));

describe("해의 뜻 — 대입", () => {
  it("exactly one choice has both true side values and the right verdict", () => {
    let yes = 0;
    let no = 0;
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const it = buildSubstituteItem(tier, seed);
        expect(it.choices).toHaveLength(4);
        expect(new Set(it.choices.map((c) => c.text)).size).toBe(4);
        const [L, R] = nums(it.explain[0]!);
        const ok = it.choices.filter((c) => {
          const [l, r] = nums(c.text);
          const verdict = c.text.endsWith("해예요");
          return l === L && r === R && verdict === (L === R);
        });
        expect(ok).toHaveLength(1);
        expect(ok[0]).toBe(it.choices[it.answerIndex]);
        it.choices.forEach((c, i) => {
          if (i !== it.answerIndex) expect(c.tag && c.reason).toBeTruthy();
        });
        if (L === R) yes++;
        else no++;
      }
    // 해인 값 · 해가 아닌 값이 둘 다 충분히 나온다
    expect(yes).toBeGreaterThan(150);
    expect(no).toBeGreaterThan(150);
  });
});

describe("이항의 뜻 — 가운데 줄", () => {
  it("offers the four sign combinations and the answer cancels on the moved side", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const it = buildMoveMeaningItem(tier, seed);
        expect(it.lines).toHaveLength(3);
        expect(it.lines![1]).toBe("?");
        expect(new Set(it.choices.map((c) => c.text)).size).toBe(4);
        const right = it.choices[it.answerIndex]!.text;
        // 정답 줄: 왼쪽 끝 항과 오른쪽 끝 항이 같다(양변에 같은 수)
        const [l, r] = right.replace(/\$/g, "").split(" = ");
        const lastL = l!.match(/[+-] [^+-]+$/)![0];
        const lastR = r!.match(/[+-] [^+-]+$/)![0];
        expect(lastL).toBe(lastR);
      }
  });
});

describe("분배법칙의 뜻 — 두 식의 값", () => {
  it("gives four distinct (가, 나) pairs and the answer is the true values", () => {
    for (const seed of SEEDS)
      for (const signed of [false, true]) {
        const it = buildDistributeValueItem(seed, signed);
        expect(new Set(it.choices.map((c) => c.text)).size).toBe(4);
        // 괄호 있는 식이 가일 수도 나일 수도 있다(검토 2026-11-26)
        const bi = it.source.findIndex((x) => x.includes("("));
        const k = Number(it.source[bi]!.match(/\$(-?\d+)\(/)![1]);
        const b = Number(
          it.source[1 - bi]!.match(/([+-]) (\d+)\$$/)!
            .slice(1)
            .join("")
            .replace(" ", ""),
        );
        const v = Number(it.prompt.match(/x = (-?\d+)/)![1]);
        const vals = nums(it.choices[it.answerIndex]!.text);
        expect(vals[bi]).toBe(k * (v + b));
        expect(vals[1 - bi]).toBe(k * v + b);
        if (!signed) expect(b).toBeGreaterThan(0);
      }
  });
});

describe("문구 조사", () => {
  it("never puts a mismatched particle right after a number", () => {
    const texts: string[] = [];
    for (const tier of TIERS)
      for (const seed of SEEDS.slice(0, 60)) {
        for (const it of [
          buildSubstituteItem(tier, seed),
          buildMoveMeaningItem(tier, seed),
          buildDistributeValueItem(seed, true),
        ])
          texts.push(
            it.prompt,
            ...it.explain,
            ...it.choices.flatMap((c) => [c.text, c.reason ?? ""]),
          );
      }
    for (const t of texts) {
      expect(t).not.toMatch(/[2459]\$(을|은|과|으로)/);
      expect(t).not.toMatch(/[0136]\$(를|는|와)(?![가-힣])/);
      expect(t).not.toMatch(/x\$(을|은|과|으로)/);
    }
  });
});
