// @vitest-environment node
/**
 * HC10110(나머지정리와 인수정리) 확장 판(`common1/x10.ts` · `common1/x10extra.ts`)만 지킨다.
 * 공용 시험(highExpansion.test.ts)이 검산 · 변조 · 겹침 · 상한 · 표기를 모든 차시에 대해 보고,
 * 여기서는 이 차시의 칸 수 · 정답 자리 · 오답의 값을 다시 계산한 것 · 깨진 조사 · 겹침 열쇠를 본다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import { E, at, divide, same } from "@/lib/examStudy/families/high/check";
import { twinKeys, sameKeys } from "@/lib/examStudy/families/high/more";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import {
  countWith,
  wrongCount,
} from "@/lib/examStudy/families/high/common1/x10";

const LESSON = "HC10110";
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

/** 공개한 문항과 합친 칸마다의 수. 바꾸면 보고서(high-common1-expand-e-20261224.md)의 표도 고친다. */
const HC10110_CELLS = {
  // 독립 검토 뒤 판단이 같은 묶음을 다섯 이하로 줄였다(총괄 2 — 두 갈래면 갈래 상한으로 넷).
  "기본 객관식": 28,
  "기본 단답형": 28,
  "기본 서술형": 28,
  // 재검토 7: 새 유형 셋(x³-4x로 나눈 거듭제곱 · 제곱의 나머지 뒤 일차식 · 합과 차 뒤 곱)을 응용으로 내렸다.
  "응용 객관식": 48,
  "응용 단답형": 27,
  "응용 서술형": 32,
  "심화하 객관식": 20,
  "심화하 단답형": 32,
  "심화하 서술형": 24,
  "심화중 객관식": 23,
  "심화중 단답형": 22,
  "심화중 서술형": 24,
  "심화상 객관식": 24,
  "심화상 단답형": 28,
  "심화상 서술형": 20,
};

