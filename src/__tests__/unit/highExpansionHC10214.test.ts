// @vitest-environment node
/**
 * HC10214(삼차방정식과 사차방정식) 확장 판(`cubics/x14.ts` · `cubics/x14extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 늘린 수 · 정답 자리 · 오답의 값을 다시 계산한 것 · 답을 다른 길로 다시 구한 것 ·
 * 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { answerKey } from "@/lib/examStudy/families/high/check";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa, template, type HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10214";
const v1 = highItemFamilies().filter((f) => f.high.lesson === LESSON);
const wide = highExpansionFamilies().filter((f) => f.high.lesson === LESSON);
const sizeOf = (f: (typeof wide)[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: typeof wide) =>
  fs.map((f) => ({
    f,
    items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
  }));
const xDrafts = drafts(wide);
const v1Drafts = drafts(v1);
const spec = (key: string): HighSpec =>
  // 늘린 유형은 `<키>~2`, 새 구조는 제 키이다.
  wide.find((f) => f.id.endsWith(`-${key}`) || f.id.endsWith(`-${key}~2`))!.high.spec;
const made = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as number[],
    m: spec(key).make(...(a as never[])),
  }));
const span = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
/** 발문의 글 */
const stem = (key: string, slots: readonly unknown[]) =>
  template(spec(key).prompt as string).print(slots as never);
/** 오답마다 설명에 맞는 규칙을 찾아 그 값과 견준다 */
function rulesHold(
  answer: string,
  wrong: readonly (readonly [unknown, string])[] | undefined,
  rules: readonly [RegExp, number][],
) {
  for (const [v, why] of wrong ?? []) {
    const rule = rules.find(([re]) => re.test(why));
    expect(rule, why).toBeDefined();
    expect(Number(v), why).toBe(rule![1]);
    expect(`$${v}$`, why).not.toBe(answer);
  }
}
/**
 * 발문의 좌변 «x^3±Bx^2+(k±c)x±dk»를 글에서 읽어 k마다의 계수 [1, B, C, D]를 돌려준다.
 * 제품의 인수분해 · 판별식과 따로, 글자만 보고 다시 세운다.
 */
function cubicOf(text: string) {
  const hit = /x\^3([+-]\d*x\^2)?\+\(k([+-]\d+)\)x([+-]\d*)k=0/.exec(text);
  expect(hit, text).not.toBeNull();
  const num = (s: string | undefined, tail: string) => {
    if (!s) return 0;
    const t = s.replace(tail, "");
    return t === "+" ? 1 : t === "-" ? -1 : Number(t);
  };
  const B = num(hit![1], "x^2");
  const c = Number(hit![2]);
  const d = num(hit![3] + "k", "k");
  return (k: number) => [1, B, k + c, d * k];
}
const at = (cs: readonly number[], x: number) => cs.reduce((s, c) => s * x + c, 0);
const slope = (cs: readonly number[], x: number) =>
  3 * x * x + 2 * cs[1] * x + cs[2];

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-i-20261224.md)의 표도 고친다. */
const HC10214_CELLS = {
  "기본 객관식": 13,
  "기본 단답형": 16,
  "기본 서술형": 10,
  "응용 객관식": 13,
  "응용 단답형": 16,
  "응용 서술형": 10,
  "심화하 객관식": 13,
  "심화하 단답형": 10,
  "심화하 서술형": 10,
  "심화중 객관식": 10,
  "심화중 단답형": 14,
  "심화중 서술형": 10,
  "심화상 객관식": 13,
  "심화상 단답형": 17,
  "심화상 서술형": 10,
};

