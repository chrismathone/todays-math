/**
 * HC10106 통합 유형 시범(x06second.ts)의 시험 — 흔한 오류대로 하면 정답이 나오지 않는지, 조건을 하나 빼면
 * 답이 달라지거나 정해지지 않는지, 앞 차시의 판단을 빼면 길이 막히는지를 수로 확인한다.
 * 발문의 수를 바꾸면 검산이 거절하는지는 highExpansion 의 변조 시험이 본다.
 */
import { describe, expect, it } from "vitest";
import { x06Second } from "@/lib/examStudy/families/high/common1/x06second";
import { P } from "@/lib/examStudy/families/high/mp";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const X = P.v("x");
const C = (cs: readonly number[]) => P.coef(cs);
const byKey = (key: string) => {
  const s = x06Second.find((t) => t.key === key);
  if (!s) throw new Error(key);
  return s;
};
/** 검산의 거름(test)을 지난 인자를 앞에서부터 n 개 */
const passing = (s: HighSpec, n = 60) => {
  const out: number[][] = [];
  for (const a of s.more!.each() as Iterable<number[]>) {
    if ((s.more!.test as (...v: number[]) => unknown)?.(...a)) continue;
    out.push(a);
    if (out.length >= n) break;
  }
  return out;
};
const rejects = (s: HighSpec, slots: readonly (string | number)[], form?: number) => {
  try {
    s.check(slots.map(String), form ?? 0, [], undefined as never);
    return false;
  } catch {
    return true;
  }
};

