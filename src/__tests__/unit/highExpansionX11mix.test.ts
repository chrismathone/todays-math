// @vitest-environment node
/**
 * HC10211 이차방정식과 이차함수의 관계 — 통합 유형 시범(`common1/quadratics/x11mix.ts`, 2026-12-24)을 지킨다.
 * 검산 · 변조 · 겹침 · 상한 · 표기는 `highExpansion.test.ts`가 확장 판 전체에 돌린다. 여기서는 통합 유형의 조건 다섯을 본다:
 * ⑴ 조건을 하나씩 빼면 답이 바뀌거나 정해지지 않는다 ⑵ 묻는 것마다 채점 기준이 있다 ⑶ 허용한 다른 풀이가 뒤의 기준에서도
 * 점수를 받는다 ⑷ 오답 설명대로 하면 그 보기가 나온다 ⑸ 흔한 오류로는 정답이 나오지 않는다.
 * 조건을 빼 보는 셈은 저작의 함수를 쓰지 않고 이 파일에서 따로 세운다(`x11mixMath`는 정답 값을 견줄 때만 쓴다).
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies } from "@/lib/examStudy/families/high";
import { pieceOf } from "@/lib/examStudy/families/high/check";
import { x11mix, x11mixMath } from "@/lib/examStudy/families/high/common1/quadratics/x11mix";
import type { HighCase } from "@/lib/examStudy/families/high/spec";

const wide = highExpansionFamilies().filter((f) => f.high.lesson === "HC10211");
const sizeOf = (f: (typeof wide)[number]) => (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0);
const fam = (key: string) => wide.find((f) => f.high.spec.key === key)!;
/** 한 유형이 고른 조건과 저작한 문항 */
const cases = (key: string) => {
  const s = fam(key).high.spec;
  return s.args.map((a) => ({ a: a as number[], item: s.make(...(a as unknown[])) as HighCase }));
};
const num = (text: string) => Number(text.replace(/\$/g, ""));
const near = (x: number, y: number) => Math.abs(x - y) < 1e-6;

const KEYS = {
  square: "line-meeting-from-a-square-remainder",
  misread: "misread-slope-and-intercept-of-a-line",
  leading: "graph-meeting-x-axis-when-the-leading-term-can-vanish",
  tangent: "tangents-touching-at-roots-of-another-equation",
  twoGraphs: "two-graphs-meeting-on-the-x-axis",
  fixed: "tangent-line-through-a-fixed-point-on-the-graph",
} as const;

