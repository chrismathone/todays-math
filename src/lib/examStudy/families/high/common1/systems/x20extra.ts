/**
 * HC10220 미지수가 2개인 연립이차방정식(2) — 확장 판의 새 구조.
 *
 * 공개한 유형과 판단이 다른 것만 둔다(후보와 버린 까닭은 보고서 `high-common1-expand-o-20261224.md`).
 * - x-y를 한 덩어리로 보아 인수분해하기((x-y)²-s(x-y)+p=0 — 공개한 판은 (x-y)²=d²뿐)
 * - 상수가 든 두 일차식의 곱: x에 대한 이차식으로 정리하여 y-c를 한 덩어리로 보고 인수분해하기
 * - 일차항이 든 완전제곱식에서 일차식 하나를 얻고, 해가 오직 한 쌍인 조건(판별식)으로 상수 정하기
 *
 * 원과 직선이라는 말, 이차부등식, 상수항을 없애는 풀이와 합과 곱의 대칭 꼴(HC10221)은 쓰지 않는다.
 */
import { coef, eq, n, need, plus, put, rat, res, solve, times, val, type Sum } from "../../check";
import { seat } from "../../more";
import { spec, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { disc, factors, onLine, pairsText, real, side, size } from "./check";
import { SYSTEM, factorT, ft, linT, pts, quadIn, rootsOf, rootsT, settle, sgn, slips, times1, xy } from "./kit";
import { FACTOR, SUBST, realPairs } from "./s19a";
import { DISC } from "./s19a";
import { solvedLine } from "./s20a";
import { systemKey } from "./xkit";

type N = number;
const gcd = (a: N, b: N): N => (b ? gcd(b, a % b) : Math.abs(a));
const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] => spread(list, salt).slice(0, cap);
const square = (v: N) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 앞에 더하는 항. `+3x`, `-x`, 상수항 `-1`. 0이면 쓰지 않는다. */
const tm = (v: N, body: string) => (v ? `${v < 0 ? "-" : "+"}${body ? times1(Math.abs(v), body) : Math.abs(v)}` : "");
/** 분모가 d 이하인 유리수 */
const small = (v: N, d = 5) => Array.from({ length: d }, (_, i) => i + 1).some((k) => Math.abs(v * k - Math.round(v * k)) < 1e-9);
/** 열쇠를 구하다 던지면 «!»로 시작하는 열쇠(고르지 않는다) */
const keys =
  <A extends N[]>(f: (...a: A) => string[]) =>
  (...a: A) => {
    try {
      return f(...a);
    } catch (err) {
      return [`!${(err as Error).message}`];
    }
  };
/** 두 근(유리수가 아니면 빈 목록) */
const roots2 = (cs: readonly N[]) => {
  try {
    return rootsOf(cs).map(([u, v]) => u / v);
  } catch {
    return [];
  }
};

