/**
 * HC10113 여러 가지 인수분해 2 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p13.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x13extra.ts`에
 * 둔다. HC10104 검토 뒤의 기준을 처음부터 따른다.
 * - 차시 전체 «같은 수» 열쇠(`same`): 같은 다항식(x를 -x로 · 부호를 바꾼 것 포함)을 다른 유형에서 다시 쓰지
 *   않는다. 두 일차식의 곱(`lines`), (x+a)²(x+b)(`sqlin`), 계수가 대칭인 사차식(`rq`), 세 수의 차(`gaps`)를 쓴다.
 * - 유형 안의 열쇠(`twin`): 답에 쓰이는 값만. 대입하는 수 · 상한 · 높이처럼 «한계값만 다른» 조건은 같은 문항이다.
 * - 늘린 수는 유형마다 다섯 이하(총괄 기준: 상수만 달라 판단이 같은 묶음은 다섯까지).
 * - 공개한 판의 오답 가운데 그 값에 이르지 않는 설명(«잘못 골랐다», «겹쳐 세었다», 이웃한 수)은 늘린 판에서
 *   실제로 그렇게 풀어 본 값으로 다시 짓는다(`patch`).
 *
 * 조립제법(HC10106 — `curriculum.ts`의 HC10106 «조립제법»)과 인수정리(HC10110)는 이 차시보다 앞이므로 쓴다.
 *
 * 늘리지 않는 유형과 까닭:
 * - greatest-common-divisor-of-values: 조건이 유형 안의 다섯 식의 차례(0~4)뿐이고 공개한 판이 모두 썼다.
 * - nonnegative-symmetric-quartic: (x±1)²(x²+px+1)에서 p는 -1, 0, 1뿐이고, x를 -x로 바꾼 것을 지우면 남는 조건이
 *   공개한 판과 같다.
 * - least-middle-coefficient: 남는 조건이 «꼭짓점이 범위 안» 갈래뿐(바깥 갈래는 |a|<4에서 답이 0이라 발문의
 *   «0 이상»과 겹친다)이어서 갈래의 상한(절반)을 넘는다.
 */
import { aim, rebox, remark, reline, retext, seat, signSafe } from "../more";
import { P, frac, num, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { gaps } from "./same";
import { squareForm, x13Extra } from "./x13extra";

const X = P.v("x");
const C = (...cs: number[]) => P.coef(cs);
const ORDINAL = ["첫째", "둘째", "셋째", "넷째"];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const termName = (e: number) =>
  e === 0 ? "상수항" : e === 1 ? "$x$의 항" : `$x^${e}$의 항`;
/** 계수의 절댓값이 모두 lim 이하 */
const small = (f: P, lim: number, letter = "x") =>
  span(0, f.deg(letter)).every((e) => Math.abs(f.at(letter, e).frac.n) <= lim);
/** 값이 0이 되는 정수가 있는 x에 대한 정수 계수 식 */
const intRoot = (f: P) => span(-30, 30).some((v) => f.put("x", v).zero);
/** x를 -x로 바꾸고 최고차항의 부호를 되돌린 식 */
const flipX = (f: P) => {
  const g = f.put("x", X.times(-1));
  return f.deg() % 2 ? g.times(-1) : g;
};
/** 같은 다항식의 열쇠(x를 -x로 바꾼 것을 지운다) */
const polyKey = (f: P) => `poly:${[f.tex, flipX(f).tex].sort()[0]}`;
/** 여러 조건 가운데 가장 작은 글 */
const least = (...list: readonly (readonly unknown[])[]) =>
  list.map((v) => JSON.stringify(v)).sort()[0];
/** 두 일차식 x+ay+b, x+cy+d의 곱의 열쇠(두 식의 차례, x · y의 부호를 지운다) */
export const lines = (a: number, b: number, c: number, d: number) => {
  const opts: string[] = [];
  for (const u of [1, -1])
    for (const w of [1, -1])
      opts.push(
        [
          [u * a, w * b],
          [u * c, w * d],
        ]
          .map((v) => v.join(","))
          .sort()
          .join("|"),
      );
  return `ln:${opts.sort()[0]}`;
};
/** (x+a)²(x+b)의 열쇠 */
export const sqlin = (a: number, b: number) =>
  `sqlin:${least([a, b], [-a, -b])}`;
/** (x²+ax+e)(x²+bx+e)(e는 ±1)의 열쇠 */
export const rq = (a: number, b: number, e: 1 | -1) =>
  `rq${e}:${least(
    [a, b].sort((u, v) => u - v),
    [-a, -b].sort((u, v) => u - v),
  )}`;
/** (x+ky)(x²-p²)의 열쇠 */
const kp = (k: number, p: number) => `kp:${Math.abs(k)},${p}`;
/** a-b=p, b-c=k인 세 수의 이웃한 차의 열쇠 */
const gapsOf = (p: number, k: number) => {
  const t = [p + k, k, 0].sort((u, v) => u - v);
  return gaps(t[1] - t[0], t[2] - t[1]);
};
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};
/**
 * A를 x-r로 긴 나눗셈하되 `step`째 뺄셈(0부터)에서 x^e의 항만 빼지 않고 더한다. 그 뒤는 바르게 나눈다.
 * 몫을 돌려준다. 그 뺄셈에 x^e의 항이 없거나 최고차항이면 undefined.
 */
function slipQuotient(A: P, B: P, step: number, e: number): P | undefined {
  const d = B.deg();
  const lead = B.at("x", d).n;
  let rest = A;
  let quo = P.num(0);
  let hit = false;
  for (let i = 0; !rest.zero && rest.deg() >= d && i < 8; i++) {
    const top = rest.deg();
    const t = X.pow(top - d)
      .times(rest.at("x", top))
      .over(lead);
    const tb = t.times(B);
    let next = rest.minus(tb);
    if (i === step) {
      const term = tb.at("x", e);
      if (term.zero || e >= top) return undefined;
      next = next.plus(X.pow(e).times(term).times(2));
      hit = true;
    }
    quo = quo.plus(t);
    rest = next;
  }
  return hit ? quo : undefined;
}
/** 서로 다른 자연수 약수 셋(2 이상)의 곱으로 N을 나타내는 방법(작은 것부터) */
const triples = (N: number, low = 2) =>
  span(low, N).flatMap((u) =>
    N % u || u ** 3 > N
      ? []
      : span(u, N / u)
          .filter((v) => (N / u) % v === 0 && v * v <= N / u)
          .map((v) => [u, v, N / u / v]),
  );
/** 곱이 N인 low 이상의 자연수 셋의 순서쌍의 수 */
const ordered = (N: number, low: number) =>
  triples(N, low).reduce(
    (s, [u, v, w]) => s + (u === v && v === w ? 1 : u === v || v === w ? 3 : 6),
    0,
  );
/** 정수 v의 제곱근(제곱수가 아니면 undefined) */
const rootOf = (v: number) => {
  const r = v < 0 ? NaN : Math.round(Math.sqrt(v));
  return r * r === v ? r : undefined;
};

/** x에 대한 정수 계수 식의 값 */
const valueAt = (f: P, v: number) => f.put("x", v).at("x", 0).n;
/** 빠진 차수(계수가 0인 항)가 있는가 */
const hasGap = (f: P) => span(0, f.deg()).some((e) => f.at("x", e).zero);
/**
 * 보기 g에 x=0, 1, -1을 넣은 값이 f의 값을 나누는가(HC10113 검토: 넣어 보기만으로 정답만 남는 보기). 나누면 넣어
 * 보기로는 버릴 수 없는 보기이다.
 */
const survives = (f: P, g: P) =>
  [0, 1, -1].every((v) => {
    const [fv, gv] = [valueAt(f, v), valueAt(g, v)];
    return fv === 0 || (gv !== 0 && fv % gv === 0);
  });
/** quadratic-factor-of-a-cubic의 실제로 잘못 나눈 몫(넣어 보기로 버릴 수 없는 것을 앞에) */
function quadWrongs(r: number, p: number, k: number) {
  const G = C(1, p, k);
  const F = X.minus(r).times(G);
  const list: [P, string][] = [
    [
      F.div(X.plus(r))[0],
      `$f(${r})=0$에서 인수를 $${X.plus(r).tex}$로 보고 나눈 몫을 답으로 썼다.`,
    ],
    ...[0, 1].flatMap((step) =>
      [2, 1, 0].flatMap((e): [P, string][] => {
        const q = slipQuotient(F, X.minus(r), step, e);
        return q
          ? [
              [
                q,
                `$${X.minus(r).tex}$로 나눌 때 ${ORDINAL[step]} 뺄셈에서 ${termName(e)}을 빼지 않고 더했다.`,
              ],
            ]
          : [];
      }),
    ),
    [
      C(1, p, -k),
      `몫의 상수항을 $f(x)$의 상수항 $${-r * k}$를 $${-r}$가 아니라 $${r}$로 나누어 구했다.`,
    ],
    [
      X.plus(r),
      `값이 $0$이 되는 수 $${r}$의 부호를 그대로 붙여 $${X.plus(r).tex}$를 인수로 보았다.`,
    ],
  ];
  const seen = new Set([G.tex]);
  const kept = list.filter(
    ([g]) => !seen.has(g.tex) && Boolean(seen.add(g.tex)),
  );
  const alive = kept.filter(([g]) => survives(F, g));
  const wrong: Wrong[] = [
    ...alive,
    ...kept.filter((w) => !alive.includes(w)),
  ].map(([g, why]) => [g.tex, why]);
  return { alive: alive.length, wrong };
}
/** 피타고라스 수의 열쇠(닮은 직각삼각형은 같다) */
const rightKey = (b: number, a: number) => {
  const h = Math.round(Math.sqrt(a * a - (b / 2) ** 2));
  const g = gcd(gcd(b / 2, h), a);
  return `tri:${[b / 2 / g, h / g].sort((u, v) => u - v).join(",")},${a / g}`;
};
/** 세 정수의 합이 S, 곱이 Q인 조합(작은 것부터, 순서를 뺀 것) */
const sumProduct = (S: number, Q: number) => {
  const lim = Math.abs(Q);
  const out: number[][] = [];
  for (let a = -lim; a <= lim; a++)
    for (let b = a; b <= lim; b++) {
      const c = S - a - b;
      if (c >= b && a * b * c === Q) out.push([a, b, c]);
    }
  return out;
};

