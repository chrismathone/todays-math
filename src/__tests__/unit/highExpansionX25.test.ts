// @vitest-environment node
/**
 * HC10225 확장 판(`common1/x25.ts` · `x25extra.ts`)만 지킨다. 차시 공통의 검산 · 변조 · 겹침 · 상한 검사는
 * `highExpansion.test.ts`가 한다. 여기서는
 *  - 칸마다의 문항 수(보고서의 표),
 *  - 늘린 객관식의 오답 설명은 끝까지 계산해 그 보기가 나오고(`wrongFault`), 서술형 채점 기준의 오류는
 *    정답을 내지 않는다(`errorFault`) — 공개 판의 시험과 같은 검사를 늘린 조건에 건다,
 *  - 새 구조 객관식의 오답 값을 «설명대로 다시 계산해» 보기와 견준다(정수를 하나하나 세는 다른 길로),
 *  - 깨진 조사 · 기계 표기 · 정답 번호의 쏠림(늘린 판에서 한 번호 둘까지)을 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import {
  errorFault,
  shownWrong,
  wrongFault,
} from "@/lib/examStudy/families/high/common1/inequalities/explain";

const LESSON = "HC10225";
const sizeOf = (f: { paramDomain: { kind: string; size?: number } }) =>
  f.paramDomain.kind === "finite" ? (f.paramDomain.size ?? 0) : 0;
const draftsOf = <F extends ReturnType<typeof highItemFamilies>[number]>(fs: readonly F[]) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({ f, items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)) }));
const v1 = draftsOf(highItemFamilies());
const wide = draftsOf(highExpansionFamilies());

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  "기본 객관식": 20,
  "기본 단답형": 25,
  "기본 서술형": 20,
  "응용 객관식": 25,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 25,
  "심화하 단답형": 20,
  "심화하 서술형": 15,
  "심화중 객관식": 20,
  "심화중 단답형": 30,
  "심화중 서술형": 20,
  "심화상 객관식": 15,
  "심화상 단답형": 20,
  "심화상 서술형": 20,
};

/** 발문의 첫 줄과 보기 · 오답 설명 */
function partsOf(d: { content: string }, distractors: readonly string[]) {
  const [stem, list = ""] = d.content.split("\n\n");
  const choice = new Map<string, number>();
  for (const line of list.split("\n")) {
    const m = /^([①②③④⑤]) \$(-?\d+)\$$/.exec(line.trim());
    if (m) choice.set(m[1], Number(m[2]));
  }
  const why = distractors.map((s) => ({ mark: s.slice(0, 1), text: s.slice(2) }));
  return { stem, choice, why };
}
const noteOf = (f: (typeof wide)[number]["f"], v: number) =>
  [...f.high.notes.values()][v] as { distractors: readonly string[] };

const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
/** 조건을 만족시키는 자연수 x(1~200)를 하나하나 따져 모은다. */
const naturals = (ok: (x: number) => boolean) => span(1, 200).filter(ok);
/** |ax+q| (r) k 를 만족시키는 정수 x(-200~200)를 하나하나 센다. */
const countAbs = (a: number, q: number, strictRel: boolean, k: number, from = -200) =>
  span(from, 200).filter((x) => (strictRel ? Math.abs(a * x + q) < k : Math.abs(a * x + q) <= k)).length;
const AS = span(1, 60);

