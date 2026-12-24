// @vitest-environment node
/**
 * HC10218 확장 판(`common1/x18.ts` · `x18extra.ts`)만 지킨다. 차시 공통의 검산 · 변조 · 겹침 · 상한 검사는
 * `highExpansion.test.ts`가 한다. 여기서는
 *  - 칸마다의 문항 수(보고서의 표),
 *  - 새 구조 객관식의 오답 값을 «설명대로 다시 계산해» 보기와 견준다(총괄 기준 3),
 *  - 깨진 조사 · 기계 표기 · 정답 번호의 쏠림(늘린 판에서 한 번호 둘까지)을 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";

const LESSON = "HC10218";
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
  "기본 객관식": 25,
  "기본 단답형": 15,
  "기본 서술형": 15,
  "응용 객관식": 18,
  "응용 단답형": 29,
  "응용 서술형": 20,
  "심화하 객관식": 25,
  "심화하 단답형": 20,
  "심화하 서술형": 20,
  "심화중 객관식": 20,
  "심화중 단답형": 20,
  "심화중 서술형": 20,
  "심화상 객관식": 20,
  "심화상 단답형": 19,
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

/** 1~N 가운데 m으로 나눈 나머지가 r인 수의 개수(나눗셈으로 센다) */
const cnt = (N: number, r: number, m: number) => Math.floor((N - r) / m) + (r === 0 ? 0 : 1);
/** ω³=1일 때 ω^r+ω^s(실수일 때만) */
const pair = (r: number, s: number) => (r === 0 && s === 0 ? 2 : r + s === 3 ? -1 : NaN);
/** 1×g(1)+…+N×g(N), g는 n을 표의 길이로 나눈 나머지로 읽는다(표의 첫 칸이 나머지 1) */
const weightedBy = (N: number, table: readonly number[]) => {
  let s = 0;
  for (let k = 1; k <= N; k++) s += k * table[(k - 1) % table.length];
  return s;
};
/** x²-x+1=0의 근에서 g(1)~g(6) */
const G = [1, -1, -2, -1, 1, 2];

/** 설명 글의 실마리 → 그 잘못대로 다시 계산한 값 */
type Rule = readonly [clue: RegExp, value: number];
const RECOMPUTE: Record<string, (stem: string) => readonly Rule[]> = {
  "conjugate-and-root-power-sum-plus-constant": (stem) => {
    const [, a, b, c] = /\\overline\{\\omega\}\^\{(\d+)\}\+\\omega\^\{(\d+)\}([+-]\d+)/.exec(stem)!.map(Number);
    const sum = pair((2 * a) % 3, b % 3);
    return [
      [/\^\{\d+\}\$을 \$\\omega\^\{\d+\}\$으로 보았다/, pair(a % 3, b % 3) + c],
      [/상수항을 더하지 않았다/, sum],
      [/상수항을 두 번/, sum + 2 * c],
      [/상수항의 부호를 바꾸어/, sum - c],
      [/합을 \$0\$으로|\$[을를] \$0\$으로/, c],
      [/하나만 \$1\$로/, 1 + c],
      [/모두 \$-1\$로/, -2 + c],
      [/모두 \$1\$로/, 2 + c],
      [/부호를 잘못 썼다/, 1 + c],
    ];
  },
  "count-where-power-sum-for-minus-one-is-negative": (stem) => {
    const N = Number(/\$(\d+)\$ 이하/.exec(stem)![1]);
    const c = (r: number) => cnt(N, r, 6);
    const v = c(2) + c(3) + c(4);
    return [
      [/-2\$인 경우만/, c(3)],
      [/-1\$인 경우만/, c(2) + c(4)],
      [/음수가 아닌/, N - v],
      [/\$3\$개마다/, cnt(N, 2, 3) + cnt(N, 0, 3)],
      [/\\omega\^3=1\$로 보아/, N - cnt(N, 0, 3)],
    ];
  },
  "weighted-sum-of-power-pairs-for-minus-one": (stem) => {
    const N = Number(/\\cdots\+(\d+)\\times/.exec(stem)![1]);
    const v = weightedBy(N, G);
    const m = Math.floor(N / 6);
    const t = N % 6;
    const tail = G.slice(0, t);
    const R = tail.reduce((s, g, i) => s + (i + 1) * g, 0);
    const S = tail.reduce((s, g) => s + g, 0);
    return [
      [/남는 항을 빠뜨렸다/, 6 * m],
      [/\$1\$부터 다시 센/, 6 * m + R],
      [/모두 \$0\$으로 보았다/, 6 * m * S + R],
      [/g\(n\+3\)=g\(n\)/, weightedBy(N, [1, -1, -2])],
      [/g\(2\)=1/, weightedBy(N, [1, 1, -2, -1, -1, 2])],
      [/부호를 모두 거꾸로/, -v],
      [/하나 적게/, v - 6],
      [/하나 많게/, v + 6],
    ];
  },
};

