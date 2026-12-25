/**
 * 공통수학1 여섯 단원 보강 ② 이차함수의 최대·최소(H1-117 · H1-118, 2026-12-26). 발문의 식과 수만 읽어 따로 푼다.
 *
 *   H1-117: a 를 1/60 걸음으로 움직이며, x 도 범위 안에서 1/60 걸음으로 훑어 최솟값 m(a) 를 잰다(축의 자리 공식을 쓰지 않는다).
 *   H1-118: y 를 1/4 걸음으로 움직이며 «관계식을 만족시키는 실수 x 가 있는가»를 x 의 이차식의 가장 작은 값으로 따진다.
 */
import { describe, expect, it } from "vitest";

import { GAP2_SIX_2, H117_CATALOG, H118_CATALOG } from "@/lib/high/gap2/six2";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/high-load-plan-20261226-c2.json";
import { latexValue } from "../helpers/latexValue";
import { describeSixMeta, valOf } from "../helpers/sixMeta";

describeSixMeta("six2", GAP2_SIX_2, plan, {
  "H1-117": H117_CATALOG,
  "H1-118": H118_CATALOG,
});

/** 두 변수 식의 계수 — x², xa(xy), x, a(y), 상수 와 a²(y²) 를 여섯 점에서 읽는다 */
function coefs2(tex: string, u: string, v: string) {
  const F = (x: number, y: number) => latexValue(tex, { [u]: x, [v]: y });
  const c0 = F(0, 0);
  const cx = (F(1, 0) - F(-1, 0)) / 2;
  const cxx = (F(1, 0) + F(-1, 0)) / 2 - c0;
  const cy = (F(0, 1) - F(0, -1)) / 2;
  const cyy = (F(0, 1) + F(0, -1)) / 2 - c0;
  const cxy = F(1, 1) - c0 - cx - cxx - cy - cyy;
  return (x: number, y: number) =>
    cxx * x * x + cxy * x * y + cyy * y * y + cx * x + cy * y + c0;
}

describe("H1-117 — 발문에서 다시 풀기", () => {
  it("a 와 x 를 함께 훑어 잰 범위의 양 끝(또는 정수 개수)이 정답이고, 가운데 식만 쓴 답은 아니다", () => {
    for (const c of H117_CATALOG.catalog().items) {
      const p = c.body;
      const [, lo, hi, fTex, cc] =
        /^\$(-?\d+)\\le x\\le (-?\d+)\$에서 이차함수 \$f\(x\)=([^$]+)\$의 최솟값을 \$m\(a\)\$라 하자\. \$m\(a\)\\ge (-?\d+)\$/.exec(
          p.content,
        )!;
      const f = coefs2(fTex!, "x", "a");
      const [al, be, C] = [Number(lo), Number(hi), Number(cc)];
      const N = 60;
      const good: number[] = [];
      const naive: number[] = [];
      for (let i = -60 * N; i <= 60 * N; i += 1) {
        const a = i / N;
        let m = Infinity;
        for (let j = al * N; j <= be * N; j += 1) m = Math.min(m, f(j / N, a));
        if (m >= C - 1e-9) good.push(a);
        if (f(a, a) >= C - 1e-9) naive.push(a); // 축에서의 값을 늘 최솟값으로 본 실수
      }
      expect(good.length, p.content).toBeGreaterThan(0);
      const [L, R] = [good[0]!, good.at(-1)!];
      expect(R - L).toBeCloseTo((good.length - 1) / N, 9); // 이어진 범위
      expect(L).toBeGreaterThan(-60);
      expect(R).toBeLessThan(60);
      const ans = valOf(p.answer);
      if (p.content.includes("\\alpha+\\beta")) {
        expect(ans, p.content).toBeCloseTo(L + R, 9);
        expect(Math.abs(naive[0]! + naive.at(-1)! - ans)).toBeGreaterThan(1e-9);
      } else {
        const ints = good.filter((a) => Number.isInteger(a)).length;
        expect(ans, p.content).toBe(ints);
        expect(naive.filter((a) => Number.isInteger(a)).length).not.toBe(ints);
      }
      // 범위의 적어도 한 끝은 축이 범위 밖인 경우에서 정해진다
      expect(L < al || R > be, p.content).toBe(true);
    }
  });
});

