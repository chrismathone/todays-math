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
  // 심화중 · 심화상은 늘리지 못했다(보고서에 까닭).
  "심화중 객관식": 10,
  "심화중 단답형": 10,
  "심화중 서술형": 10,
  "심화상 객관식": 10,
  "심화상 단답형": 10,
  "심화상 서술형": 10,
};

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
        if (/끝에 더한 상수를 빼고/.test(String(why))) {
          const [B, C] = quad(t);
          expect(B, `${a} ${t}`).toBe(p + s);
          expect([u, w], `${a} ${t}`).toContain(C);
        }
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
});
