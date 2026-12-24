// @vitest-environment node
/**
 * HC10112(여러 가지 인수분해 1) 확장 판(`common1/x12.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 정답 자리 · 답을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { twinKeys, vague } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10112";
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
  wide.find((f) => f.id.endsWith(`-${key}`))!.high.spec;
const made = (key: string) =>
  spec(key).args.map((a) => ({
    a: a as number[],
    m: spec(key).make(...(a as never[])),
  }));
const num = (v: unknown) => Number(String(v).replaceAll("$", ""));
/** 채점 줄 */
type Crit = readonly [string, string, string, string, ...unknown[]];
const crit = (m: { steps: readonly unknown[] }, at: number) =>
  m.steps[at] as Crit;

/**
 * 오답마다 설명 문구에 맞는 규칙으로 값을 다시 계산해 견준다. 흐린 설명(채우는 이웃 값)은 보기로 앞세우지 않으므로
 * 건너뛰고, 보기에 흐린 설명이 나오지 않는지는 따로 본다.
 */
function recompute(
  key: string,
  answer: (a: number[]) => number,
  rules: (a: number[]) => [RegExp, number][],
) {
  const rows = made(key);
  expect(rows.length).toBeGreaterThan(0);
  for (const { a, m } of rows) {
    const out = answer(a);
    expect(num(m.answer), key).toBe(out);
    for (const [v, why] of m.wrong ?? []) {
      if (vague(String(why))) continue;
      const rule = rules(a).find(([re]) => re.test(String(why)));
      expect(rule, `${key} ${why}`).toBeDefined();
      expect(num(v), `${key} ${a} ${why}`).toBe(rule![1]);
      expect(num(v)).not.toBe(out);
    }
  }
  const f = wide.find((x) => x.id.endsWith(`-${key}`))!;
  for (const note of f.high.notes.values())
    for (const why of note.distractors ?? [])
      expect(vague(String(why).replace(/^[①-⑤]\s*/, "")), `${key} ${why}`).toBe(
        false,
      );
}
/** 보기 `x^2+Bx+C`의 [B, C] */
const quad = (t: string): [number, number] => {
  const m = /^x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(t.replaceAll("$", ""));
  expect(m, t).not.toBeNull();
  const b = m![1];
  return [
    b === undefined ? 0 : b === "+" ? 1 : b === "-" ? -1 : Number(b),
    Number(m![2] ?? 0),
  ];
};
/** 네 일차식의 곱에 상수를 더한 식의 값 */
const four = (cs: readonly number[], e: number, x: number) =>
  cs.reduce((s, c) => s * (x + c), 1) + e;

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-e-20261224.md)의 표도 고친다. */
const HC10112_CELLS = {
  "기본 객관식": 20,
  "기본 단답형": 20,
  "기본 서술형": 15,
  "응용 객관식": 15,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 15,
  "심화하 단답형": 20,
  "심화하 서술형": 13,
  // 심화중 객관식 · 단답형과 심화상 서술형은 마땅한 새 구조가 없어 비웠다(보고서 4.6절에 후보와 까닭).
  "심화중 객관식": 10,
  "심화중 단답형": 10,
  "심화중 서술형": 15,
  "심화상 객관식": 14,
  "심화상 단답형": 14,
  "심화상 서술형": 10,
};
const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** 새 구조(`x12extra.ts`)의 조건과 문항 */
const extra = (key: string) => made(key);
/** (x²+sx+p)(x²+sx+q)의 x에서의 값 */
const pq = (s: number, p: number, q: number, x: number) =>
  (x * x + s * x + p) * (x * x + s * x + q);
