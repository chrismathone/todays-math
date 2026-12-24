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
  // 독립 검토(msg_aaa5dff023b0) 뒤: 겹친 문항 · 상한을 넘은 묶음을 빼고 채우지 않았다(160 → 131).
  "기본 객관식": 20,
  "기본 단답형": 20,
  "기본 서술형": 18,
  "응용 객관식": 25,
  "응용 단답형": 20,
  "응용 서술형": 13,
  "심화하 객관식": 22,
  "심화하 단답형": 18,
  "심화하 서술형": 15,
  "심화중 객관식": 20,
  "심화중 단답형": 24,
  "심화중 서술형": 20,
  "심화상 객관식": 15,
  "심화상 단답형": 13,
  "심화상 서술형": 18,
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
    // 경계의 a 하나를 더(덜) 센 설명은 까닭(등호 · 반올림 · x=0)과 그때 센 개수를 함께 적는다(검토 msg_aaa5dff023b0 의 5).
    return [
      [/^\$a=\d+\$일 때 .+ 정수를 \$\d+\$개로 보고/, sum(hit) + Math.max(...hit) + 1],
      [new RegExp(`^\\$a=\\d+\\$일 때 .+ 정수를 \\$${N - 1}\\$개로 세어 빼고`), sum(hit) - Math.max(...hit)],
      [new RegExp(`^\\$a=\\d+\\$일 때 .+ 정수를 \\$${N + 1}\\$개로 세어 빼고`), sum(hit) - Math.min(...hit)],
      [/정수를 하나 더 세어 실제로는/, sum(AS.filter((a) => count(a) + 1 === N))],
      [/등호가/, sum(AS.filter((a) => countAbs(a, q, !s, k) === N))],
      [/더해야 할 것을/, sum(AS.filter((a) => countAbs(a, -q, s, k) === N))],
      [/\$x=0\$을 빠뜨리고/, sum(AS.filter((a) => count(a) - 1 === N))],
      [/음이 아닌 정수만/, sum(AS.filter((a) => countAbs(a, q, s, k, 0) === N))],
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

  /* ── 독립 검토(msg_aaa5dff023b0) 뒤 고침 ── */
  const itemsOf = (key: string) => wide.find(({ f }) => f.high.spec.key === key)!;
  const textOf = (f: (typeof wide)[number]["f"], v: number, d: object) => JSON.stringify([d, noteOf(f, v)]);
  const holdsAt = (a: number, rel: string, b: number) =>
    rel === "<" ? a < b : rel === "\\le" ? a <= b : rel === ">" ? a > b : a >= b;
  const ints = span(-80, 80);

  it("뺀 세 유형은 늘린 판에 없다", () => {
    for (const key of ["nearer-point-extreme-integer", "weighted-abs-endpoint-sum", "abs-ratio-solution-sum~2"])
      expect(wide.some(({ f }) => f.high.spec.key === key), key).toBe(false);
  });

  it("두 수 사이의 절댓값: 기준 1 · 2 의 흔한 오류를 끝까지 따라가면 정답과 다른 합이 나온다", () => {
    const { f, items } = itemsOf("abs-between-two-bounds~2");
    items.forEach((d, v) => {
      const [, m, r1, p, q, r2, M] = /\$(\d+)(<|\\le) ?\|(\d*)x([+-]\d+)\|(<|\\le) ?(\d+)\$/.exec(d.content)!;
      const A = (x: number) => Math.abs((Number(p) || 1) * x + Number(q));
      const answer = Number(d.answer.replaceAll("$", ""));
      const slip = sum(ints.filter((x) => holdsAt(A(x), r1, +m) && holdsAt(A(x), r2, +M)));
      expect(slip, d.content).not.toBe(answer);
      const stated = /첫째 부등식의 해와의 공통부분에 있는 정수의 합을 \$(-?\d+)\$/.exec(textOf(f, v, d));
      expect(stated, d.content).not.toBeNull();
      expect(Number(stated![1]), d.content).not.toBe(answer);
    });
  });

  it("연립부등식의 둘째 부등식은 첫째의 정수해에서 하나 이상을 덜어 낸다", () => {
    for (const d of itemsOf("abs-system-integer-count~2").items) {
      const m = /\|(\d*)x([+-]\d+)\|(<|\\le) ?(\d+)\\\\ \|(\d*)x([+-]\d+)\|(>|\\ge) ?(\d+)/.exec(d.content)!;
      const [p1, q1, , k1, p2, q2, , k2] = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => Number(m[i]) || 1);
      const first = ints.filter((x) => holdsAt(Math.abs(p1 * x + q1), m[3], k1));
      expect(first.some((x) => !holdsAt(Math.abs(p2 * x + q2), m[7], k2)), d.content).toBe(true);
    }
  });

  it("겹친 절댓값의 자연수해: 0 이하의 정수도 부등식을 만족시켜 «자연수» 조건이 답을 가른다", () => {
    for (const d of itemsOf("nested-abs-integer-count~2").items) {
      const [, a, b, rel, c] = /\|\|x-(\d+)\|-(\d+)\|(<|\\le) ?(\d+)\$/.exec(d.content)!;
      const ok = (x: number) => holdsAt(Math.abs(Math.abs(x - +a) - +b), rel, +c);
      expect(ints.some((x) => x <= 0 && ok(x)), d.content).toBe(true);
    }
  });

  it("고친 문장: 같은 수를 등호로 잇지 않고, 주어 없는 «합친»이 없고, 일어날 수 없는 부분 점수가 없다", () => {
    for (const { f, items } of wide)
      items.forEach((d, v) => {
        const text = textOf(f, v, d);
        expect(/모두 \$([^$=]+)=\1\$/.test(text), d.content).toBe(false);
        expect(text.includes("해가 아니므로 두 경우를 합친"), d.content).toBe(false);
        expect(/일 때의 정수를 하나 (?:더|덜) 세어/.test(text), d.content).toBe(false);
      });
    // 배송비: «x<B(x≥B)인 것만 고르지 못했다»는 구한 범위에 그 경우가 아닌 자연수가 있을 때만 쓴다.
    const value = (s: string) => {
      const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s);
      return m ? ((m[1] ? -1 : 1) * +m[2]) / +m[3] : Number(s);
    };
    let checked = 0;
    for (const d of itemsOf("budget-tolerance-naturals~2").items)
      for (const c of (d.rubric as { criteria: { scoring: { full: string; partial: { condition: string }[] } }[] })
        .criteria) {
        const part = c.scoring.partial.map((p) => p.condition).join(" ");
        const m = /\$x(<|\\ge )(\d+)\$일 때 \$x\$의 범위는 구했으나 \$x(?:<|\\ge )\d+\$인 것만 고르지 못했다/.exec(part);
        if (!m) continue;
        const r = /에서 \$(.+?)(\\le |<)x(\\le |<)(.+?)\$이므로/.exec(c.scoring.full)!;
        const [lo, hi] = [value(r[1]), value(r[4])];
        const xs = span(1, 200).filter((x) => (r[2] === "<" ? x > lo : x >= lo) && (r[3] === "<" ? x < hi : x <= hi));
        expect(xs.some((x) => !(m[1] === "<" ? x < +m[2] : x >= +m[2])), d.content).toBe(true);
        checked++;
      }
    expect(checked).toBeGreaterThan(0);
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