describe("HC10110 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다(모자란 칸은 비슷한 문항으로 채우지 않고 보고)", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1Drafts, ...xDrafts]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(HC10110_CELLS);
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

  it("깨진 조사 · 어미가 없다", () => {
    const broken = [
      /방향를/,
      /이다이므로/,
      /없다로/,
      /있다로/,
      /(을|를)(을|를)\s/,
      /(이|가)(이|가)\s/,
      /\$(으로|로)(으로|로)/,
      /다다\./,
      /했다\.다/,
      /잘못 하여/,
      /계수이 /,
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

  it("x³-4x로 나눈 나머지: 오답의 값은 그 설명대로 계산한 값이다", () => {
    for (const { a, m } of made("powers-over-x-cubed-minus-4x")) {
      const [n, k, p, e] = a;
      const F = `x^${n}${p > 0 ? "+" : ""}${p}x^${k}${e >= 0 ? "+" : ""}${e}`;
      const R = divide(E(F), E("x^3-4x"))[1];
      const [A, B, C] = [2, 1, 0].map((j) => coefOf(R, j));
      const rules: [RegExp, number][] = [
        [/4\$를 곱하지 않았다/, 1 + p + e],
        [/x=2\$를 대입/, 2 ** n + p * 2 ** k + e],
        [/한 번 더 곱했다/, 4 * (A + B) + C],
        [/a-b\+c/, A - B + C],
        [/상수항을 빠뜨렸다/, A + B],
      ];
      expect(m.answer).toBe(`$${A + B + C}$`);
      for (const [v, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        expect(Number(v), String(why)).toBe(rule![1]);
        expect(Number(v)).not.toBe(A + B + C);
      }
    }
  });

  it("(x²+1)(x-1)로 나눈 나머지: 답은 나눗셈으로 구한 R(-1)이고 주어진 식에 -1을 넣은 값과 다르다", () => {
    for (const { a, m } of made(
      "powers-over-x-squared-plus-one-times-linear",
    )) {
      const [n, k, p, e] = a;
      const pw = (j: number) => `x^{${j}}`;
      const F = `${pw(n)}${p > 0 ? "+" : ""}${p}${pw(k)}${e >= 0 ? "+" : ""}${e}`;
      expect(same(E(F), E(String(m.slots[0])))).toBe(true);
      const R = divide(E(F), E("x^3-x^2+x-1"))[1];
      expect(m.answer).toBe(`$${at(R, "x", -1)}$`);
      expect(at(R, "x", -1)).not.toBe(at(E(F), "x", -1));
    }
  });

  it("제곱식의 나머지와 절댓값이 같은 두 나머지로 정하는 삼차식: 두 경우를 모두 풀어야 답이 되고 채점 오류는 답에 이르지 않는다", () => {
    for (const { a, m: item } of made("monic-cubic-with-equal-remainders")) {
      const [r, s, t, q, m, b] = a;
      // 발문만으로 다시 푼다: 몫을 x-d로 놓고 |f(s)|=|f(t)|를 만족시키는 d를 찾는다.
      const f = (x: number, d: number) => (x - r) ** 2 * (x - d) + m * x + b;
      const ds: number[] = [];
      for (let num = -400; num <= 400; num++) {
        const d = num / 4;
        if (Math.abs(Math.abs(f(s, d)) - Math.abs(f(t, d))) < 1e-9) ds.push(d);
      }
      expect(ds.length, String(a)).toBe(2);
      const vs = ds.map((d) => f(q, d)).sort((x, y) => x - y);
      expect(item.answer, String(a)).toBe(`$${vs[0]}$, $${vs[1]}$`);
      // 몫을 1로 본 식, f(-q)로 구한 값은 경우마다 답과 다르다.
      for (const d of ds) {
        expect((q - r) ** 2 + m * q + b).not.toBe(f(q, d));
        expect(f(-q, d)).not.toBe(f(q, d));
      }
    }
  });

  it("두 제곱식의 나머지로 구하는 삼차식의 나머지: 답은 나눗셈으로 맞고 오답은 둘 중 한 제곱식의 나머지가 어긋난다", () => {
    for (const { m } of made("two-square-divisors-cubic-remainder")) {
      const ans = E(m.answer.replaceAll("$", ""));
      const [d1, R1, d2, R2] = m.slots.map(String);
      const sq = (d: string) => E(`(${d})^2`);
      expect(same(divide(ans, sq(d1))[1], E(R1))).toBe(true);
      expect(same(divide(ans, sq(d2))[1], E(R2))).toBe(true);
      expect(m.wrong?.length).toBeGreaterThanOrEqual(4);
      for (const [w] of m.wrong ?? []) {
        const W = E(String(w));
        const ok =
          same(divide(W, sq(d1))[1], E(R1)) &&
          same(divide(W, sq(d2))[1], E(R2));
        expect(ok, String(w)).toBe(false);
      }
    }
  });

  it("겹침 열쇠: 평행이동 · x를 -x로 바꾼 조건과 묻는 곳만 바꾼 조건을 같은 것으로 본다", () => {
    const tw = (key: string, ...a: number[]) => twinKeys(spec(key), a);
    // f(x)=(x-1)²(x-2)-2x+4와 x를 1만큼 옮긴 f(x)=x²(x-1)-2x+2(R(r)가 같음), 묻는 곳만 다른 조건
    expect(
      tw("monic-cubic-with-equal-remainders", 1, 0, 3, -2, -2, 4, 2),
    ).toEqual(tw("monic-cubic-with-equal-remainders", 0, -2, 1, 2, -2, 2, 1));
    // -f(-x): (r, d, m, b) → (-r, -d, m, -b)
    expect(
      tw("monic-cubic-with-equal-remainders", 1, 0, 3, -2, -2, 4, 2),
    ).toEqual(
      tw("monic-cubic-with-equal-remainders", -1, 0, -3, 2, -2, -4, -2),
    );
    // x³-k³: x를 -x로 바꾸면 k, m의 부호가 바뀐다.
    const k3 = (k: number, m: number, b: number, a: number) => [
      k,
      m,
      b,
      a,
      3 * k * k * a + m * k + b,
    ];
    expect(
      sameKeys(spec("remainder-by-a-difference-of-cubes"), k3(1, 3, -4, 3)),
    ).toEqual(
      sameKeys(spec("remainder-by-a-difference-of-cubes"), k3(-1, -3, -4, 3)),
    );
    // 독립 검토(다) 2 · (나) 3 · (가) 1·2: 부호 · 옮김 · 배수 · 상수를 더한 것도 같은 열쇠다.
    // 대칭 사차식: 대칭축을 옮기고 k를 2배, 묻는 곳만 다른 것
    expect(tw("symmetry-doubles-the-factors~2", 1, 2, 0, -1, 3, 4)).toEqual(
      tw("symmetry-doubles-the-factors~2", -2, 6, 2, 1, -5, 0),
    );
    // 세 근이 같은 꼴이면(옮김 · 뒤집음) 같은 열쇠: (x+1)²(x+4)와 (x+4)²(x+1)
    expect(tw("when-the-remainder-is-constant~2", -1, -1, -4, 3)).toEqual(
      tw("when-the-remainder-is-constant~2", -4, -4, -1, 5),
    );
    // 공통 나머지 삼차식: 뒤집고 식 전체의 부호를 바꾼 것
    expect(tw("equal-remainders-give-the-quotient~2", 3, -3, -1, 1)).toEqual(
      tw("equal-remainders-give-the-quotient~2", 3, 3, 1, -1),
    );
    // 재검토 1: 공개-22 (-2(x+1)(x-2)(x-5))를 1만큼 옮기고 삼차항의 계수만 3으로 바꾼 것(44)
    expect(tw("equal-remainders-give-the-quotient~2", 3, -2, 1, 4)).toEqual(
      tw("equal-remainders-give-the-quotient~2", -2, -1, 2, 5),
    );
    // 재검토 1: 공개-23 (3(x+1)(x+3)(x-1), 나누는 식 x²+4x+3)을 x→-2-x로 옮긴 것(43, 나누는 식 x²-1)
    expect(tw("equal-remainders-give-the-quotient~2", -2, -1, 1, -3)).toEqual(
      tw("equal-remainders-give-the-quotient~2", 3, -3, -1, 1),
    );
    // 재검토 5: 나누는 식이 같고 남은 근만 다른 것(52 · 53)
    expect(tw("two-zeros-make-a-quadratic-factor~2", -4, -2, 1)).toEqual(
      tw("two-zeros-make-a-quadratic-factor~2", -4, -2, 3),
    );
    // 재검토 7: 나누는 식이 같고 나머지만 다른 것(67 · 70), 둘째 나누는 식의 근의 부호만 다른 것(68 · 69)
    expect(tw("remainder-of-f-of-x-squared", -1, 3, 4, -6)).toEqual(
      tw("remainder-of-f-of-x-squared", -1, 3, -4, -2),
    );
    expect(tw("remainder-of-f-of-x-squared", -1, 2, -3, 3)).toEqual(
      tw("remainder-of-f-of-x-squared", 1, 2, 3, 0),
    );
  });

  it("재검토 (마): 풀이 계획(abilityEvidence)의 수식이 수식 기호 안에서 끊기지 않는다", () => {
    for (const f of wide) {
      const ev = String(
        (f as unknown as { instructional?: { abilityEvidence?: string } })
          .instructional?.abilityEvidence ?? "",
      );
      // «x³-$1$=(x-$1$)» 꼴: 수식 문자 바로 뒤에서 숫자만 따로 감싼 것
      expect(ev, f.id).not.toMatch(/[A-Za-z0-9)^+\-=(³²]\$\d+\$/);
    }
  });

  it("재검토 기준: 결론 · 근거 · 다른 풀이가 채점 기준에 있다", () => {
    const rubric = (key: string) =>
      xDrafts
        .find((d) => d.f.id.endsWith(`-${key}`))!
        .items.map((d) => JSON.stringify(d.rubric));
    for (const r of rubric("two-zeros-make-a-quadratic-factor~2")) {
      expect(r).toContain("나머지가 $0$이므로");
      expect(r).not.toContain("몫을 다시");
    }
    for (const r of rubric("factor-theorem-used-twice~2"))
      expect(r).toMatch(/나누어떨어지므로 .*도 .*[을를] 인수로 갖는다/);
    for (const r of rubric("remainder-positive-on-an-interval~2"))
      expect(r).toContain("사이에서도 항상 양수");
    for (const r of rubric("coefficients-trade-places~2")) {
      expect(r).not.toContain("직접 해서 확인");
      expect(r).not.toContain("=(x^2)");
    }
    for (const r of rubric("every-quadratic-that-divides~2"))
      expect(r).toContain("답이 맞아도");
    for (const r of [
      ...rubric("remainder-from-a-quotient-chain"),
      ...rubric("square-divisor-by-two-divisions"),
    ])
      expect(r).not.toMatch(/전개하지 않았다|전개하여 정리하지 않았다/);
    for (const r of rubric("square-divisor-by-two-divisions"))
      expect(r).not.toContain("바로 나누었으면");
  });

  it("마지막 글 고침: 부분 점수와 «점수를 주지 않는다»가 겹치지 않고, 다른 풀이의 짝과 이어지는 오류가 있다", () => {
    const criteria = (key: string) =>
      xDrafts
        .find((d) => d.f.id.endsWith(`-${key}`))!
        .items.map((d) => d.rubric!.criteria);
    // 옛 꼴(legacy) 기준에는 scoring 칸이 없다 — 있는 것만 읽는다.
    const partials = (c: object) =>
      (
        (c as { scoring?: { partial?: { condition: string }[] } }).scoring
          ?.partial ?? []
      ).map((p) => p.condition);
    // 부분 점수 문장에 «점수를 주지 않는다»를 두지 않는다(차시 전체).
    for (const { items } of xDrafts)
      for (const d of items)
        for (const c of d.rubric?.criteria ?? [])
          for (const p of partials(c)) expect(p).not.toContain("주지 않는다");
    for (const cs of criteria("monic-cubic-with-equal-remainders")) {
      expect(cs[0].errors?.join("")).not.toContain("상수 $1$로");
      expect(partials(cs[1])[0]).toContain("하나만 세웠다");
    }
    for (const cs of criteria("factor-theorem-used-twice~2")) {
      const alt = cs.map((c) => (c.alternatives ?? []).join(" "));
      expect(alt[0]).toContain("직접 나누어도");
      expect(alt[1]).toContain("네 항의 계수를 비교한 식");
      expect(alt[1]).not.toContain("$c$, $d$를 $a$, $b$로");
      expect(alt[2]).toMatch(/\$c=-?\d+\$, \$d=-?\d+\$/);
      expect(alt[3]).toContain("상수항");
    }
    // «나머지를 상수로 놓았다»가 뒤 기준으로 이어지지 않는 세 유형.
    for (const key of [
      "least-slope-of-a-remainder~2",
      "remainder-positive-on-an-interval~2",
      "remainder-with-a-known-factor~2",
    ])
      for (const cs of criteria(key))
        expect(cs[0].errors?.join(""), key).not.toContain("나머지를 상수로");
  });

  it("공개 문항과 겹침: 늘린 문항의 열쇠는 같은 유형의 공개 문항 열쇠와 겹치지 않는다", () => {
    const bad: string[] = [];
    for (const { f } of xDrafts) {
      if (!f.high.base) continue;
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

  it("제곱의 나머지가 허락하는 가장 큰 값: 오답의 값은 그 설명대로 계산한 값이다", () => {
    const rows = made("largest-value-from-a-square~2");
    expect(rows.length).toBeGreaterThan(0);
    for (const { a, m } of rows) {
      const [r, s, u, v, t] = a;
      const d = s - r;
      const [wr, ws] = [(t - s) / d, (t - r) / d];
      const base = (t - r) * (t - s);
      const out = base + ws * v + wr * u;
      const rules: [RegExp, number][] = [
        [/모두 양수로만/, base + ws * v - wr * u],
        [/모두 음수로만/, base - ws * v + wr * u],
        [/이차항이 있는 부분을 더하지/, ws * v + wr * u],
        [/이차항이 있는 부분을 두 번/, out + base],
        [/제곱한 값을/, base + ws * v * v - wr * u * u],
        [/만 더했다/, base + ws * v],
        [/의 항을 두 번/, out + wr * u],
      ];
      expect(m.answer).toBe(`$${out}$`);
      for (const [w, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        expect(Number(w), `${a} ${why}`).toBe(rule![1]);
      }
    }
  });

  it("공통인 인수가 있는 두 이차식: 오답의 식은 그 설명대로 계산한 식이다", () => {
    for (const { a, m } of made("two-quadratics-sharing-a-factor")) {
      const [r, s, t, mm, b, n] = a;
      const R1 = (x: number) => mm * x + b;
      const R2 = (x: number) => n * x + (mm * s + b - n * s);
      const left = R2(t) - R1(t);
      const form = (k: number) => (x: number) => k * (x - r) * (x - s) + R1(x);
      const vs = [R1(r), R1(s), R2(t)];
      const xs = [-r, -s, -t];
      // 세 점 (-r, vs0), (-s, vs1), (-t, vs2)를 지나는 이차 이하의 식(라그랑주)
      const flip = (x: number) =>
        xs.reduce(
          (sum, xi, i) =>
            sum +
            vs[i] *
              xs.reduce(
                (p, xj, j) => (j === i ? p : (p * (x - xj)) / (xi - xj)),
                1,
              ),
          0,
        );
      const rules: [RegExp, (x: number) => number][] = [
        [/첫 나머지를 그대로/, R1],
        [/둘째 나머지를 그대로/, R2],
        [/부호를 반대로 계산/, form(-left / ((t - r) * (t - s)))],
        [/나누는 것을 빠뜨렸다/, form(left / (t - r))],
        [/대입하는 \$x\$의 부호를 반대로/, flip],
      ];
      for (const [w, why] of m.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(String(why)));
        expect(rule, String(why)).toBeDefined();
        for (const x of [-2, 0, 3])
          expect(at(E(String(w)), "x", x), `${a} ${why} x=${x}`).toBeCloseTo(
            rule![1](x),
          );
      }
    }
  });

  it("보기에 두 값만 넣어서는 정답 하나만 남지 않는다(두 값은 맞고 다른 조건만 어긴 보기가 있다)", () => {
    for (const { a, m } of made("quotient-chain-then-a-linear")) {
      const [r, u, , s, w] = a;
      const pass = (m.wrong ?? []).filter(([p]) => {
        const P = E(String(p));
        return at(P, "x", r) === u && at(P, "x", s) === w;
      });
      expect(pass.length, String(a)).toBeGreaterThan(0);
    }
    for (const { a, m } of made("powers-over-a-square-and-a-linear")) {
      const [n, k, p] = a;
      const F = E(`x^{${n}}${p > 0 ? "+" : ""}${p}x^{${k}}`);
      const pass = (m.wrong ?? []).filter(([q]) => {
        const P = E(String(q));
        return [1, -1].every((x) => at(P, "x", x) === at(F, "x", x));
      });
      expect(pass.length, String(a)).toBeGreaterThan(0);
    }
  });

  it("지면에 «xx(» 꼴이 없고, 갈래 이름의 조사가 받침에 맞는다", () => {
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
        if (/(?<![a-z\\])xx\(/.test(text)) bad.push(`${f.id} ${v + 1} xx(`);
        // 늘린 공개 유형(~2)의 갈래 이름도 받침에 맞게 고친다(재검토 (마) — x10.ts의 `branchJosa`).
        const branch = String(note?.branch ?? "");
        if (/x\(-?\d+\)\$/.test(text)) bad.push(`${f.id} ${v + 1} x(수)`);
        const m = branch.match(/([가-힣])(이|가) (양수|음수)/);
        if (m) {
          const c = m[1].charCodeAt(0) - 0xac00;
          if ((c % 28 !== 0) !== (m[2] === "이"))
            bad.push(`${f.id} ${v + 1} ${branch}`);
        }
      }
    expect(bad).toEqual([]);
  });

  describe("흔한 오류는 그대로 따라 하면 끝까지 이어져 정답과 다른 답이 된다(마지막 재검토 4)", () => {
    const crit = (m: { steps: readonly unknown[] }, at: number) =>
      m.steps[at] as readonly string[];

    it("remainder-positive-on-an-interval~2: 둘째 식의 a의 계수를 잘못 쓰면 개수가 정해지고 정답과 다르다", () => {
      for (const {
        a: [r, A, s, lo, hi],
        m,
      } of made("remainder-positive-on-an-interval~2")) {
        const right = Number(m.answer.replaceAll("$", ""));
        expect(wrongCount(r, A, s, lo, hi), String([r, A, s])).toBe(right);
        const err = crit(m, 0)[3];
        const hit = /\$(-?\d*)a\+b=k\$로 써서|\$b=k\$로 써서/.exec(err);
        expect(hit, err).not.toBeNull();
        const c =
          hit![1] === undefined
            ? 0
            : hit![1] === ""
              ? 1
              : hit![1] === "-"
                ? -1
                : Number(hit![1]);
        expect(c).not.toBe(r);
        expect(c).not.toBe(s);
        expect(wrongCount(r, A, c, lo, hi), err).not.toBe(right);
      }
    });

    it("square-remainder-then-a-linear: 제곱을 빠뜨리면 a가 정해지고 나머지가 일차식이 되어 정답과 다르다", () => {
      for (const {
        a: [r, mm, b, s, w],
        m,
      } of made("square-remainder-then-a-linear")) {
        expect(crit(m, 1)[3]).toMatch(/제곱을 빠뜨렸다/);
        const Rs = mm * s + b;
        const k = (w - Rs) / (s - r) ** 2;
        const a2 = (w - Rs) / (s - r);
        const right = (x: number) => k * (x - r) ** 2 + mm * x + b;
        const wrong = (x: number) => a2 * (x - r) + mm * x + b;
        expect(k).not.toBe(0);
        expect([r - 1, r + 2, s + 1].some((x) => right(x) !== wrong(x))).toBe(
          true,
        );
      }
    });

    it("coefficients-trade-places~2: c의 부호를 틀리면 a가 정답과 다르고, 계수 1인 문항의 첫 오류는 실제 잘못이다", () => {
      for (const {
        a: [mm, , k, t],
        m,
      } of made("coefficients-trade-places~2")) {
        expect(crit(m, 2)[3]).toContain(`$c=${k}$로 구하였다`);
        // f(t)의 식에서 a의 계수 t+1과 c를 바꾸어 생기는 차 2k(t²-m)이 0이 아니다.
        expect(t + 1).not.toBe(0);
        expect(2 * k * (t * t - mm)).not.toBe(0);
        if (k === 1) expect(crit(m, 0)[3]).toMatch(/미지수가 하나 더 남았다/);
        else
          expect(crit(m, 0)[3]).toBe("삼차항의 계수를 몫에 나타내지 않았다.");
      }
    });

    it("remainder-with-a-known-factor~2: 나누어떨어짐을 쓰지 않은 오류는 다음 기준과 모순되지 않는다(미지수가 남는다)", () => {
      for (const { m } of made("remainder-with-a-known-factor~2"))
        expect(crit(m, 0)[3]).toMatch(
          /나누어떨어짐을 쓰지 않고 \$R\(x\)=ax\+b\$로만 놓아 미지수가 둘 남았다/,
        );
    });

    // 마지막 확인(기준 1 만이 아니라 뒤의 기준까지): 177 기준 2 · 173~177 기준 3 · 119 기준 2 · 164~168 기준 2.
    const coefOfA = (t: string) =>
      t === "a" ? 1 : t === "-a" ? -1 : Number(t.slice(0, -1));
    it("remainder-positive-on-an-interval~2 기준 2 · 3: 오류대로 하면 k가 양쪽으로 막히고 개수가 정답과 다르다", () => {
      for (const {
        a: [r, A, s, lo, hi],
        m,
      } of made("remainder-positive-on-an-interval~2")) {
        const right = Number(m.answer.replaceAll("$", ""));
        expect(countWith(A, s - r, lo - r, hi - r)).toBe(right);
        const two = crit(m, 1)[3];
        if (Math.abs(s - r) === 1) {
          const hit =
            /로 계산하여 \$a=(-?)\\dfrac\{k[+-]\d+\}\{(\d+)\}\$로 구하였다/.exec(
              two,
            );
          expect(hit, two).not.toBeNull();
          const Dw = (hit![1] ? -1 : 1) * Number(hit![2]);
          expect(Math.abs(Dw)).not.toBe(Math.abs(s - r));
          const got = countWith(A, Dw, lo - r, hi - r);
          expect(got, two).not.toBe(-1);
          expect(got, two).not.toBe(right);
        } else expect(two).toBe("두 값의 차로 나누지 않았다.");
        const three = crit(m, 3)[3];
        const hit =
          /\$(-?\d*a)\+(\d+)\$를 \$(-?\d*a)\+(\d+)\$로 계산하였다/.exec(three);
        expect(hit, three).not.toBeNull();
        expect(coefOfA(hit![1])).toBe(lo - r);
        expect(Number(hit![2])).toBe(A);
        const got = countWith(A, s - r, coefOfA(hit![3]), hi - r);
        expect(got, three).not.toBe(-1);
        expect(got, three).not.toBe(right);
      }
    });
    it("remainder-with-a-known-factor~2 기준 2: x-r에 x=s를 넣은 값을 잘못 쓰면 k가 정해지고 정답과 다르다", () => {
      for (const {
        a: [r, s, k],
        m,
      } of made("remainder-with-a-known-factor~2")) {
        const two = crit(m, 1)[3];
        const hit =
          /넣은 값을 \$(-?\d+)\$로 계산하여 \$-?\d*k=(-?\d+)\$로 썼다/.exec(
            two,
          );
        expect(hit, two).not.toBeNull();
        expect(Number(hit![2])).toBe(k * (s - r));
        expect(Number(hit![1])).not.toBe(s - r);
        expect((k * (s - r)) / Number(hit![1])).not.toBe(k);
      }
    });
    it("coefficients-trade-places~2 기준 2: 더할 식을 빼면 c는 같고 b · a가 정답과 다르다", () => {
      for (const {
        a: [mm, h, k, t, a],
        m,
      } of made("coefficients-trade-places~2")) {
        expect(crit(m, 1)[3]).toBe(
          "몫에 수를 곱한 식을 나머지에 더하지 않고 뺐다.",
        );
        // f(t)=(t²-m)(kt-k)+at+b, 바른 b=a+(h-m)k, 오류의 b=a-(h-m)k — a의 식이 (t+1)a=… 로 정해지고 달라진다.
        const d = h - mm;
        const w = (t * t - mm) * (k * t - k) + a * t + a + d * k;
        const wrongA = (w - (t * t - mm) * (k * t - k) + d * k) / (t + 1);
        expect(t + 1).not.toBe(0);
        expect(wrongA).not.toBe(a);
      }
    });
    it("two-zeros-make-a-quadratic-factor~2 기준 1: 나누는 식의 상수항 부호를 바꾸면 몫의 상수항이 달라진다", () => {
      for (const {
        a: [r, s, t],
        m,
      } of made("two-zeros-make-a-quadratic-factor~2")) {
        const one = crit(m, 0)[3];
        expect(one).not.toContain("상수로");
        const hit = /\$f\(x\)=\((.+)\)Q\(x\)\+ax\+b\$/.exec(one);
        expect(hit, one).not.toBeNull();
        // 오류의 식의 상수항은 -rs. 상수항을 비교하면 c·(-rs)=-rst에서 c=t — 바른 몫의 상수항 -t와 다르다.
        expect(at(E(hit![1]), "x", 0)).toBe(-r * s);
        expect(t).not.toBe(0);
        expect((-r * s * t) / (-r * s)).not.toBe(-t);
      }
    });
    it("factor-theorem-used-twice~2 기준 3: 몫에 -r을 넣으면 a=0이 되고 뒤 기준의 b가 정답과 다르다", () => {
      for (const {
        a: [r, q],
        m,
      } of made("factor-theorem-used-twice~2")) {
        const three = crit(m, 3)[3];
        expect(three).toBe(`몫에 $x=${-r}$를 대입하여 $a=0$으로 구하였다.`);
        const mm = q - 3 * r * r;
        // 몫 x³+rx²+(r²+m)x+r³+mr 에 x=-r을 넣으면 0이므로 오류의 a는 0이다.
        expect(-(r ** 3) + r ** 3 - (r * r + mm) * r + r ** 3 + mm * r).toBe(0);
        const a = 2 * r ** 3 - 2 * r * q;
        const h = r ** 4 + mm * r * r;
        expect(a).not.toBe(0);
        expect(-h).not.toBe(r * r * q);
      }
    });
    it("과정만 틀린 오류에는 «답이 맞아도 …»가 적혀 있다", () => {
      for (const { m } of made("four-possible-remainders~2"))
        expect(JSON.stringify(m.steps)).toContain(
          "구한 식이 실제로 가능한지 확인하지 않았다(답이 맞아도 이 기준의 점수를 주지 않는다).",
        );
    });
  });
});

/** 다항식의 x^j의 계수(수) */
function coefOf(R: ReturnType<typeof E>, j: number): number {
  // 세 점의 값으로 이차 이하 다항식의 계수를 푼다(R은 이차 이하).
  const [y0, y1, y2] = [0, 1, -1].map((x) => at(R, "x", x));
  const c = y0;
  const a = (y1 + y2) / 2 - c;
  const b = (y1 - y2) / 2;
  return [c, b, a][j];
}