describe(`${LESSON} 확장 판`, () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("새 구조 객관식의 오답은 설명대로 다시 계산한 값과 같다", () => {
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
    expect(seen).toBeGreaterThanOrEqual(3 * 5 * 4);
  });

  it("깨진 조사 · 기계 표기가 없다", () => {
    const broken = [
      /이하이 /,
      /이다이므로/,
      /\$(?:을를|를을|이가|가이|은는|는은|과와|와과)/,
      /\+-|\+ -|--/,
      /\$1x|[^0-9.]1x\^|[(+-]1x/,
      /[^0-9.]1\\omega|\\times \(\d/,
      /undefined|NaN|\[object/,
    ];
    for (const { f, items } of wide)
      items.forEach((d, v) => {
        const text = [d.content, d.answer, d.solution ?? "", ...(noteOf(f, v)?.distractors ?? [])].join("\n");
        for (const re of broken) expect(re.test(text), `${f.id} ${re} ${text.slice(0, 120)}`).toBe(false);
        for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g))
          expect(math.includes("?"), `${f.id} ${math}`).toBe(false);
      });
  });

  it("나머지의 값을 묻는 문항은 나머지를 구하지 않고 P에 넣기만 해서는 답이 나오지 않는다", () => {
    // 검토 msg_f2a8912e1835 의 3: P(x)−R(x)는 넣는 수에서 0이 될 수 있다(몫이 그 수에서 0).
    let seen = 0;
    for (const { f, items } of wide)
      items.forEach((d) => {
        const m = /P\(x\)=\(x-1\)\^\{(\d+)\}\+x(?:\^\{(\d+)\})?([+-]\d+)\$.*R\((-?\d+)\)/.exec(d.content);
        if (!m) return;
        const [a, b, c, p] = [Number(m[1]), Number(m[2] ?? 1), Number(m[3]), Number(m[4])];
        const answer = Number(d.answer.replaceAll("$", ""));
        expect((p - 1) ** a + p ** b + c, `${f.id} ${d.content}`).not.toBe(answer);
        seen++;
      });
    expect(seen).toBeGreaterThanOrEqual(5);
  });

  it("나머지를 구하는 서술형의 흔한 오류는 끝까지 따라가 정답과 다른 나머지가 나온다", () => {
    // 재검토 msg_3daf71c0593f 의 4: «나머지를 상수로 · 일차식으로 놓았다»는 따라 하면 답에 이르지 않았다.
    const slip = /나머지를 (?:상수 \$n\$으로|일차식 \$bx\+c\$로) .*나머지를 \$([^$]+)\$(?:으로|로) 구했다/;
    let seen = 0;
    for (const { f, items } of wide) {
      if (f.formats[0] !== "서술형") continue;
      items.forEach((d, v) => {
        const text = JSON.stringify([d, noteOf(f, v)]);
        expect(/나머지를 (?:상수로|일차식으로) 놓았다\./.test(text), `${f.id} ${d.content}`).toBe(false);
        const m = slip.exec(text);
        if (!m) return;
        expect(`$${m[1]}$`, `${f.id} ${d.content}`).not.toBe(d.answer);
        seen++;
      });
    }
    expect(seen).toBeGreaterThanOrEqual(13);
  });

  it("일차 이하로 줄인 다항식은 «직접 나누라»고 하지 않는다", () => {
    for (const { f, items } of wide)
      items.forEach((d, v) => {
        const text = JSON.stringify([d, noteOf(f, v)]);
        for (const [, poly] of text.matchAll(/줄인 다항식 \$([^$]+)\$(?:를|을) \$x\^2\+x\+1\$로 직접 나누어도/g))
          expect(poly, `${f.id} ${d.content}`).toContain("x^2");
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
