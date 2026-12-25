import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  frac,
  listed,
  numberAnswer,
  numberValue,
  poly,
  q,
  rootAt,
  shown,
  tail,
} from "./algebraShared";
import {
  at,
  combine,
  count,
  expand,
  functionAnswer,
  limit,
  near,
  over,
  piecewise,
  power,
  readFunction,
  trim,
  whole,
  thin,
} from "./calculusShared";
import {
  defineHigh,
  namedAnswer,
  nonzero,
  range,
  rational,
  readNamed,
  tuples,
} from "./core";
import {
  labelledAnswer,
  readDistinctRoots,
  readLabelled,
  relationText,
  rootsAnswer,
} from "./solutions";

const basic = {
  grade: "미적분1" as const,
  strand: "극한" as const,
  unit: "함수의 극한",
};
const continuity = { ...basic, unit: "함수의 연속" };

const LIMIT = "극한값을 구하시오.";
const CONTINUOUS = "함수 $f(x)$가 모든 실수 $x$에서 연속일 때,";
const root = (body: string, t: boolean) =>
  t ? `\\sqrt{${body}}` : /^\w+$/.test(body) ? `√${body}` : `√(${body})`;
const names = ["a", "b"];
const twoAnswer = (a: number, b: number) =>
  namedAnswer(names, [rational(a), rational(b)]);
/** a=…, b=… 를 소수로 읽는다. */
const readTwo = (answer: ArithmeticV2Answer): [number, number] | null => {
  const v = readNamed(answer, names);
  return v
    ? [Number(v[0][0]) / Number(v[0][1]), Number(v[1][0]) / Number(v[1][1])]
    : null;
};

/** 양쪽에서 아주 가까운 두 값의 평균 — 오차는 간격의 제곱에 비례한다. */
const E = 1e-4;
const around = (f: (x: number) => number, p: number) =>
  (f(p + E) + f(p - E)) / 2;
/** 한쪽에서 다가갈 때: 간격을 반으로 줄여 일차 오차를 지운다. */
const oneSide = (f: (x: number) => number, p: number, side: number) =>
  2 * f(p + (side * E) / 2) - f(p + side * E);
/** 끝없이 커질 때: 두 배 먼 곳과 견주어 1/x 의 오차를 지운다. */
const farAway = (f: (x: number) => number, sign: number) =>
  2 * f(sign * 2e5) - f(sign * 1e5);
const agrees = (answer: ArithmeticV2Answer, x: number) =>
  near(numberValue(answer), x, 1e-5);

// ───────────────────────── 함수의 극한 ─────────────────────────

