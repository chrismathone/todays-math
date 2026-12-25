/**
 * HC10225 절댓값을 포함한 일차부등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 얇은 칸에 둔다. `args`는 비우고 `more`로 조건을 고른다.
 * 절댓값이 둘인 식(가까운 점 · 거리의 합과 일차식 · 점이 문자인 거리의 합 · 무게가 다른 거리의 합), 계수가 문자인
 * 식, 정수해의 개수, 해의 끝점, 활용을 다룬다. 이차부등식의 결과와 해의 조건 · 제한된 범위 · 연립이차부등식 ·
 * 근의 위치(HC10226 · HC10228~HC10232)는 풀이 · 오답 · 채점 기준 어디에도 쓰지 않는다.
 *
 * 검산(check)은 인쇄된 부등식을 `solve`로 다시 풀고(문자가 있으면 값을 넣어 가며) 정수를 센다. 해설에 있어야 하는
 * 중간값은 해의 끝점이나 문자의 범위의 끝이다(발문의 수를 하나 바꾸면 달라진다).
 */
import { matches, n, pieceOf, res, type Sum } from "../check";
import { inspectSpec } from "../family";
import { spec, template, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { caseLines, countT, union, type Pw } from "./inequalities/abs";
import { integers, solve, type Region as Found } from "./inequalities/check";
import { errorFault, shownWrong, wrongFault } from "./inequalities/explain";
import {
  F,
  fv,
  ints,
  lin,
  meet,
  join,
  num,
  ordered,
  regionT,
  rs,
  single,
  strict,
  total,
  type Rel,
} from "./inequalities/kit";

const ABS = "m1-02-02-c1";
const POINT = "m1-04-01-c1";
const ABS_SPLIT = "h1-02-07-c2";
const SOLVE = "h1-02-23-c2";
const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";

const PLACES = span(0, 4);
const INSIDE = ["<", "\\le"] as const;
/** 앞에서 n개 */
const few = <T>(list: readonly T[], k = 300) => list.slice(0, k);

/* ── 검산 쪽 도구 ─────────────────────────────────────────────────────────── */

/** 해의 끝점들 */
const endsOf = (r: Found) =>
  r.flatMap((iv) => [iv.lo?.v, iv.hi?.v].filter((v) => !!v)) as Sum[];
/* ── 저작 쪽 도구 ─────────────────────────────────────────────────────────── */

/** 정수들의 합의 수식 `-2-1+1+2=0`(0은 뺀다). 더할 것이 둘 이상이어야 계산이 된다. */
function addT(z: readonly number[]): string {
  const w = z.filter((v) => v);
  return `${w.map((v, i) => (i && v >= 0 ? `+${v}` : `${v}`)).join("")}=${total(w)}`;
}
/** 0이 아닌 수가 둘 이상인가(합의 수식이 계산이 되는가) */
const summable = (z: readonly number[]) => z.filter((v) => v).length >= 2;
/** 정수 목록을 읽는 글 «$-2$, $-1$, $0$» */
const listT = (z: readonly number[]) => z.map((v) => `$${v}$`).join(", ");
/** 같은 값을 걷고 정답과 다른 오답만 */
const distinct = (v: number, list: readonly (readonly [number, string])[]) =>
  list.filter(([w], i) => w !== v && list.findIndex(([u]) => u === w) === i);

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** |x-a|+|x-b| (<, ≤) x+c 를 만족시키는 정수의 개수 */
const sumUnderLine = spec({
  key: "two-abs-sum-under-line-integer-count",
  format: "단답형",
  difficulty: "응용",
  title: "두 절댓값의 합이 일차식보다 작은 정수해의 개수",
  ability: "calculation",
  plan: "두 절댓값 안의 식이 0이 되는 점으로 세 범위를 나누어 범위마다 일차부등식을 풀고, 해를 합쳐 정수를 센다.",
  why: "세 범위에서 일차부등식을 풀고 범위와의 공통부분을 모으면 된다.",
  concepts: [1],
  pre: [ABS_SPLIT, SOLVE, SYSTEM],
  prompt: `부등식 $@$를 만족시키는 정수 $x$의 개수를 구하시오.`,
  args: [],
  more: {
    domain: "두 점 a<b는 -6~12(거리 1~8), 일차식의 상수 c는 -5~12, 부등호 <, ≤",
    when: "좌변의 기울기가 오른쪽 끝에서 2라 해는 막힌 한 범위이다. a+c≥1이어야 오른쪽 범위에도 해가 있다.",
    branch: "왼쪽 끝이 첫 범위의 정수 / 첫 범위의 분수 / 가운데 범위",
    load: "정수 열여섯 이하",
    each: () =>
      few(
        spread(
          grid(span(-6, 4), span(1, 8), span(-5, 12), INSIDE)
            .map(
              ([a, d, c, r]) =>
                [a, a + d, c, r] as [number, number, number, Rel],
            )
            .filter(([a, , c]) => a + c >= 1),
          "x25-sum-line",
        ),
      ),
    // x를 x+t로 옮기면 두 점은 t만큼 줄고 c는 t만큼 는다 — 남는 것은 두 점의 거리와 a+c이다.
    twin: (a: number, b: number, c: number, rel: Rel) =>
      `${b - a}|${a + c}|${rel}`,
    count: 5,
  },
  make(a: number, b: number, c: number, rel: Rel) {
    const f: Pw = {
      terms: [
        [1, 1, -a],
        [1, 1, -b],
      ],
    };
    const lines = caseLines(f, rel, { terms: [], m: 1, c });
    const r = union(lines);
    const z = ints(r);
    if (r.length !== 1 || !r[0].lo || !r[0].hi || z.length < 3 || z.length > 16)
      throw Error("정수가 셋~열여섯이 아닙니다.");
    const L = r[0].lo.v;
    return {
      branch:
        L >= a
          ? "왼쪽 끝이 가운데 범위"
          : Number.isInteger(L)
            ? "왼쪽 끝이 첫 범위의 정수"
            : "왼쪽 끝이 첫 범위의 분수",
      slots: [`|${lin(1, -a)}|+|${lin(1, -b)}|${rs(rel)}${lin(1, c)}`],
      answer: `$${z.length}$`,
      steps: [
        `절댓값 안의 식은 $x=${a}$, $x=${b}$에서 $0$이 되므로 $${lines.map((l) => l.piece.label).join("$, $")}$의 세 범위로 나눈다.`,
        ...lines.map((l) => l.text),
        `세 범위의 해를 합치면 ${regionT(r)}이고, 정수 $x$는 ${countT(z[0], z[z.length - 1])}개이다.`,
      ],
    };
  },
  check([text]) {
    const r = solve([text]);
    return res(integers(r).length, endsOf(r));
  },
});

/** 활용: 두 막대의 길이의 합과 긴 막대의 길이가 각각 기준과의 차 안에 들 때의 자연수 x 의 합 */
const twoRods = spec({
  key: "two-rods-tolerance-natural-sum",
  format: "객관식",
  difficulty: "응용",
  title: "두 오차 조건을 함께 만족시키는 막대의 길이",
  ability: "problem_solving",
  plan: "두 조건을 각각 |2x+d-S|≤t, |x+d-L|≤u로 세워 풀고, 두 범위의 공통부분에서 자연수를 더한다.",
  why: "절댓값 부등식 둘을 바로 풀어 공통부분을 잡으면 된다.",
  concepts: [2, 3],
  pre: [ABS, CHAIN, SYSTEM],
  prompt: `길이가 $x\\,\\mathrm{cm}$인 막대 하나와 그보다 $@\\,\\mathrm{cm}$ 긴 막대 하나를 만든다. 두 막대의 길이의 합과 $@\\,\\mathrm{cm}$의 차가 $@\\,\\mathrm{cm}$ 이하이고, 긴 막대의 길이와 $@\\,\\mathrm{cm}$의 차가 $@\\,\\mathrm{cm}$ 이하가 되도록 할 때, 가능한 자연수 $x$의 값의 합은?`,
  args: [],
  more: {
    domain:
      "길이의 차 d는 1~5, 합의 기준 S는 12~40, 허용 차 t는 1~9, 긴 막대의 기준 L은 5~25, 허용 차 u는 1~4, 정답 자리 0~4",
    when: "두 범위가 겹치고 공통부분에 자연수가 둘 이상이다. 한 조건만 쓴 범위는 공통부분보다 넓다.",
    branch:
      "공통부분의 아래 끝 · 위 끝이 어느 조건에서 오는가와, 합의 조건의 끝이 분수인가",
    load: "자연수 여덟 이하",
    each: () =>
      few(
        spread(
          grid(
            span(1, 5),
            span(12, 40),
            span(1, 9),
            span(5, 25),
            span(1, 4),
            PLACES,
          ).filter(([d, S, t, L, u]) => {
            if (L <= d || S <= 2 * d) return false;
            // 두 범위의 자연수(공개 · 오답을 짓기 전에 수로만 걸러 둔다)
            const [a1, b1] = [
              Math.max(1, Math.ceil((S - d - t) / 2)),
              Math.floor((S - d + t) / 2),
            ];
            const [a2, b2] = [Math.max(1, L - d - u), L - d + u];
            const [lo, hi] = [Math.max(a1, a2), Math.min(b1, b2)];
            const k = hi - lo + 1;
            return k >= 2 && k <= 8 && b1 - a1 + 1 > k && b2 - a2 + 1 > k;
          }),
          "x25-rods",
        ),
        800,
      ),
    twin: (d: number, S: number, t: number, L: number, u: number) =>
      `${S - d}|${t}|${L - d}|${u}`,
    count: 5,
  },
  make(d: number, S: number, t: number, L: number, u: number, under: number) {
    const nat = single("\\ge", 1);
    const r1 = meet(
      single("\\ge", F(S - d - t, 2)),
      single("\\le", F(S - d + t, 2)),
    );
    const r2 = meet(single("\\ge", L - d - u), single("\\le", L - d + u));
    const both = meet(meet(r1, r2), nat);
    const z = ints(both);
    if (z.length < 2 || z.length > 8)
      throw Error("자연수가 둘~여덟이 아닙니다.");
    const z1 = ints(meet(r1, nat));
    const z2 = ints(meet(r2, nat));
    if (z1.length <= z.length || z2.length <= z.length)
      throw Error("한 조건만으로 같은 범위가 됩니다.");
    const V = total(z);
    const lowFrom =
      fv(F(S - d - t, 2)) >= L - d - u ? "합의 조건" : "긴 막대의 조건";
    const highFrom =
      fv(F(S - d + t, 2)) <= L - d + u ? "합의 조건" : "긴 막대의 조건";
    const sumOf = (
      w: readonly number[],
      why: string,
    ): [number, string] | null =>
      summable(w)
        ? [total(w), `${why} 자연수 ${listT(w)}의 합을 $${addT(w)}$로 구했다.`]
        : null;
    const e1 = `$${num(F(S - d - t, 2))}\\le x\\le ${num(F(S - d + t, 2))}$`;
    const e2 = `$${L - d - u}\\le x\\le ${L - d + u}$`;
    const unionZ = ints(meet(join(r1, r2), nat));
    // 합의 조건에서 2로 나누지 않은 범위
    const noHalf = ints(
      meet(
        meet(meet(single("\\ge", S - d - t), single("\\le", S - d + t)), r2),
        nat,
      ),
    );
    // 긴 막대의 길이를 x로 본 범위
    const noD = ints(
      meet(meet(r1, meet(single("\\ge", L - u), single("\\le", L + u))), nat),
    );
    // «이하»를 «보다 작다»로 읽어 두 조건의 등호를 뺀 범위
    const open = ints(
      meet(
        meet(
          meet(single(">", F(S - d - t, 2)), single("<", F(S - d + t, 2))),
          meet(single(">", L - d - u), single("<", L - d + u)),
        ),
        nat,
      ),
    );
    const lo = Math.max(fv(F(S - d - t, 2)), L - d - u, 1);
    const hi = Math.min(fv(F(S - d + t, 2)), L - d + u);
    const list = [
      sumOf(
        open,
        `«차가 ${t} 이하», «차가 ${u} 이하»를 «보다 작다»로 읽어 등호를 빼고`,
      ),
      ...(Number.isInteger(lo)
        ? []
        : [
            sumOf(
              [Math.floor(lo), ...z],
              `아래 끝 $${num(F(S - d - t, 2))}$보다 크거나 같은 가장 작은 자연수를 $${Math.floor(lo)}$로 잡아`,
            ),
          ]),
      ...(Number.isInteger(hi)
        ? []
        : [
            sumOf(
              [...z, Math.ceil(hi)],
              `위 끝 $${num(F(S - d + t, 2))}$보다 작거나 같은 가장 큰 자연수를 $${Math.ceil(hi)}$로 잡아`,
            ),
          ]),
      sumOf(z1, `긴 막대의 조건을 빠뜨리고 ${e1}만 보아`),
      sumOf(z2, `합의 조건을 빠뜨리고 ${e2}만 보아`),
      sumOf(
        unionZ,
        `두 조건 가운데 하나만 맞아도 된다고 보아 ${e1} 또는 ${e2}에서`,
      ),
      sumOf(
        noHalf,
        `두 막대의 길이의 합을 $x+${d}$로 보아 $${S - d - t}\\le x\\le ${S - d + t}$와 ${e2}의 공통부분에서`,
      ),
      sumOf(
        noD,
        `긴 막대의 길이를 $x$로 보아 $${L - u}\\le x\\le ${L + u}$와 ${e1}의 공통부분에서`,
      ),
    ].filter((w): w is [number, string] => !!w);
    const wrong: Wrong[] = ordered(V, distinct(V, list), under);
    return {
      // 합의 조건의 끝이 분수이면 그 끝에서 자연수를 올림 · 내림해 잡는 판단이 하나 더 든다.
      branch: `아래 끝은 ${lowFrom}, 위 끝은 ${highFrom}, ${(S - d - t) % 2 ? "분수인 끝" : "정수인 끝"}`,
      slots: [d, S, t, L, u],
      answer: `$${V}$`,
      steps: [
        `두 막대의 길이의 합은 $x+(x+${d})=${lin(2, d)}$이므로 첫째 조건은 $|${lin(2, d - S)}|\\le ${t}$이다.`,
        `$-${t}\\le ${lin(2, d - S)}\\le ${t}$에서 각 변에 $${S - d}$를 더하고 $2$로 나누면 ${e1}이다.`,
        `긴 막대의 길이는 $${lin(1, d)}$이므로 둘째 조건은 $|${lin(1, d - L)}|\\le ${u}$이고, $-${u}\\le ${lin(1, d - L)}\\le ${u}$에서 ${e2}이다.`,
        `두 범위의 공통부분은 ${regionT(meet(r1, r2))}이고, 이 범위의 자연수 ${listT(z)}의 합은 $${addT(z)}$이다.`,
      ],
      wrong,
    };
  },
  check([d, S, t, L, u]) {
    const c1 = `|2x+(${d})-(${S})|\\le ${t}`;
    const c2 = `|x+(${d})-(${L})|\\le ${u}`;
    const z = integers(solve([c1, c2, "x\\ge 1"]));
    return res(
      z.reduce((s, v) => s + v, 0),
      endsOf(solve([c1])),
      endsOf(solve([c2])),
    );
  },
});

/* ── 심화하 ───────────────────────────────────────────────────────────── */

/** lo/a (r) x (r) hi/a 의 정수의 개수(a>0) */
function coefCount(a: number, r: Rel, lo: number, hi: number) {
  const [from, to] = strict(r)
    ? [Math.floor(lo / a) + 1, Math.ceil(hi / a) - 1]
    : [Math.ceil(lo / a), Math.floor(hi / a)];
  return Math.max(0, to - from + 1);
}
/** |ax+q| (r) k 의 정수가 N개인 자연수 a(1~|q|+k+1). 그 너머는 x=0 하나뿐이다. */
const coefHits = (q: number, k: number, r: Rel, N: number) =>
  span(1, k + Math.abs(q) + 1).filter(
    (a) => coefCount(a, r, -k - q, k - q) === N,
  );

/** |ax+q| ≤ k (a 는 자연수)를 만족시키는 정수가 N 개인 a 의 합 */
const letterCoefficient = spec({
  key: "letter-coefficient-integer-count-sum",
  format: "객관식",
  difficulty: "심화하",
  title: "x의 계수가 문자인 절댓값 부등식의 정수해의 개수",
  ability: "reasoning",
  plan: "|ax+q|≤k를 이어 쓴 부등식으로 바꾸어 a로 나누고, a가 커질수록 줄어드는 범위에서 정수를 세어 개수가 N인 a를 모은다.",
  why: "범위의 두 끝이 모두 a에 따라 바뀌어, a마다 아래 끝과 위 끝의 정수를 따로 따져야 한다.",
  concepts: [2],
  pre: [ABS, CHAIN, SOLVE],
  prompt: `부등식 $@$를 만족시키는 정수 $x$가 $@$개가 되도록 하는 모든 자연수 $a$의 값의 합은?`,
  args: [],
  more: {
    domain:
      "상수항 q는 ±1~6, 비교하는 수 k는 |q|+1~16, 부등호 <, ≤, 정수의 개수 N은 2~8, 정답 자리 0~4",
    when: "|q|<k여야 두 끝의 부호가 달라 a가 커질수록 범위가 줄어든다(개수가 늘지 않는다). N인 a가 둘 이상이다.",
    branch: "개수가 N인 a가 둘 / 셋 / 넷 이상",
    load: "a 여덟 이하까지 센다",
    each: () =>
      few(
        spread(
          grid(nonzero(6), span(2, 16), INSIDE, span(2, 8), PLACES).filter(
            ([q, k, rel, N]) => {
              if (Math.abs(q) >= k) return false;
              const hit = coefHits(q, k, rel, N);
              return hit.length >= 2 && Math.max(...hit) + 1 <= 8;
            },
          ),
          "x25-letter-coef",
        ),
        800,
      ),
    twin: (q: number, k: number, rel: Rel, N: number) =>
      `${Math.abs(q)}|${k}|${rel}|${N}`,
    count: 5,
  },
  make(q: number, k: number, rel: Rel, N: number, under: number) {
    const A = k + Math.abs(q) + 1;
    const countAt = (a: number, r: Rel, lo: number, hi: number) =>
      ints(
        meet(single(r === "<" ? ">" : "\\ge", F(lo, a)), single(r, F(hi, a))),
      ).length;
    const as = (pred: (a: number) => boolean) => span(1, A).filter(pred);
    const hit = as((a) => countAt(a, rel, -k - q, k - q) === N);
    if (hit.length < 2 || Math.max(...hit) >= A)
      throw Error("a가 둘 이상이 아닙니다.");
    const last = Math.max(...hit) + 1;
    if (last > 8) throw Error("a를 여덟까지 세어야 합니다.");
    const V = total(hit);
    const other: Rel = rel === "<" ? "\\le" : "<";
    const toggled = as((a) => countAt(a, other, -k - q, k - q) === N);
    const signSlip = as((a) => countAt(a, rel, -k + q, k + q) === N);
    const noZero = as((a) => countAt(a, rel, -k - q, k - q) - 1 === N);
    const upper = as(
      (a) =>
        ints(meet(single("\\ge", 0), single(rel, F(k - q, a)))).length === N,
    );
    const extraEnd = as((a) => countAt(a, rel, -k - q, k - q) + 1 === N);
    const make = (w: number[], why: string): [number, string] | null =>
      summable(w)
        ? [
            total(w),
            `${why} $a$를 ${listT(w)}로 보아 합을 $${addT(w)}$로 구했다.`,
          ]
        : null;
    const lo = -k - q;
    const hi = k - q;
    // 검토 msg_aaa5dff023b0 의 5: «하나 더(덜) 세어»에는 어느 정수를 왜 더(덜) 세었는지를 적는다. 자연스러운 까닭(등호의
    // 착각 · 끝을 반올림 · x=0 을 빠뜨림)이 없으면 그 보기를 쓰지 않는다.
    const moreWhy = (a: number): string | null => {
      for (const [e, up] of [
        [hi, true],
        [lo, false],
      ] as const) {
        const v = e / a;
        if (Number.isInteger(v) && strict(rel))
          return `등호가 없는데 끝 $x=${v}$를 넣어`;
        const t = up ? Math.ceil(v) : Math.floor(v);
        // 위 끝이 ○.5 이면 반올림해 올라간다(0.5 → 1).
        if (
          !Number.isInteger(v) &&
          (Math.abs(t - v) < 0.5 || (up && Math.abs(t - v - 0.5) < 1e-9))
        )
          return `끝 $${num(F(e, a))}$를 반올림해 $x=${t}$까지 넣어`;
      }
      return null;
    };
    const lessWhy = (a: number): string => {
      for (const e of [hi, lo]) {
        const v = e / a;
        if (Number.isInteger(v) && !strict(rel))
          return `등호가 있는데 끝 $x=${v}$를 빼고`;
      }
      return "$x=0$을 빠뜨리고";
    };
    const lastWhy = moreWhy(last);
    const minWhy = moreWhy(Math.min(...hit));
    const list = [
      make(
        toggled,
        `부등호에 등호가 ${strict(rel) ? "없는데 넣어" : "있는데 빼고"} 세어`,
      ),
      make(
        signSlip,
        `각 변에 $${-q}$를 더해야 할 것을 $${q}$를 더해 $${-k + q}${rs(rel)}ax${rs(rel)}${k + q}$로 세어`,
      ),
      make(noZero, `$x=0$을 빠뜨리고 세어 실제 개수가 $${N}+1=${N + 1}$인`),
      make(
        upper,
        `음이 아닌 정수만 세어 $0\\le x${rs(rel)}\\dfrac{${hi}}{a}$에서`,
      ),
      // 실제 개수가 1 인 a 는 끝없이 이어져(x=0 하나) 합이 없다. 둘 이상일 때만 쓴다.
      ...(N - 1 >= 2 && extraEnd.every((a) => moreWhy(a))
        ? [
            make(
              extraEnd,
              // 등호가 있는 부등식에는 «등호가 없는 끝»이 없으므로, 그 a 들에서 실제로 일어난 까닭만 적는다.
              `${[
                extraEnd.some((a) => moreWhy(a)!.includes("반올림"))
                  ? "범위의 끝을 반올림하"
                  : "",
                extraEnd.some((a) => moreWhy(a)!.includes("등호가 없는데"))
                  ? "등호가 없는 끝을 넣"
                  : "",
              ]
                .filter(Boolean)
                .join("거나 ")
                .replace(/하$/, "해")
                .replace(
                  /넣$/,
                  "넣어",
                )} 정수를 하나 더 세어 실제로는 정수가 $${N - 1}$개인`,
            ),
          ]
        : []),
      // 경계의 a 하나에서 정수를 하나 덜 · 더 센 잘못(까닭을 적는다)
      ...(countAt(last, rel, -k - q, k - q) === N - 1 && lastWhy
        ? [
            make(
              [...hit, last],
              `$a=${last}$일 때 ${lastWhy} 정수를 $${N}$개로 보고`,
            ),
          ]
        : []),
      ...(hit.length >= 3
        ? [
            make(
              hit.slice(0, -1),
              `$a=${Math.max(...hit)}$일 때 ${lessWhy(Math.max(...hit))} 정수를 $${N - 1}$개로 세어 빼고`,
            ),
          ]
        : []),
      ...(hit.length >= 3 && minWhy
        ? [
            make(
              hit.slice(1),
              `$a=${Math.min(...hit)}$일 때 ${minWhy} 정수를 $${N + 1}$개로 세어 빼고`,
            ),
          ]
        : []),
    ].filter((w): w is [number, string] => !!w);
    const wrong = ordered(V, distinct(V, list), under);
    const rows = span(1, last).map((a) => {
      const z = ints(
        meet(
          single(rel === "<" ? ">" : "\\ge", F(lo, a)),
          single(rel, F(hi, a)),
        ),
      );
      return `$a=${a}$일 때 $${num(F(lo, a))}${rs(rel)}x${rs(rel)}${num(F(hi, a))}$이므로 ${z.length ? countT(z[0], z[z.length - 1]) : "$0$"}개`;
    });
    return {
      branch:
        hit.length >= 4
          ? "개수가 N인 a가 넷 이상"
          : hit.length === 3
            ? "개수가 N인 a가 셋"
            : "개수가 N인 a가 둘",
      slots: [`|ax${q > 0 ? "+" : ""}${q}|${rs(rel)}${k}`, N],
      answer: `$${V}$`,
      steps: [
        `$${k}>0$이므로 주어진 부등식은 $-${k}${rs(rel)}ax${q > 0 ? "+" : ""}${q}${rs(rel)}${k}$, 곧 $${lo}${rs(rel)}ax${rs(rel)}${hi}$이다.`,
        `$a$가 자연수이므로 각 변을 $a$로 나누면 $\\dfrac{${lo}}{a}${rs(rel)}x${rs(rel)}\\dfrac{${hi}}{a}$이고, 두 끝의 부호가 달라 $a$가 커질수록 범위가 줄어든다. 곧 정수의 개수는 늘지 않는다.`,
        `${rows.join(", ")}이다.`,
        `$a\\ge ${last}$이면 범위가 더 줄어 정수가 $${N}$개보다 적으므로, 정수가 $${N}$개인 $a$는 ${listT(hit)}이고 그 합은 $${addT(hit)}$이다.`,
      ],
      wrong,
    };
  },
  check([text, N]) {
    // 인쇄된 |ax+q| (r) k 를 읽어, 자연수 a(1~40)마다 정수 x(−60~60)를 하나하나 넣어 센다(풀이의 나눗셈과 다른 길).
    const m = /^\|ax([+-]\d+)\|(<|\\le) ?(\d+)$/.exec(text.trim());
    if (!m) throw Error("발문의 부등식을 읽을 수 없습니다.");
    const [q, lt, k] = [Number(m[1]), m[2] === "<", Number(m[3])];
    const xs = span(-60, 60);
    const hit = span(1, 40).filter(
      (a) =>
        xs.filter((x) =>
          lt ? Math.abs(a * x + q) < k : Math.abs(a * x + q) <= k,
        ).length === Number(N),
    );
    const [lo, hi] = endsOf(solve([text], { a: 1 }));
    return res(
      hit.reduce((s, v) => s + v, 0),
      [n(Math.min(...hit))],
      [n(Math.max(...hit))],
      [lo],
      [hi],
    );
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/** |x-p|+|x-a| (<, ≤) c 를 만족시키는 정수가 N 개인 정수 a 의 합 */
const pointLetter = spec({
  key: "two-abs-point-letter-integer-count",
  format: "단답형",
  difficulty: "심화중",
  title: "한 점이 문자인 거리의 합 부등식의 정수해의 개수",
  ability: "reasoning",
  plan: "거리의 합이 두 점 사이에서 가장 작음을 써서 해가 있을 조건을 세우고, 해의 두 끝이 정수인지로 정수의 개수를 갈라 a를 모은다.",
  why: "해가 있을 조건(두 점 사이의 거리)과 정수의 개수를 가르는 조건(끝이 정수인가) 두 가지를 함께 따져야 한다.",
  concepts: [3, 1],
  pre: [ABS, POINT, ABS_SPLIT],
  prompt: `부등식 $@$를 만족시키는 정수 $x$가 $@$개가 되도록 하는 모든 정수 $a$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "고정한 점 p는 ±1~6, 거리의 합의 상한 c는 3~8, 부등호 <(N=c-1), ≤(N=c)",
    // 정수의 개수는 끝이 정수인지에 따라 <이면 c-1 · c, ≤이면 c+1 · c이다. <에서 N=c, ≤에서 N=c+1 을 물으면 c를
    // 하나 늘려도 같은 a 들이 남아(예: |x+3|+|x-a|<8 과 <9 에서 정수 8개) c가 답에 닿지 않는다(변조 시험). 남는 짝만 쓴다.
    when: "<이면 N=c-1(두 끝이 정수), ≤이면 N=c(두 끝이 정수가 아님) — 이때는 c를 바꾸면 그 개수가 되는 a가 없다.",
    branch: "부등호와, 남는 a의 홀짝이 p와 같은가",
    load: "a 열일곱 이하",
    each: () =>
      spread(grid(nonzero(6), span(3, 8), INSIDE), "x25-point-letter").map(
        ([p, c, rel]) =>
          [p, c, rel, rel === "<" ? c - 1 : c] as [number, number, Rel, number],
      ),
    // 정수 x에서 좌변도 정수이므로 «<c»는 «≤c−1»이다 — 등호를 지운 위 끝으로 견준다(검토 1: <6 과 ≤5).
    twin: (_p: number, c: number, rel: Rel) => `${rel === "<" ? c - 1 : c}`,
    count: 4,
  },
  make(p: number, c: number, rel: Rel, N: number) {
    const le = !strict(rel);
    // 해의 두 끝 (p+a-c)/2, (p+a+c)/2 가 정수이면 정수는 c+1(≤) · c-1(<)개, 아니면 c개
    const even = le ? N === c + 1 : N === c - 1;
    const range = span(p - c, p + c).filter((a) =>
      le ? Math.abs(a - p) <= c : Math.abs(a - p) < c,
    );
    const hit = range.filter((a) => ((p + a - c) % 2 === 0) === even);
    if (hit.length < 2 || !summable(hit))
      throw Error("a가 둘 이상이 아닙니다.");
    const V = total(hit);
    if (V === 0) throw Error("합이 0입니다.");
    const [aLo, aHi] = le ? [p - c, p + c] : [p - c + 1, p + c - 1];
    const e = lin(1, -p);
    return {
      branch: `${le ? "등호 있음" : "등호 없음"}, a의 홀짝이 p와 ${(hit[0] - p) % 2 === 0 ? "같음" : "다름"}`,
      slots: [`|${e}|+|x-a|${rs(rel)}${c}`, N],
      answer: `$${V}$`,
      steps: [
        `$|${e}|+|x-a|$는 수직선 위에서 점 $x$와 두 점 $${p}$, $a$ 사이의 거리의 합이므로, $x$가 두 점 사이에 있을 때 가장 작은 값 $|a${p > 0 ? "-" : "+"}${Math.abs(p)}|$를 가진다. 따라서 해가 있으려면 $|a${p > 0 ? "-" : "+"}${Math.abs(p)}|${rs(rel)}${c}$, 곧 $${aLo}\\le a\\le ${aHi}$이어야 한다.`,
        `이때 $x$가 두 점의 오른쪽에 있으면 좌변은 $2x${p < 0 ? "+" : "-"}${Math.abs(p)}-a$이므로 $x${rs(rel)}\\dfrac{${p}+a+${c}}{2}$이고, 왼쪽에 있으면 좌변은 $${p}+a-2x$이므로 $x${rel === "<" ? ">" : "\\ge "}\\dfrac{${p}+a-${c}}{2}$이다. 두 점 사이의 $x$는 모두 해이므로 해는 $\\dfrac{${p}+a-${c}}{2}${rs(rel)}x${rs(rel)}\\dfrac{${p}+a+${c}}{2}$이다.`,
        `두 끝의 차는 $${c}$이므로 두 끝이 정수이면(곧 $${p}+a-${c}$가 짝수이면) 정수 $x$는 $${le ? c + 1 : c - 1}$개이고, 두 끝이 정수가 아니면 $${c}$개이다.`,
        `따라서 개수가 $${N}$인 것은 $${aLo}\\le a\\le ${aHi}$이고 $${p}+a-${c}$가 ${even ? "짝수" : "홀수"}인 정수 $a$, 곧 ${listT(hit)}이며 그 합은 $${addT(hit)}$이다.`,
      ],
    };
  },
  check([text, N]) {
    // 인쇄된 |x+p|+|x±a| (r) c 를 읽어, 정수 a(−30~30)마다 정수 x(−80~80)를 하나하나 넣어 센다.
    const m = /^\|x([+-]\d+)?\|\+\|x([+-])a\|(<|\\le) ?(\d+)$/.exec(
      text.trim(),
    );
    if (!m) throw Error("발문의 부등식을 읽을 수 없습니다.");
    const [p, s, lt, c] = [
      Number(m[1] ?? 0),
      m[2] === "-" ? -1 : 1,
      m[3] === "<",
      Number(m[4]),
    ];
    const xs = span(-80, 80);
    const hit = span(-30, 30).filter(
      (a) =>
        xs.filter((x) => {
          const v = Math.abs(x + p) + Math.abs(x + s * a);
          return lt ? v < c : v <= c;
        }).length === Number(N),
    );
    return res(
      hit.reduce((s, v) => s + v, 0),
      [n(Math.min(...hit))],
      [n(Math.max(...hit))],
    );
  },
});

export const x25Extra: HighSpec[] = [
  // nearer-point-extreme-integer 는 늘리지 않는다(검토 msg_aaa5dff023b0 의 1): 가운데가 정수인 조건만 쓰므로 두 점을 옮기거나
  // 거리를 배로 늘인 것이 모두 같아 남는 것은 등호 둘뿐인데, 공개 문항이 없는 새 구조는 셋 이상을 골라야 같은 답의 몫이
  // 생긴다(`pickMore`의 삼분의 일). 둘만 남길 수 없어 다섯을 모두 뺀다.
  sumUnderLine,
  twoRods,
  letterCoefficient,
  pointLetter,
  // weighted-abs-endpoint-sum(w|x-p|+|x-q| 의 해의 끝점의 합)은 늘리지 않는다(검토 msg_aaa5dff023b0 의 2): 두 절댓값의 합을 세 범위로 나누어 푸는 판단이 기본의
  // two-abs-sum-cases~2 와 같아 한 묶음이 다섯을 넘는다. 계수 2, 3 은 끝값을 더할 뿐이라 판단을 바꾸지 않는다.
].map((s) => ({ ...s, more: { ...s.more!, audit: audited(s) } }));

/**
 * 조건 하나의 흠(`More.audit`): 객관식 보기로 나가는 오답 설명은 적힌 대로 끝까지 계산해 그 보기가 나와야 하고
 * (`wrongFault`), 서술형 채점 기준의 «오류»대로 한 결과는 정답이 아니어야 한다(`errorFault`). 공개 판의 시험
 * (`highInequalityItems.test.ts`)과 같은 검사를 늘린 조건마다 건다. 만들 수 없는 조건은 고르는 단계가 따로 버린다.
 */
export function audited(s: HighSpec, mutate = false) {
  const boxed = (
    typeof s.prompt === "string" ? s.prompt : s.prompt.join("")
  ).includes("<보기>");
  // 변조는 검산을 수십 번 돌리므로, 늘린 조건에서 변조를 통과시킨 적이 있는 유형에만 건다(시험이 전 유형을 다시 본다).
  const moved = mutate ? unmoved(s) : () => false as const;
  return (...args: never[]): string | false => {
    let c;
    try {
      c = s.make(...args);
    } catch {
      return false;
    }
    const still = moved(c);
    if (still) return still;
    if (s.format === "객관식")
      for (const [v, why] of shownWrong(c.answer, c.wrong ?? [])) {
        const fault = wrongFault(v, why, c.answer, boxed);
        if (fault) return `오답 설명: ${fault}`;
      }
    if (s.format === "서술형")
      for (const row of c.steps)
        if (typeof row !== "string") {
          const fault = errorFault(row[3], c.answer);
          if (fault) return `채점 기준: ${fault}`;
        }
    return false;
  };
}

/** 인쇄된 칸의 수를 하나 늘리거나 부호를 바꾼 글들(`scripts/qa/high-items/mutations.ts`의 `changed`와 같은 규칙) */
function changedSlot(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index + 1),
  );
  return [...numbers, ...signs];
}
/**
 * 변조 시험(`highExpansion.test.ts` «발문의 수나 부호를 바꾸면 …»)을 조건 하나에 미리 건다. 발문의 수 하나를 바꿔도
 * 검산의 답과 중간값이 해설에 그대로 있으면 그 수가 답에 닿지 않는 조건이다(예: |2x−8|<9 와 |2x−9|<9 는 정수의 합이
 * 둘 다 36). 객관식 · 단답형만 본다(서술형의 해설은 채점 기준으로 따로 짓는다).
 */
function unmoved(s: HighSpec) {
  // 틀 번호를 `signed` 로 넘기지 않는다(4657f34da 의 `template` 은 인자가 하나였다 — 동작은 그대로).
  const forms = (typeof s.prompt === "string" ? [s.prompt] : s.prompt).map(
    (p) => template(p),
  );
  return (c: ReturnType<HighSpec["make"]>): string | false => {
    if (s.format === "서술형") return false;
    const at = c.form ?? 0;
    const form = forms[at];
    const slots = form.read(form.print(c.slots));
    if (!slots) return false;
    const text = c.steps
      .map((r) => (typeof r === "string" ? r : r[0]))
      .join("\n");
    for (const [i, slot] of slots.entries())
      for (const next of s.idle?.slots.includes(i) ? [] : changedSlot(slot)) {
        let read: string[] | undefined;
        try {
          read = form.read(
            form.print(slots.map((v, j) => (i === j ? next : v))),
          );
        } catch {
          continue;
        }
        if (!read) continue;
        try {
          const r = inspectSpec(s, read, at, [], null);
          if (
            matches(c.answer, r.answer) &&
            r.facts.flat().every((x) => pieceOf(text, x))
          )
            return `변조를 통과시킴: ${slot} → ${next}`;
        } catch {
          // 검산이 거절했다.
        }
      }
    return false;
  };
}