/** 정수 r에서 0이 되는 k를 모으고, 그 k마다 정수근을 겹친 것까지 세어 넷인 k만 남긴다(나눗셈으로). */
function fourLinear(s: number, p: number, q: number, roots = 25): number[] {
  const coeffs = (k: number) => {
    // (x²+sx+p)(x²+sx+q)+k 의 계수(높은 차부터)
    const [a, b] = [p, q];
    return [1, 2 * s, s * s + a + b, s * (a + b), a * b + k];
  };
  const ks = new Set<number>();
  for (let r = -roots; r <= roots; r++) ks.add(-pq(s, p, q, r));
  return [...ks].filter((k) => {
    let c = coeffs(k);
    let count = 0;
    for (let r = -roots; r <= roots && count < 4; r++)
      while (count < 4 && c.reduce((v, x) => v * r + x, 0) === 0) {
        // x-r로 나눈 몫을 구한다.
        const out: number[] = [];
        let carry = 0;
        for (const x of c.slice(0, -1)) {
          carry = carry * r + x;
          out.push(carry);
        }
        c = out;
        count++;
      }
    return count === 4;
  });
}

describe("HC10112 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10112_CELLS);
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
        if (c > Math.ceil(all.length / 3))
          bad.push(`${f.id} ${s} ${c}/${all.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("깨진 조사 · 어미 · 지면 흔적이 없다", () => {
    const broken = [
      /이다이므로/,
      /없다로/,
      /있다로/,
      /(을|를)(을|를)\s/,
      /가가\s/,
      /\$(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /(?<![a-z\\])xx\(/,
      /\+-|-\+|\(\)/,
      /(?<![\d.])1x/,
    ];
    const bad: string[] = [];
    for (const { f, items } of xDrafts)
      for (const [v, d] of items.entries()) {
        const note = [...f.high.notes.values()][v];
        const text = [
          d.content,
          d.solution,
          JSON.stringify(d.rubric ?? ""),
          ...(note?.distractors ?? []),
        ].join("\n");
        for (const re of broken)
          if (re.test(text)) bad.push(`${f.id} ${v + 1} ${re}`);
      }
    expect(bad).toEqual([]);
  });

  it("답을 발문만으로 다시 계산한다(네 수의 곱 · 직각삼각형의 넓이)", () => {
    for (const { a, m } of made("square-root-of-four-number-product~2")) {
      const [v, d] = a;
      const P = v * (v + d) * (v + 2 * d) * (v + 3 * d) + d ** 4;
      expect(num(m.answer) ** 2, String(a)).toBe(P);
    }
    for (const { a, m } of made("triangle-from-fourth-powers~2")) {
      const [x, y, z] = a;
      expect(x * x + y * y).toBe(z * z);
      expect(m.answer, String(a)).toContain(`넓이 $${(x * y) / 2}$`);
    }
  });

  it("겹침 열쇠: 옮김 · 뒤집음 · 배수 · 이름 바꿈을 같은 것으로 본다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // 네 상수를 함께 옮긴 것과 x를 -x로 바꾼 것(더하는 상수가 같으면)
    expect(tw("pair-four-linear-factors~2", -4, -3, -2, -1, -24)).toEqual(
      // 옮긴 식에서 더하는 상수가 같도록 m을 다시 고른다: m(2-m)=-840
      tw("pair-four-linear-factors~2", 0, 1, 2, 3, 30),
    );
    expect(tw("constant-making-a-perfect-square~2", -5, -3, 1, 3, 0)).toEqual(
      tw("constant-making-a-perfect-square~2", -3, -1, 3, 5, 0),
    );
    // 세 변을 같은 배로 늘인 것
    expect(tw("triangle-from-fourth-powers~2", 6, 8, 10)).toEqual(
      tw("triangle-from-fourth-powers~2", 3, 4, 5),
    );
    // 네 수를 같은 배로 늘인 것
    expect(tw("square-root-of-four-number-product~2", 20, 2)).toEqual(
      tw("square-root-of-four-number-product~2", 10, 1),
    );
    // x와 y를 함께 -x, -y로 바꾼 것 · y를 -y로 바꾼 것
    expect(tw("two-letter-common-part~2", 2, 7, 2)).toEqual(
      tw("two-letter-common-part~2", -7, -2, -2),
    );
    // 같은 식에서 다른 근을 정답으로 고른 것 · 두 짝을 맞바꾼 것
    expect(tw("linear-factor-after-substitution~2", -2, 5, 4, -1)).toEqual(
      tw("linear-factor-after-substitution~2", 4, -1, 5, -2),
    );
  });

  it("겹침 열쇠: 늘이기(x 대신 tx) · y의 계수를 같은 것으로 본다(독립 검토 ㄱ)", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // 15와 공개-13: x에 x/3을 넣고 81을 곱한 것
    expect(tw("even-quartic-as-gap-of-squares~2", 3, -9)).toEqual(
      tw("even-quartic-as-gap-of-squares~2", 1, -1),
    );
    // 47과 공개 간격 2 · 49와 공개-63: 근을 두 배로 늘이고 옮긴 것
    expect(tw("constant-making-a-perfect-square~2", -6, -5, -4, -3, 0)).toEqual(
      tw("constant-making-a-perfect-square~2", 0, 2, 4, 6, 2),
    );
    expect(tw("constant-making-a-perfect-square~2", -7, -5, -4, -2, 0)).toEqual(
      tw("constant-making-a-perfect-square~2", -6, -2, 0, 4, 3),
    );
    // 60과 59: x=2t+1을 넣으면 16배
    expect(tw("refactor-then-pair-again~2", -1, 1, 3, 5, -21)).toEqual(
      tw("refactor-then-pair-again~2", -4, -3, -2, -1, 0),
    );
    // 간격이 두 배이고 더하는 상수가 16배이면 같다(m은 그 상수가 되게 고름: -24 · 16 = -384)
    expect(tw("pair-four-linear-factors~2", -2, 0, 2, 4, -24)).toEqual(
      tw("pair-four-linear-factors~2", -1, 0, 1, 2, 4),
    );
    expect(tw("pair-four-linear-factors~2", -2, 0, 2, 4, -24)).not.toEqual(
      tw("pair-four-linear-factors~2", -1, 0, 1, 2, -24),
    );
    // 17과 16: x를 -x로, y를 -2y로
    expect(tw("two-letter-common-part~2", 2, 7, 2)).toEqual(
      tw("two-letter-common-part~2", -7, -2, 1),
    );
    // 22와 공개-23: x에 -x/2를 넣고 4를 곱한 것
    expect(tw("group-three-terms-into-square~2", -2, 4)).toEqual(
      tw("group-three-terms-into-square~2", 1, 2),
    );
    // 같은 흠을 다른 유형에서도 막는다
    expect(tw("even-quartic-with-one-square~2", 2, 4, 0)).toEqual(
      tw("even-quartic-with-one-square~2", 1, 1, 0),
    );
    expect(tw("find-the-hidden-common-part~2", 3, -4, 2)).toEqual(
      tw("find-the-hidden-common-part~2", 1, -2, 1),
    );
    expect(tw("complete-two-squares-at-once~2", 2, -4)).toEqual(
      tw("complete-two-squares-at-once~2", 1, 2),
    );
    expect(tw("one-factor-gives-its-mirror~2", -4, 4)).toEqual(
      tw("one-factor-gives-its-mirror~2", 2, 1),
    );
    expect(tw("linear-factor-after-substitution~2", -4, 2, 6, -8)).toEqual(
      tw("linear-factor-after-substitution~2", -2, 1, 3, -4),
    );
  });

  it("늘린 문항끼리도 열쇠가 겹치지 않는다", () => {
    const bad: string[] = [];
    for (const { f } of xDrafts) {
      const seen = new Map<string, string>();
      for (const a of f.high.spec.args)
        for (const k of twinKeys(f.high.spec, a as never[])) {
          if (seen.has(k))
            bad.push(`${f.id} ${seen.get(k)} ${JSON.stringify(a)}`);
          seen.set(k, JSON.stringify(a));
        }
    }
    expect(bad).toEqual([]);
  });

  it("오답 설명은 적힌 대로 계산한 값이다(독립 검토 ㄴ1 · 2 · 4 · 6)", () => {
    recompute(
      "even-quartic-with-one-square~2",
      ([p, k]) => p + k,
      ([p, k]) => [
        [/^상수항의 부호를 반대로/, p - k],
        [/^제곱인 수를/, p * p + k],
        [/^자연수라는/, -p + k],
        [/다시 인수분해하지 않고 두 이차식/, k - p * p],
        [/부호를 모두 반대로 보고/, p * p - k],
        [/\$ab\$/, p * k],
      ],
    );
    recompute(
      "constant-making-a-perfect-square~2",
      ([a, b, c, d]) => {
        const [u, w] = [a * d, b * c];
        return a + d + (u + w) / 2 + ((u - w) / 2) ** 2;
      },
      ([a, b, c, d]) => {
        const s = a + d;
        const [u, w] = [a * d, b * c];
        const h = (u + w) / 2;
        const k = ((u - w) / 2) ** 2;
        return [
          [/더한 상수만/, k],
          [/빠뜨리고/, s + h],
          [/차를 제곱/, s + h + 4 * k],
          [/반으로 나누지 않은 수/, s + u + w + k],
          [/일차항의 부호/, -s + h + k],
          [/옮기지 않고/, s + h + h * h],
        ];
      },
    );
    for (const { a, m } of made("constant-making-a-perfect-square~2")) {
      // 끝까지 같은 잘못으로 가면 k도 달라진다 — b에만 쓴 잘못이라고 적는다.
      const w = (m.wrong ?? []).find(([, why]) => /반으로/.test(String(why)));
      if (w) expect(String(w[1]), String(a)).toMatch(/^\$k\$는 바르게 구하고/);
    }
  });

  it("보기에 값을 넣기만 해 정답만 남지 않는다 — 보기는 모두 이차식이고 하나만 인수다(독립 검토 ㅁ · ㄴ5)", () => {
    for (const { a, m } of made("linear-factor-after-substitution~2")) {
      const rs = a;
      const isFactor = (t: string) => {
        const [B, C] = quad(t);
        const D = B * B - 4 * C;
        const q = Math.sqrt(D);
        return (
          D > 0 &&
          Number.isInteger(q) &&
          rs.includes((-B - q) / 2) &&
          rs.includes((-B + q) / 2)
        );
      };
      expect(isFactor(String(m.answer)), String(a)).toBe(true);
      const ws = (m.wrong ?? []).map(([v]) => String(v));
      expect(ws.length, String(a)).toBeGreaterThanOrEqual(4);
      for (const w of ws) expect(isFactor(w), `${a} ${w}`).toBe(false);
      expect(String(m.steps[2]), String(a)).toContain(
        String(m.answer).replaceAll("$", ""),
      );
    }
  });

  it("네 일차식의 곱 — 부호를 바꾼 일차식 보기는 참 인수에서 나오고, 끝 상수를 뺀 보기는 짝의 곱이다(독립 검토 ㄴ3)", () => {
    for (const { a, m } of made("pair-four-linear-factors~2")) {
      const [p, q, r, s, mm] = a;
      const [u, w] = [p * s, q * r];
      const e = mm * (u + w - mm) - u * w;
      for (const [v, why] of m.wrong ?? []) {
        const t = String(v).replaceAll("$", "");
        if (/일차식인 인수의 상수항의 부호/.test(String(why))) {
          const c = /^x([+-]\d+)$/.exec(t);
          expect(c, `${a} ${t}`).not.toBeNull();
          const root = Number(c![1]);
          // x+root의 부호를 바꾼 x-root가 참 인수이고, x+root는 인수가 아니다.
          expect(four([p, q, r, s], e, root), `${a} ${t}`).toBe(0);
          expect(four([p, q, r, s], e, -root), `${a} ${t}`).not.toBe(0);
        }
        if (/생각하지 않고, 짝지은/.test(String(why))) {
          const [B, C] = quad(t);
          expect(B, `${a} ${t}`).toBe(p + s);
          expect([u, w], `${a} ${t}`).toContain(C);
          // 마지막 재검토(30 ⑤): 끝의 수를 그 부호대로 적는다.
          expect(String(why)).toContain(
            e < 0 ? `끝에서 뺀 $${-e}$` : `끝에 더한 $${e}$`,
          );
        }
        expect(String(why)).not.toMatch(/더한 상수를 빼고/);
        expect(String(why)).not.toMatch(/잘못 찾았다/);
      }
    }
  });

  it("채점 기준과 해설의 글(독립 검토 ㄷ · ㄹ)", () => {
    for (const { a, m } of made("group-three-terms-into-square~2")) {
      expect(crit(m, 2)[0], String(a)).toContain("제곱의 차 공식을 쓸 수 있다");
      expect(crit(m, 2)[1], String(a)).toContain("까닭");
      expect(crit(m, 0)[2], String(a)).not.toContain("이차식으로 보고");
      const text = m.steps.flat().join("\n");
      expect(text, String(a)).not.toMatch(/\(-\d*y\)\^2/);
      expect(a[1], String(a)).toBeGreaterThan(0);
      // 마지막 재검토(23): 남은 항이 -y²이면 «계수를 제곱으로 고치지 않음»은 정답이 나오므로 잘못이 아니다.
      // 오류대로 하면: 계수를 고치지 않으면 (x+p)²-(k²y)², 부호를 빠뜨리면 두 제곱의 합 — 모두 정답과 다르다.
      if (a[1] === 1)
        expect(crit(m, 2)[3]).toMatch(/부호를 빠뜨려 두 제곱의 합/);
      else {
        expect(crit(m, 2)[3]).toMatch(/계수를 제곱으로 고치지 않았다/);
        expect(a[1] * a[1]).not.toBe(a[1]);
      }
    }
    for (const { a, m } of made("complete-two-squares-at-once~2")) {
      expect(crit(m, 0)[2], String(a)).not.toContain("이차식으로 보고");
      expect(crit(m, 2)[3], String(a)).toBe(
        "상수항을 맞추지 않아 식이 처음과 달라졌다.",
      );
    }
    for (const { a, m } of made("even-quartic-as-gap-of-squares~2"))
      expect(m.steps.join("\n"), String(a)).not.toContain("x^2=x^2");
  });

  it("공개 문항과 겹침: 늘린 문항의 열쇠는 같은 유형의 공개 문항 열쇠와 겹치지 않는다", () => {
    const bad: string[] = [];
    for (const { f } of xDrafts) {
      const base = v1.find((b) => b.id === f.high.base);
      if (!base) continue;
      const pub = new Set(
        base.high.spec.args.flatMap((a) => twinKeys(f.high.spec, a as never[])),
      );
      for (const a of f.high.spec.args)
        for (const k of twinKeys(f.high.spec, a as never[]))
          if (pub.has(k)) bad.push(`${f.id} ${JSON.stringify(a)}`);
    }
    expect(bad).toEqual([]);
  });

  describe("새 구조(x12extra.ts)", () => {
    const roots = (a: number, c: number) =>
      [a * a - c * c, a * a + c * c].filter((B) => B > 0).sort((x, y) => x - y);

    it("두 직각삼각형: 인수분해한 식을 다시 곱하면 처음 식이고, 답은 식을 직접 만족시키는 양수 b 전부다", () => {
      for (const {
        a: [a, c],
        m,
      } of extra("right-angle-from-a-squared-gap")) {
        // (a²-b²-c²)(a²-b²+c²) = a⁴-2a²b²+b⁴-c⁴ 를 여러 b에서 본다.
        for (const b of [1, 2, 3, 7])
          expect((a * a - b * b - c * c) * (a * a - b * b + c * c)).toBe(
            a ** 4 - 2 * a * a * b * b + b ** 4 - c ** 4,
          );
        const Bs = roots(a, c);
        for (const B of Bs)
          expect(Math.abs((a * a - B) ** 2 - c ** 4)).toBeLessThan(1e-9);
        const n = (m.answer.match(/b=/g) ?? []).length;
        expect(n, `${a},${c}`).toBe(Bs.length);
      }
    });

    it("두 직각삼각형: 조건을 하나씩 빼면 답이 달라지고, 흔한 오류대로 하면 정답이 아니다", () => {
      for (const {
        a: [a, c],
        m,
      } of extra("right-angle-from-a-squared-gap")) {
        const right = roots(a, c);
        // 변의 길이(양수)라는 조건을 빼면 음수 b와 b=0이 들어온다.
        const loose = [a * a - c * c, a * a + c * c]
          .filter((B) => B >= 0)
          .flatMap((B) => (B === 0 ? [0] : [Math.sqrt(B), -Math.sqrt(B)]));
        expect(loose.length).toBeGreaterThan(right.length);
        // a²-b²=c² 한 경우만 쓰면 답이 달라진다.
        const one = [a * a - c * c].filter((B) => B > 0);
        expect(one).not.toEqual(right);
        // 오류 글의 값은 정답이 아니다.
        expect(crit(m, 3)[3]).toContain(`b=a+c=${a + c}`);
        expect(right).not.toContain((a + c) ** 2);
      }
      const branches = new Set(
        extra("right-angle-from-a-squared-gap").map(({ m }) => m.branch),
      );
      expect(branches.size).toBe(3);
    });

    it("네 일차식이 되는 k: 나눗셈으로 센 k와 같고, 조건을 «일차식인 인수가 있다»로 줄이면 k가 늘어난다", () => {
      for (const {
        a: [s, p, q],
        m,
      } of extra("sum-of-constants-for-four-linear-factors")) {
        const ks = fourLinear(s, p, q);
        expect(ks.length, `${s},${p},${q}`).toBeGreaterThanOrEqual(2);
        expect(num(m.answer)).toBe(ks.reduce((x, y) => x + y, 0));
        const one = new Set(span(-25, 25).map((r) => -pq(s, p, q, r)));
        expect(one.size).toBeGreaterThan(ks.length);
        // 해설의 k마다 (x²+sx+u)(x²+sx+v)를 다시 곱하면 처음 식에 k를 더한 것이다.
        const text = m.steps.join("\n");
        for (const [, u, v, k] of text.matchAll(
          /\$u=(-?\d+)\$, \$v=(-?\d+)\$일 때 \$k=[^$]*=(-?\d+)\$/g,
        ))
          for (const x of [-3, 0, 2, 5])
            expect(
              (x * x + s * x + Number(u)) * (x * x + s * x + Number(v)) + 0,
            ).toBe(pq(s, p, q, x) + Number(k) + 0);
      }
    });

    it("네 일차식이 되는 k: 오답 설명은 적힌 대로 계산한 값이고, 보기를 k에 넣어 보기만 해서는 답이 가려지지 않는다", () => {
      for (const {
        a: [s, p, q],
        m,
      } of extra("sum-of-constants-for-four-linear-factors")) {
        const ks = fourLinear(s, p, q);
        const sum = ks.reduce((x, y) => x + y, 0);
        const P = p * q;
        const pairs = ks.map((k) => k + P);
        for (const [v, why] of m.wrong ?? []) {
          const w = String(why);
          const val = num(v);
          expect(val).not.toBe(sum);
          if (/인 경우만 찾았다/.test(w)) expect(ks).toContain(val);
          else if (/uv\$의 값을 더했다/.test(w))
            expect(val).toBe(pairs.reduce((x, y) => x + y, 0));
          else if (/부호를 반대로/.test(w))
            expect(val).toBe(pairs.reduce((x, y) => x + y + P, 0));
          // u+v=p+q, uv=k+pq 이므로 u=v인지, u, v가 모두 0 이상인지는 k로 정해진다.
          else if (/두 번 더했다/.test(w))
            expect(val).toBe(
              ks.reduce(
                (x, k) => x + ((p + q) ** 2 === 4 * (k + P) ? 1 : 2) * k,
                0,
              ),
            );
          else if (/0\$ 이상인 것만/.test(w))
            expect(val).toBe(
              ks
                .filter((k) => p + q >= 0 && k + P >= 0)
                .reduce((x, k) => x + k, 0),
            );
          else throw Error(`규칙 없음: ${w}`);
        }
        // 보기의 값을 k로 넣어 네 일차식이 되는 것을 찾아도 정답 하나만 남지 않는다.
        const good = new Set(ks);
        const hits = [sum, ...(m.wrong ?? []).map(([v]) => num(v))].filter(
          (c) => good.has(c),
        );
        expect(hits.length === 1 && hits[0] === sum).toBe(false);
      }
    });

    it("치환한 곱: 정수 x를 직접 찾은 것과 같고, 음수인 u를 버리면 답이 달라진다", () => {
      for (const {
        a: [s, p, q, al],
        m,
      } of extra("integers-for-a-substituted-product")) {
        const N = al * (al + q - p);
        const xs = span(-60, 60).filter((x) => pq(s, p, q, x) === N);
        expect(xs.length).toBeGreaterThan(0);
        expect(num(m.answer)).toBe(xs.reduce((x, y) => x * y, 1));
        // u=α 쪽(A=α-p)만 쓰면
        const A1 = al - p;
        const half = xs.filter((x) => x * (x + s) === A1);
        expect(half.length).toBeLessThan(xs.length);
        // 해설의 인수분해를 다시 곱한다.
        const text = m.steps.join("\n");
        const found = [
          ...text.matchAll(
            /\$x\^2\+(\d*)x([+-]\d+)=\(x([+-]\d+)\)\(x([+-]\d+)\)=0\$/g,
          ),
        ];
        expect(found.length).toBeGreaterThan(0);
        for (const [, B, C, e, f] of found)
          for (const x of [-2, 1, 4])
            expect(x * x + Number(B || "1") * x + Number(C) + 0).toBe(
              (x + Number(e)) * (x + Number(f)) + 0,
            );
        expect(text).toMatch(
          new RegExp(`\\(u-${al}\\)\\(u\\+${al + q - p}\\)=0`),
        );
      }
    });

    it("새 서술형의 채점 기준: 발문이 묻는 경우마다 기준이 있고, 다른 풀이는 다음 기준을 모두 받는다", () => {
      for (const { m } of extra("right-angle-from-a-squared-gap")) {
        const marked = m.steps.filter((s) => Array.isArray(s)) as Crit[];
        expect(marked.length).toBe(3);
        expect(marked[1][0]).toContain("a^2-b^2-c^2=0");
        expect(marked[2][0]).toContain("a^2-b^2+c^2=0");
        // 기대는 앞 기준을 좁히지 않는다(after 없음) — 대안으로 받은 점수가 뒤 기준까지 이어진다.
        for (const c of marked) {
          expect(c.length).toBe(4);
          for (const part of c) expect(String(part).length).toBeGreaterThan(5);
          expect(c[3]).not.toBe(c[0]);
        }
        expect(marked[0][2]).toMatch(/a\^2-b\^2=c\^2\$ 또는 \$a\^2-b\^2=-c\^2/);
      }
    });
  });
});