/** 설명 글의 실마리 → 그 잘못대로 다시 계산한 값 */
type Rule = readonly [clue: RegExp, value: number];
const RECOMPUTE: Record<string, (stem: string) => readonly Rule[]> = {
  "two-rods-tolerance-natural-sum": (stem) => {
    const [, d, S, t, L, u] = /그보다 \$(\d+)\\,\\mathrm\{cm\}\$ 긴.*?합과 \$(\d+)\\,.*?차가 \$(\d+)\\,.*?길이와 \$(\d+)\\,.*?차가 \$(\d+)\\,/
      .exec(stem)!
      .map(Number);
    const c1 = (x: number) => Math.abs(2 * x + d - S) <= t;
    const c2 = (x: number) => Math.abs(x + d - L) <= u;
    const both = naturals((x) => c1(x) && c2(x));
    return [
      [/긴 막대의 조건을 빠뜨리고/, sum(naturals(c1))],
      [/합의 조건을 빠뜨리고/, sum(naturals(c2))],
      [/하나만 맞아도/, sum(naturals((x) => c1(x) || c2(x)))],
      [/합을 \$x\+\d+\$로 보아/, sum(naturals((x) => Math.abs(x + d - S) <= t && c2(x)))],
      [/긴 막대의 길이를 \$x\$로 보아/, sum(naturals((x) => c1(x) && Math.abs(x - L) <= u))],
      [
        /«보다 작다»로 읽어/,
        sum(naturals((x) => Math.abs(2 * x + d - S) < t && Math.abs(x + d - L) < u)),
      ],
      [/가장 작은 자연수를/, sum(both) + both[0] - 1],
      [/가장 큰 자연수를/, sum(both) + both[both.length - 1] + 1],
    ];
  },
  "letter-coefficient-integer-count-sum": (stem) => {
    const [, qT, rel, kT, NT] = /\$\|ax([+-]\d+)\|(<|\\le) ?(\d+)\$.*?정수 \$x\$가 \$(\d+)\$개/.exec(stem)!;
    const [q, k, N, s] = [Number(qT), Number(kT), Number(NT), rel === "<"];
    const count = (a: number) => countAbs(a, q, s, k);
    const hit = AS.filter((a) => count(a) === N);
    return [
      [/등호가/, sum(AS.filter((a) => countAbs(a, q, !s, k) === N))],
      [/더해야 할 것을/, sum(AS.filter((a) => countAbs(a, -q, s, k) === N))],
      [/\$x=0\$을 빠뜨리고/, sum(AS.filter((a) => count(a) - 1 === N))],
      [/음이 아닌 정수만/, sum(AS.filter((a) => countAbs(a, q, s, k, 0) === N))],
      [/끝 밖의 정수를 하나 더/, sum(AS.filter((a) => count(a) + 1 === N))],
      [/일 때의 정수를 하나 더 세어 \$\d+\$개로/, sum(hit) + Math.max(...hit) + 1],
      [/일 때의 정수를 하나 덜 세어 빼고/, sum(hit) - Math.max(...hit)],
      [/일 때의 정수를 하나 더 세어 빼고/, sum(hit) - Math.min(...hit)],
    ];
  },
};

const boxed = (prompt: string | readonly string[]) =>
  (typeof prompt === "string" ? prompt : prompt.join("")).includes("<보기>");

