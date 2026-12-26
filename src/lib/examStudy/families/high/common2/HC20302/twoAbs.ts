/**
 * 심화중 · 단답형(통합 — HC10207 절댓값 · HC10223 연립일차부등식) — f(x)=ax+u|x−p|+v|x−q| 가 실수 전체에서 실수
 * 전체로의 일대일대응이 되지 않도록 하는 모든 정수 a 의 값의 합.
 * 결정적인 판단: 두 꺾인 점으로 나뉜 세 구간의 기울기 a−u−v, a+u−v, a+u+v(p<q) 가 모두 같은 부호여야 일대일대응이다.
 * «모두 양수» 이면 a 가 세 값의 −(최솟값) 보다 커야 하고, «모두 음수» 이면 −(최댓값) 보다 작아야 한다. 그 사이(끝값 포함)의
 * 정수가 일대일대응이 되지 않는 a 이다. u, v 의 부호가 섞이면 두 문턱이 대칭이 아니어서 합이 0 이 아니다.
 * 묶음 «조각마다 단조 + 이음매» 에 더하는 판단: 가운데 구간. 빼면(양 끝 구간의 기울기만 보면) 두 문턱이 대칭이 되어 합이 0 이다.
 * 개수를 묻지 않는 까닭: 개수는 2·max(|u|, |v|)+1 로 작은 계수에 따라 바뀌지 않는다 — 합은 두 문턱을 모두 쓴다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { gcd, steady } from "./kit";

const FUNC = "h2-03-01-c1";
const ABS = "h1-02-07-c1";
const SYSTEM = "h1-02-23-c4";

/** 절댓값의 계수 u(꺾인 점 p), v(꺾인 점 q), p<q */
type A = [u: number, p: number, v: number, q: number];
/** 절댓값 앞의 부호와 계수 «+2» «-» */
const head = (k: number) =>
  k === 1 ? "+" : k === -1 ? "-" : k > 0 ? `+${k}` : `${k}`;
/** 절댓값 안의 «-1» «+3»(x−p) */
const inner = (p: number) => `${p > 0 ? "-" : "+"}${Math.abs(p)}`;
/** 발문의 네 자리 — u, p, v, q 의 글 */
const parts = (u: number, p: number, v: number, q: number) => [
  head(u),
  inner(p),
  head(v),
  inner(q),
];
/** 세 구간의 기울기에서 a 를 뺀 값(왼쪽부터) */
const offsets = (u: number, v: number) => [-u - v, u - v, u + v];
/** 일대일대응이 되지 않는 정수 a(끝값 포함) — use 는 볼 구간, open 은 기울기가 0 인 끝값을 빼는 오류 */
function bad(u: number, v: number, use = [0, 1, 2], open = false) {
  const o = offsets(u, v).filter((_, i) => use.includes(i));
  const [hi, lo] = [-Math.max(...o), -Math.min(...o)];
  const out: number[] = [];
  for (let a = hi; a <= lo; a++)
    if (!open || (a !== hi && a !== lo)) out.push(a);
  return out;
}
const total = (vs: readonly number[]) => vs.reduce((s, x) => s + x, 0);
/** 인쇄된 네 자리를 읽어 정수 a 마다 f 를 직접 계산하고, 엄격히 증가 · 감소하지 않는 a 의 합 */
function readSum(sl: readonly string[]): number {
  const [hu, ip, hv, iq] = sl.map((x) => String(x).trim());
  const k = (h: string) => (h === "+" ? 1 : h === "-" ? -1 : Number(h));
  const terms = [
    [k(hu!), -Number(ip)],
    [k(hv!), -Number(iq)],
  ] as const;
  for (const [c, p] of terms)
    need(
      Number.isInteger(c) && c !== 0 && Number.isInteger(p),
      "식을 읽지 못했다",
    );
  const xs = terms.map((x) => x[1]);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  let sum = 0;
  let seen = 0;
  for (let a = -40; a <= 40; a++) {
    const f = (x: number) =>
      a * x + terms.reduce((s, [c, p]) => s + c * Math.abs(x - p), 0);
    const d: number[] = [];
    for (let x = lo - 2; x < hi + 2; x++) d.push(f(x + 1) - f(x));
    if (!(d.every((s) => s > 0) || d.every((s) => s < 0))) {
      sum += a;
      seen++;
    }
  }
  need(seen > 0 && seen < 60, "일대일대응이 되지 않는 a 가 유한하지 않다");
  return sum;
}