describe("H1-118 — 발문에서 다시 풀기", () => {
  it("실수 x 가 있는 y 를 모아 잰 최댓값 + 최솟값이 정답이다", () => {
    for (const c of H118_CATALOG.catalog().items) {
      const p = c.body;
      const [, cond, hTex] =
        /두 실수 \$x\$, \$y\$가 \$([^$]+)=0\$을 만족시킬 때, \$([^$]+)\$의 최댓값/.exec(
          p.content,
        )!;
      const G = coefs2(cond!, "x", "y");
      const h = (y: number) => latexValue(hTex!, { y });
      const ys: number[] = [];
      for (let i = -80; i <= 80; i += 1) {
        const y = i / 4;
        // x 의 이차식(위로 볼록)의 가장 작은 값이 0 이하면 실수 x 가 있다 — x 를 1/64 걸음으로 훑는다
        let mn = Infinity;
        for (let j = -64 * 40; j <= 64 * 40; j += 1)
          mn = Math.min(mn, G(j / 64, y));
        if (mn <= 1e-9) ys.push(y);
      }
      expect(ys.length, p.content).toBeGreaterThan(2);
      expect(ys[0]).toBeGreaterThan(-20);
      expect(ys.at(-1)).toBeLessThan(20);
      const vs = ys.map(h);
      const ans = valOf(p.answer);
      expect(ans, p.content).toBeCloseTo(Math.max(...vs) + Math.min(...vs), 9);
    }
  });
});

/** 최대공약수 */
const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);

describe("같은 문항 — 평행이동 · 뒤집기 · 배를 걷어 낸 열쇠(검토 1.2)", () => {
  it("H1-117: 범위의 길이와 두 근의 자리(왼쪽 끝에서 잰 것, 뒤집으면 오른쪽 끝에서)가 같은 문항은 꼴과 물음이 같으면 하나뿐이다", () => {
    const seen = new Map<string, number>();
    H117_CATALOG.catalog().items.forEach((c, i) => {
      const { al, be, u1, u2, form } = c.body.facts as Record<string, number>;
      const L = be! - al!;
      const fwd = `${u1! - al!},${u2! - al!}`;
      const rev = `${be! - u2!},${be! - u1!}`; // x → −x 로 뒤집은 것
      const key = `${c.tag}|${form}|${L}|${fwd < rev ? fwd : rev}`;
      expect(
        seen.get(key),
        `목록 ${i} 와 ${seen.get(key)} 가 같은 문항이다`,
      ).toBeUndefined();
      seen.set(key, i);
    });
  });
  it("H1-118: y 의 범위와 축의 자리의 비(뒤집기 · 배를 걷어 냄)가 같은 문항은 꼴마다 하나뿐이다", () => {
    const seen = new Map<string, number>();
    H118_CATALOG.catalog().items.forEach((c, i) => {
      const { y1, y2, e } = c.body.facts as Record<string, number>;
      const L2 = 2 * (y2! - y1!); // 범위의 길이(반 칸 단위)
      const A2 = -e! - 2 * y1!; // 축의 자리(반 칸 단위, 왼쪽 끝에서)
      const A = Math.min(A2, L2 - A2); // y → −y 로 뒤집은 것
      const g = gcd(L2, A);
      const key = `${c.tag}|${L2 / g}:${A / g}`;
      expect(
        seen.get(key),
        `목록 ${i} 와 ${seen.get(key)} 가 같은 문항이다`,
      ).toBeUndefined();
      seen.set(key, i);
    });
  });
});