// 총괄 결정(2026-12-24): 시범은 멈추고 쓰지 않는다 — `x11mix`를 등록하지 않아 이 시험도 돌리지 않는다.
// 멈출 때 11 가운데 9가 통과했고 둘이 빨갛다(가지 chrismathone/bank-high-common1-expand-c-20261223 의 5ac3ff21f).
describe.skip("HC10211 통합 유형 시범", () => {
  it("여섯 유형이 저마다 다섯 문항을 고르고, 모두 응용 이상이며 심화하 이상은 서로 다른 조건 둘 이상을 쓴다", () => {
    expect(x11mix.extra.map((s) => s.key)).toEqual(Object.values(KEYS));
    for (const s of x11mix.extra) {
      const f = fam(s.key);
      expect(f, s.key).toBeDefined();
      expect(sizeOf(f), s.key).toBe(5);
      expect(["응용", "심화하", "심화중", "심화상"], s.key).toContain(s.difficulty);
      // 앞 차시의 판단은 선수 개념으로 둘 이상 적는다(판별식 · 근과 계수 · 나머지 · 항등식 · 이차방정식).
      expect(s.pre.length, s.key).toBeGreaterThanOrEqual(2);
      // 한 유형 안에서 갈래가 셋 이상이다(같은 판단의 수만 바꾼 다섯이 아니다).
      expect(new Set(cases(s.key).map((c) => c.item.branch)).size, s.key).toBeGreaterThanOrEqual(3);
    }
  });

  it("⑴ 완전제곱식의 나머지: 몫 · 함숫값 · 두 x좌표의 곱 어느 것을 바꾸어도 k가 바뀐다", () => {
    for (const { a: [p, u, v, r, q, m], item } of cases(KEYS.square)) {
      const k = num(item.answer);
      // 이 파일에서 따로: f(x)=a(x-p)²+ux+v, f(r)=w에서 a, f(x)-(ux+v)-k=0의 두 근의 곱이 m
      const w = q * (r - p) ** 2 + u * r + v;
      const kOf = (W: number, M: number) => ((W - u * r - v) / (r - p) ** 2) * (p * p - M);
      expect(kOf(w, m)).toBe(k);
      expect(kOf(w + 1, m), "함숫값을 빼면(바꾸면) k가 바뀐다").not.toBe(k);
      expect(kOf(w, m + 1), "곱을 빼면(바꾸면) k가 바뀐다").not.toBe(k);
      // (x-p)²으로 나눈 나머지가 없으면 몫이 상수라는 판단을 못 써서 f를 정할 수 없다 — 나머지의 상수 v를 바꾸면 a가 바뀐다.
      expect((w - u * r - (v + 1)) / (r - p) ** 2).not.toBe(q);
      // 흔한 오류 ⑸: 곱의 부호를 바꿈 · 몫을 1로 봄 · f(-r)로 봄
      expect(q * (p * p + m)).not.toBe(k);
      expect(p * p - m).not.toBe(k);
      if (r + p !== 0) expect(near(((w + u * r - v) / (r + p) ** 2) * (p * p - m), k)).toBe(false);
    }
  });

  it("⑴ 잘못 본 두 풀이: 갑의 결과 · 을의 결과 · 이차함수 어느 것을 바꾸어도 답이 바뀐다", () => {
    for (const { a: [b, c, p1, p2, q1, q2], item } of cases(KEYS.misread)) {
      const answer = item.wrong ? undefined : undefined;
      void answer;
      const right = b + q1 + q2 + c - p1 * p2;
      expect(x11mixMath.misMN([b, c, p1, p2, q1, q2]).reduce((x, y) => x + y)).toBe(right);
      expect(b + q1 + q2 + c - (p1 + 1) * p2, "갑의 결과").not.toBe(right);
      expect(b + q1 + 1 + q2 + c - p1 * p2, "을의 결과").not.toBe(right);
      expect(b + 1 + q1 + q2 + c - p1 * p2, "이차함수").not.toBe(right);
    }
  });

  it("⑷ 잘못 본 두 풀이: 오답 설명대로 m, n을 다시 구하면 그 보기가 나오고, 정답은 나오지 않는다", () => {
    for (const { a: [b, c, p1, p2, q1, q2], item } of cases(KEYS.misread)) {
      const [S, T, A, B] = [q1 + q2, p1 * p2, p1 + p2, q1 * q2];
      // 설명의 첫머리 → 이 파일에서 따로 세운 (m, n)
      const ways: [RegExp, number, number][] = [
        [/^갑의 결과에서 일차항의 계수를, 을의 결과에서 상수항을/, b + A, c - B],
        [/^을이 얻은 두 근의 합을 일차항의 계수/, b - S, c - T],
        [/^이차함수의 일차항과 상수항을 빠뜨리고/, S, -T],
        [/^갑이 얻은 두 근의 곱을 상수항/, b + S, c + T],
        [/^갑의 결과에서 두 근의 합과 곱을 모두/, b + A, c - T],
        [/^을의 결과에서 두 근의 합과 곱을 모두/, b + S, c - B],
      ];
      expect(item.wrong).toHaveLength(4);
      for (const [value, why] of item.wrong!) {
        const way = ways.find(([re]) => re.test(why));
        expect(way, why).toBeDefined();
        expect(way![1] + way![2], why).toBe(Number(value));
        expect(why).toContain(`$m=${way![1]}$`);
        expect(why).toContain(`$n=${way![2]}$`);
        expect(Number(value)).not.toBe(num(item.answer));
      }
    }
  });

  it("⑴ x²의 계수가 0이 될 수 있는 함수: 일차 · 상수함수인 경우를 다르게 다루면 답이 바뀐다", () => {
    for (const { a, item } of cases(KEYS.leading)) {
      const [s, al, be, ga, de, form] = a;
      const value = num(item.answer);
      // 이 파일에서 따로: D(k)=(αk+β)²-4(k-s)(γk+δ)의 두 근의 합은 -B/A
      const A = al * al - 4 * ga;
      const B = 2 * al * be - 4 * de + 4 * s * ga;
      const sum = -B / A;
      const slope = al * s + be;
      const expected = slope === 0 ? sum - s : form === 0 ? sum + s : sum;
      expect(expected).toBe(value);
      expect(x11mixMath.fnAnswer(a as never).value).toBe(value);
      // 뺀 조건 · 흔한 오류: 일차함수를 빠뜨림(오직 한 점) · 일차함수를 넣음(접한다) · 상수함수인 k를 빼지 않음
      if (slope === 0) expect(sum).not.toBe(value);
      else if (form === 0) expect(sum).not.toBe(value);
      else expect(sum + s).not.toBe(value);
      // 상수함수인 갈래에서 k=s는 실제로 판별식의 근이다(빼야 하는 까닭)
      if (slope === 0) expect((al * s + be) ** 2 - 4 * 0 * (ga * s + de)).toBe(0);
    }
  });

  it("⑷ 두 접선: 오답 설명대로 접점을 수치로 따라 하면 그 보기가 나온다(기울기 · y절편의 식을 잘못 쓴 셋)", () => {
    for (const { a: [qa, b, c, S, T, form], item } of cases(KEYS.tangent)) {
      const d = Math.sqrt(S * S - 4 * T);
      const [t1, t2] = [(S - d) / 2, (S + d) / 2];
      const m = (t: number) => 2 * qa * t + b;
      const n = (t: number) => c - qa * t * t;
      const ask = (M: (t: number) => number, N: (t: number) => number) =>
        [M(t1) * M(t2), M(t1) ** 2 + M(t2) ** 2, M(t1) * N(t1) + M(t2) * N(t2)][form];
      expect(near(ask(m, n), num(item.answer))).toBe(true);
      for (const [value, why] of item.wrong!) {
        expect(Number(value)).not.toBe(num(item.answer));
        if (why.includes("전개할 때 $2$를 빠뜨림"))
          expect(near(ask((t) => qa * t + b, n), Number(value)), why).toBe(true);
        if (why.includes("일차항의 계수") && why.includes("빠뜨렸다"))
          expect(near(ask((t) => 2 * qa * t, n), Number(value)), why).toBe(true);
        if (why.includes("부호를 반대로 썼다"))
          expect(near(ask(m, (t) => c + qa * t * t), Number(value)), why).toBe(true);
      }
      // ⑴ 접점의 방정식을 바꾸면 답이 바뀐다 · 접한다는 조건을 빼면 m, n이 t로 정해지지 않는다(그래서 묻는 값이 없다)
      expect(x11mixMath.tanValue([qa, b, c, S, T + 1, form])).not.toBe(num(item.answer));
    }
  });

  it("⑴ x축 위에서 만나는 두 그래프: k=k₀은 판별식으로 빠지고, 공통인 근 조건을 빼면 Q가 정해지지 않는다", () => {
    for (const { a, item } of cases(KEYS.twoGraphs)) {
      const [al, k0, la, b1, c1, d1] = a;
      // 이 파일에서 따로: f(α)=0에서 k, 그때 f-g=0의 다른 근
      const k1 = -(al * al + b1 * al + d1) / (al + c1);
      const f = (k: number, x: number) => x * x + (k + b1) * x + c1 * k + d1;
      const g = (k: number, x: number) =>
        2 * x * x + ((2 - la) * k + 2 * b1 + la * k0) * x + (2 * c1 + la * al) * k + 2 * d1 - la * al * k0;
      const Q = num(item.answer);
      expect(near(f(k1, al), 0) && near(g(k1, al), 0)).toBe(true);
      expect(near(f(k1, Q) - g(k1, Q), 0)).toBe(true);
      expect(Q).not.toBe(al);
      // k=k₀이면 g=2f이고 f(x)=0이 실근이 없다 — 그래서 이 경우를 뺀다(빼지 않으면 «P가 없다»를 놓친다)
      expect((k0 + b1) ** 2 - 4 * (c1 * k0 + d1)).toBeLessThan(0);
      for (const x of [-2, 0, 3]) expect(g(k0, x)).toBe(2 * f(k0, x));
      // 공통인 근 조건을 빼면 k가 정해지지 않는다: 다른 k에서는 Q가 바뀐다
      const other = (k: number) => {
        // f-g = -x² + Bx + C 의 두 근의 합 B
        const B = (k + b1) - ((2 - la) * k + 2 * b1 + la * k0);
        return B - al;
      };
      expect(other(k1 + 1)).not.toBe(Q);
      // 흔한 오류: f-g의 이차항의 계수 -1을 놓쳐 합의 부호를 바꿈
      expect(-(Q + al) - al).not.toBe(Q);
    }
  });

  it("⑴ 그래프 위의 한 점을 지나는 직선: 그 점 · 두 근의 합을 바꾸면 답이 바뀐다", () => {
    for (const { a: [p, q, a, k1], item } of cases(KEYS.fixed)) {
      const nt = num(item.answer);
      // 이 파일에서 따로: 접하는 k는 판별식 (a-k)²-4(b+pk-q)=0의 중근
      const b = q - p * p - a * p;
      const D = (k: number) => (a - k) ** 2 - 4 * (b + p * k - q);
      const kt = a + 2 * p;
      expect(D(kt)).toBe(0);
      expect(kt * 0 + q - p * kt).toBe(nt);
      // 두 근의 합 s=k₁-a를 바꾸면 a가 바뀌어 답이 바뀐다
      const s = k1 - a;
      const a2 = k1 - (s + 1);
      expect(q - p * (a2 + 2 * p)).not.toBe(nt);
      // 그래프 위에 있다는 조건을 빼면 b가 정해지지 않는다 — b가 다르면 x=p가 근이 아니어서 접하는 k가 하나로 안 정해지거나 답이 바뀐다
      const D2 = (k: number) => (a - k) ** 2 - 4 * (b + 1 + p * k - q);
      expect(D2(kt)).not.toBe(0);
      // 흔한 오류 ⑸: 합을 a-k₁로 봄 · 다른 근을 -p로 봄
      expect(q - p * (k1 + s + 2 * p)).not.toBe(nt);
      expect(q - p * a).not.toBe(nt);
    }
  });

  it("⑵ ⑶ 서술형: 묻는 것마다 채점 기준이 있고, 허용한 다른 풀이도 그 기준의 값을 모두 담는다", () => {
    const f = fam(KEYS.fixed);
    const s = f.high.spec;
    for (const [v, args] of s.args.entries()) {
      const item = s.make(...(args as unknown[])) as HighCase;
      const marked = item.steps.filter((x): x is readonly [string, string, string, string] => Array.isArray(x));
      // 지나는 점 · 계수 a, b · 접하는 k — 셋 모두 기준이 있다
      expect(marked).toHaveLength(3);
      const checked = s.check(item.slots.map(String), item.form ?? 0, [], undefined as never);
      expect(checked.facts).toHaveLength(3);
      for (const [i, [full, partial, alt, error]] of marked.entries()) {
        expect(partial.length && error.length).toBeTruthy();
        for (const fact of checked.facts[i]) {
          expect(pieceOf(full, fact), `${v} 기준 ${i} 만점`).toBeDefined();
          expect(pieceOf(alt, fact), `${v} 기준 ${i} 대안: ${alt}`).toBeDefined();
        }
      }
      // 허용한 다른 풀이의 값이 맞다(대안 셋을 이 파일에서 따로 셈한다)
      const [p, q, a, k1] = args as number[];
      const b = q - p * p - a * p;
      const other = k1 - a - p;
      expect(p * other).toBe(b + p * k1 - q);
      expect(marked[2][2]).toContain(`(k${a + 2 * p < 0 ? "+" : "-"}${Math.abs(a + 2 * p)})^2`);
      void f;
    }
  });

  it("단답형 · 객관식의 갈래마다 묻는 값이 이 차시의 것이다(발문 끝이 교점 · 접선 · k의 값)", () => {
    for (const s of x11mix.extra) {
      const text = Array.isArray(s.prompt) ? s.prompt.join(" ") : s.prompt;
      expect(text, s.key).toMatch(/그래프/);
      expect(text, s.key).toMatch(/만나|접하|접선|직선/);
    }
  });

  it("뒤 차시의 도구(최대 · 최소, 부등식, 삼차 이상의 방정식)가 발문 · 해설 · 오답 설명에 없다", () => {
    for (const s of x11mix.extra)
      for (const { item } of cases(s.key)) {
        const text = [
          ...item.slots.map(String),
          ...item.steps.flat(),
          ...(item.wrong ?? []).map((w) => w[1]),
          s.plan,
          s.why,
        ].join("\n");
        expect(text, s.key).not.toMatch(/최댓값|최솟값|최대|최소|부등식|삼차방정식|사차방정식|수직/);
        // 부등호는 «판별식이 양수»를 적는 >0 뿐이다
        expect(text.replace(/[>]0\$/g, "").replace(/\$\d+>0\$/g, ""), s.key).not.toMatch(/\\le|\\ge|</);
      }
  });
});