export const twoAbs = spec<A>({
  key: "two-absolute-values-non-bijection-sum",
  format: "단답형",
  difficulty: "심화중",
  title: "절댓값이 둘 든 일차식이 일대일대응이 되지 않는 정수의 합",
  ability: "reasoning",
  plan: "두 꺾인 점으로 세 구간을 나누어 기울기를 a 로 나타내고, 세 기울기가 모두 양수 · 모두 음수인 경우의 연립부등식을 풀어 그 밖의 정수를 더한다.",
  why: "꺾인 점이 둘인 그래프는 이어진 세 직선이다. 일대일대응이려면 세 직선의 기울기의 부호가 모두 같아야 하고, 가운데 구간의 기울기도 조건에 든다.",
  concepts: [2, 5],
  pre: [FUNC, ABS, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  idle: {
    slots: [1, 3],
    why: "꺾인 점의 위치는 세 구간의 기울기를 바꾸지 않는다(두 점의 차례만 가운데 기울기를 정한다) — 기울기만 본다는 것이 묻는 판단이다. 꺾인 점의 수는 절댓값의 계수와 크기가 다르게 골라, 그 수를 기울기에 넣은 풀이는 오답이 된다.",
  },
  prompt:
    "함수 $f(x)=ax@|x@|@|x@|$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되지 않도록 하는 모든 정수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "절댓값의 계수 ±1 ~ ±5(부호가 섞이고 크기가 다름), 꺾인 점 −3 ~ 4(간격 1 ~ 4)",
    when: "두 문턱이 대칭이 아니어서 합이 0 이 아니고, 계수 하나를 바꾸면 답이 바뀌며, 끝값을 뺀 합 · 양 끝 구간만 본 합이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    // 두 계수의 부호가 같으면 가운데 기울기가 양 끝 사이에 있어 조건에 들지 않으므로(시험이 거른다) 부호가 섞인 것만 남는다.
    branch: "가운데 구간이 증가의 문턱을 정함 / 감소의 문턱을 정함",
    load: "더할 정수 열하나 이하",
    each: () => {
      const out: A[] = [];
      for (const u of [1, 2, 3, 4, 5, -1, -2, -3, -4, -5])
        for (const v of [1, 2, 3, 4, 5, -1, -2, -3, -4, -5])
          for (const [p, q] of [
            [-1, 2],
            [1, 3],
            [-2, 1],
            [2, 4],
            [-3, 1],
            [1, 4],
          ])
            out.push([u, p, v, q]);
      return spread(out, "h2-0302-two-abs");
    },
    test: (u, p, v, q) => {
      const s = total(bad(u, v));
      const shown = [u, p, v, q].map(Math.abs);
      return (
        (!s && "합이 0") ||
        (total(bad(u, v, [0, 2])) === s && "가운데 구간을 빼도 같음") ||
        (total(bad(u, v, [0, 1, 2], true)) === s && "끝값을 빼도 같음") ||
        (bad(u, v).length > 11 && "더할 정수가 많음") ||
        (shown.includes(Math.abs(s)) && "답이 발문에 보임") ||
        // 꺾인 점의 크기가 계수와 같으면 그 수를 기울기로 읽어도 같은 답이 나올 수 있다.
        ([Math.abs(p), Math.abs(q)].some(
          (x) => x === Math.abs(u) || x === Math.abs(v),
        ) &&
          "꺾인 점이 계수와 같음") ||
        // 꺾인 점(idle 자리)은 빼고 두 계수의 자리만 바꾸어 본다.
        (steady(
          [head(u), head(v)],
          ([hu, hv]) => `${readSum([hu!, inner(p), hv!, inner(q)])}`,
        ) &&
          "계수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // 꺾인 점을 옮겨도 기울기는 같다. x 를 −x 로 바꾸면 (u, v) 가 뒤바뀌고, f 를 −f 로 바꾸면 (u, v) 의 부호가 바뀐다 —
    // 둘 다 a 를 −a 로 바꾸므로 답의 부호만 바뀐다.
    // 두 계수를 함께 배수하면 문턱이 함께 배가 되는 같은 판단이다(재검토 4) — 최대공약수로 나눈 뒤 견준다.
    same: (u0, _p, v0) => {
      const g = gcd(Math.abs(u0), Math.abs(v0));
      const [u, v] = [u0 / g, v0 / g];
      const forms = [
        `${u},${v}`,
        `${v},${u}`,
        `${-u},${-v}`,
        `${-v},${-u}`,
      ].sort();
      return [`h2f2:two-abs:${forms[0]}`];
    },
    count: 8,
    drop: (u, _p, v) => `$${total(bad(u, v, [0, 2]))}$`,
    audit: (u, p, v, q) => {
      // 정수 a 마다 f 를 직접 계산해 정수 점에서 엄격히 증가 · 감소하는지 본다(꺾인 점이 정수라 충분하다).
      let s = 0;
      for (let a = -40; a <= 40; a++) {
        const f = (x: number) =>
          a * x + u * Math.abs(x - p) + v * Math.abs(x - q);
        const d = [];
        for (let x = p - 2; x < q + 2; x++) d.push(f(x + 1) - f(x));
        if (!(d.every((t) => t > 0) || d.every((t) => t < 0))) s += a;
      }
      return s !== total(bad(u, v)) && "직접 더한 합과 다름";
    },
  },
  make(u, p, v, q) {
    const o = offsets(u, v);
    const slopes = o.map((d) =>
      d ? `a${d > 0 ? "+" : "-"}${Math.abs(d)}` : "a",
    );
    const lo = -Math.min(...o);
    const hi = -Math.max(...o);
    const list = bad(u, v);
    const s = total(list);
    // 서로 지워지는 −m ~ m 을 빼고 남는 정수(합의 글)
    const m = Math.min(Math.abs(hi), Math.abs(lo));
    const rest = list.filter(
      (a) => Math.abs(a) > m || (hi > 0 && lo > 0) || (hi < 0 && lo < 0),
    );
    // 남는 정수는 모두 같은 부호다. 여섯 개까지는 다 쓰고, 그보다 많으면 줄임표 앞뒤에도 같은 부호를 쓴다
    // (재검토 7 — «-6-5+⋯-1» 이 아니라 «-6-5-⋯-1»).
    const sign = rest[0]! < 0 ? "-" : "+";
    const restText =
      rest.length > 6
        ? `${rest[0]}${sign}${Math.abs(rest[1]!)}${sign}\\cdots${sign}${Math.abs(rest[rest.length - 1]!)}`
        : rest
            .map((a, i) => (i ? `${a < 0 ? "-" : "+"}${Math.abs(a)}` : `${a}`))
            .join("");
    const cancel = hi < 0 && lo > 0;
    return {
      branch:
        o[1] === Math.min(...o)
          ? "가운데 구간이 증가의 문턱을 정함"
          : "가운데 구간이 감소의 문턱을 정함",
      slots: parts(u, p, v, q),
      answer: `$${s}$`,
      steps: [
        `$x<${p}$, $${p}\\le x<${q}$, $x\\ge ${q}$로 나누어 절댓값을 풀면 세 구간에서 $y=f(x)$의 그래프는 기울기가 각각 $${slopes[0]}$, $${slopes[1]}$, $${slopes[2]}$인 직선이고, 꺾인 점에서 이어진다.`,
        `일대일대응이려면 세 기울기의 부호가 모두 같아야 한다. 하나라도 $0$이면 그 구간에서 함숫값이 하나뿐이고, 부호가 섞이면 같은 함숫값이 두 번 나온다.`,
        `세 기울기가 모두 양수이면 가장 작은 $${slopes[o.indexOf(Math.min(...o))]}$가 양수이어야 하므로 $a>${lo}$이다. 세 기울기가 모두 음수이면 가장 큰 $${slopes[o.indexOf(Math.max(...o))]}$가 음수이어야 하므로 $a<${hi}$이다.`,
        `따라서 일대일대응이 되지 않는 정수 $a$는 $${hi}\\le a\\le ${lo}$인 정수이다.`,
        cancel
          ? `$-${m}$부터 $${m}$까지는 서로 지워지므로 구하는 합은 $${restText}=${s}$이다.`
          : `구하는 합은 $${restText}=${s}$이다.`,
      ],
    };
  },
  check(slots) {
    return res(n(readSum(slots.map(String))), []);
  },
});