describe(`${LESSON} 확장 판`, () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("늘린 객관식의 오답 설명은 끝까지 계산하면 그 보기가 나오고, 서술형의 오류는 정답을 내지 않는다", () => {
    let mcq = 0;
    let written = 0;
    const faults: string[] = [];
    for (const { f } of wide) {
      const s = f.high.spec;
      for (const args of s.args) {
        const c = s.make(...(args as never[]));
        if (s.format === "객관식")
          for (const [v, why] of shownWrong(c.answer, c.wrong ?? [])) {
            const fault = wrongFault(v, why, c.answer, boxed(s.prompt));
            if (fault) faults.push(`${s.key} ${JSON.stringify(args)} ${v} :: ${why} :: ${fault}`);
            mcq++;
          }
        if (s.format === "서술형")
          for (const row of c.steps)
            if (typeof row !== "string") {
              const fault = errorFault(row[3], c.answer);
              if (fault) faults.push(`${s.key} ${JSON.stringify(args)} ${row[3]} :: ${fault}`);
              written++;
            }
      }
    }
    expect(faults).toEqual([]);
    expect(mcq).toBeGreaterThanOrEqual(4 * 5 * 10);
    expect(written).toBeGreaterThan(0);
  });

  it("새 구조 객관식의 오답은 설명대로 정수를 하나하나 세어 다시 계산한 값과 같다", () => {
    let seen = 0;
    for (const { f, items } of wide) {
      const rule = RECOMPUTE[f.high.spec.key];
      if (!rule) continue;
      items.forEach((d, v) => {
        const { stem, choice, why } = partsOf(d, noteOf(f, v).distractors);
        const rules = rule(stem);
        expect(why.length, `${f.id} ${stem}`).toBe(4);
        for (const w of why) {
          const hit = rules.find(([clue]) => clue.test(w.text));
          expect(hit, `${f.id} 설명을 모름: ${w.text}`).toBeDefined();
          expect(choice.get(w.mark), `${f.id} ${stem} ${w.text}`).toBe(hit![1]);
          seen++;
        }
      });
    }
    expect(seen).toBe(2 * 5 * 4);
  });

  it("새 구조의 정답은 정수를 하나하나 세어도 같다", () => {
    const at = (key: string) => wide.find(({ f }) => f.high.spec.key === key)!;
    const value = (d: { answer: string; content: string }) => {
      const m = /^\$(-?\d+)\$$/.exec(d.answer);
      if (m) return Number(m[1]);
      const line = d.content.split("\n").find((l) => l.startsWith(d.answer));
      return Number(/\$(-?\d+)\$/.exec(line!)![1]);
    };
    for (const d of at("letter-coefficient-integer-count-sum").items) {
      const [, q, rel, k, N] = /\$\|ax([+-]\d+)\|(<|\\le) ?(\d+)\$.*?\$(\d+)\$개/.exec(d.content)!;
      const hit = AS.filter((a) => countAbs(a, +q, rel === "<", +k) === +N);
      expect(value(d), d.content).toBe(sum(hit));
    }
    for (const d of at("two-abs-point-letter-integer-count").items) {
      const [, p, rel, c, N] = /\$\|x([+-]\d+)\|\+\|x-a\|(<|\\le) ?(\d+)\$.*?\$(\d+)\$개/.exec(d.content)!;
      const ok = (x: number, a: number) => {
        const v = Math.abs(x + +p) + Math.abs(x - a);
        return rel === "<" ? v < +c : v <= +c;
      };
      const as = span(-100, 100).filter((a) => span(-200, 200).filter((x) => ok(x, a)).length === +N);
      expect(value(d), d.content).toBe(sum(as));
    }
  });

  it("깨진 조사 · 기계 표기가 없다", () => {
    const broken = [
      /이하이 /,
      /이다이므로/,
      /\$(?:을를|를을|이가|가이|은는|는은|과와|와과)/,
      /\+-|\+ -|--/,
      /\$1x|[^0-9.]1x\^|[(+-]1x/,
      /\\times \(\d/,
      /undefined|NaN|\[object|Infinity/,
    ];
    for (const { f, items } of wide)
      items.forEach((d, v) => {
        const text = [d.content, d.answer, d.solution ?? "", ...(noteOf(f, v)?.distractors ?? [])].join("\n");
        for (const re of broken) expect(re.test(text), `${f.id} ${re} ${text.slice(0, 120)}`).toBe(false);
        for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g))
          expect(math.includes("?"), `${f.id} ${math}`).toBe(false);
      });
  });

  it("늘린 객관식은 한 유형 안에서 한 정답 번호가 둘을 넘지 않는다", () => {
    for (const { f, items } of wide) {
      if (f.formats[0] !== "객관식") continue;
      const at = new Map<string, number>();
      for (const d of items) at.set(d.answer, (at.get(d.answer) ?? 0) + 1);
      for (const [mark, c] of at) expect(c, `${f.id} ${mark}`).toBeLessThanOrEqual(2);
    }
  });
});