describe("HC10106 통합 유형", () => {
  it("공통부분 치환: 공통부분이 아닌 식은 거절하고, 왼쪽 수의 부호를 거꾸로 하면 몫과 나머지의 짝이 다르다", () => {
    const s = byKey("synthetic-division-by-substituting-common-part");
    // 두 인수의 공통부분이 다르면 x²+sx 에 대한 식이 아니다
    expect(rejects(s, ["(x^2+2x+1)(x^2-x+3)", "x^2-x+2"])).toBe(true);
    expect(rejects(s, ["(x^2-x+1)(x^2-x+3)", "x^2-x+2"])).toBe(false);
    for (const [, p, q, c] of passing(s)) {
      const right = [p + q + c, (c + p) * (c + q)];
      expect([p + q - c, (p - c) * (q - c)]).not.toEqual(right);
      // t 를 되돌리지 않으면 몫에 t 가 남는다
      expect(s.make(...([1, p, q, c] as [number, number, number, number])).answer).not.toContain("t");
    }
  });

  it("짝수 · 홀수로 갈라 두 계수: 왼쪽 수의 부호를 거꾸로 하면 a · b 가 다르고, 몫에 ax 를 빼면 다르다", () => {
    const s = byKey("two-coefficients-for-exact-division-by-splitting-parity");
    for (const [k, a, b] of passing(s)) {
      const [c, d] = [-a * k, -k * (k + b)];
      const [Q, R] = C([1, a, b, c, d]).div(X.pow(2).minus(k));
      expect(R.zero).toBe(true);
      expect(Q.tex).toBe(C([1, a, b + k]).tex);
      expect(c / k).not.toBe(a);
      expect((k * k + d) / k).not.toBe(b);
      expect(C([1, 0, b + k]).tex).not.toBe(Q.tex);
    }
    // a 나 b 가 정수로 정해지지 않으면 거절
    expect(rejects(s, ["+3", "+2", "x^2-2"])).toBe(true);
  });

  it("여덟 유형이 모두 응용 이상이고 뒤 차시의 낱말을 쓰지 않는다", () => {
    expect(x06Second.map((s) => s.key)).toHaveLength(8);
    for (const s of x06Second) {
      expect(["응용", "심화하"]).toContain(s.difficulty);
      for (const a of passing(s, 30)) {
        const c = s.make(...a);
        const text = [c.answer, ...c.steps.flat()].join("\n");
        expect(text).not.toMatch(/항등식|계수를 비교|계수 비교|미정계수|나머지정리|인수정리|인수분해|f\(/);
      }
    }
  });

  it("치환으로 나누기: 홀수 차수의 항이 있으면 검산이 거절하고, t의 몫을 그대로 쓰면 정답과 다르다", () => {
    const s = byKey("synthetic-division-by-substituting-square");
    expect(rejects(s, ["x^4+x^3-3x^2+2", "x^2-2"])).toBe(true);
    expect(rejects(s, ["x^4-3x^2+2", "x^2-2x"])).toBe(true);
    for (const a of passing(s)) {
      const c = s.make(...a);
      // 흔한 오류: t=x²을 되돌리지 않는다 → 답에 t가 남거나 차수가 절반인 몫
      expect(c.answer).not.toContain("t");
      expect(c.answer).toMatch(/x\^2|x\^4/);
    }
  });

  it("짝수 · 홀수로 나누기: 오류 넷이 모두 정답과 다른 몫이나 나머지를 낸다", () => {
    const s = byKey("synthetic-division-by-splitting-parity");
    for (const [k, q, re, b, ro] of passing(s)) {
      const [c, d, e] = [q - k, ro - b * k, re - k * q];
      const f = C([1, b, c, d, e]);
      const B = X.pow(2).minus(k);
      const [Q, R] = f.div(B);
      expect(Q.tex).toBe(C([1, b, q]).tex);
      expect(R.tex).toBe(C([ro, re]).tex);
      // 오류 1: 몫에 bx를 더하지 않음
      expect(C([1, 0, q]).tex).not.toBe(Q.tex);
      // 오류 2: 홀수 쪽 나머지를 상수항 d로 봄
      expect(d).not.toBe(ro);
      // 오류 3: 왼쪽에 -k를 씀 → 짝수 쪽 아래 줄 1, c-k, e-k(c-k): 몫과 나머지의 짝이 정답과 다르다
      // (c=0 이면 나머지는 우연히 같지만 몫 x²+(c-k)가 x²+q와 다르다)
      expect([c - k, e - k * (c - k)]).not.toEqual([q, re]);
      // 오류 4: x를 다시 곱하지 않음 → 나머지가 상수 ro+re (ro≠0 일 때 정답 -  다름)
      if (ro !== 0) expect(C([ro + re]).tex).not.toBe(R.tex);
    }
  });

  it("유리화한 값: 부호를 거꾸로 하거나 (x-k)³=m 으로 두면 정답과 다르다", () => {
    const s = byKey("value-at-a-surd-by-recentering");
    for (const [, , m, a, b, c, d] of passing(s)) {
      const irr = a * m + c;
      expect(irr).not.toBe(-irr);
      // (x-k)³ = m 으로 잘못 두면 유리수 부분에 a·m이 섞인다
      expect(b * m + d + a * m).not.toBe(b * m + d);
    }
    // 분자가 유리화한 분모와 다르면 x가 k±√m 이 아니므로 거절한다
    expect(rejects(s, [-4, -1, 6, "x^3+4x^2+4x+5"], 1)).toBe(true);
  });

  it("완전제곱식으로 읽은 이차식: m 의 부호를 거꾸로 하거나 m=0 으로 보면 다른 나머지다", () => {
    const s = byKey("remainder-by-shifted-square");
    for (const [k, m, a, b, c, d] of passing(s)) {
      const T = X.minus(k);
      const F = T.pow(3).times(a).plus(T.pow(2).times(b)).plus(T.times(c)).plus(d);
      const [, R] = F.div(T.pow(2).minus(m));
      expect(R.tex).toBe(T.times(a * m + c).plus(b * m + d).tex);
      // 오류: (x-k)²을 나누는 식 - m 으로 바꿈
      expect(T.times(-a * m + c).plus(-b * m + d).tex).not.toBe(R.tex);
      // 오류: 공개 remainder-by-square 처럼 끝 두 항을 나머지로 봄(m 을 버림)
      expect(T.times(c).plus(d).tex).not.toBe(R.tex);
    }
    // 일차항의 계수가 홀수면 k가 정수가 아니어서 이 길을 쓸 수 없다
    expect(rejects(s, ["x^3+2x+1", "x^2+3x+1"])).toBe(true);
  });

  it("나누어떨어지는 계수: 왼쪽 수의 부호를 거꾸로 하면 다른 a 이고, 조건을 빼면 a가 정해지지 않는다", () => {
    const s = byKey("coefficient-for-exact-division-by-square");
    for (const [g, k, v] of passing(s)) {
      const L = g === 2 ? -k : k;
      const n = g === 1 ? 3 : 2;
      const e = g === 1 ? -L * (L * L + v) : -L * v;
      const a = -(L ** n + e) / L;
      const f = C(n === 3 ? [1, 0, 0, 0, a, 0, e] : [1, 0, a, 0, e]);
      const [, R] = f.div(X.pow(2).minus(L));
      expect(R.zero).toBe(true);
      // 오류: 왼쪽에 -L
      expect(-((-L) ** n + e) / -L).not.toBe(a);
    }
    // 나누어떨어지지 않는 상수항이면 a가 정수가 아니어 거절
    expect(rejects(s, ["+5", "x^2-2"], 0)).toBe(true);
  });

  it("범위로 고른 근: 경계가 두 근 밖이면 근이 하나로 정해지지 않아 거절하고, 다른 근을 고르면 √m 의 계수 부호가 바뀐다", () => {
    const s = byKey("value-at-a-chosen-root-by-recentering");
    // x²+2x-5=0 의 두 근 -1±√6: 경계 2는 큰 근보다 크다
    expect(rejects(s, ["+2", "-5", 2, "2x^3+8x^2+7x+2"], 0)).toBe(true);
    expect(rejects(s, ["+2", "-5", 1, "2x^3+8x^2+7x+2"], 0)).toBe(false);
    for (const [, , m, , a, , c] of passing(s)) expect(a * m + c).not.toBe(0);
  });
});