const substitution = defineHigh({
  ...basic,
  id: "calc-limit-substitution",
  title: "대입하여 구하는 극한값",
  description: "분모가 0이 되지 않으면 그대로 대입합니다.",
  // (ax² + bx + c)/(dx + e), x → p. d = 0, e = 1 이면 다항식이다.
  domain: () =>
    tuples(
      [0, 1, 2, -1].flatMap((a) =>
        range(-4, 5).flatMap((b) =>
          range(-6, 6).flatMap((c) =>
            [
              [0, 1],
              [1, 1],
              [1, -2],
              [1, 3],
              [2, 1],
              [2, -3],
            ].flatMap(([d, e]) =>
              range(-3, 4)
                .filter(
                  (p) =>
                    p !== 0 &&
                    count([a, b]) > 0 &&
                    (d > 0 || count([a, b, c]) > 1) &&
                    d * p + e !== 0 &&
                    // 분자와 분모가 같은 식으로 나누어지는 것은 약분하는 유형에서 다룬다.
                    a * e * e - b * d * e + c * d * d !== 0 &&
                    Math.abs(d * p + e) <= 7 &&
                    thin(9, a, b, c, d, e, p),
                )
                .map((p) => [a, b, c, d, e, p]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, d, e, p]) =>
    both((t) => {
      const top = poly([a, b, c], t);
      return limit(
        String(p),
        d
          ? over(top, poly([d, e], t), t)
          : count([a, b, c]) > 1
            ? `(${top})`
            : top,
        t,
      );
    }, LIMIT),
  solve: ([a, b, c, d, e, p]) => numberAnswer(at([a, b, c], p), d * p + e),
  check: ([a, b, c, d, e, p], answer) =>
    agrees(
      answer,
      around((x) => (a * x * x + b * x + c) / (d * x + e), p),
    ),
});

/** 약분하는 분수식. [꼴, p, a, b] 꼴 0 (x−p)(ax+b)/(x−p) · 1 (x³−p³)/(x−p) · 2 (x−p)/{(x−p)(ax+b)} · 3 (x−p)(x²+ax+b)/(x−p) */
const cancelled = ([mode, p, a, b]: readonly number[]): [
  number[],
  number[],
] => {
  const f = [1, -p];
  if (mode === 0) return [expand(f, [a, b]), f];
  if (mode === 1) return [[1, 0, 0, -(p ** 3)], f];
  if (mode === 2) return [f, expand(f, [a, b])];
  return [expand(f, [1, a, b]), f];
};
const factorOnce = defineHigh({
  ...basic,
  id: "calc-limit-factor",
  title: "인수분해하여 구하는 극한값",
  description: "분자와 분모의 공통인수를 약분한 다음 대입합니다.",
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((p) =>
        [1, 2, 3].flatMap((a) =>
          range(-7, 7).flatMap((b) =>
            [0, 2]
              .filter(
                (mode) =>
                  a * p + b !== 0 &&
                  coprime(a, b) &&
                  Math.abs(p * b) <= 24 &&
                  thin(2, mode, p, a, b),
              )
              .map((mode) => [mode, p, a, b]),
          ),
        ),
      ),
      ...nonzero(5).map((p) => [1, p, 0, 0]),
      ...nonzero(3).flatMap((p) =>
        range(-4, 4).flatMap((a) =>
          range(-5, 5)
            .filter(
              (b) =>
                // x³ − p³ 은 꼴 1 이다.
                !(a === p && b === p * p) &&
                p * p + a * p + b !== 0 &&
                thin(3, p, a, b),
            )
            .map((b) => [3, p, a, b]),
        ),
      ),
    ]),
  prompt: (v) =>
    both((t) => {
      const [top, bottom] = cancelled(v);
      return limit(String(v[1]), over(poly(top, t), poly(bottom, t), t), t);
    }, LIMIT),
  solve([mode, p, a, b]) {
    if (mode === 0) return numberAnswer(a * p + b);
    if (mode === 1) return numberAnswer(3 * p * p);
    if (mode === 2) return numberAnswer(1, a * p + b);
    return numberAnswer(p * p + a * p + b);
  },
  check(v, answer) {
    const [top, bottom] = cancelled(v);
    return agrees(
      answer,
      around((x) => at(top, x) / at(bottom, x), v[1]),
    );
  },
});

const factorBoth = defineHigh({
  ...basic,
  id: "calc-limit-factor-both",
  title: "분자와 분모를 모두 인수분해하여 구하는 극한값",
  description: "공통인수를 약분한 다음 대입합니다.",
  // (x−p)(ax+b) / (x−p)(cx+d)
  domain: () =>
    tuples(
      nonzero(4).flatMap((p) =>
        [1, 2].flatMap((a) =>
          range(-5, 5).flatMap((b) =>
            [1, 2, 3].flatMap((c) =>
              range(-5, 5)
                .filter(
                  (d) =>
                    a * p + b !== 0 &&
                    c * p + d !== 0 &&
                    a * d !== b * c &&
                    coprime(a, b) &&
                    coprime(c, d) &&
                    Math.abs(p * b) <= 20 &&
                    Math.abs(p * d) <= 20 &&
                    thin(3, p, a, b, c, d),
                )
                .map((d) => [p, a, b, c, d]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([p, a, b, c, d]) =>
    both(
      (t) =>
        limit(
          String(p),
          over(
            poly(expand([1, -p], [a, b]), t),
            poly(expand([1, -p], [c, d]), t),
            t,
          ),
          t,
        ),
      LIMIT,
    ),
  solve: ([p, a, b, c, d]) => numberAnswer(a * p + b, c * p + d),
  check([p, a, b, c, d], answer) {
    const [top, bottom] = [expand([1, -p], [a, b]), expand([1, -p], [c, d])];
    return agrees(
      answer,
      around((x) => at(top, x) / at(bottom, x), p),
    );
  },
});

/** √ 가 든 0/0 꼴. [꼴, k, s, p]: √(kx+b) − s, b = s² − kp. 꼴 0 (√−s)/(x−p) · 1 (x−p)/(√−s) · 2 (x²−p²)/(√−s) · 3 (√−s)/(x²−p²) */
const surdParts = ([mode, k, s, p]: readonly number[]) => ({
  inside: [k, s * s - k * p],
  line: mode < 2 ? [1, -p] : [1, 0, -p * p],
  surdOnTop: mode === 0 || mode === 3,
});
const rationalize = defineHigh({
  ...basic,
  id: "calc-limit-rationalize",
  title: "유리화하여 구하는 극한값",
  description: "근호가 있는 쪽을 유리화하여 약분합니다.",
  domain: () =>
    tuples(
      [0, 1, 2, 3].flatMap((mode) =>
        [1, 2, 3].flatMap((k) =>
          [1, 2, 3, 4, 5].flatMap((s) =>
            range(-4, 6)
              .filter(
                (p) =>
                  (mode < 2 || p !== 0) &&
                  (mode < 2 || Math.abs(p * s) <= 6) &&
                  s * s - k * p !== 0 &&
                  Math.abs(s * s - k * p) <= 20,
              )
              .map((p) => [mode, k, s, p]),
          ),
        ),
      ),
    ),
  prompt: (v) =>
    both((t) => {
      const { inside, line, surdOnTop } = surdParts(v);
      const r = `${root(poly(inside, t), t)} - ${v[2]}`;
      const l = poly(line, t);
      return limit(String(v[3]), surdOnTop ? over(r, l, t) : over(l, r, t), t);
    }, LIMIT),
  solve([mode, k, s, p]) {
    if (mode === 0) return numberAnswer(k, 2 * s);
    if (mode === 1) return numberAnswer(2 * s, k);
    if (mode === 2) return numberAnswer(4 * p * s, k);
    return numberAnswer(k, 4 * p * s);
  },
  check(v, answer) {
    const { inside, line, surdOnTop } = surdParts(v);
    return agrees(
      answer,
      around((x) => {
        const r = Math.sqrt(at(inside, x)) - v[2];
        return surdOnTop ? r / at(line, x) : at(line, x) / r;
      }, v[3]),
    );
  },
});

const infiniteRatio = defineHigh({
  ...basic,
  id: "calc-limit-infinite-ratio",
  title: "무한대에서의 분수식의 극한값",
  description: "분모의 최고차항으로 분자와 분모를 나눕니다.",
  // [부호, a, b, c, d, e, f] (ax²+bx+c)/(dx²+ex+f)
  domain: () =>
    tuples(
      [1, -1].flatMap((sign) =>
        [0, 0, 1, 2, 3, 4, 6, -1, -2, -3].flatMap((a, i) =>
          range(-3, 4).flatMap((b) =>
            range(-3, 3).flatMap((c) =>
              [0, 1, 2, 3, 4, -2].flatMap((d) =>
                range(-3, 4).flatMap((e) =>
                  [-2, 1, 3]
                    .filter(
                      (f) =>
                        i !== 1 &&
                        count([a, b]) > 0 &&
                        count([d, e]) > 0 &&
                        // 분자의 차수가 분모의 차수보다 크지 않다.
                        !(a !== 0 && d === 0) &&
                        !(d === 0 && e < 0) &&
                        count([a, b, c]) < 3 &&
                        count([d, e, f]) < 3 &&
                        count([a, b, c]) + count([d, e, f]) > 2 &&
                        thin(21, sign, a, b, c, d, e, f),
                    )
                    .map((f) => [sign, a, b, c, d, e, f]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([sign, a, b, c, d, e, f]) =>
    both(
      (t) =>
        limit(
          sign > 0 ? "∞" : "-∞",
          over(poly([a, b, c], t), poly([d, e, f], t), t),
          t,
        ),
      LIMIT,
    ),
  solve: ([, a, b, , d, e]) => (d ? numberAnswer(a, d) : numberAnswer(b, e)),
  check: ([sign, a, b, c, d, e, f], answer) =>
    agrees(
      answer,
      farAway((x) => at([a, b, c], x) / at([d, e, f], x), sign),
    ),
});

const infiniteRadical = defineHigh({
  ...basic,
  id: "calc-limit-infinite-radical",
  title: "무한대에서의 근호가 있는 분수식의 극한값",
  description:
    "분모의 최고차항으로 나누고, 근호 밖으로 나오는 식의 부호에 주의합니다.",
  // [부호, 꼴, a, b, c, d, e] 꼴 0 (ax+b)/(√(c²x²+d)+e) · 1 (√(c²x²+d)+e)/(ax+b)
  domain: () =>
    tuples(
      [1, -1].flatMap((sign) =>
        [0, 1].flatMap((mode) =>
          [1, 2, 3, 4, 6, -2].flatMap((a) =>
            [-1, 0, 2, 3].flatMap((b) =>
              [1, 2, 3].flatMap((c) =>
                [1, 2, 3, 5, -1].flatMap((d) =>
                  [-2, -1, 0, 1, 3]
                    .filter(
                      (e) =>
                        (mode === 0 || (a !== -2 && b !== 0)) &&
                        thin(4, sign, mode, a, b, c, d, e),
                    )
                    .map((e) => [sign, mode, a, b, c, d, e]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([sign, mode, a, b, c, d, e]) =>
    both((t) => {
      const r = `${root(poly([c * c, 0, d], t), t)}${tail(e)}`;
      const l = poly([a, b], t);
      return limit(
        sign > 0 ? "∞" : "-∞",
        mode ? over(r, l, t) : over(l, r, t),
        t,
      );
    }, LIMIT),
  solve: ([sign, mode, a, , c]) =>
    mode ? numberAnswer(sign * c, a) : numberAnswer(sign * a, c),
  check: ([sign, mode, a, b, c, d, e], answer) =>
    agrees(
      answer,
      farAway((x) => {
        const r = Math.sqrt(c * c * x * x + d) + e;
        return mode ? r / (a * x + b) : (a * x + b) / r;
      }, sign),
    ),
});

const infiniteDifference = defineHigh({
  ...basic,
  id: "calc-limit-infinite-difference",
  title: "근호가 있는 식의 차의 극한값",
  description: "근호가 있는 식을 유리화하여 분수식으로 고칩니다.",
  // [꼴, k, a, b, c, d] 0 √(k²x²+ax+b) − kx · 1 √(x²+ax+b) − √(x²+cx+d) · 2 (x→−∞) √(k²x²+ax+b) + kx · 3 1/(√(k²x²+ax+b) − kx)
  domain: () =>
    tuples([
      ...[0, 2, 3].flatMap((mode) =>
        [1, 2, 3].flatMap((k) =>
          nonzero(9).flatMap((a) =>
            range(-3, 5)
              // 근호 안이 완전제곱식이면 유리화할 것이 없다.
              .filter(
                (b) =>
                  a * a !== 4 * k * k * b &&
                  thin(k === 1 ? 2 : 4, mode, k, a, b),
              )
              .map((b) => [mode, k, a, b, 0, 0]),
          ),
        ),
      ),
      ...range(-6, 6).flatMap((a) =>
        range(-6, 6).flatMap((c) =>
          range(-2, 3).flatMap((b) =>
            [0, 1, -2]
              .filter(
                (d) =>
                  a !== c &&
                  a * a !== 4 * b &&
                  c * c !== 4 * d &&
                  count([a, b]) > 0 &&
                  count([c, d]) > 0 &&
                  thin(5, a, b, c, d),
              )
              .map((d) => [1, 1, a, b, c, d]),
          ),
        ),
      ),
    ]),
  prompt: ([mode, k, a, b, c, d]) =>
    both((t) => {
      const r = root(poly([k * k, a, b], t), t);
      const kx = poly([k, 0], t);
      if (mode === 3) return limit("∞", over("1", `${r} - ${kx}`, t), t);
      const body =
        mode === 1
          ? `${r} - ${root(poly([1, c, d], t), t)}`
          : `${r} ${mode ? "+" : "-"} ${kx}`;
      return limit(mode === 2 ? "-∞" : "∞", `(${body})`, t);
    }, LIMIT),
  solve([mode, k, a, , c]) {
    if (mode === 0) return numberAnswer(a, 2 * k);
    if (mode === 1) return numberAnswer(a - c, 2);
    if (mode === 2) return numberAnswer(-a, 2 * k);
    return numberAnswer(2 * k, a);
  },
  check([mode, k, a, b, c, d], answer) {
    const f = (x: number) => {
      const r = Math.sqrt(k * k * x * x + a * x + b);
      if (mode === 1) return r - Math.sqrt(x * x + c * x + d);
      if (mode === 2) return r + k * x;
      return mode === 3 ? 1 / (r - k * x) : r - k * x;
    };
    return agrees(answer, farAway(f, mode === 2 ? -1 : 1));
  },
});

const nested = defineHigh({
  ...basic,
  id: "calc-limit-nested-fraction",
  title: "괄호 안을 통분하여 구하는 극한값",
  description: "괄호 안을 통분한 다음 약분합니다.",
  // 1/(x−p) · (k/(x+a) − k/(p+a))
  domain: () =>
    tuples(
      range(-3, 4).flatMap((p) =>
        range(-5, 6).flatMap((a) =>
          nonzero(6)
            .filter(
              (k) =>
                a !== 0 &&
                Math.abs(p + a) > 1 &&
                Math.abs(p + a) <= 6 &&
                k > -4,
            )
            .map((k) => [p, a, k]),
        ),
      ),
    ),
  prompt: ([p, a, k]) =>
    both((t) => {
      const [n, d] = q(k, p + a);
      const outer = over("1", poly([1, -p], t), t);
      const first = `${k < 0 ? "-" : ""}${over(String(Math.abs(k)), poly([1, a], t), t)}`;
      const inner = `${first} ${n < 0 ? "+" : "-"} ${frac(Math.abs(n), d, t)}`;
      return limit(
        String(p),
        t ? `${outer}\\left(${inner}\\right)` : `${outer}(${inner})`,
        t,
      );
    }, LIMIT),
  solve: ([p, a, k]) => numberAnswer(-k, (p + a) ** 2),
  check: ([p, a, k], answer) =>
    agrees(
      answer,
      around((x) => (k / (x + a) - k / (p + a)) / (x - p), p),
    ),
});

const oneSided = defineHigh({
  ...basic,
  id: "calc-limit-one-sided",
  title: "절댓값이 있는 식의 좌극한과 우극한",
  description: "다가가는 쪽에서 절댓값 안의 부호를 정합니다.",
  // [방향, 꼴, p, r, k] 꼴 0 k(x−p)(x−r)/|x−p| · 1 |(x−p)(x−r)|/(x−p)
  domain: () =>
    tuples(
      [1, -1].flatMap((side) =>
        [0, 1].flatMap((mode) =>
          range(-5, 5).flatMap((p) =>
            range(-6, 6).flatMap((r) =>
              [1, 2, -1]
                .filter(
                  (k) =>
                    r !== p &&
                    (mode === 0 || k === 1) &&
                    thin(2, side, mode, p, r, k),
                )
                .map((k) => [side, mode, p, r, k]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([side, mode, p, r, k]) =>
    both((t) => {
      const top = poly(expand([k], [1, -p], [1, -r]), t);
      const line = poly([1, -p], t);
      return limit(
        `${p}${side > 0 ? "+" : "-"}`,
        mode
          ? over(`|${top}|`, line, t)
          : t
            ? over(top, `|${line}|`, t)
            : `(${top})/|${line}|`,
        t,
      );
    }, LIMIT),
  solve: ([side, mode, p, r, k]) =>
    numberAnswer(side * (mode ? Math.abs(p - r) : k * (p - r))),
  check: ([side, mode, p, r, k], answer) =>
    agrees(
      answer,
      oneSide(
        (x) =>
          mode
            ? Math.abs((x - p) * (x - r)) / (x - p)
            : (k * (x - p) * (x - r)) / Math.abs(x - p),
        p,
        side,
      ),
    ),
});

const SIDES = ["좌극한", "우극한"];
const piecewiseLimit = defineHigh({
  ...basic,
  id: "calc-limit-piecewise",
  title: "구간마다 다르게 정의된 함수의 좌극한과 우극한",
  description: "왼쪽과 오른쪽에서 쓰는 식을 구별하여 대입합니다.",
  // 왼쪽 ax²+bx+c, 오른쪽 dx+e, 경계 m, 등호가 있는 쪽(0 왼쪽 · 1 오른쪽)
  domain: () =>
    tuples(
      [0, 1, -1].flatMap((a) =>
        range(-3, 3).flatMap((b) =>
          range(-4, 4).flatMap((c) =>
            range(-3, 3).flatMap((d) =>
              range(-4, 5).flatMap((e) =>
                range(-2, 3).flatMap((m) =>
                  [0, 1]
                    .filter(
                      (closed) =>
                        count([a, b]) > 0 &&
                        d !== 0 &&
                        m !== 0 &&
                        a * m * m + b * m + c !== d * m + e &&
                        thin(60, a, b, c, d, e, m, closed),
                    )
                    .map((closed) => [a, b, c, d, e, m, closed]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, d, e, m, closed]) =>
    both(
      (t) =>
        piecewise(
          [
            [poly([a, b, c], t), closed ? 0 : 1, m],
            [poly([d, e], t), closed ? 3 : 2, m],
          ],
          t,
        ),
      `$x=${m}$에서 함수 $f(x)$의 좌극한과 우극한을 차례로 구하시오.`,
    ),
  solve: ([a, b, c, d, e, m]) =>
    labelledAnswer(SIDES, [
      [at([a, b, c], m), 1],
      [d * m + e, 1],
    ]),
  check([a, b, c, d, e, m], answer) {
    const v = readLabelled(answer, SIDES);
    const f = (x: number) => (x < m ? (a * x + b) * x + c : d * x + e);
    return (
      v !== null &&
      v.every(([n, k], i) => near(n / k, oneSide(f, m, i ? 1 : -1), 1e-5))
    );
  },
});

const givenLimits = defineHigh({
  ...basic,
  id: "calc-limit-properties",
  title: "극한의 성질",
  description:
    "극한값이 존재하는 두 함수의 합, 차, 곱, 몫의 극한은 극한값끼리 계산합니다.",
  // lim f = A, lim g = B. [꼴, p, A, B, m, n] 0 {mf+ng} · 1 (mf+n)/(g) · 2 f·(g+m)... 끝은 n
  domain: () =>
    tuples(
      [0, 1, 2, 3].flatMap((mode) =>
        [0, 1, 2, 3, -1].flatMap((p) =>
          nonzero(5).flatMap((A) =>
            nonzero(5).flatMap((B) =>
              [1, 2, 3, -2].flatMap((m) =>
                nonzero(3)
                  .filter(
                    (n) =>
                      (mode !== 0 || m > 0) &&
                      (mode !== 1 || (m > 0 && m * A + n !== 0)) &&
                      (mode !== 2 || (m * B + n !== 0 && m > 0)) &&
                      // 꼴 3: lim f = A, lim (mf + ng) = B 에서 lim g
                      (mode !== 3 || (m > 0 && n !== 0)) &&
                      thin(18, mode, p, A, B, m, n),
                  )
                  .map((n) => [mode, p, A, B, m, n]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt([mode, p, A, B, m, n]) {
    const lead = m === 1 ? "" : String(m);
    const size = Math.abs(n) === 1 ? "" : String(Math.abs(n));
    const sign = n < 0 ? "-" : "+";
    const sum = `${lead}f(x) ${sign} ${size}g(x)`;
    const given = (t: boolean) => {
      const brace = t ? `\\{${sum}\\}` : `{${sum}}`;
      return [
        `${limit(String(p), "f(x)", t)}=${A}`,
        `${limit(String(p), mode === 3 ? brace : "g(x)", t)}=${B}`,
      ];
    };
    const target = [
      `\\{${sum}\\}`,
      `\\frac{${lead}f(x)${tail(n)}}{g(x)}`,
      `f(x)\\{${lead}g(x)${tail(n)}\\}`,
      "g(x)",
    ][mode];
    return both(
      (t) => listed(given(t), t),
      `두 함수 $f(x)$, $g(x)$가 다음을 만족시킬 때, $${limit(String(p), target, true)}$의 값을 구하시오.`,
    );
  },
  solve([mode, , A, B, m, n]) {
    if (mode === 0) return numberAnswer(m * A + n * B);
    if (mode === 1) return numberAnswer(m * A + n, B);
    if (mode === 2) return numberAnswer(A * (m * B + n));
    return numberAnswer(B - m * A, n);
  },
  // 극한값이 그 값인 일차함수를 만들어 가까운 곳에서 계산한다.
  check([mode, p, A, B, m, n], answer) {
    const f = (x: number) => A + 2 * (x - p);
    if (mode === 3) {
      const g = numberValue(answer);
      return near(m * around(f, p) + n * g, B, 1e-6);
    }
    const g = (x: number) => B - 3 * (x - p);
    return agrees(
      answer,
      around(
        (x) =>
          mode === 0
            ? m * f(x) + n * g(x)
            : mode === 1
              ? (m * f(x) + n) / g(x)
              : f(x) * (m * g(x) + n),
        p,
      ),
    );
  },
});

const ratio = defineHigh({
  ...basic,
  id: "calc-limit-ratio",
  title: "주어진 극한값으로 구하는 극한값",
  description: "주어진 꼴이 나오도록 식을 바꿉니다.",
  // [0, p, k, …] f/(x−p) → k 일 때 f/(x²−p²) · [1, p, k] 일 때 (x²−p²)/f · [2, 0, k, a, b, c, d] f/x → k 일 때 (ax+bf)/(cx+df)
  domain: () =>
    tuples([
      ...[0, 1].flatMap((mode) =>
        nonzero(5).flatMap((p) =>
          nonzero(9).map((k) => [mode, p, k, 0, 0, 0, 0]),
        ),
      ),
      ...nonzero(5).flatMap((k) =>
        [1, 2, 3, 5].flatMap((a) =>
          [1, 2, -1, 3].flatMap((b) =>
            [1, 2, 4].flatMap((c) =>
              [1, 2, -1, -3]
                .filter(
                  (d) =>
                    c + d * k !== 0 &&
                    a + b * k !== 0 &&
                    a * d !== b * c &&
                    Math.abs(c + d * k) <= 9 &&
                    thin(3, k, a, b, c, d),
                )
                .map((d) => [2, 0, k, a, b, c, d]),
            ),
          ),
        ),
      ),
    ]),
  prompt([mode, p, k, a, b, c, d]) {
    const line = (t: boolean) => (p ? poly([1, -p], t) : "x");
    const later = (n: number) =>
      `${n < 0 ? "-" : "+"} ${Math.abs(n) === 1 ? "" : Math.abs(n)}f(x)`;
    const square = poly([1, 0, -p * p], true);
    const target =
      mode === 0
        ? over("f(x)", square, true)
        : mode === 1
          ? over(square, "f(x)", true)
          : over(
              `${poly([a, 0], true)} ${later(b)}`,
              `${poly([c, 0], true)} ${later(d)}`,
              true,
            );
    return both(
      (t) => `${limit(String(p), over("f(x)", line(t), t), t)}=${k}`,
      `함수 $f(x)$가 다음을 만족시킬 때, $${limit(String(p), target, true)}$의 값을 구하시오.`,
    );
  },
  solve([mode, p, k, a, b, c, d]) {
    if (mode === 0) return numberAnswer(k, 2 * p);
    if (mode === 1) return numberAnswer(2 * p, k);
    return numberAnswer(a + b * k, c + d * k);
  },
  // 조건에 맞는 이차함수를 만들어 가까운 곳에서 계산한다.
  check([mode, p, k, a, b, c, d], answer) {
    const f = (x: number) => (x - p) * (k + 3 * (x - p));
    return agrees(
      answer,
      around((x) => {
        if (mode === 0) return f(x) / (x * x - p * p);
        if (mode === 1) return (x * x - p * p) / f(x);
        return (a * x + b * f(x)) / (c * x + d * f(x));
      }, p),
    );
  },
});

const TWO = "다음 등식을 만족시키는 상수 $a$, $b$의 값을 구하시오.";
const findTwo = defineHigh({
  ...basic,
  id: "calc-limit-find-constants",
  title: "극한값으로 미지수 구하기",
  description:
    "극한값이 존재하고 분모가 0에 가까워지면 분자도 0에 가까워집니다.",
  // [0, m, p, k] (mx²+ax+b)/(x−p) = k · [1, 1, p, k] (x−p)/(x²+ax+b) = 1/k · [2, s, p, k] (a√(x+c)+b)/(x−p) = k, c = s² − p
  domain: () =>
    tuples([
      ...[1, 2, -1].flatMap((m) =>
        nonzero(5).flatMap((p) =>
          nonzero(8)
            .filter((k) => k !== 2 * m * p && thin(2, m, p, k))
            .map((k) => [0, m, p, k]),
        ),
      ),
      ...nonzero(4).flatMap((p) =>
        nonzero(7)
          .filter((k) => k !== 2 * p && Math.abs(k) > 1)
          .map((k) => [1, 1, p, k]),
      ),
      ...[1, 2, 3].flatMap((s) =>
        range(-3, 5).flatMap((p) =>
          s * s === p ? [] : [1, 2, -1, 3].map((k) => [2, s, p, k]),
        ),
      ),
    ]),
  prompt: ([mode, m, p, k]) =>
    both((t) => {
      const line = poly([1, -p], t);
      if (mode === 2) {
        const top = `a${root(poly([1, m * m - p], t), t)} + b`;
        return `${limit(String(p), over(top, line, t), t)}=${k}`;
      }
      const square = `${poly([m, 0, 0], t)} + ax + b`;
      return mode
        ? `${limit(String(p), over(line, square, t), t)}=${frac(1, k, t)}`
        : `${limit(String(p), over(square, line, t), t)}=${k}`;
    }, TWO),
  solve([mode, m, p, k]) {
    if (mode === 2) return twoAnswer(2 * m * k, -2 * m * m * k);
    // mx² + ax + b = (x−p)(mx + k − mp)
    return twoAnswer(k - 2 * m * p, -p * (k - m * p) || 0);
  },
  check([mode, m, p, k], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const [a, b] = v;
    const top = (x: number) =>
      mode === 2 ? a * Math.sqrt(x + m * m - p) + b : m * x * x + a * x + b;
    return (
      Math.abs(top(p)) < 1e-9 &&
      near(
        around((x) => top(x) / (x - p), p),
        k,
        1e-5,
      )
    );
  },
});

/** 구할 다항함수. [0, m, p, r, d, e, g] m(x−p)(x−r) · [1, a, p, L, 0, 0, 0] x³ + ax² + …, x = p 에서 값 0 · 미분계수 L */
const hiddenFunction = ([mode, m, p, r]: readonly number[]) =>
  mode
    ? expand([1, -p], [1, m + p, r - p * p - (m + p) * p])
    : expand([m], [1, -p], [1, -r]);
const findFunction = defineHigh({
  ...basic,
  id: "calc-limit-find-function",
  title: "극한값으로 다항함수 구하기",
  description: "차수와 최고차항의 계수를 먼저 정하고 인수를 찾습니다.",
  // 꼴 0 의 첫 조건은 f/(dx² + ex + g), 꼴 1 은 (f − x³)/x² 이다.
  domain: () =>
    tuples([
      ...[1, 2, 3, -1, -2].flatMap((m) =>
        range(-3, 4).flatMap((p) =>
          range(-4, 5).flatMap((r) =>
            [
              [1, 0, 0],
              [1, 0, 1],
              [1, 2, 0],
              [1, -1, 3],
            ]
              .filter(
                ([, e, g]) =>
                  p !== r &&
                  Math.abs(m * p * r) <= 24 &&
                  thin(4, m, p, r, e, g),
              )
              .map(([d, e, g]) => [0, m, p, r, d, e, g]),
          ),
        ),
      ),
      ...nonzero(6).flatMap((a) =>
        nonzero(2).flatMap((p) =>
          nonzero(9)
            .filter((L) => {
              const c = hiddenFunction([1, a, p, L]);
              return Math.abs(c[3]) <= 24 && thin(2, a, p, L);
            })
            .map((L) => [1, a, p, L, 0, 0, 0]),
        ),
      ),
    ]),
  prompt: ([mode, m, p, r, d, e, g]) =>
    both(
      (t) =>
        listed(
          mode
            ? [
                `${limit("∞", over(`f(x) - ${poly([1, 0, 0, 0], t)}`, poly([1, 0, 0], t), t), t)}=${m}`,
                `${limit(String(p), over("f(x)", poly([1, -p], t), t), t)}=${r}`,
              ]
            : [
                `${limit("∞", over("f(x)", poly([d, e, g], t), t), t)}=${m}`,
                `${limit(String(p), over("f(x)", poly([1, -p], t), t), t)}=${m * (p - r)}`,
              ],
          t,
        ),
      "다음을 만족시키는 다항함수 $f(x)$를 구하시오.",
    ),
  solve: (v) => functionAnswer(whole(hiddenFunction(v))),
  check([mode, m, p, r, d, e, g], answer) {
    const v = readFunction(answer);
    if (!v || v.constant) return false;
    const f = (x: number) => at(v.c, x);
    // 최고차항을 덜어 낸 나머지로 견주어 큰 수의 오차를 피한다.
    if (mode)
      return (
        v.c.length === 4 &&
        v.c[0] === 1 &&
        near(
          farAway((x) => at(v.c.slice(1), x) / (x * x), 1),
          m,
          1e-5,
        ) &&
        f(p) === 0 &&
        near(
          around((x) => f(x) / (x - p), p),
          r,
          1e-5,
        )
      );
    return (
      v.c.length === 3 &&
      near(
        farAway((x) => f(x) / at([d, e, g], x), 1),
        m,
        1e-5,
      ) &&
      Math.abs(f(p)) < 1e-9 &&
      near(
        around((x) => f(x) / (x - p), p),
        m * (p - r),
        1e-5,
      )
    );
  },
});

const INFINITE = shown(
  "expression",
  ([s], t) => `${s < 0 ? "-" : ""}${t ? "\\infty" : "∞"}`,
  (v) => v.length === 1 && Math.abs(v[0]) === 1,
);
/** 발산하는 식. [0, 자리 p, k, b] (kx + b)/(x−p)² · [1, 부호, a, b, c] ax³ + bx² + cx · [2, 부호, a, b, c, d] (ax² + bx + c)/(x + d) · [3, 방향, p, a, b] (ax + b)/(x−p) */
const divergentValue = (v: readonly number[], x: number) =>
  v[0] === 0
    ? (v[2] * x + v[3]) / (x - v[1]) ** 2
    : v[0] === 3
      ? (v[3] * x + v[4]) / (x - v[2])
      : v[0] === 1
        ? ((v[2] * x + v[3]) * x + v[4]) * x
        : ((v[2] * x + v[3]) * x + v[4]) / (x + v[5]);
const divergent = defineHigh({
  ...basic,
  id: "calc-limit-divergent",
  title: "양의 무한대나 음의 무한대로 발산하는 극한",
  description: "분자와 분모의 부호나 최고차항의 부호를 살핍니다.",
  domain: () =>
    tuples([
      ...range(-4, 5).flatMap((p) =>
        [0, 1, 2, -1].flatMap((k) =>
          range(-5, 5)
            .filter(
              (b) =>
                k * p + b !== 0 && count([k, b]) > 0 && thin(3, 0, p, k, b),
            )
            .map((b) => [0, p, k, b, 0, 0]),
        ),
      ),
      ...[1, -1].flatMap((s) =>
        range(-4, 5).flatMap((p) =>
          [0, 1, 2, -1].flatMap((a) =>
            range(-5, 5)
              .filter((b) => a * p + b !== 0 && thin(4, 3, s, p, a, b))
              .map((b) => [3, s, p, a, b, 0]),
          ),
        ),
      ),
      ...[1, -1].flatMap((s) =>
        [0, 1, 2, -1, -2].flatMap((a) =>
          range(-4, 4).flatMap((b) =>
            range(-5, 5)
              .filter(
                (c) =>
                  count([a, b]) > 0 &&
                  count([a, b, c]) > 1 &&
                  thin(5, s, a, b, c),
              )
              .map((c) => [1, s, a, b, c, 0]),
          ),
        ),
      ),
      ...[1, -1].flatMap((s) =>
        [1, 2, -1, -2].flatMap((a) =>
          range(-3, 3).flatMap((b) =>
            range(-4, 4).flatMap((c) =>
              nonzero(3)
                .filter(
                  (d) => a * d * d - b * d + c !== 0 && thin(14, s, a, b, c, d),
                )
                .map((d) => [2, s, a, b, c, d]),
            ),
          ),
        ),
      ),
    ]),
  prompt: (v) =>
    both((t) => {
      const [mode, s, a, b, c, d] = v;
      if (mode === 0) {
        const line = poly([1, -s], t);
        return limit(
          String(s),
          over(poly(trim([a, b]), t), power(s ? `(${line})` : "x", 2, t), t),
          t,
        );
      }
      if (mode === 3)
        return limit(
          `${a}${s > 0 ? "+" : "-"}`,
          over(poly(trim([b, c]), t), poly([1, -a], t), t),
          t,
        );
      const to = s > 0 ? "∞" : "-∞";
      return limit(
        to,
        mode === 1
          ? `(${poly([a, b, c, 0], t)})`
          : over(poly([a, b, c], t), poly([1, d], t), t),
        t,
      );
    }, "다음 극한이 $\\infty$와 $-\\infty$ 중에서 어느 것으로 발산하는지 쓰시오."),
  solve([mode, s, a, b, c]) {
    if (mode === 0) return INFINITE.write(Math.sign(a * s + b));
    if (mode === 3) return INFINITE.write(s * Math.sign(b * a + c));
    if (mode === 2) return INFINITE.write(s * Math.sign(a));
    return INFINITE.write(a ? s * Math.sign(a) : Math.sign(b));
  },
  // 다가갈수록 절댓값이 커지고 부호가 그대로인지 본다.
  check(v, answer) {
    const w = INFINITE.read(answer);
    if (!w) return false;
    const [mode, s] = v;
    const near0 = [1e-2, 1e-3, 1e-4];
    const tracks =
      mode === 3
        ? [near0.map((h) => v[2] + s * h)]
        : mode
          ? [[1e3, 1e4, 1e5].map((x) => s * x)]
          : [1, -1].map((side) => near0.map((h) => s + side * h));
    return tracks.every((xs) => {
      const y = xs.map((x) => w[0] * divergentValue(v, x));
      return y[0] > 0 && y[1] > 5 * y[0] && y[2] > 5 * y[1];
    });
  },
});

const exists = defineHigh({
  ...basic,
  id: "calc-limit-exists",
  title: "극한값이 존재하도록 하는 미지수",
  description: "좌극한과 우극한이 같아야 합니다.",
  // [꼴, b, c, d, e, m, a] 0 ax + b | cx² + dx + e · 1 cx² + dx + e | x² + ax + b
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        range(-5, 5).flatMap((b) =>
          [0, 1, -1].flatMap((c) =>
            range(-4, 4).flatMap((d) =>
              range(-5, 5).flatMap((e) =>
                nonzero(3).flatMap((m) => {
                  const other = at([c, d, e], m);
                  const a = (other - b - (mode ? m * m : 0)) / m;
                  return Number.isInteger(a) &&
                    a !== 0 &&
                    Math.abs(a) <= 10 &&
                    b !== e &&
                    count([c, d]) > 0 &&
                    thin(29, mode, b, c, d, e, m)
                    ? [[mode, b, c, d, e, m, a]]
                    : [];
                }),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, b, c, d, e, m]) =>
    both(
      (t) => {
        const known = poly([c, d, e], t);
        const line = `ax${tail(b)}`;
        return piecewise(
          mode
            ? [
                [known, 0, m],
                [`${poly([1, 0, 0], t)} + ${line}`, 2, m],
              ]
            : [
                [line, 0, m],
                [known, 2, m],
              ],
          t,
        );
      },
      `$${limit(String(m), "f(x)", true)}$의 값이 존재하도록 하는 상수 $a$의 값을 구하시오.`,
    ),
  solve: (v) => numberAnswer(v[6]),
  check([mode, b, c, d, e, m], answer) {
    const a = numberValue(answer);
    const known = (x: number) => (c * x + d) * x + e;
    const unknown = (x: number) => (mode ? x * x : 0) + a * x + b;
    return near(oneSide(known, m, 1), oneSide(unknown, m, -1), 1e-6);
  },
});

const squeeze = defineHigh({
  ...basic,
  id: "calc-limit-squeeze",
  title: "부등식으로 구하는 극한값",
  description: "양쪽의 극한값이 같으면 가운데의 극한값도 같습니다.",
  // [0, a, b, c, d, e] (ax²+b)/(dx²+e) ≤ f ≤ (ax²+c)/(dx²+e) · [1, p, m, n, k, 0] mx+n ≤ f ≤ mx+n+k(x−p)²
  domain: () =>
    tuples([
      ...[1, 2, 3, 4, 6].flatMap((a) =>
        range(-4, 3).flatMap((b) =>
          range(b + 1, 6).flatMap((c) =>
            [1, 2, 3].flatMap((d) =>
              [1, 2, 3]
                .filter(
                  (e) =>
                    c * d !== a * e &&
                    b * d !== a * e &&
                    thin(4, a, b, c, d, e),
                )
                .map((e) => [0, a, b, c, d, e]),
            ),
          ),
        ),
      ),
      ...nonzero(4).flatMap((p) =>
        nonzero(5).flatMap((m) =>
          range(-5, 5)
            .filter((n) => thin(2, p, m, n))
            .map((n) => [1, p, m, n, 1, 0]),
        ),
      ),
    ]),
  prompt([mode, a, b, c, d, e]) {
    const between = (low: string, high: string, t: boolean) =>
      `${low} ${relationText(1, t)} f(x) ${relationText(1, t)} ${high}`;
    if (mode === 0)
      return both(
        (t) => {
          const bottom = poly([d, 0, e], t);
          return between(
            over(poly([a, 0, b], t), bottom, t),
            over(poly([a, 0, c], t), bottom, t),
            t,
          );
        },
        `모든 실수 $x$에 대하여 다음 부등식이 성립할 때, $${limit("∞", "f(x)", true)}$의 값을 구하시오.`,
      );
    return both(
      (t) =>
        between(
          poly([b, c], t),
          poly(combine([b, c], expand([d], [1, -a], [1, -a])), t),
          t,
        ),
      `모든 실수 $x$에 대하여 다음 부등식이 성립할 때, $${limit(String(a), "f(x)", true)}$의 값을 구하시오.`,
    );
  },
  solve: ([mode, a, b, c, d]) =>
    mode ? numberAnswer(a * b + c) : numberAnswer(a, d),
  // 양 끝의 식이 모두 그 값에 가까워지는지 본다.
  check([mode, a, b, c, d, e], answer) {
    if (mode === 0)
      return [b, c].every((k) =>
        agrees(
          answer,
          farAway((x) => (a * x * x + k) / (d * x * x + e), 1),
        ),
      );
    const low = (x: number) => b * x + c;
    return [low, (x: number) => low(x) + d * (x - a) ** 2].every((f) =>
      agrees(answer, around(f, a)),
    );
  },
});

// ───────────────────────── 함수의 연속 ─────────────────────────

const oneConstant = defineHigh({
  ...continuity,
  id: "calc-continuity-one-constant",
  title: "연속이 되도록 하는 미지수",
  description: "경계에서 왼쪽의 식과 오른쪽의 식의 값을 같게 놓습니다.",
  // [꼴, b, c, d, e, m, a] 꼴 0: ax + b (x < m), cx² + dx + e (x ≥ m) · 1: x² + a (x < m) · 2: 오른쪽 cx² + ax + e, 왼쪽 bx + d
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        nonzero(5).flatMap((b) =>
          [0, 1, -1, 2].flatMap((c) =>
            range(-3, 4).flatMap((d) =>
              range(-5, 5).flatMap((e) =>
                nonzero(3).flatMap((m) => {
                  const right = at([c, d, e], m);
                  const a =
                    mode === 0
                      ? (right - b) / m
                      : mode === 1
                        ? right - m * m
                        : (b * m + d - c * m * m - e) / m;
                  return Number.isInteger(a) &&
                    a !== 0 &&
                    Math.abs(a) <= 12 &&
                    (mode === 2 ? c !== 0 && e !== 0 : count([c, d]) > 0) &&
                    (mode !== 1 || b === 1) &&
                    // 상수항이 같으면 계수만 맞추고 끝난다.
                    (mode === 1 || (mode ? d : b) !== e) &&
                    thin(mode === 1 ? 8 : 24, mode, b, c, d, e, m)
                    ? [[mode, b, c, d, e, m, a]]
                    : [];
                }),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, b, c, d, e, m]) =>
    both((t) => {
      const square = poly([c, 0, 0], t);
      const pieces: [string, number, number][] =
        mode === 2
          ? [
              [poly([b, d], t), 0, m],
              [`${square} + ax${tail(e)}`, 3, m],
            ]
          : [
              [mode ? `${poly([1, 0, 0], t)} + a` : `ax${tail(b)}`, 0, m],
              [poly([c, d, e], t), 3, m],
            ];
      return piecewise(pieces, t);
    }, `${CONTINUOUS} 상수 $a$의 값을 구하시오.`),
  solve: (v) => numberAnswer(v[6]),
  check([mode, b, c, d, e, m], answer) {
    const a = numberValue(answer);
    const left = (x: number) =>
      mode === 0 ? a * x + b : mode === 1 ? x * x + a : b * x + d;
    const right = (x: number) => c * x * x + (mode === 2 ? a : d) * x + e;
    return close(left(m), right(m));
  },
});

const hole = defineHigh({
  ...continuity,
  id: "calc-continuity-hole",
  title: "한 점에서 따로 정한 함수의 연속",
  description: "그 점에서의 극한값과 함숫값을 같게 놓습니다.",
  // [0, p, m, r] m(x−p)(x−r)/(x−p) · [1, p, k, s] (√(kx + s² − kp) − s)/(x−p)
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((p) =>
        [1, 2, 3].flatMap((m) =>
          range(-6, 6)
            .filter((r) => r !== p && Math.abs(m * p * r) <= 24)
            .map((r) => [0, p, m, r]),
        ),
      ),
      ...nonzero(4).flatMap((p) =>
        [1, 2].flatMap((k) =>
          [1, 2, 3].filter((s) => s * s !== k * p).map((s) => [1, p, k, s]),
        ),
      ),
    ]),
  prompt: ([mode, p, m, r]) =>
    both((t) => {
      const top = mode
        ? `${root(poly([m, r * r - m * p], t), t)} - ${r}`
        : poly(expand([m], [1, -p], [1, -r]), t);
      return piecewise(
        [
          [over(top, poly([1, -p], t), t), -1, p],
          ["a", 9, p],
        ],
        t,
      );
    }, `함수 $f(x)$가 $x=${p}$에서 연속일 때, 상수 $a$의 값을 구하시오.`),
  solve: ([mode, p, m, r]) =>
    mode ? numberAnswer(m, 2 * r) : numberAnswer(m * (p - r)),
  check: ([mode, p, m, r], answer) =>
    agrees(
      answer,
      around(
        (x) =>
          (mode
            ? Math.sqrt(m * x + r * r - m * p) - r
            : m * x * x - m * (p + r) * x + m * p * r) /
          (x - p),
        p,
      ),
    ),
});

const twoConstants = defineHigh({
  ...continuity,
  id: "calc-continuity-two-constants",
  title: "연속이 되도록 하는 두 미지수",
  description: "극한값이 있을 조건과 함숫값이 같을 조건을 차례로 씁니다.",
  // [0, m, p, k] (mx²+ax+b)/(x−p), 함숫값 k · [1, m, p, r, k] (mx²+ax+c)/(x−p), 함숫값 b, c = mpr
  domain: () =>
    tuples([
      ...[1, 2, 3].flatMap((m) =>
        nonzero(5).flatMap((p) =>
          nonzero(9)
            .filter(
              (k) =>
                k !== 2 * m * p &&
                Math.abs(p * (k - m * p)) <= 60 &&
                thin(2, m, p, k),
            )
            .map((k) => [0, m, p, k]),
        ),
      ),
      ...[1, 2].flatMap((m) =>
        nonzero(4).flatMap((p) =>
          nonzero(6)
            .filter((r) => r !== p && r !== -p && Math.abs(m * p * r) <= 24)
            .map((r) => [1, m, p, r]),
        ),
      ),
    ]),
  prompt: ([mode, m, p, k]) =>
    both(
      (t) =>
        piecewise(
          [
            [
              over(
                `${poly([m, 0, 0], t)} + ax${mode ? tail(m * p * k) : " + b"}`,
                poly([1, -p], t),
                t,
              ),
              -1,
              p,
            ],
            [mode ? "b" : String(k), 9, p],
          ],
          t,
        ),
      `함수 $f(x)$가 $x=${p}$에서 연속일 때, 상수 $a$, $b$의 값을 구하시오.`,
    ),
  solve: ([mode, m, p, k]) =>
    mode
      ? twoAnswer(-m * (p + k), m * (p - k))
      : twoAnswer(k - 2 * m * p, -p * (k - m * p) || 0),
  check([mode, m, p, k], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const [a, b] = v;
    const top = (x: number) => m * x * x + a * x + (mode ? m * p * k : b);
    return (
      Math.abs(top(p)) < 1e-9 &&
      near(
        around((x) => top(x) / (x - p), p),
        mode ? b : k,
        1e-5,
      )
    );
  },
});

const quotient = defineHigh({
  ...continuity,
  id: "calc-continuity-quotient",
  title: "등식으로 주어진 연속함수의 함숫값",
  description: "연속이면 함숫값이 극한값과 같음을 이용합니다.",
  // [0, p, r, m] (x−p)f = m(x−p)(x−r), x 의 계수를 a 로 감춘다 · [1, p, b, c] (x−p)f = (x−p)(x²+bx+c)
  domain: () =>
    tuples([
      ...nonzero(5).flatMap((p) =>
        nonzero(6).flatMap((r) =>
          [1, 2, 3]
            .filter((m) => r !== p && r !== -p && Math.abs(m * p * r) <= 30)
            .map((m) => [0, p, r, m]),
        ),
      ),
      ...nonzero(3).flatMap((p) =>
        range(-3, 4).flatMap((b) =>
          range(-4, 5)
            .filter((c) => count([b, c]) > 0 && thin(2, p, b, c))
            .map((c) => [1, p, b, c]),
        ),
      ),
    ]),
  prompt: ([mode, p, y, z]) =>
    both(
      (t) =>
        `(${poly([1, -p], t)})f(x)=${
          mode
            ? poly(expand([1, -p], [1, y, z]), t)
            : `${poly([z, 0, 0], t)} + ax${tail(z * p * y)}`
        }`,
      `모든 실수 $x$에서 연속인 함수 $f(x)$가 다음 등식을 만족시킬 때, $f(${p})$의 값을 구하시오.${mode ? "" : " (단, $a$는 상수)"}`,
    ),
  solve: ([mode, p, y, z]) =>
    mode ? numberAnswer(p * p + y * p + z) : numberAnswer(z * (p - y)),
  check([mode, p, y, z], answer) {
    if (mode) {
      const c = expand([1, -p], [1, y, z]);
      return agrees(
        answer,
        around((x) => at(c, x) / (x - p), p),
      );
    }
    // 우변이 x = p 에서 0 이 되는 a 를 찾는다.
    const right = (a: number) => (x: number) => z * x * x + a * x + z * p * y;
    const found = range(-60, 60).filter((a) => right(a)(p) === 0);
    return (
      found.length === 1 &&
      agrees(
        answer,
        around((x) => right(found[0])(x) / (x - p), p),
      )
    );
  },
});

const discontinuities = defineHigh({
  ...continuity,
  id: "calc-continuity-discontinuities",
  title: "불연속이 되는 점 찾기",
  description: "분모를 0으로 하는 값에서는 함수가 정의되지 않습니다.",
  // 분자 ax + b, 분모 k(x−p)(x−r)
  domain: () =>
    tuples(
      range(-6, 5).flatMap((p) =>
        range(p + 1, 6).flatMap((r) =>
          [1, 2, 3].flatMap((a) =>
            range(-4, 5)
              .filter((b) => coprime(a, b) && thin(4, p, r, a, b))
              .map((b) => [p, r, a, b]),
          ),
        ),
      ),
    ),
  prompt: ([p, r, a, b]) =>
    both(
      (t) =>
        `f(x)=${over(poly([a, b], t), poly(expand([1, -p], [1, -r]), t), t)}`,
      "함수 $f(x)$가 불연속이 되는 $x$의 값을 모두 구하시오.",
    ),
  solve: ([p, r]) => rootsAnswer([rootAt(p), rootAt(r)]),
  check([p, r], answer) {
    const v = readDistinctRoots(answer);
    const zero = range(-40, 40).filter(
      (x) => x * x - (p + r) * x + p * r === 0,
    );
    return (
      v !== null &&
      v.every((x) => x[1] === 0 && x[3] === 1) &&
      v.map((x) => x[0]).join() === zero.join()
    );
  },
});

const ENDS = ["최댓값", "최솟값"];
const closedInterval = defineHigh({
  ...continuity,
  id: "calc-continuity-extrema",
  title: "닫힌구간에서의 유리함수의 최댓값과 최솟값",
  description: "구간에서 연속이고 증가하는지 감소하는지 봅니다.",
  // (ax + b)/(x − c), [low, high]
  domain: () =>
    tuples(
      range(-2, 3).flatMap((a) =>
        range(-6, 6).flatMap((b) =>
          range(-4, 4).flatMap((c) =>
            range(-4, 4).flatMap((low) =>
              [1, 2, 3, 4]
                .filter((w) => {
                  const high = low + w;
                  return (
                    count([a, b]) > 0 &&
                    a * c + b !== 0 &&
                    (c < low || c > high) &&
                    Math.abs(low - c) <= 5 &&
                    Math.abs(high - c) <= 5 &&
                    thin(12, a, b, c, low, w)
                  );
                })
                .map((w) => [a, b, c, low, low + w]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, low, high]) =>
    both(
      (t) => `f(x)=${over(poly(trim([a, b]), t), poly([1, -c], t), t)}`,
      `닫힌구간 $[${low}, ${high}]$에서 함수 $f(x)$의 최댓값과 최솟값을 차례로 구하시오.`,
    ),
  solve([a, b, c, low, high]) {
    const value = (x: number) => q(a * x + b, x - c);
    const [u, v] = [value(low), value(high)];
    return labelledAnswer(ENDS, a * c + b > 0 ? [u, v] : [v, u]);
  },
  check([a, b, c, low, high], answer) {
    const v = readLabelled(answer, ENDS);
    if (!v) return false;
    const values = range(0, 200).map((i) => {
      const x = low + ((high - low) * i) / 200;
      return (a * x + b) / (x - c);
    });
    return (
      close(Math.max(...values), v[0][0] / v[0][1]) &&
      close(Math.min(...values), v[1][0] / v[1][1])
    );
  },
});

export const HIGH_LIMIT_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  substitution,
  factorOnce,
  factorBoth,
  rationalize,
  infiniteRatio,
  infiniteRadical,
  infiniteDifference,
  nested,
  oneSided,
  piecewiseLimit,
  exists,
  divergent,
  givenLimits,
  ratio,
  findTwo,
  findFunction,
  squeeze,
  oneConstant,
  hole,
  twoConstants,
  quotient,
  discontinuities,
  closedInterval,
];