/* ── 기본 객관식: x-y를 한 덩어리로 보아 인수분해 ── */
/** (x-y-r1)(x-y-r2)=0 을 전개한 계수 */
const blockQ = (r1: N, r2: N) => [1, -2, 1, -(r1 + r2), r1 + r2, r1 * r2];
/** x-y=r 과 xy=m 의 양수인 해 [x, y] */
const positiveOf = (r: N, m: N) => {
  const y = (-r + Math.sqrt(r * r + 4 * m)) / 2;
  return [y + r, y] as [N, N];
};
const blockPositive = spec({
  key: "positive-pairs-from-block-of-difference",
  format: "객관식",
  // 검토 12-24(6 ~ 9): 덩어리로 인수분해하고 이차방정식을 두 번 풀어 양수인 해를 고른다 — 응용(이차방정식을 한 번 푸는 40 ~ 44 보다 일이 많다).
  difficulty: "응용",
  title: "x-y를 한 문자로 보아 인수분해한 식과 xy의 값으로 구하는 양수인 해",
  ability: "calculation",
  plan: "첫째 식을 x-y에 대한 이차식으로 보아 인수분해하여 x-y의 두 값을 얻고, 각각을 xy=m에 대입하여 x, y가 모두 양수인 해를 고른다.",
  why: "첫째 식의 이차항이 (x-y)²이므로 x-y를 한 문자로 보면 인수분해되고, 두 경우마다 양수인 해가 하나씩 나온다.",
  concepts: [1],
  pre: [FACTOR, SUBST],
  prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 양수인 해 $(x, y)$마다 $x+y$의 값을 구할 때, 그 값을 모두 더한 것은?`,
  args: [],
  more: {
    domain: "x-y의 두 값 r1<r2는 -6~6(0 제외, 절댓값이 다름), xy=m의 m은 1~40",
    when: "r1²+4m, r2²+4m이 모두 제곱수(양수인 해가 정수)이다.",
    branch: "x-y의 두 값의 부호가 같음 / 다름",
    load: "m 40 이하",
    each: () =>
      pick(
        grid(nonzero(6), nonzero(6), span(1, 40))
          .filter(([r1, r2, m]) => r1 < r2 && r1 !== -r2 && square(r1 * r1 + 4 * m) && square(r2 * r2 + 4 * m))
          .map((a) => [...a, seat(a)] as [N, N, N, N]),
        "block-positive",
      ),
    same: keys((r1: N, r2: N, m: N) => [systemKey([`${xy(blockQ(r1, r2))}=0`, `xy=${m}`])]),
    count: 4,
  },
  make(r1: N, r2: N, m: N, under: N) {
    const [p1, p2] = [positiveOf(r1, m), positiveOf(r2, m)];
    const [s1, s2] = [p1[0] + p1[1], p2[0] + p2[1]];
    need([...p1, ...p2].every((v) => Number.isInteger(v) && v > 0), "양수인 해가 정수가 아닙니다.");
    const ans = s1 + s2;
    const s = r1 + r2;
    const one = (r: N, [x0, y0]: [N, N], sum: N) => {
      const cs = [1, r, -m];
      return `$x-y=${r}$, 곧 $x=${linT(1, r, "y")}$를 $xy=${m}$에 대입하면 $(${linT(1, r, "y")})y=${m}$, 곧 $${quadIn(cs as [N, N, N], "y")}=0$이다. 좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. $y$가 양수이면 $y=${y0}$, $x=${x0}$이고 $x$도 양수이므로 이 해에서 $x+y=${sum}$이다.`;
    };
    const slip = (
      [
        [s1, `$x-y=${r1}$인 경우만 풀었다.`],
        [s2, `$x-y=${r2}$인 경우만 풀었다.`],
        [s, "$x+y$ 대신 $x-y$의 값을 더했다."],
        [2 * m, "$x+y$ 대신 $xy$의 값을 더했다."],
        [s1 * s2, "두 해의 $x+y$의 값을 곱했다."],
        [p1[0] + p2[0], "두 해의 $x$의 값만 더했다."],
        [p1[1] + p2[1], "두 해의 $y$의 값만 더했다."],
      ] as [N, string][]
    ).filter(([w]) => w > 0);
    return {
      branch: r1 * r2 > 0 ? "x-y의 두 값의 부호가 같음" : "x-y의 두 값의 부호가 다름",
      slots: [`${xy(blockQ(r1, r2))}=0`, `xy=${m}`],
      answer: `$${ans}$`,
      steps: [
        `첫째 식의 좌변을 $x-y$에 대하여 정리하면 $(x-y)^2${tm(-s, "(x-y)")}${tm(r1 * r2, "")}$이므로 $(x-y${sgn(-r1)})(x-y${sgn(-r2)})=0$이고, $x-y=${r1}$ 또는 $x-y=${r2}$이다.`,
        one(r1, p1, s1),
        one(r2, p2, s2),
        `따라서 구하는 값은 $${s1}+${s2}=${ans}$이다.`,
      ],
      wrong: slips(ans, slip, under),
    };
  },
  check([a, b]) {
    const [f, g] = [side(String(a)), side(String(b))];
    need(!!factors(f), "첫째 식이 인수분해되지 않습니다.");
    const pos = realPairs(f, g).filter(([x, y]) => size(x) > 0 && size(y) > 0);
    need(pos.length === 2, "x, y가 모두 양수인 해가 두 쌍이 아닙니다.");
    return res(
      pos.reduce<Sum>((t, [x, y]) => plus(t, plus(x, y)), n(0)),
      pos.flatMap(([x, y]) => [eq("x", x), eq("y", y)]),
    );
  },
});

/* ── 응용 서술형: 상수가 든 두 일차식의 곱 ── */
/** (x-a(y-c))(x-b(y-c))=0 을 전개한 계수 */
const shiftedQ = (a: N, b: N, c: N) => [1, -(a + b), a * b, (a + b) * c, -2 * a * b * c, a * b * c * c];
/** x=t(y-c)를 x²+y²=r에 넣은 y의 이차식 */
const intoCircle = (t: N, c: N, r: N) => [t * t + 1, -2 * t * t * c, t * t * c * c - r];
const shiftedPairs = spec({
  key: "pairs-from-shifted-homogeneous-factor",
  format: "서술형",
  difficulty: "응용",
  title: "상수가 든 두 일차식의 곱으로 인수분해되는 식과 이차방정식의 모든 해",
  ability: "calculation",
  plan: "첫째 식을 x에 대한 이차식으로 정리하면 y-c가 한 덩어리로 나타나 두 일차식의 곱으로 인수분해된다. 두 일차식을 각각 둘째 식에 대입하여 푼다.",
  why: "첫째 식에 일차항과 상수항이 있어 바로 인수분해되지 않으므로, 한 문자에 대하여 정리하여 덩어리를 찾아야 한다.",
  concepts: [1],
  pre: [FACTOR, SUBST],
  prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "첫째 식 (x-a(y-c))(x-b(y-c))=0의 a, b는 ±1~3, c는 ±1~3, 둘째 식 x²+y²=r의 r은 1~100",
    when: "두 경우 모두 서로 다른 두 유리수 근(분모 5 이하)이 나오고, 점 (0, c)는 둘째 식을 만족시키지 않는다(해가 네 쌍).",
    branch: "두 일차식의 y의 계수의 부호가 같음 / 다름",
    load: "r 100 이하",
    each: () =>
      pick(
        grid(nonzero(3), nonzero(3), nonzero(3), span(1, 100)).filter(([a, b, c, r]) => {
          if (a >= b || a + b === 0 || c * c === r) return false;
          return [a, b].every((t) => {
            const ys = roots2(intoCircle(t, c, r));
            return ys.length === 2 && ys[0] !== ys[1] && ys.every((y) => small(y) && small(t * (y - c)));
          });
        }),
        "shifted-factor",
      ),
    same: keys((a: N, b: N, c: N, r: N) => [systemKey([`${xy(shiftedQ(a, b, c))}=0`, `x^2+y^2=${r}`])]),
    count: 4,
  },
  make(a: N, b: N, c: N, r: N) {
    const yc = `y${sgn(-c)}`;
    const lineOf = (t: N) => linT(t, -t * c, "y");
    /** x-t(y-c) 꼴 */
    const part = (t: N) => `x${t > 0 ? "-" : "+"}${Math.abs(t) === 1 ? "" : Math.abs(t)}(${yc})`;
    const caseOf = (t: N) => {
      const raw = intoCircle(t, c, r);
      const [text, cs] = settle(raw, "y");
      const ys = rootsOf(cs).map(([u, v]) => u / v);
      const list = ys.map((y) => [t * (y - c), y] as [N, N]);
      return { raw, text, cs, list };
    };
    const [A, B] = [caseOf(a), caseOf(b)];
    const all = [...A.list, ...B.list];
    const pair = pts(all.map(([x, y]) => [ft(x), ft(y)]));
    const s = a + b;
    const middle = s ? `${s > 0 ? "-" : "+"}${times1(Math.abs(s), `(${yc})x`)}` : "";
    // 검토 12-24(63 ~ 66): y 를 x 의 식으로 나타내 x 에 대한 이차방정식을 푸는 길도 다른 풀이로 받는다.
    const viaX = (t: N) => {
      const cs = [t * t + 1, 2 * t * c, t * t * (c * c - r)];
      const g = gcd(gcd(cs[0], cs[1]), cs[2]) || 1;
      const q = quadIn(cs.map((v) => v / g) as [N, N, N]);
      const into =
        Math.abs(t) === 1
          ? `$y=${linT(t, c, "x")}$를 둘째 식에 넣어 정리하면`
          : `$y${c > 0 ? "-" : "+"}${Math.abs(c)}=${t < 0 ? "-" : ""}\\dfrac{x}{${Math.abs(t)}}$를 둘째 식에 넣고 양변에 $${t * t}$를 곱하여 정리하면`;
      return `근의 공식으로 $y$의 값을 구해도 된다. 또 ${into} $x$에 대한 이차방정식 $${q}=0$을 얻으므로, 이것을 풀어 $x$의 값을 먼저 구해도 된다.`;
    };
    const solveText = (t: N, C: ReturnType<typeof caseOf>) =>
      `$x=${lineOf(t)}$를 둘째 식에 대입하면 $(${lineOf(t)})^2+y^2=${r}$이고, 정리하면 ${C.text}이다. 좌변을 인수분해하면 $${factorT(C.cs, "y")}=0$이므로 ${rootsT(C.cs, "y")}이고, ${C.list.map(([x, y]) => `$y=${ft(y)}$이면 $x=${ft(x)}$`).join(", ")}이다.`;
    return {
      branch: a * b > 0 ? "두 일차식의 y의 계수의 부호가 같음" : "두 일차식의 y의 계수의 부호가 다름",
      slots: [`${xy(shiftedQ(a, b, c))}=0`, `x^2+y^2=${r}`],
      answer: pair,
      steps: [
        "첫째 식은 일차항과 상수항이 있어 바로 인수분해되지 않으므로 $x$에 대한 이차식으로 정리하여 $y$가 든 덩어리를 찾는다.",
        [
          `첫째 식을 $x$에 대하여 정리하면 $x^2${middle}${tm(a * b, `(${yc})^2`)}=0$이므로 좌변을 인수분해하면 $\\{${part(a)}\\}\\{${part(b)}\\}=0$이고, $x=${lineOf(a)}$ 또는 $x=${lineOf(b)}$이다.`,
          "첫째 식을 $x$에 대한 이차식으로 정리했으나 두 일차식의 곱으로 인수분해하지 못했다.",
          `$${yc}$를 한 문자로 보아 $x$와 $${yc}$의 이차식으로 인수분해해도 된다.`,
          `인수분해한 두 일차식에서 상수항의 부호를 바꾸어 $x=${lineOf(a).replace(/[+-]\d+$/, (v) => sgn(-Number(v)))}$로 보았다.`,
        ],
        [
          solveText(a, A),
          "대입하여 $y$에 대한 이차방정식을 세웠으나 풀지 못했다.",
          viaX(a),
          `$(${lineOf(a)})^2$을 전개할 때 가운데 항 $${times1(-2 * a * a * c, "y")}$를 빠뜨렸다.`,
        ],
        [
          solveText(b, B),
          "대입하여 $y$에 대한 이차방정식을 세웠으나 풀지 못했다.",
          viaX(b),
          `$(${lineOf(b)})^2$을 전개할 때 가운데 항 $${times1(-2 * b * b * c, "y")}$를 빠뜨렸다.`,
        ],
        `따라서 연립방정식의 해는 ${pair}이다.`,
      ],
    };
  },
  check([u, v]) {
    const [f, g] = [side(String(u)), side(String(v))];
    const split = factors(f);
    need(!!split, "첫째 식이 인수분해되지 않습니다.");
    const pairs = realPairs(f, g);
    need(pairs.length === 4, "해가 네 쌍이 아닙니다.");
    // 해설은 y의 계수가 작은 일차식부터 푼다.
    const slope = (l: Sum) => {
      const v = val(coef(solvedLine(l)[1], "y", 1));
      return Number(v.n) / Number(v.d);
    };
    const lines = [...split!].sort((p, q) => slope(p) - slope(q));
    const parts = lines.map((l) => real(onLine(l, g)));
    return res(
      pairsText(pairs),
      lines.map((l) => eq("x", solvedLine(l)[1])),
      parts[0].map(([, y]) => eq("y", y)),
      parts[1].map(([, y]) => eq("y", y)),
    );
  },
});

/* ── 심화하 객관식: 일차항이 든 완전제곱식과 오직 한 쌍인 해 ── */
/** (x-ay-r)²=0 을 전개한 계수 */
const squareQ = (a: N, r: N) => [1, -2 * a, a * a, -2 * r, 2 * a * r, r * r];
/** x=ay+r을 x²+exy+fy²=k에 넣은 y의 이차식의 계수(상수항은 k를 뺀 것 앞) [A, B, C] */
const intoForm = (a: N, r: N, e: N, f: N) => [a * a + e * a + f, 2 * a * r + e * r, r * r];
/** Ay²+By+C-k=0 이 중근일 때의 k */
const kOfTouch = ([A, B, C]: readonly N[], four = 4) => C - (B * B) / (four * A);
const squareTouch = spec({
  key: "constant-for-single-pair-from-perfect-square-with-linear-terms",
  format: "객관식",
  difficulty: "심화하",
  title: "일차항이 든 완전제곱식과 해가 오직 한 쌍이 되는 상수",
  ability: "reasoning",
  plan: "첫째 식을 x-ay에 대하여 정리하면 완전제곱식이 되어 일차식 하나를 얻는다. 그것을 둘째 식에 대입한 이차방정식이 중근을 가질 조건으로 k를 정한다.",
  why: "첫째 식이 일차식의 제곱이라는 것을 알아보아야 경우가 하나로 줄고, 해가 한 쌍인 조건이 판별식이 0인 조건이 된다.",
  concepts: [1, 2],
  pre: [FACTOR, SUBST, DISC],
  prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 한 쌍일 때, 상수 $k$의 값은?`,
  args: [],
  more: {
    domain: "첫째 식 (x-ay-r)²=0의 a는 ±1, ±2, r은 ±1~4, 둘째 식 x²+exy+fy²=k의 e는 -2~2, f는 -2~3",
    when: "대입한 이차방정식의 이차항의 계수 A가 0이 아니고(일차방정식이면 k와 상관없이 한 쌍), k가 분모 8 이하의 0이 아닌 수다.",
    branch: "둘째 식에 xy항이 있음 / 없음",
    load: "k의 절댓값 40 이하",
    each: () =>
      pick(
        grid([1, -1, 2, -2], nonzero(4), span(-2, 2), span(-2, 3)).map((a) => [...a, seat(a)] as [N, N, N, N, N]),
        "square-touch",
      ),
    test: (a, r, e, f) => {
      const cs = intoForm(a, r, e, f);
      if (cs[0] === 0) return "일차방정식";
      if (e === 0 && f === 0) return "y가 없음";
      const k = kOfTouch(cs);
      return (!small(k, 8) && "k의 분모가 큼") || (k === 0 && "k가 0") || (Math.abs(k) > 40 && "k가 큼");
    },
    same: keys((a: N, r: N, e: N, f: N) => {
      const k = kOfTouch(intoForm(a, r, e, f));
      return [systemKey([`${xy(squareQ(a, r))}=0`, `${xy([1, e, f, 0, 0, 0])}=${ft(k)}`])];
    }),
    count: 4,
  },
  make(a: N, r: N, e: N, f: N, under: N) {
    const cs = intoForm(a, r, e, f);
    const [A, B, C] = cs;
    need(A !== 0, "일차방정식입니다.");
    const k = kOfTouch(cs);
    const line = linT(a, r, "y");
    const Q = [1, e, f, 0, 0, 0];
    const into = `${xy(Q).replaceAll("x", `(${line})`)}`;
    const dT = `${B < 0 ? `(${B})` : B}^2-4\\times ${A < 0 ? `(${A})` : A}\\times (${C}-k)`;
    const noE = e ? kOfTouch([a * a + f, 2 * a * r, r * r]) : NaN;
    const slip = [
      [kOfTouch(cs, 1), `판별식을 $${dT.replace("-4\\times ", "-")}$로 써서 $4$를 곱하지 않았다.`],
      [kOfTouch(cs, 2), `판별식을 $${dT.replace("-4\\times ", "-2\\times ")}$로 썼다.`],
      [C, "판별식을 쓰지 않고 $y=0$일 때의 값을 $k$로 보았다."],
      [kOfTouch([A, B, 0]), `대입한 식을 정리할 때 상수항 $${C}$를 빠뜨렸다.`],
      [noE, "둘째 식에 대입할 때 $xy$항을 빠뜨렸다."],
      [kOfTouch([a * a + e * a + f, 2 * a * r, r * r]) === k ? NaN : kOfTouch([a * a + e * a + f, 2 * a * r, r * r]), `$xy$에 대입하여 전개할 때 $y$의 일차항 $${times1(e * r, "y")}$를 빠뜨렸다.`],
      [kOfTouch([a + e * a + f, B, C]), `$(${times1(a, "y")})^2$을 $${times1(a, "y^2")}$으로 계산했다.`],
    ] as [N, string][];
    return {
      branch: e ? "둘째 식에 xy항이 있음" : "둘째 식에 xy항이 없음",
      slots: [`${xy(squareQ(a, r))}=0`, `${xy(Q)}=k`],
      answer: `$${ft(k)}$`,
      steps: [
        `첫째 식의 좌변을 정리하면 $(${linT(1, 0, "x")}${tm(-a, "y")})^2${tm(-2 * r, `(x${tm(-a, "y")})`)}${tm(r * r, "")}=(x${tm(-a, "y")}${tm(-r, "")})^2$이므로 첫째 식은 $x=${line}$와 같다.`,
        `$x=${line}$를 둘째 식에 대입하면 $${into}=k$이고, 정리하면 $${quadIn(cs as [N, N, N], "y")}-k=0$이다.`,
        `해가 오직 한 쌍이려면 이 이차방정식이 중근을 가져야 하므로 판별식 $${dT}=0$이다. 이것을 풀면 $k=${ft(k)}$이다.`,
        `따라서 $k=${ft(k)}$이다.`,
      ],
      wrong: slips(k, slip, under, ft),
    };
  },
  check([u, v]) {
    const [f, g] = [side(String(u)), side(String(v))];
    const split = factors(f);
    need(!!split, "첫째 식이 인수분해되지 않습니다.");
    const [l1, l2] = split!.map((l) => solvedLine(l));
    need(l1[0] === l2[0] && size(plus(l1[1], times(n(-1), l2[1]))) === 0, "첫째 식이 완전제곱식이 아닙니다.");
    const [letter, expr] = l1;
    const h = put(g, letter, expr);
    const other = letter === "x" ? "y" : "x";
    const [k] = solve([disc(h, other)], ["k"]);
    return res(rat(k), [eq(letter, expr)]);
  },
});

export const x20Extra: readonly HighSpec[] = [blockPositive, shiftedPairs, squareTouch];