/**
 * statements-on-a-cubic-with-parameter: 진술 하나를 거꾸로 판단한 까닭(HC10113 검토 — «ㄴ이 옳은데 옳지 않다고
 * 보았다»에는 왜 그렇게 보았는지가 없었다). 진술마다 그 판단에 실제로 이르는 잘못을 적는다.
 */
function statementWhy(
  r: number,
  t: number,
  good: number,
  K: number,
  N: number,
): [string, string, string] {
  const m = t * t;
  const splits = rootOf(K * K - 4 * m) !== undefined;
  const third = frac(-(r * r + m), r);
  const count = new Set([frac(2 * t), frac(-2 * t), third].map((v) => num(v)))
    .size;
  const pairs = span(1, m)
    .filter((v) => m % v === 0)
    .flatMap((v) => [
      [v, m / v],
      [-v, -m / v],
    ]);
  const one = good
    ? `ㄱ은 $k$에 대하여 정리하지 않아 $${X.minus(r).tex}$가 늘 인수인 것을 보지 못하고 옳지 않다고 보았다.`
    : `ㄱ은 $f(${r})=0$에서 값이 $0$이 되는 수의 부호를 그대로 붙여 $${X.plus(r).tex}$를 늘 인수로 보았다.`;
  const near = [...pairs].sort(
    (u, v) => Math.abs(u[0] + u[1] - K) - Math.abs(v[0] + v[1] - K),
  );
  const off = pairs.find(([u, v]) => u + v !== K)!;
  const two = splits
    ? `ㄴ은 곱이 $${m}$인 두 정수의 짝 가운데 $(${off[0]}, ${off[1]})$만 살피고 합이 $${K}$가 아니어서 옳지 않다고 보았다.`
    : `ㄴ은 곱이 $${m}$인 두 정수 $${near[0][0]}$, $${near[0][1]}$의 합 $${near[0][0] + near[0][1]}$를 $${K}$로 잘못 보아 세 일차식으로 나뉜다고 보았다.`;
  const ways: [number, string][] = [
    [2, `$${X.minus(r).tex}$가 다시 인수가 되는 경우를 빠뜨려`],
    [
      1,
      "완전제곱식이 되는 경우를 빠뜨리고 $x-r$ 꼴이 다시 인수가 되는 경우만 세어",
    ],
    [
      new Set([num(frac(2 * t)), num(third)]).size,
      `완전제곱식이 되는 $k$를 $${2 * t}$ 하나로만 보아`,
    ],
    ...(count === 2
      ? ([[3, "겹치는 값을 두 번 세어"]] as [number, string][])
      : []),
  ];
  const way =
    count === N
      ? ways.find(([v]) => v !== N)!
      : (ways.find(([v]) => v === N) ?? [N, "경우를 잘못 세어"]);
  const three = `ㄷ은 ${way[1].replace("$x-r$ 꼴", `$${X.minus(r).tex}$`)} $k$를 $${way[0]}$개로 보고 ${count === N ? "옳지 않다" : "옳다"}고 보았다.`;
  return [one, two, three];
}

/* ── integer-pairs-from-two-lines: (x+ay+b)(x+cy+d)=N의 정수해 ── */
function pairCount(
  a: number,
  b: number,
  c: number,
  d: number,
  N: number,
  positive = false,
  anyY = false,
  once = false,
) {
  const D = c - a;
  const us = span(1, Math.abs(N)).filter((v) => N % v === 0);
  return [...us, ...(positive ? [] : us.map((v) => -v))].filter((u) => {
    const w = N / u;
    return (
      (anyY || Number.isInteger((w - u - (d - b)) / D)) &&
      (!once || Math.abs(u) <= Math.abs(w))
    );
  }).length;
}

/* ── integers-splitting-a-symmetric-quartic: x^4+kx^3+mx^2+kx+1 ── */
function splitCounts(m: number) {
  const c = m - 2;
  const sums = (prod: number, pos = false) => {
    if (prod === 0) return new Set<number>();
    const ps = span(-Math.abs(prod), Math.abs(prod)).filter(
      (v) =>
        v &&
        prod % v === 0 &&
        v <= prod / v &&
        (!pos || (v > 0 && prod / v > 0)),
    );
    return new Set(ps.map((v) => v + prod / v));
  };
  const first = sums(c);
  const e = rootOf(-(m + 2));
  const all = new Set([...first, ...(e === undefined ? [] : [0])]);
  const both = e !== undefined && first.has(0);
  const orderedPairs =
    span(-Math.abs(c), Math.abs(c)).filter((v) => v && c % v === 0).length +
    (e === undefined ? 0 : e === 0 ? 1 : 2);
  const withZero = (s: Set<number>, ok: boolean) =>
    new Set([...s, ...(ok ? [0] : [])]).size;
  return { c, first, e, all, both, orderedPairs, withZero, sums };
}

/* ── sum-of-three-from-pair-sums ── */
function pairSumWrongs(a: number, b: number, c: number): Wrong[] {
  const N = (a + b) * (b + c) * (c + a);
  const out = a + b + c;
  const sets = triples(N);
  const good = sets.filter(
    ([u, v, w]) => u + v > w && (u + v + w) % 2 === 0,
  )[0];
  const list: Wrong[] = [
    [2 * out, "세 인수의 합 $2(a+b+c)$를 $2$로 나누지 않았다."],
    [a * b * c, "세 수의 합이 아니라 세 수의 곱 $abc$를 구했다."],
    ...sets
      .filter(([u, v, w]) => u + v <= w && (u + v + w) % 2 === 0)
      .map(([u, v, w]): Wrong => [
        (u + v + w) / 2,
        `작은 두 수의 합이 가장 큰 수보다 큰지 확인하지 않고 $${u}\\times ${v}\\times ${w}$를 골랐다.`,
      ]),
    ...(good
      ? ([
          [good[2], "가장 큰 인수를 $a+b+c$로 보았다."],
          [good[0], "가장 작은 인수를 $a+b+c$로 보았다."],
          [good[1], "가운데 인수를 $a+b+c$로 보았다."],
        ] as Wrong[])
      : []),
  ];
  return distinct(String(out), list);
}