describe("HC10214 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10214_CELLS);
  });

  it("공개한 유형을 늘린 문항은 갈래마다 다섯을 넘지 않는다(상수만 다른 같은 판단의 묶음)", () => {
    const bad: string[] = [];
    for (const f of wide) {
      if (!f.high.base) continue;
      const branches = new Map<string, number>();
      for (const n of f.high.notes.values())
        branches.set(n.branch, (branches.get(n.branch) ?? 0) + 1);
      for (const [b, c] of branches) if (c > 5) bad.push(`${f.id} ${b} ${c}`);
    }
    expect(bad).toEqual([]);
  });

  it("객관식 한 유형에서 한 정답 번호가 삼분의 일을 넘지 않는다(공개한 판과 합쳐)", () => {
    const bad: string[] = [];
    for (const { f, items } of xDrafts) {
      if (f.formats[0] !== "객관식") continue;
      const base = v1Drafts.find((d) => d.f.id === f.high.base);
      const all = [...items, ...(base?.items ?? [])];
      const seats = new Map<string, number>();
      for (const d of all) seats.set(d.answer, (seats.get(d.answer) ?? 0) + 1);
      for (const [s, c] of seats)
        if (c > Math.ceil(all.length / 3)) bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("객관식 오답의 값은 정답과 다르다", () => {
    const bad: string[] = [];
    for (const f of wide) {
      if (f.formats[0] !== "객관식") continue;
      for (const a of f.high.spec.args) {
        const m = f.high.spec.make(...(a as never[]));
        const ans = answerKey(fitJosa(m.answer));
        for (const [v] of m.wrong ?? []) {
          const t = typeof v === "number" || !/[$가-힣]/.test(String(v)) ? `$${v}$` : String(v);
          if (answerKey(fitJosa(t)) === ans) bad.push(`${f.id} ${JSON.stringify(a)} ${v}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미가 없다", () => {
    const broken = [
      /방향를/,
      /이다이므로/,
      /이다이고/,
      /없다로/,
      /있다로/,
      /다로 답했다/,
      /(을|를)(을|를)\s/,
      // «높이가»는 낱말 «높이» 뒤의 조사이다.
      /(?<!높)(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /\.\./,
      /이다\.이다/,
    ];
    /** 받침이 있는 글자 뒤의 «를 · 와», 받침이 없는 글자 뒤의 «을 · 과»(글자 바로 뒤의 조사만) */
    const josa = (text: string) =>
      [...text.matchAll(/([가-힣])(를|을|와|과)(?=[\s.,])/g)].filter(([, c, p]) => {
        const final = (c.charCodeAt(0) - 0xac00) % 28 !== 0;
        return final ? p === "를" || p === "와" : p === "을" || p === "과";
      });
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [d.content, d.solution, JSON.stringify(d.rubric ?? ""), ...(note?.distractors ?? [])].join("\n");
        for (const re of broken) {
          const hit = re.exec(text);
          if (hit) bad.push(`${f.id} ${v + 1} ${re}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 10)}`);
        }
        for (const hit of josa(text)) bad.push(`${f.id} ${v + 1} 조사: ${text.slice(Math.max(0, hit.index! - 20), hit.index! + 4)}`);
      }
    expect(bad).toEqual([]);
  });

  it("두 항씩 묶은 삼차방정식의 근의 차: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("gap-of-extreme-roots-by-grouping")) {
      const [r, k] = a;
      // 묶어 낸 일차식은 x-r이다.
      const roots = [r, k, -k].sort((u, w) => u - w);
      const [lo, mid, hi] = roots;
      const gap = (rs: number[]) => Math.max(...rs) - Math.min(...rs);
      expect(m.answer).toBe(`$${hi - lo}$`);
      rulesHold(m.answer, m.wrong, [
        [/양수 (\$\d+\$ )?하나만/, gap([r, k])],
        [/의 둘로 보았다/, gap([r, k * k, -k * k])],
        [/부호를 바꾸어 읽었다/, gap([-r, k, -k])],
        [/가장 큰 근과 가운데 근/, hi - mid],
        [/가운데 근과 가장 작은 근/, mid - lo],
        [/\\pm a\^2/, gap([r, k * k, -k * k])],
        [/절댓값을 모두 더했다/, Math.abs(lo) + Math.abs(mid) + Math.abs(hi)],
        [/실근이 하나뿐/, 0],
        [/곱을 구했다/, hi * lo],
        [/합을 구했다/, hi + lo],
      ]);
    }
  });

  // HC10213 검토와 같은 기준: 늘린 객관식 유형의 오답을 모두 적힌 잘못대로 다시 계산한다. 규칙은 더 좁은 문장을 앞에 둔다.
  it("한 근으로 상수를 구한 뒤 나머지 두 근의 곱: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("constant-from-root-then-product-of-others~2")) {
      const [r, s, t] = a;
      // (x-r)(x²+sx+t) = x³+(s-r)x²+(t-rs)x-rt
      expect(m.answer).toBe(`$${t}$`);
      rulesHold(m.answer, m.wrong, [
        [/상수 \$k\$의 값/, s - r],
        [/부호도 바꾸지 않았다/, s],
        [/두 근의 합을 구했다/, -s],
        [/세 근의 곱/, r * t],
        [/상수항의 부호를 바꾸었다/, -t],
        [/상수항을 그대로/, -r * t],
        [/일차항의 계수/, t - r * s],
      ]);
    }
  });

  it("켤레인 두 허근의 합과 곱의 합: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("conjugate-sum-plus-product-in-quartic~2")) {
      const [p, q, b, c] = a;
      // 허근은 x²+bx+c=0의 두 근: 합 -b, 곱 c
      expect(m.answer).toBe(`$${-b + c}$`);
      rulesHold(m.answer, m.wrong, [
        [/곱의 부호를 바꾸어/, -b - c],
        [/\\alpha\\overline\{\\alpha\}\$의 값만/, c],
        [/\\alpha\+\\overline\{\\alpha\}\$의 값만/, -b],
        [/두 실근의 합과 곱/, p + q + p * q],
        [/곱했다/, -b * c],
        [/두 번 더했다/, -2 * b + c],
        [/계수 그대로/, b + c],
      ]);
    }
  });

  it("중근과 계수 비교로 구한 나머지 두 근의 제곱의 합: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("double-root-quartic-by-coefficient-comparison~2")) {
      const [r, s, t] = a;
      // (x-r)²(x²+sx+t) = x⁴+(s-2r)x³+(t-2rs+r²)x²+…, α+β=-s, αβ=t
      expect(m.answer).toBe(`$${s * s - 2 * t}$`);
      rulesHold(m.answer, m.wrong, [
        [/상수 \$a\$의 값/, s - 2 * r],
        [/상수 \$b\$의 값/, t - 2 * r * s + r * r],
        [/한 번만 뺐다/, s * s - t],
        [/곱을 빼지 않았다/, s * s],
        [/합의 제곱을 빠뜨렸다/, -2 * t],
        [/곱을 더했다/, s * s + 2 * t],
        [/차의 제곱/, s * s - 4 * t],
      ]);
    }
  });

  it("중근이 되는 k의 합: 답은 발문의 식에서 중근(값과 기울기가 함께 0)이 생기는 k를 훑어 구한 값이다", () => {
    const list = made("k-values-for-a-double-root");
    expect(list.length).toBeGreaterThan(0);
    for (const { m } of list) {
      const P = cubicOf(stem("k-values-for-a-double-root", m.slots));
      const ks = span(-300, 300).filter((k) =>
        span(-60, 60).some((x) => at(P(k), x) === 0 && slope(P(k), x) === 0),
      );
      expect(ks.length).toBe(2);
      expect(m.answer).toBe(`$${ks[0] + ks[1]}$`);
    }
  });

  it("서로 다른 세 실근이 되는 자연수 k의 합: 답은 극값의 부호로 세 실근을 가린 k의 합이다", () => {
    const list = made("natural-k-for-three-distinct-real-roots");
    expect(list.length).toBeGreaterThan(0);
    for (const { m } of list) {
      const P = cubicOf(stem("natural-k-for-three-distinct-real-roots", m.slots));
      const ks = span(1, 400).filter((k) => {
        const cs = P(k);
        // 기울기가 0인 두 점에서의 값의 부호가 다르면 서로 다른 세 실근이다.
        const g = cs[1] * cs[1] - 3 * cs[2];
        if (g <= 0) return false;
        const [x1, x2] = [(-cs[1] - Math.sqrt(g)) / 3, (-cs[1] + Math.sqrt(g)) / 3];
        return at(cs, x1) * at(cs, x2) < -1e-9;
      });
      expect(ks.length).toBeLessThan(400);
      expect(m.answer).toBe(`$${ks.reduce((s, k) => s + k, 0)}$`);
    }
  });

  it("«같은 수» 열쇠: 근을 같은 배로 늘이거나 부호를 모두 바꾼 것을 같은 것으로 보고, 좌변이 같은 유형끼리 함께 쓴다", () => {
    const keys = (key: string, ...a: unknown[]) => [...sameKeys(spec(key), a)];
    // 근 -1, ±6과 근 -2, ±12(두 배) · 부호를 모두 바꾼 것
    expect(keys("gap-of-extreme-roots-by-grouping", 1, 6, 0)).toEqual(keys("gap-of-extreme-roots-by-grouping", 2, 12, 0));
    expect(keys("gap-of-extreme-roots-by-grouping", 1, 6, 0)).toEqual(keys("gap-of-extreme-roots-by-grouping", -1, 6, 0));
    // 세 근이 -1, 6, -6이면 인수정리로 푸는 유형과 같은 열쇠
    expect(keys("gap-of-extreme-roots-by-grouping", 1, 6, 0)).toEqual(
      expect.arrayContaining(keys("three-integer-roots-by-factor-theorem", [-6, -1, 6])),
    );
    // HC10214 재검토 7: 근 -7, -1, 1과 근 -3, 3, 5(4만큼 옮김)는 답(근의 차)이 같아 같은 문항이다.
    const shared = (x: string[], y: string[]) => x.some((k) => y.includes(k));
    expect(shared(keys("gap-of-extreme-roots-by-grouping", 7, 1, 0), keys("gap-of-extreme-roots-by-grouping", -5, 3, 0))).toBe(true);
    // 우변의 부호만 다른 (x+2)³=27과 (x+2)³=-27 · 일차항의 부호만 다른 x²-11x+k와 x²+11x+k
    expect(keys("sum-of-imaginary-roots-of-shifted-cube", 2, 3)).toEqual(keys("sum-of-imaginary-roots-of-shifted-cube", 2, -3));
    expect(
      shared(keys("natural-k-for-three-distinct-real-roots", 3, -11), keys("natural-k-for-three-distinct-real-roots", 2, 11)),
    ).toBe(true);
    // (x-1)²(x²-2x+4)와 두 배로 늘인 것(distinct-real-sum-with-double-root는 재검토 8로 늘리지 않아 같은 열쇠 dq만 본다)
    expect(keys("double-root-quartic-by-coefficient-comparison", 1, -2, 4, 0)).toEqual(
      keys("double-root-quartic-by-coefficient-comparison", 2, -4, 16, 0),
    );
    // 새 구조 둘은 (r, b)가 같으면 같은 열쇠 · 거울상도 같은 열쇠
    expect(keys("natural-k-for-three-distinct-real-roots", -1, -6)).toEqual(
      expect.arrayContaining(keys("k-values-for-a-double-root", 1, 6)),
    );
    expect(keys("k-values-for-a-double-root", 1, 6)).not.toEqual(keys("k-values-for-a-double-root", 1, 8));
  });

  it("무리수인 근에서 차수를 낮추는 식: 해설의 근호 안에 제곱인수가 남지 않는다(마지막 고침)", () => {
    let seen = 0;
    for (const { a, m } of made("reduce-cubic-expression-at-irrational-root~2")) {
      const text = m.steps.join("\n");
      for (const [, k] of text.matchAll(/\\sqrt\{(\d+)\}/g))
        for (let i = 2; i * i <= +k; i++) expect(+k % (i * i), `${a} √${k}`).not.toBe(0);
      if (a[2] === 8) {
        expect(text).toContain("\\pm2\\sqrt{2}");
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