export const x13: HighExpansion = {
  lesson: "HC10113",
  more: {
    /* ── 기본 ── */
    "quadratic-factor-of-a-cubic": more<[number, number, number]>({
      domain:
        "값이 0이 되는 정수 r은 ±1~3, 이차식인 인수 x²+px+k의 p는 -4~4, k는 ±1~6",
      when: "x²+px+k는 값이 0이 되는 정수가 없어 더 나눌 수 없다. 오답은 실제로 잘못 나눈 몫이고 f(x)를 나누지 않는다.",
      branch: "값이 0이 되는 수가 양수 / 음수",
      load: "삼차식의 계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(nonzero(3), span(-4, 4), nonzero(6)),
          "quadratic-factor-of-a-cubic",
        ),
      // HC10113 검토: 보기에 x=0, ±1을 넣어 값이 f의 값을 나누는지만 보아도 정답만 남는 조건은 뺀다. 넣어 보기로
      // 버릴 수 없는 오답이 둘 이상이어야 하고, 그 오답을 보기의 앞에 둔다.
      test: (r, p, k) =>
        (intRoot(C(1, p, k)) && "이차식이 더 나뉨") ||
        (!small(X.minus(r).times(C(1, p, k)), 20) && "계수가 큼") ||
        (quadWrongs(r, p, k).alive < 2 && "넣어 보기만으로 정답이 남음"),
      // x를 -x로 바꾸면 (x+r)(x²-px+k)이다.
      twin: (r, p, k) => least([r, p, k], [-r, -p, k]),
      same: (r, p, k) => [polyKey(X.minus(r).times(C(1, p, k)))],
      // 공개한 판의 «일차항의 계수의 부호를 반대로 썼다» · «빼야 할 수를 더하여 몫을 구했다»는 그 실수로 나눈 몫이
      // 아니다. 실제로 잘못 나눈 몫으로 다시 짓는다.
      patch: (item: HighCase, r: number, p: number, k: number) => ({
        ...item,
        wrong: quadWrongs(r, p, k).wrong,
      }),
      count: 5,
    }),
    "arrange-by-the-lower-degree-letter": more<
      [number, number, number, number]
    >({
      domain: "a, c는 ±1~5(서로 다름), b는 ±1~3",
      when: "x+a와 x+c가 달라야 공통인수가 하나로 정해진다.",
      branch: "차수가 낮은 문자의 계수가 양수 / 음수",
      load: "전개한 식의 계수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(3), nonzero(5))
            .filter(([a, , c]) => a !== c)
            .map(
              ([a, b, c]) =>
                [a, b, c, seat([a, b, c])] as [number, number, number, number],
            ),
          "arrange-by-the-lower-degree-letter",
        ),
      test: (a, b, c) =>
        !small(
          X.plus(a)
            .times(X.plus(P.v("y").times(b)).plus(c))
            .put("y", 1),
          20,
        ) && "계수가 큼",
      // y를 -y로 바꾸면 b의 부호만, x를 -x로 바꾸면 세 수의 부호가 모두 바뀐다.
      twin: (a, b, c) => least([a, Math.abs(b), c], [-a, Math.abs(b), -c]),
      same: (a, b, c) => [lines(0, a, b, c)],
      patch: (
        item: HighCase,
        a: number,
        b: number,
        c: number,
        under: number,
      ) => {
        const out = a + b - c;
        const list: Wrong[] = [
          [a + b + c, "$a+b-c$ 대신 $a+b+c$를 구했다."],
          [
            c + b - a,
            `$y$가 없는 부분 $(${X.plus(a).tex})(${X.plus(c).tex})$에서 공통인수를 $${X.plus(c).tex}$로 잘못 골라 $a=${c}$, $c=${a}$로 보았다.`,
          ],
          [
            a - b - c,
            `$y$가 들어 있는 항의 부호를 반대로 옮겨 $b=${-b}$로 보았다.`,
          ],
          [
            -a + b - c,
            `묶어 낸 일차식을 $${X.minus(a).tex}$로 써서 $a=${-a}$로 보았다.`,
          ],
        ];
        return signSafe({ ...item, wrong: distinct(String(out), list) }, under);
      },
      count: 5,
    }),
    "cubic-into-three-linear-factors": more<[number, number, number]>({
      domain: "a<b<c는 ±1~6의 서로 다른 정수, 하나는 ±1 또는 ±2",
      when: "값이 0이 되는 정수를 하나 찾아 나누면 남은 이차식이 다시 인수분해된다.",
      branch: "상수항이 양수 / 음수",
      load: "전개한 식의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(6)).filter(
            ([a, b, c]) =>
              a < b && b < c && [a, b, c].some((v) => Math.abs(v) <= 2),
          ),
          "cubic-into-three-linear-factors",
        ),
      test: (a, b, c) =>
        !small(X.plus(a).times(X.plus(b)).times(X.plus(c)), 40) && "계수가 큼",
      twin: (a, b, c) => least([a, b, c], [-c, -b, -a]),
      same: (a, b, c) => [polyKey(X.plus(a).times(X.plus(b)).times(X.plus(c)))],
      count: 5,
    }),
    "cubic-value-at-a-near-round-number": more<[number, number, number]>({
      domain:
        "(x+a)²(x+b)의 a는 ±1~3, b는 ±1~5(a와 다름), x+a가 20, 30, 50, 100이 되는 x",
      when: "x+a가 계산하기 쉬운 수이고 x는 양수이다.",
      branch: "더하여 간단한 수가 됨 / 빼어 간단한 수가 됨",
      load: "값 1,100,000 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(5), [20, 30, 50, 100])
            .filter(([a, b]) => a !== b)
            .map(([a, b, T]) => [T - a, a, b] as [number, number, number]),
          "cubic-value-at-a-near-round-number",
        ),
      test: (v, a, b) => (v + a) ** 2 * (v + b) > 1_100_000 && "값이 큼",
      // 대입하는 수만 다른 것은 같은 인수분해이다. 평행이동한 식((x-1)²(x-2)와 (x-3)²(x-4))은 x+a를 같은 수로
      // 만들면 같은 곱이 되므로 두 상수의 차로도 막는다(HC10113 검토).
      twin: (_v, a, b) => [sqlin(a, b), `tr:${b - a}`],
      same: (_v, a, b) => [sqlin(a, b)],
      count: 5,
    }),
    "explain-quartic-by-two-trials": more<[number, number, number, number]>({
      domain:
        "먼저 대입하는 정수 r은 ±1, 다른 정수 s는 ±2~4 또는 -r, 남은 이차식 x²+px+k의 p는 -3~3, k는 ±1~6",
      when: "남은 이차식은 값이 0이 되는 정수가 없다. 해설이 먼저 쓰는 정수(절댓값이 1인 것)가 r이다.",
      branch: "두 정수의 부호가 같음 / 다름",
      load: "사차식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            [1, -1],
            [2, 3, 4, -2, -3, -4, -1, 1],
            span(-3, 3),
            nonzero(6),
          ).filter(([r, s]) => r !== s),
          "explain-quartic-by-two-trials",
        ),
      test: (r, s, p, k) => {
        const G = C(1, p, k);
        const rs = [r, s].sort((u, v) => u - v);
        const first = Math.abs(rs[0]) === 1 ? rs[0] : rs[1];
        return (
          (intRoot(G) && "이차식이 더 나뉨") ||
          (first !== r && "해설의 차례와 다름") ||
          (!small(X.minus(r).times(X.minus(s)).times(G), 30) && "계수가 큼")
        );
      },
      twin: (r, s, p, k) => least([r, s, p, k], [-r, -s, -p, k]),
      same: (r, s, p, k) => [
        polyKey(
          X.minus(r)
            .times(X.minus(s))
            .times(C(1, p, k)),
        ),
      ],
      // HC10113 검토: 어느 정수를 먼저 찾아도 되는 것을 대안에 적고, 빠진 차수가 없는 식에는 «빠진 차수를 0으로
      // 채우지 않음»의 오류를 쓰지 않는다. 남은 이차식이 더 나뉘지 않음은 상수항의 약수를 넣은 값으로 보인다.
      patch: (item: HighCase, r: number, s: number, p: number, k: number) => {
        const G = C(1, p, k);
        const H = X.minus(s).times(G);
        const F = X.minus(r).times(H);
        const ds = span(1, Math.abs(k))
          .filter((v) => k % v === 0)
          .flatMap((v) => [v, -v]);
        let out = remark(
          item,
          0,
          2,
          `조립제법의 나머지가 $0$인지 살펴도 되고, 값이 $0$이 되는 다른 정수 $${s}$를 먼저 찾아 $${X.minus(s).tex}$가 인수임을 보여도 된다.`,
        );
        out = remark(
          out,
          1,
          2,
          `몫의 계수를 문자로 놓고 비교하여도 되고, $${X.minus(s).tex}$로 먼저 나누어 몫 $${X.minus(r).times(G).tex}$를 얻어도 된다.`,
        );
        if (!hasGap(F))
          out = remark(
            out,
            1,
            3,
            "조립제법에서 곱한 값을 더하지 않고 빼어 몫의 계수가 틀렸다.",
          );
        out = remark(
          out,
          2,
          2,
          `처음 식에 두 정수를 모두 대입하고 두 일차식의 곱으로 나누어도 되며, $${X.minus(s).tex}$로 먼저 나누었다면 몫에 $x=${r}$을 넣어 같은 이차식 $${G.tex}$를 얻는다.`,
        );
        if (hasGap(H))
          out = remark(
            out,
            2,
            3,
            "몫을 다시 나눌 때 빠진 차수의 자리를 $0$으로 채우지 않았다.",
          );
        return remark(
          out,
          3,
          0,
          `$${G.tex}$의 값이 $0$이 되는 정수는 상수항 $${k}$의 약수이다. ${ds.map((v) => `$x=${v}$`).join(", ")}을 넣은 값은 차례로 ${ds.map((v) => `$${valueAt(G, v)}$`).join(", ")}이고, 모두 $0$이 아니므로 $${G.tex}=0$을 만족시키는 정수가 없다. 따라서 이 이차식은 계수가 정수인 일차식으로 더 나눌 수 없다.`,
        );
      },
      count: 5,
    }),
    "choose-the-letter-to-arrange": more<[number, number]>({
      domain: "(x+ky)(x²-p²)의 k는 ±1~3, p는 1~9",
      when: "y에 대하여 일차식, x에 대하여 삼차식이다.",
      branch: "차수가 낮은 문자의 계수가 양수 / 음수",
      load: "p는 9 이하",
      each: () =>
        spread(grid(nonzero(3), span(1, 9)), "choose-the-letter-to-arrange"),
      // y를 y의 배수로 바꾸어도(k만 다름) 풀이가 같다(HC10113 검토 — 공개한 (x-y)(x²-9)와 (x-2y)(x²-9)). 남는 열쇠는
      // p이다.
      twin: (_k, p) => `p:${p}`,
      same: (k, p) => [kp(k, p)],
      // 대안의 풀이도 발문이 묻는 «그 문자를 고른 까닭»을 말해야 만점이다.
      // 재검토 41~45: 기준 1이 허용한 «x에 대하여 정리하고 두 항씩 묶는» 풀이가 기준 2 · 3에서 점수를 잃었다. 기준 4의
      // 부분 점수는 무엇이 빠졌는지를 적는다.
      patch: (item: HighCase, k: number, p: number) => {
        const L = `x${k === 1 ? "+" : k === -1 ? "-" : sgn(k)}y`;
        let out = remark(
          item,
          0,
          2,
          "$x$에 대하여 정리하고 두 항씩 묶어도 되며, 이때는 두 항씩 묶으면 공통인수가 생기는 까닭으로 그 방법을 고른 것을 말해야 한다.",
        );
        out = remark(
          out,
          1,
          2,
          `$y$가 없는 항을 먼저 묶어도 된다. $x$에 대하여 정리하고 두 항씩 묶어 $x^2(${L})-${p * p}(${L})$로 나타내도 이 기준의 점수를 준다.`,
        );
        out = remark(
          out,
          2,
          2,
          `$x=${-k}y$를 대입한 값이 $0$임을 이용하여도 된다. 두 항씩 묶은 $x^2(${L})-${p * p}(${L})$에서 $${L}$로 묶어 $(${L})(x^2-${p * p})$를 얻어도 이 기준의 점수를 준다.`,
        );
        return remark(
          out,
          3,
          1,
          "제곱의 차는 인수분해했으나 주어진 식 전체의 인수분해로 쓰지 않았다.",
        );
      },
      count: 5,
    }),

    /* ── 응용 ── */
    "two-letter-quadratic-into-two-lines": more<
      [number, number, number, number, number]
    >({
      domain: "x+ay+b, x+cy+d에서 a<c는 ±1~3, b, d는 ±1~5",
      when: "a와 c가 달라 두 일차식이 하나로 정해진다.",
      branch: "두 계수의 부호가 같음 / 다름",
      load: "전개한 식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(5), nonzero(3), nonzero(5))
            .filter(([a, , c]) => a < c)
            .map(
              (v) =>
                [...v, seat(v)] as [number, number, number, number, number],
            ),
          "two-letter-quadratic-into-two-lines",
        ),
      test: (a, b, c, d) => {
        const Y = P.v("y");
        const F = X.plus(Y.times(a))
          .plus(b)
          .times(X.plus(Y.times(c)).plus(d));
        return !small(F.put("y", 1), 30) && "계수가 큼";
      },
      twin: (a, b, c, d) => lines(a, b, c, d),
      same: (a, b, c, d) => [lines(a, b, c, d)],
      patch: (
        item: HighCase,
        a: number,
        b: number,
        c: number,
        d: number,
        under: number,
      ) => {
        const out = a * d - b * c;
        const list: Wrong[] = [
          [a * d + b * c, "$ad-bc$ 대신 $ad+bc$를 구했다."],
          [
            -out,
            `$a<c$를 보지 않고 두 일차식의 차례를 바꾸어 $a=${c}$, $b=${d}$, $c=${a}$, $d=${b}$로 놓았다.`,
          ],
          [a * b - c * d, "한 일차식 안의 두 수끼리 곱하여 $ab-cd$를 구했다."],
          [
            a * c - b * d,
            "$y$의 계수끼리, 상수항끼리 곱하여 $ac-bd$를 구했다.",
          ],
          [
            a + d - b - c,
            "$ad$와 $bc$를 곱하지 않고 더하여 $(a+d)-(b+c)$를 구했다.",
          ],
        ];
        return signSafe({ ...item, wrong: distinct(String(out), list) }, under);
      },
      count: 5,
    }),
    "cyclic-square-expression-from-gaps": more<[number, number, number]>({
      domain: "a-b=p, b-c=k에서 p, k는 ±1~6, p+k는 0이 아님",
      when: "a-c=p+k가 0이 아니어야 값이 0이 아니다.",
      branch: "두 차의 부호가 같음 / 다름",
      load: "값의 절댓값 400 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6))
            .filter(([p, k]) => p + k !== 0)
            .map(([p, k]) => [p, k, seat([p, k])] as [number, number, number]),
          "cyclic-square-expression-from-gaps",
        ),
      test: (p, k) => Math.abs(p * k * (p + k)) > 400 && "값이 큼",
      // 세 수의 이웃한 차가 같으면(배수 · 순서 · 부호를 지움) 같은 문항이다.
      twin: (p, k) => gapsOf(p, k),
      same: (p, k) => [gapsOf(p, k)],
      patch: (item: HighCase, p: number, k: number, under: number) => {
        const out = p * k * (p + k);
        const list: Wrong[] = [
          [-out, "주어진 식을 $(a-b)(b-c)(c-a)$로 잘못 인수분해하였다."],
          [
            p * k * (p - k),
            `$a-c$를 $(a-b)-(b-c)$로 보아 $${p - k}$로 계산했다.`,
          ],
          [p * k, "세 인수 가운데 $a-c$를 빠뜨리고 $(a-b)(b-c)$만 계산했다."],
          [p * k * p * k, "$a-c$를 $(a-b)(b-c)$로 보았다."],
          [2 * (p + k), "세 인수를 곱하지 않고 더했다."],
        ];
        return signSafe({ ...item, wrong: distinct(String(out), list) }, under);
      },
      count: 3,
    }),
    "symmetric-quartic-by-reciprocal": more<[number, number]>({
      domain: "a<b는 -5~5(±2가 아님)",
      when: "x²±2x+1은 완전제곱식이라 정수를 대입해 인수가 나오므로 뺀다.",
      branch: "두 계수의 부호가 같음 / 다름",
      load: "a, b의 절댓값 5 이하",
      each: () =>
        spread(
          grid(span(-5, 5), span(-5, 5)).filter(
            ([a, b]) => a < b && ![a, b].some((v) => Math.abs(v) === 2),
          ),
          "symmetric-quartic-by-reciprocal",
        ),
      twin: (a, b) => rq(a, b, 1),
      same: (a, b) => [rq(a, b, 1)],
      // HC10113 검토(막는 흠): 두 계수의 합이 0이면 공개한 틀이 x³의 계수가 빠진 자리에 «(x+1/x)»를 남기고 t의
      // 이차식을 «t²-2t»로 쓴다. 그 두 글을 바로잡는다(공개한 판에는 합이 0인 조건이 없다).
      patch: (item: HighCase) =>
        retext(
          retext(
            item,
            "\\dfrac{1}{x^2}\\left(x+\\dfrac{1}{x}\\right)",
            "\\dfrac{1}{x^2}",
          ),
          "괄호 안의 식은 $t^2-2t",
          "괄호 안의 식은 $t^2-2",
        ),
      count: 5,
    }),
    "square-based-box-from-volume": more<[number, number, number]>({
      domain: "(x+a)²(x+b)의 a는 ±1~4, b는 ±1~5(a와 다름), 높이 h는 2~12",
      when: "밑면의 한 변의 길이 h-b+a가 양수이다.",
      branch: "밑면의 한 변이 높이보다 긺 / 짧음",
      load: "밑면의 넓이 400 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(5), span(2, 12)).filter(([a, b]) => a !== b),
          "square-based-box-from-volume",
        ),
      test: (a, b, h) =>
        (h - b + a <= 0 && "길이가 양수가 아님") ||
        ((h - b + a) ** 2 > 400 && "값이 큼"),
      // 높이만 다른 것은 같은 인수분해이다. 평행이동한 식((x+1)²(x+4)와 (x+2)²(x+5))은 높이를 맞추면 밑면이 같으므로
      // 두 상수의 차로도 막는다(HC10113 검토).
      twin: (a, b) => [sqlin(a, b), `tr:${b - a}`],
      same: (a, b) => [sqlin(a, b)],
      count: 5,
    }),
    "rational-zero-of-a-cubic": more<[number, number, number, number]>({
      domain:
        "kx-m의 k는 2~4, m은 ±1~5(k와 서로소, k의 배수가 아님), 이차식 x²+px+c의 p는 -3~3, c는 ±1~5",
      when: "x²+px+c는 값이 0이 되는 유리수가 없다. m/k는 정수가 아니어서 정수로는 값이 0이 되지 않는다.",
      branch: "값이 0이 되는 분수가 양수 / 음수",
      load: "삼차식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([2, 3, 4], nonzero(5), span(-3, 3), nonzero(5)).filter(
            ([k, m]) => gcd(k, m) === 1,
          ),
          "rational-zero-of-a-cubic",
        ),
      // HC10113 검토: 남은 이차식이 더 나뉘지 않는 까닭을 완전제곱 꼴(늘 양수)로 보이므로, 그렇게 보일 수 있는
      // 이차식(4c-p²>0)만 쓴다.
      test: (k, m, p, c) =>
        (intRoot(C(1, p, c)) && "이차식이 더 나뉨") ||
        (!small(C(k, -m).times(C(1, p, c)), 30) && "계수가 큼") ||
        (4 * c - p * p <= 0 && "이차식이 늘 양수가 아님"),
      twin: (k, m, p, c) => least([k, m, p, c], [k, -m, -p, c]),
      same: (k, m, p, c) => [polyKey(C(k, -m).times(C(1, p, c)))],
      // HC10113 검토: 최고차항의 계수가 4이면 분모가 2인 분수도 후보이다(일차식 px-m의 p는 계수의 약수). 몫을 구하는
      // 기준의 부분 점수가 만점과 같았다. 일차식으로 바로 나눈 풀이는 공통인수를 옮기는 기준에서도 받는다.
      patch: (item: HighCase, k: number, m: number, p: number, c: number) => {
        const [L, G] = [C(k, -m), C(1, p, c)];
        const lead = span(2, k)
          .filter((v) => k % v === 0)
          .map((v) => `$${v}$`)
          .join(" 또는 ");
        let out = remark(
          item,
          0,
          0,
          `계수가 정수인 일차식 $px-m$이 인수라면, 다른 인수와 최고차항의 계수끼리 곱하여 $${k}$가 되므로 $p$는 $${k}$의 약수이고, 상수항끼리 곱하여 $${-m * c}$가 되므로 $m$은 상수항 $${-m * c}$의 약수이다. 이때 $x=\\dfrac{m}{p}$에서 값이 $0$이다. 정수로는 값이 $0$이 되지 않으므로 분모가 ${lead}이고 분자가 상수항의 약수인 분수를 대입한다.`,
        );
        out = remark(
          out,
          2,
          1,
          "일차식으로 나누는 식을 세웠으나 몫의 계수 가운데 하나를 잘못 구했다.",
        );
        out = remark(
          out,
          3,
          2,
          `두 인수의 곱을 전개하여 확인하여도 된다. $${L.tex}$로 바로 나누어 몫 $${G.tex}$를 얻었으면 공통인수를 옮기지 않아도 이 기준의 점수를 준다.`,
        );
        // 재검토 96 · 100: 일차항이 없으면 완전제곱 꼴로 고칠 것이 없어 «x²+3=x²+3»이 되었다.
        return reline(
          out,
          4,
          p === 0
            ? `$x^2$은 $0$ 이상이므로 $${G.tex}$는 늘 양수이고, 값이 $0$이 되는 유리수가 없어 이 이차식은 더 나눌 수 없다.`
            : `$${G.tex}=${squareForm(p, c)}$는 늘 양수이므로 값이 $0$이 되는 유리수가 없고, 이 이차식은 더 나눌 수 없다.`,
        );
      },
      count: 5,
    }),
    "isosceles-from-cyclic-products": more<[number, number]>({
      domain:
        "밑변 b와 같은 두 변 a가 피타고라스 수(밑변의 반, 높이, a)인 이등변삼각형",
      when: "높이가 자연수여서 넓이가 정수이다. 2a>b.",
      branch: "밑변이 다른 변보다 긺 / 짧음",
      load: "둘레 120 이하",
      each: () =>
        [
          [18, 41],
          [24, 37],
          [48, 25],
          [40, 29],
          [14, 25],
          [42, 29],
          [30, 17],
        ] as [number, number][],
      // 닮은 삼각형(세 변을 같은 배로 늘인 것)은 같은 문항이다. 높이를 구하는 직각삼각형이 같으면(7, 24, 25의 두
      // 다리 가운데 어느 쪽을 밑변의 반으로 쓰든) 넓이와 같은 두 변이 같으므로 같은 문항이다(HC10113 검토).
      twin: (b, a) => [`${b / gcd(a, b)}:${a / gcd(a, b)}`, rightKey(b, a)],
      // HC10113 검토: 기준 1에서 b에 대하여 정리하는 풀이를 받았으므로 그 뒤의 묶음도 기준 2의 대안에 적는다.
      patch: (item: HighCase) =>
        remark(
          item,
          1,
          2,
          "$a=c$를 대입한 값이 $0$임을 이용하여 인수를 찾아도 되고, 앞에서 $b$에 대하여 정리했으면 $(a-c)b^2+(a^2-c^2)b+ac(a-c)=(a-c)\\{b^2+(a+c)b+ac\\}=(a-c)(a+b)(b+c)$로 묶어도 된다.",
        ),
      // 둘레 120 이하에서 공개한 판(3, 4, 5 · 5, 12, 13 · 8, 15, 17)과 다른 직각삼각형은 넷(7, 24, 25 · 20, 21, 29 ·
      // 9, 40, 41 · 12, 35, 37)뿐이고, 갈래의 상한(절반) 안에서 셋까지 고를 수 있다.
      count: 3,
    }),

    /* ── 심화하 ── */
    "statements-on-a-cubic-with-parameter": more<
      [number, number, number, number, number]
    >({
      domain:
        "늘 인수인 x-r의 r은 ±1~3, 완전제곱식의 t는 1~3, ㄱ의 참 · 거짓, ㄴ의 k는 ±1~8, ㄷ의 개수는 1~3",
      when: "옳은 것이 하나 이상이다. 오답은 참인 묶음이 아닌 묶음을 진술마다 어떻게 거꾸로 읽었는지로 적는다.",
      branch: "두 조건의 상수가 겹침 / 모두 다름",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), [1, 2, 3], [0, 1], nonzero(8), [1, 2, 3]),
          "statements-on-a-cubic-with-parameter",
        ),
      // r=t=3이면 공개한 검산이 x²의 계수를 하나 바꾼 식도 같은 판단으로 읽는다(변조 시험이 찾은 조건) — 쓰지 않는다.
      // ㄴ의 k와 ㄷ의 개수는 하나 키우면 그 진술의 참 · 거짓이 바뀌는 값만 쓴다(발문의 수가 답을 정하게).
      test: (r, t, _good, K, N) => {
        const m = t * t;
        const splits = (k: number) => rootOf(k * k - 4 * m) !== undefined;
        const count = new Set(
          [frac(2 * t), frac(-2 * t), frac(-(r * r + m), r)].map((v) => num(v)),
        ).size;
        return (
          (Math.abs(r * t * t) > 30 && "계수가 큼") ||
          (r === 3 && t === 3 && "변조를 못 가림") ||
          (splits(Math.sign(K) * (Math.abs(K) + 1)) === splits(K) &&
            "ㄴ의 k를 바꾸어도 같음") ||
          (count !== N && count !== N + 1 && "ㄷ의 개수를 바꾸어도 같음")
        );
      },
      // x를 -x로 바꾸면 r과 k의 부호가 바뀐다. 다항식(r, t)이 같으면 진술의 수만 바꾼 문항이다(HC10113 검토 — 공개한
      // 판과 다항식 · ㄱ · ㄷ이 같고 ㄴ의 k만 다른 문항이 있었다).
      twin: (r, t, good, K, N) => [
        least([r, t, good, K, N], [-r, t, good, -K, N]),
        `poly:${least([r, t], [-r, t])}`,
      ],
      patch: (
        item: HighCase,
        r: number,
        t: number,
        good: number,
        K: number,
        N: number,
      ) => {
        const m = t * t;
        const splits = rootOf(K * K - 4 * m) !== undefined;
        const third = frac(-(r * r + m), r);
        const count = new Set(
          [frac(2 * t), frac(-2 * t), third].map((v) => num(v)),
        ).size;
        const ok = [good === 1, splits, count === N];
        const why = statementWhy(r, t, good, K, N);
        const boxed = rebox(item, ok, [r, t, good, K, N]);
        return {
          ...boxed,
          wrong: (boxed.wrong ?? []).map(([label]): Wrong => {
            const chosen = String(label).split(", ");
            const text = ["ㄱ", "ㄴ", "ㄷ"]
              .map((name, i) => (chosen.includes(name) !== ok[i] ? why[i] : ""))
              .filter(Boolean)
              .join(" ");
            return [label, text];
          }),
        };
      },
      // 다항식이 공개한 판과 다른 것만 쓰면(HC10113 검토) 갈래의 상한 안에서 하나만 남는다. 채우지 않는다.
      count: 1,
    }),
    "constant-that-splits-into-two-lines": more<
      [number, number, number, number]
    >({
      domain: "x+ay+p, x+cy+q에서 a<c는 ±1~3, p, q는 ±1~5",
      when: "a와 c가 달라 p, q가 하나로 정해진다.",
      branch: "두 상수항의 부호가 같음 / 다름",
      load: "전개한 식의 계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(5), nonzero(3), nonzero(5)).filter(
            ([a, , c]) => a < c,
          ),
          "constant-that-splits-into-two-lines",
        ),
      test: (a, b, c, d) => {
        const Y = P.v("y");
        // 두 상수항을 맞바꾼 짝은 k가 같다. y의 계수를 하나 늘리거나 부호를 바꾼 식이 그 짝이면 발문의 y의 계수가
        // 답을 정하지 못한다.
        const [y, swapped] = [c * b + a * d, c * d + a * b];
        return (
          (!small(
            X.plus(Y.times(a))
              .plus(b)
              .times(X.plus(Y.times(c)).plus(d))
              .put("y", 1),
            30,
          ) &&
            "계수가 큼") ||
          ((swapped === Math.sign(y) * (Math.abs(y) + 1) || swapped === -y) &&
            "y의 계수를 바꾸어도 k가 같음")
        );
      },
      twin: (a, b, c, d) => lines(a, b, c, d),
      same: (a, b, c, d) => [lines(a, b, c, d)],
      count: 5,
    }),
    "skew-symmetric-quartic": more<[number, number]>({
      domain: "(x²+px-1)(x²+kx-1)에서 p<k는 ±1~6",
      when: "p, k가 0이면 x²-1이 더 나뉘어 두 이차식의 곱이 하나로 정해지지 않는다.",
      branch: "두 일차항의 계수의 부호가 같음 / 다름",
      load: "p, k의 절댓값 6 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6)).filter(([p, k]) => p < k),
          "skew-symmetric-quartic",
        ),
      twin: (p, k) => rq(p, k, -1),
      same: (p, k) => [rq(p, k, -1)],
      // 늘리지 않는다: 답 ac+b+d=pk-2가 발문 식의 x²의 계수와 같아 풀지 않고 읽힌다(공개한 판에도 있는 흠 —
      // 보고서에 적는다). 정답이 발문에 나오는 조건을 거르면 남는 조건이 없다.
      count: 0,
    }),
    "gaps-from-a-cyclic-product": more<[number]>({
      domain: "N=pq(p+q)(p, q는 1~8)의 값 가운데 200 이하",
      when: "자연수 p, q가 있다.",
      branch: "버리는 후보가 있음 / 후보가 모두 맞음",
      load: "N 200 이하",
      each: () =>
        spread(
          [
            ...new Set(
              grid(span(1, 8), span(1, 8)).map(([p, q]) => p * q * (p + q)),
            ),
          ]
            .filter((N) => N <= 200)
            .map((N) => [N] as [number]),
          "gaps-from-a-cyclic-product",
        ),
      // 두 차의 짝을 같은 배로 늘인 것(N의 세제곱 배)은 같은 문항이다.
      twin: (N) =>
        grid(span(1, 30), span(1, 30))
          .filter(([p, q]) => p * q * (p + q) === N)
          .map(([p, q]) => gaps(p, q))
          .sort()
          .join("|"),
      same: (N) =>
        grid(span(1, 30), span(1, 30))
          .filter(([p, q]) => p * q * (p + q) === N)
          .map(([p, q]) => gaps(p, q)),
      // 공개한 판의 갈래(«순서쌍이 둘 이상 / 하나»)는 p=q일 때만 «하나»여서 늘릴 수 없다. 풀이가 실제로 갈리는 곳은
      // 약수인 후보 p 가운데 q가 없는 것을 버리는지이다.
      patch: (item: HighCase, N: number) => {
        const top = Math.max(...span(1, 40).filter((p) => p * (p + 1) <= N));
        const reject = span(1, top)
          .filter((p) => N % p === 0)
          .some((p) => !span(1, 40).some((q) => p * q * (p + q) === N));
        return {
          ...item,
          branch: reject ? "버리는 후보가 있음" : "후보가 모두 맞음",
        };
      },
      // 늘리지 않는다: 후보가 모두 맞는 N이 공개한 판의 둘(6, 30) 밖에 없어 «버리는 후보가 있음» 갈래가 상한(절반)에
      // 걸린다.
      count: 0,
    }),
    "cubic-values-that-are-squares": more<[number, number, number]>({
      domain: "(n+a)²(n+b)의 a는 1~5, b는 -6~6(0과 a가 아님), 상한 M은 30~150",
      when: "n+a는 0이 아니다. 알맞은 n이 둘 이상이다. M+1이 알맞은 수여서 상한을 하나 늘리면 개수가 바뀐다.",
      branch: "남은 일차식의 상수항이 양수 / 음수",
      load: "M 150 이하",
      each: () =>
        spread(
          grid(span(30, 150), span(1, 5), span(-6, 6)).filter(
            ([, a, b]) => b !== 0 && b !== a,
          ),
          "cubic-values-that-are-squares",
        ),
      test: (M, _a, b) =>
        (span(1, 40).filter((k) => k * k >= 1 + b && k * k <= M + b).length <
          2 &&
          "알맞은 n이 적음") ||
        (rootOf(M + 1 + b) === undefined && "상한을 늘려도 개수가 같음"),
      // 상한만 다른 것은 같은 문항이다. 알맞은 n의 목록은 남는 인수 n+b만으로 정해지므로(HC10113 검토 — 남는 인수가
      // 모두 n-2인 두 문항과 공개한 문항) b가 같으면 같은 문항이다.
      twin: (_M, a, b) => [sqlin(a, b), `b:${b}`],
      same: (_M, a, b) => [sqlin(a, b)],
      // 재검토 123~125: 기준 2의 부분 점수가 만점의 내용과 같았다. 무엇이 빠졌는지를 적는다.
      patch: (item: HighCase, _M: number, a: number) =>
        remark(
          item,
          1,
          1,
          `몫은 인수분해했으나 $f(n)$을 $(n+${a})^2$과 일차식의 곱으로 쓰지 않았다.`,
        ),
      // 공개한 판은 남는 인수의 상수항이 양수인 것이 넷이라, 상한(절반)을 지키려면 음수인 것을 셋 더해야 한다(b를
      // -6까지 넓혔다).
      count: 3,
    }),

    /* ── 심화중 ── */
    "integer-pairs-from-two-lines": more<
      [number, number, number, number, number, number]
    >({
      domain:
        "x+ay+b, x+cy+d에서 a<c는 ±1~3, b, d는 ±1~4, 두 일차식의 곱 N은 2~24",
      when: "우변 N-bd와 N-2bd가 0이 아니다(오답의 계산에 쓴다).",
      branch:
        "모든 약수의 짝에서 정수를 얻음 / 일부 약수의 짝에서만 정수를 얻음",
      load: "N 24 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(4), nonzero(3), nonzero(4), span(2, 24))
            .filter(([a, , c]) => a < c)
            .map(
              (v) =>
                [...v, seat(v)] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
          "integer-pairs-from-two-lines",
        ),
      // HC10113 검토: 답이 0인 조건은 해설이 «짝은 이고»로 깨지므로 뺀다.
      test: (a, b, c, d, N) =>
        ((N - b * d === 0 || N - 2 * b * d === 0) && "우변이 0") ||
        (pairCount(a, b, c, d, N) === 0 && "순서쌍이 없음"),
      // 두 일차식이 같으면 우변의 수만 다른 문항이다. 곱 N과 정수를 얻는 약수의 짝이 같으면 푸는 일이 같다(HC10113
      // 검토 — 둘 다 uv=16이고 짝마다 순서쌍이 하나씩인 두 문항).
      twin: (a, b, c, d, N) => [
        lines(a, b, c, d),
        `uv:${N}:${span(1, N)
          .filter((v) => N % v === 0)
          .flatMap((v) => [v, -v])
          .filter((u) => Number.isInteger((N / u - u - (d - b)) / (c - a)))
          .join(",")}`,
      ],
      same: (a, b, c, d) => [lines(a, b, c, d)],
      // 공개한 판의 «약수의 짝을 겹쳐 세었다 · 하나 빠뜨렸다»는 그 값에 이르는 잘못이 아니다. 실제로 그렇게 센 값으로
      // 다시 짓는다.
      patch: (
        item: HighCase,
        a: number,
        b: number,
        c: number,
        d: number,
        N: number,
        under: number,
      ) => {
        const out = pairCount(a, b, c, d, N);
        const list: Wrong[] = [
          [pairCount(a, b, c, d, N, true), "양의 약수의 짝만 생각했다."],
          [
            pairCount(a, b, c, d, N, false, true),
            "$y$가 정수인지 확인하지 않고 약수의 짝을 모두 세었다.",
          ],
          [
            pairCount(a, b, c, d, N, true, true),
            "양의 약수의 짝만 생각하고 $y$가 정수인지도 확인하지 않았다.",
          ],
          [
            pairCount(a, b, c, d, N - b * d),
            `좌변에 $${b * d}$를 더해 두 일차식의 곱으로 고치면서 우변에는 더하지 않았다.`,
          ],
          [
            pairCount(a, b, c, d, N - 2 * b * d),
            `두 일차식의 곱으로 고칠 때 우변에 $${b * d}$를 더하지 않고 빼었다.`,
          ],
          [
            pairCount(a, b, c, d, N, false, false, true),
            "두 인수의 값을 맞바꾼 짝을 같은 것으로 보아 절댓값이 작은 쪽이 앞인 짝만 세었다.",
          ],
        ];
        // HC10113 검토: 두 상수항이 같으면 «두 인수의 차에서 0을 뺀 수»가 된다.
        return aim(
          {
            ...retext(item, "두 인수의 차에서 $0$을 뺀 수가", "두 인수의 차가"),
            wrong: distinct(
              String(out),
              list.filter(([v]) => Number(v) > 0),
            ),
          },
          under,
        );
      },
      count: 5,
    }),
    "sum-of-three-from-pair-sums": more<[number, number, number, number]>({
      domain: "세 자연수 a<b<c는 1~7",
      when: "크기와 홀짝의 조건을 모두 만족시키는 약수의 조합이 하나뿐이다.",
      branch: "홀짝으로 한 번 더 가림 / 크기의 조건만으로 정해짐",
      load: "곱 N 1,000 이하",
      each: () =>
        spread(
          grid(span(1, 7), span(1, 7), span(1, 7))
            .filter(([a, b, c]) => a < b && b < c)
            .map((v) => [...v, seat(v)] as [number, number, number, number]),
          "sum-of-three-from-pair-sums",
        ),
      test: (a, b, c) => (a + b) * (b + c) * (c + a) > 1000 && "값이 큼",
      // 세 수를 같은 배로 늘인 것은 같은 문항이다.
      twin: (a, b, c) => {
        const g = gcd(gcd(a, b), c);
        return `${a / g},${b / g},${c / g}`;
      },
      // 새 구조 «합과 두 수씩의 합의 곱»(`x13extra.ts`)과 같은 세 수를 쓰지 않는다.
      same: (a, b, c) => {
        const g = gcd(gcd(a, b), c);
        return [`ps:${a / g},${b / g},${c / g}`];
      },
      patch: (item: HighCase, a: number, b: number, c: number, under: number) =>
        aim({ ...item, wrong: pairSumWrongs(a, b, c) }, under),
      count: 5,
    }),
    "primes-of-a-palindromic-number": more<[number, number]>({
      domain:
        "(x²+px+1)(x²+kx+1)에 x=10을 넣은 다섯 자리 수(각 자리 숫자 0~9), 0≤p≤k, p+k는 0이 아님",
      when: "p+k와 pk+2가 한 자리 수여야 계수가 각 자리의 숫자이다.",
      branch: "두 이차식에 모두 일차항이 있음 / 한 이차식에 일차항이 없음",
      load: "다섯 자리 수",
      each: () =>
        spread(
          grid(span(0, 9), span(0, 9)).filter(
            ([p, k]) => p <= k && p + k > 0 && p + k <= 9 && p * k + 2 <= 9,
          ),
          "primes-of-a-palindromic-number",
        ),
      // HC10113 검토: 한 이차식이 x²+2x+1(=121=11²)이면 해설이 완전제곱식을 그대로 두고, 두 이차식이 같으면 소인수가
      // 적어 «서로 다른 소인수의 합»이 뜻을 잃는다(11⁴).
      test: (p, k) =>
        ((p === 2 || k === 2) && "완전제곱식인 인수") ||
        (p === k && "두 인수가 같음"),
      // 한 이차식에 일차항이 없으면(x²+1) 가운데 숫자가 늘 2이고 101과 다른 인수의 곱으로 똑같이 풀린다(공개한 판에
      // 둘 있다) — 같은 문항으로 본다.
      twin: (p, k) => (p === 0 ? "p0" : rq(p, k, 1)),
      same: (p, k) => [rq(p, k, 1)],
      // 늘리지 않는다: 위의 둘을 빼면 남는 조건은 (1, 4) · (1, 5) · (1, 6) · (1, 7)이고 모두 «두 이차식에 모두 일차항이
      // 있음» 갈래인데, 공개한 판이 그 갈래에 이미 셋이라 하나를 더하면 갈래의 상한(절반)을 넘는다(보고서에 적는다).
      count: 0,
    }),
    "ratio-from-a-homogeneous-cubic": more<[number, number, number, number]>({
      domain:
        "x=py의 p는 5~7, 남은 이차식 x²+axy+by²의 a, b는 1~3, y는 1~3이고 x-y=(p-1)y",
      when: "남은 이차식의 계수가 모두 양수여서 양수 x, y에서 0이 되지 않는다.",
      branch: "두 수의 홀짝이 같음 / 다름",
      load: "답 500 이하",
      each: () =>
        spread(
          grid([5, 6, 7], span(1, 3), span(1, 3), span(1, 3)).map(
            ([p, a, b, y]) =>
              [p, a, b, (p - 1) * y] as [number, number, number, number],
          ),
          "ratio-from-a-homogeneous-cubic",
        ),
      test: (p, _a, _b, d) =>
        (p * p + 1) * (d / (p - 1)) ** 2 > 500 && "값이 큼",
      // 두 수를 같은 배로 늘인 것(d만 다름)과 남은 이차식만 다른 것은 같은 문항이다. 답은 x:y=p:1로 정해진다.
      twin: (p) => `${p}`,
      // 답(x:y=p:1)이 공개한 판과 겹치지 않는 p가 하나뿐이다.
      count: 1,
    }),
    "natural-pairs-on-a-cubic-relation": more<[number, number, number]>({
      domain: "(x+ky)(x²-p²)=N의 k는 1~3, p는 1~5, N은 20~240(4씩)",
      when: "자연수인 순서쌍이 하나 이상 있다.",
      branch: "순서쌍이 둘 이상 / 하나",
      load: "N 240 이하",
      each: () =>
        spread(
          grid(
            span(1, 3),
            span(1, 5),
            span(5, 60).map((v) => 4 * v),
          ),
          "natural-pairs-on-a-cubic-relation",
        ),
      twin: (k, p) => kp(k, p),
      same: (k, p) => [kp(k, p)],
      // HC10113 검토: 부분 점수가 만점과 같은 기준(문자를 골라 정리함 · 한 경우의 y)을 «한 것과 빠진 것»으로 적고,
      // 값이 하나뿐인데 쓴 «차례로»를 지운다.
      patch: (item: HighCase) => {
        let out = remark(
          item,
          0,
          1,
          "$y$에 대하여 정리하려 했으나 $y$의 계수나 $y$가 없는 부분을 잘못 모았다.",
        );
        out = remark(
          out,
          3,
          1,
          "각 $x$에서 $y$를 구하는 식을 세웠으나 $y$가 자연수인 경우를 모두 고르지 못했다.",
        );
        // 값이 하나뿐이면 «차례로»를 지운다.
        return retext(
          out,
          /의 값은 차례로 (\$[^$]*\$)이므로/,
          "의 값은 $1이므로",
        );
      },
      count: 5,
    }),

    /* ── 심화상 ── */
    "ordered-triples-from-one-added": more<[number, number]>({
      domain: "M은 11~99, N=M+1을 2 이상의 세 자연수의 곱으로 나타낼 수 있다",
      when: "세 수가 모두 같은 조합(N이 세제곱수)은 놓는 차례가 하나뿐이라 공개한 판의 풀이(3가지 · 6가지)와 맞지 않아 뺀다.",
      branch: "같은 수가 있는 조합이 있음 / 세 수가 모두 다름",
      load: "순서쌍 60개 이하",
      each: () =>
        spread(
          span(11, 99).map((M) => [M, seat([M])] as [number, number]),
          "ordered-triples-from-one-added",
        ),
      test: (M) =>
        (!triples(M + 1).length && "조합이 없음") ||
        (triples(M + 1).some(([u, v, w]) => u === v && v === w) &&
          "세 수가 같음") ||
        (!triples(M + 1).some(([u, v, w]) => u !== v && v !== w) &&
          "세 수가 모두 다른 조합이 없음") ||
        (ordered(M + 1, 2) > 60 && "값이 큼"),
      twin: (M) => `${M}`,
      // 공개한 판의 «인수가 1인 조합을 함께 세었다 · 조합 하나를 빠뜨렸다 · 겹쳐 세었다»(±3, +6)는 그렇게 센 값이
      // 아니다. 실제로 그렇게 센 값으로 다시 짓는다.
      patch: (item: HighCase, M: number, under: number) => {
        const N = M + 1;
        const sets = triples(N);
        const twin = sets.filter(([u, v, w]) => u === v || v === w);
        const free = sets.filter(([u, v, w]) => u !== v && v !== w);
        const out = ordered(N, 2);
        const list: Wrong[] = [
          [
            sets.length,
            "세 수를 놓는 차례를 생각하지 않고 곱의 조합의 수만 세었다.",
          ],
          ...(twin.length
            ? [
                [
                  6 * sets.length,
                  "두 수가 같은 조합도 놓는 차례를 $6$가지로 세었다.",
                ] as Wrong,
              ]
            : []),
          ...(twin.length && free.length
            ? [
                [
                  6 * free.length,
                  "두 수가 같은 조합을 빠뜨리고 세 수가 모두 다른 조합만 세었다.",
                ] as Wrong,
              ]
            : []),
          [
            ordered(N, 1),
            "$x+1$, $y+1$, $z+1$ 가운데 $1$이 있어도 되는 것으로 보아 인수가 $1$인 경우도 세었다.",
          ],
          ...(triples(M).length
            ? [
                [
                  ordered(M, 2),
                  `좌변을 세 일차식의 곱으로 고치면서 우변에 $1$을 더하지 않아 $${M}$을 세 수의 곱으로 나타내었다.`,
                ] as Wrong,
              ]
            : []),
          ...(triples(M - 1).length
            ? [
                [
                  ordered(M - 1, 2),
                  `$(x+1)(y+1)(z+1)$이 좌변보다 $1$ 작다고 보아 우변에서 $1$을 빼어 $${M - 1}$을 세 수의 곱으로 나타내었다.`,
                ] as Wrong,
              ]
            : []),
          ...(free.length
            ? [
                [
                  3 * twin.length + 3 * free.length,
                  "세 수가 모두 다른 조합도 놓는 차례를 $3$가지로 세었다.",
                ] as Wrong,
              ]
            : []),
        ];
        return aim(
          {
            ...item,
            wrong: distinct(
              String(out),
              list.filter(([v]) => Number(v) > 0),
            ),
          },
          under,
        );
      },
      // 늘리지 않는다: 세 수가 모두 다른 조합만 있는 N은 답이 6으로 같아 답의 상한(셋째)에 걸리고, 남는 «같은 수가
      // 있는 조합이 있음» 갈래는 공개한 판이 이미 절반을 채웠다.
      count: 0,
    }),
    "integers-splitting-a-symmetric-quartic": more<[number, number]>({
      domain: "x²의 계수 m은 -30~30(2가 아님)",
      when: "구하는 정수 k의 절댓값이 40 이하이다.",
      branch:
        "상수항이 음수인 경우가 없음 / 두 경우에서 같은 정수가 나옴 / 두 경우의 정수가 겹치지 않음",
      load: "k의 절댓값 40 이하",
      each: () =>
        spread(
          span(-30, 30)
            .filter((m) => m !== 2)
            .map((m) => [m, seat([m])] as [number, number]),
          "integers-splitting-a-symmetric-quartic",
        ),
      test: (m) => Math.abs(m - 2) + 1 > 40 && "값이 큼",
      twin: (m) => `${m}`,
      // 공개한 판의 «정수가 되지 않는 짝을 함께 세었다 · 약수의 짝을 일부 빠뜨렸다 · 겹쳐 세었다»(±2, +3)는 그렇게 센
      // 값이 아니다. 실제로 그렇게 센 값으로 다시 짓는다.
      patch: (item: HighCase, m: number, under: number) => {
        const s = splitCounts(m);
        const out = s.all.size;
        const list: Wrong[] = [
          ...(s.e !== undefined && !s.both
            ? [[s.first.size, "상수항이 모두 $-1$인 경우를 빠뜨렸다."] as Wrong]
            : []),
          ...(s.both
            ? [
                [
                  out + 1,
                  "두 경우에서 함께 나온 $k=0$을 두 번 세었다.",
                ] as Wrong,
              ]
            : []),
          [
            s.orderedPairs,
            "$k$의 값이 아니라 두 이차식의 일차항의 계수의 순서쌍 $(p, q)$의 개수를 세었다.",
          ],
          ...(s.c > 0
            ? [
                [
                  s.withZero(s.sums(s.c, true), s.e !== undefined),
                  "$pq$가 양수일 때 두 수가 모두 음수인 짝을 빠뜨렸다.",
                ] as Wrong,
              ]
            : []),
          [
            s.withZero(s.sums(m), s.e !== undefined),
            `$x^2$의 계수를 비교할 때 $2$를 빼지 않고 $pq=${m}$으로 보았다.`,
          ],
          [
            s.withZero(s.sums(m + 2), s.e !== undefined),
            `$x^2$의 계수를 비교할 때 $pq-2=${m}$으로 보아 $pq=${m + 2}$로 놓았다.`,
          ],
          [
            s.withZero(s.first, rootOf(m + 2) !== undefined),
            `상수항이 모두 $-1$인 경우에서 $-p^2-2=${m}$을 $p^2=${m + 2}$로 옮겼다.`,
          ],
        ];
        return aim(
          {
            ...item,
            wrong: distinct(
              String(out),
              list.filter(([v]) => Number(v) > 0),
            ),
          },
          under,
        );
      },
      // 늘리지 않는다: 실제로 그렇게 센 오답 값이 작은 수에 몰려(대부분 2 · 4) 서로 다른 오답 넷을 거의 못 짓는다.
      count: 0,
    }),
    "two-equal-integers-from-a-cycle": more<[number, number]>({
      domain: "같은 두 수 t는 ±1~5, 나머지 수 u는 ±1~8(t와 다름)",
      when: "남은 이차식이 0이 되는 정수가 없어 세 정수가 하나로 정해진다(검산이 다시 찾는다).",
      branch: "남은 이차식이 0이 되는 실수가 없음 / 0이 되는 수가 정수가 아님",
      load: "곱의 절댓값 200 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(8)).filter(([t, u]) => t !== u),
          "two-equal-integers-from-a-cycle",
        ),
      // HC10113 검토: 합과 곱이 맞는 세 정수가 (t, t, u) 하나뿐이면 첫째 등식(돌려 쓴 식이 0)을 지워도 답이 같다.
      // 합과 곱이 같은 다른 세 정수가 있어 첫째 등식이 그것을 거르는 조건만 쓴다.
      test: (t, u) =>
        (Math.abs(t * t * u) > 200 && "값이 큼") ||
        (sumProduct(2 * t + u, t * t * u).length < 2 &&
          "첫째 등식이 쓰이지 않음"),
      // 세 수를 같은 배로 늘이거나 부호를 모두 바꾼 것은 같은 문항이다.
      twin: (t, u) => {
        const g = gcd(t, u) * Math.sign(t);
        return `${t / g},${u / g}`;
      },
      // 합이 0이면 공개한 틀이 «0-2t», «t²(0-2t)»로 쓴다.
      patch: (item: HighCase, t: number, u: number) =>
        2 * t + u === 0
          ? retext(retext(item, "$0-2t$", "$-2t$"), "t^2(0-2t)=", "-2t^3=")
          : item,
      count: 5,
    }),
    "all-triples-on-a-cyclic-cube-expression": more<[number]>({
      domain: "pq(p+q)(3c+p+2q)의 값(p, q, c는 자연수) 가운데 300 이하",
      when: "a>b>c인 세 자연수가 하나 이상 있다.",
      branch: "순서쌍이 둘 이상 / 하나",
      load: "N 300 이하",
      each: () =>
        spread(
          [
            ...new Set(
              grid(span(1, 8), span(1, 8), span(1, 30)).map(
                ([p, q, c]) => p * q * (p + q) * (3 * c + p + 2 * q),
              ),
            ),
          ]
            .filter((N) => N <= 300)
            .map((N) => [N] as [number]),
          "all-triples-on-a-cyclic-cube-expression",
        ),
      // 세 수를 같은 배로 늘인 순서쌍은 같은 문항이다.
      twin: (N) =>
        grid(span(1, 20), span(1, 20), span(1, 60))
          .filter(([p, q, c]) => p * q * (p + q) * (3 * c + p + 2 * q) === N)
          .map(([p, q, c]) => {
            const t = [c + q + p, c + q, c];
            const g = gcd(gcd(t[0], t[1]), t[2]);
            return t.map((v) => v / g).join(",");
          })
          .sort()
          .join("|"),
      count: 5,
    }),
    "prove-cubic-has-no-integer-factor": more<[number, number]>({
      // 상수항이 공개한 판(2~6)과 달라야 하므로 20까지 넓힌다. «같은 계수가 나옴» 갈래는 c=rs(r+s) 꼴(12, 20)뿐이다.
      domain: "x³+Kx+c의 K는 ±1~8, c는 7~20",
      when: "상수항의 약수를 넣은 값이 모두 0이 아니다.",
      branch: "서로 다른 약수에서 같은 계수가 나옴 / 약수마다 다른 계수가 나옴",
      load: "c 20 이하",
      each: () =>
        spread(
          grid(span(-8, 8), span(2, 20)),
          "prove-cubic-has-no-integer-factor",
        ),
      // HC10113 검토: x의 항이 없는 식(K=0)은 «x의 계수를 k로 바꾼 식»이라는 발문과 맞지 않는다.
      test: (K, c) =>
        (intRoot(C(1, 0, K, c)) && "정수에서 0이 됨") ||
        (K === 0 && "x의 항이 없음"),
      // 뒤 물음의 답(k의 목록)과 앞 물음에서 넣는 약수는 상수항만으로 정해진다(HC10113 검토 — 상수항이 6인 두 문항과
      // 공개한 x³+x+6). 상수항이 같으면 같은 문항이다.
      twin: (K, c) => [`${K},${c}`, `c:${c}`],
      same: (K, c) => [polyKey(C(1, 0, K, c))],
      // HC10113 검토: «모두 0이 아니므로 인수분해되지 않는다»는 결론을 약수를 넣는 기준의 만점에 넣고, 부분 점수가
      // 만점과 같던 계수의 식 기준을 «한 것과 빠진 것»으로 적는다.
      patch: (item: HighCase) => {
        const [crit, line] = [item.steps[1], item.steps[2]];
        if (typeof crit === "string" || typeof line !== "string")
          throw Error(
            "prove-cubic-has-no-integer-factor 해설의 꼴이 다릅니다.",
          );
        const merged = remark(item, 1, 0, `${crit[0]} ${line}`);
        const out = remark(
          reline(
            merged,
            2,
            "이제 $x$의 계수를 $k$로 바꾼 식이 인수분해되는 $k$를 찾는다.",
          ),
          3,
          1,
          "약수 $r$에 대하여 $r^3+kr$과 상수항의 합이 $0$인 식을 세웠으나 $k$에 대하여 풀지 못했다.",
        );
        return remark(
          out,
          1,
          1,
          "약수를 대입하여 값을 구했으나 모두 $0$이 아니어서 인수분해되지 않는다는 결론을 쓰지 않았다.",
        );
      },
      count: 3,
    }),
  },
  extra: x13Extra,
};
