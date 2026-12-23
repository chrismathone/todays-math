/** HC10228 이차부등식의 해의 조건 — 심화상. 해를 옮기고 뒤집어 읽기, 절댓값을 넣은 식, 중근의 해, 범위에서 계수를 거꾸로 찾기. */
import { E, eq, minus, n, need, put, rat, res, solve, times, val, type Q } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  chosenOf,
  endsOf,
  integersIn,
  kRegionOf,
  qTex,
  readIneq,
  regionText,
  tri,
  vertex,
  xSet,
  type Coefs,
} from "./check";
import { DISCRIMINANT, INEQUALITY, MINIMUM, SOLVE_QUAD, VERTEX, polyText } from "./c28a";
import { P, after, factorK, ft, judged, pick, polyT, rangeT, sqT, type Claim } from "./kit";

const abs = Math.abs;
/** (x-p)(x-q) */
const pairX = (p: number, q: number) => {
  const one = (r: number) => (r ? `(x${r > 0 ? "-" : "+"}${abs(r)})` : "x");
  return `${one(p)}${one(q)}`;
};
/** 범위 안의 정수의 개수 */
const countIn = (test: (x: number) => boolean, span = 80) => {
  let c = 0;
  for (let x = -span; x <= span; x++) if (test(x)) c++;
  return c;
};

/* ── 심화상 1: <보기> ── */

/** p, q: f(x)>0 의 해, c: f(x-c) 의 옮김, ㄱ의 두 끝, ㄴ의 두 끝, ㄷ의 x, 정답 자리 */
type Shift28 = readonly [p: number, q: number, c: number, a1: number, a2: number, b1: number, b2: number, m: number, place: number];
const SHIFT28: readonly Shift28[] = [
  [-1, 3, 2, -3, 1, 1, 5, 1, 5],
  [-4, 2, 1, -4, 2, -3, 3, -1, 4],
  [0, 4, 3, -4, 0, -3, 1, 2, 3],
  [-5, 1, -2, -1, 5, -7, -1, -4, 2],
  [1, 5, -1, -5, -1, 2, 6, 6, 1],
];
const argT = (c: number) => (c > 0 ? `x-${c}` : `x+${-c}`);

export const c28e: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "judge-reflected-and-shifted-solution-sets",
    format: "객관식",
    difficulty: "심화상",
    title: "해가 주어진 이차부등식을 뒤집고 옮긴 부등식의 해와 최댓값에 대한 설명의 참과 거짓",
    ability: "reasoning",
    plan: "주어진 해에서 그래프의 볼록한 방향과 x축과 만나는 점을 읽고, x 자리에 넣은 식이 그 범위에 들어갈 조건으로 바꾸어 각 보기를 판단한다.",
    why: "보기마다 x 자리에 다른 식이 들어가므로 부등호의 방향과 옮기는 방향을 따로 따져야 하고, 그래프의 꼭짓점까지 읽어야 한다.",
    concepts: [3],
    pre: [SOLVE_QUAD, VERTEX],
    prompt:
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)>0$의 해가 $@<x<@$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. 부등식 $f(-x)>0$의 해는 $@<x<@$이다.\nㄴ. 부등식 $f(@)\\le 0$의 해는 $x\\le @$ 또는 $x\\ge @$이다.\nㄷ. 모든 실수 $x$에 대하여 $f(x)\\le f(@)$이다.",
    args: [[0], [1], [2], [3], [4]] as [i: number][],
    make(i: number) {
      const [p, q, c, a1, a2, b1, b2, m, place] = SHIFT28[i];
      const okA = a1 === -q && a2 === -p;
      const okB = b1 === p + c && b2 === q + c;
      const mid = (p + q) / 2;
      const okC = m === mid;
      const claims: Claim[] = [
        okA
          ? ["", true, "", `$-x$가 $${p}$와 $${q}$ 사이에 있을 조건을 풀면서 부등호의 방향을 바꾸지 않았다.`]
          : ["", false, "", "$x$ 대신 $-x$를 넣어도 해가 그대로라고 보았다."],
        okB
          ? ["", true, "", "$x$ 대신 $" + argT(c) + "$를 넣을 때 해를 반대 방향으로 옮겼다."]
          : ["", false, "", "해를 옮기는 방향을 거꾸로 하여 옳다고 보았다."],
        okC
          ? ["", true, "", "$f(x)$의 그래프가 아래로 볼록하다고 보아 가장 작은 값으로 읽었다."]
          : ["", false, "", "축의 위치를 두 근의 합으로 보았다."],
      ];
      const { answer, wrong } = judged(claims, place);
      const arg = argT(c);
      return {
        branch: okA ? (okB ? "뒤집기와 옮기기가 모두 옳음" : "옮기는 방향이 거꾸로") : "뒤집기를 하지 않음",
        slots: [p, q, a1, a2, arg, b1, b2, m],
        answer,
        steps: [
          `$f(x)>0$의 해가 $${p}<x<${q}$이므로 $f(x)=a${pairX(p, q)}$이고 $a<0$이다. 곧 $y=f(x)$의 그래프는 위로 볼록하고, $f(x)>0$은 $${p}<x<${q}$일 때만, $f(x)\\le 0$은 $x\\le ${p}$ 또는 $x\\ge ${q}$일 때만 성립한다.`,
          `ㄱ. $f(-x)>0$이려면 $${p}<-x<${q}$, 곧 $${-q}<x<${-p}$이다. ${okA ? "그러므로 ㄱ은 옳다." : `해가 $${a1}<x<${a2}$${after(a2) === "이" ? "이라는" : "라는"} ㄱ은 옳지 않다.`}`,
          `ㄴ. $f(${arg})\\le 0$이려면 $${arg}\\le ${p}$ 또는 $${arg}\\ge ${q}$, 곧 $x\\le ${p + c}$ 또는 $x\\ge ${q + c}$이다. ${okB ? "그러므로 ㄴ은 옳다." : `해가 $x\\le ${b1}$ 또는 $x\\ge ${b2}$${after(b2) === "이" ? "이라는" : "라는"} ㄴ은 옳지 않다.`}`,
          `ㄷ. 그래프가 위로 볼록하고 축이 직선 $x=${ft(mid)}$이므로 $f(x)$는 $x=${ft(mid)}$일 때 가장 크다. ${okC ? "그러므로 ㄷ은 옳다." : `$f(${ft(mid)})>f(${m})$이므로 ㄷ은 옳지 않다.`}`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([p, q, a1, a2, arg, b1, b2, m]) {
      const f = E(`-(x-(${p}))(x-(${q}))`);
      need(regionText(xSet(`${polyText(f)}>0`), "x") === `$${p}<x<${q}$`, "주어진 해와 다릅니다.");
      const sA = regionText(xSet(`${polyText(put(f, "x", E("-x")))}>0`), "x");
      const sB = regionText(xSet(`${polyText(put(f, "x", E(String(arg))))}\\le 0`), "x");
      const [h] = vertex(tri(f).map(val) as unknown as Coefs);
      const truths = [
        sA === `$${a1}<x<${a2}$`,
        sB === `$x\\le ${b1}$ 또는 $x\\ge ${b2}$`,
        h.eq(Qn(Number(m))),
      ];
      // 거짓인 보기는 틀린 풀이 하나에서 나온 것이어야 한다.
      need(truths[0] || (Number(a1) === Number(p) && Number(a2) === Number(q)), "ㄱ의 범위가 알맞지 않습니다.");
      need(truths[1] || Number(b1) - Number(p) === Number(b2) - Number(q), "ㄴ의 범위가 알맞지 않습니다.");
      need(truths[2] || Number(m) === Number(p) + Number(q), "ㄷ의 값이 알맞지 않습니다.");
      return res(chosenOf(truths), [E(`a(x-(${p}))(x-(${q}))`), E(String(arg)), eq("x", h)]);
    },
  }),
  spec({
    key: "absolute-value-substitution-integer-count",
    format: "객관식",
    difficulty: "심화상",
    title: "해가 주어진 이차부등식에 절댓값이 든 식을 넣은 부등식의 정수인 해의 개수",
    ability: "problem_solving",
    plan: "주어진 해의 바깥을 읽어 f(x)<0인 범위를 정하고, |x|에 대한 부등식으로 바꾼 뒤 |x|가 음수가 아님을 써서 x의 범위를 정한다.",
    why: "해의 바깥에서 반대 부등식의 범위를 읽고, 절댓값의 범위의 아래 끝이 음수인지에 따라 x의 범위가 한 조각인지 두 조각인지를 따져야 한다.",
    concepts: [3],
    pre: [SOLVE_QUAD, INEQUALITY],
    prompt:
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)\\ge 0$의 해가 $x\\le @$ 또는 $x\\ge @$일 때, 부등식 $f(@)<0$을 만족시키는 정수 $x$의 개수는?",
    args: [
      [-7, 4, 1, 0],
      [-7, 7, 1, 1],
      [-3, 5, -4, 2],
      [-2, 4, -3, 3],
      [-7, 5, -2, 4],
    ] as [p: number, q: number, c: number, under: number][],
    make(p: number, q: number, c: number, under: number) {
      const [lo, hi] = [p - c, q - c];
      const inside = (t: number) => t > lo && t < hi;
      const v = countIn((x) => inside(abs(x)));
      const arg = c > 0 ? `|x|+${c}` : `|x|-${-c}`;
      const one = lo < 0;
      const wrongs: [number, string][] = [
        [countIn((x) => x >= 0 && inside(x)), `$${lo}<|x|<${hi}$를 $x$의 범위로 바꿀 때 $x\\ge 0$인 쪽만 세고 $x$가 음수인 쪽을 빠뜨렸다.`],
        [countIn((x) => inside(x)), `$${lo}<|x|<${hi}$에서 절댓값 기호를 그냥 떼어 $${lo}<x<${hi}$로 풀었다.`],
        [countIn((x) => abs(x) > p + c && abs(x) < q + c), `$${p}<${arg}<${q}$의 각 변에서 $${abs(c)}$를 ${c > 0 ? "빼야 하는데 더하여" : "더해야 하는데 빼어"} $${p + c}<|x|<${q + c}$로 풀었다.`],
        [countIn((x) => abs(x) >= lo && abs(x) <= hi), `$f(x)<0$의 범위에 등호를 붙여 $${lo}\\le |x|\\le ${hi}$로 풀었다.`],
        one
          ? [2 * countIn((x) => x >= 0 && inside(x)), `$x\\ge 0$인 쪽에서 센 정수를 두 배 하여 $x=0$을 두 번 세었다.`]
          : [countIn((x) => abs(x) < hi), `$|x|>${lo}$를 빠뜨리고 $|x|<${hi}$만 풀었다.`],
        [countIn((x) => abs(x) > p && abs(x) < q), `$${arg}$ 대신 $|x|$를 넣어 $${p}<|x|<${q}$로 풀었다.`],
        [countIn((x) => abs(x) > lo && abs(x) <= hi), `오른쪽 부등호에만 등호를 붙여 $${lo}<|x|\\le ${hi}$로 풀었다.`],
      ];
      need(wrongs.every(([w]) => w !== v), "틀린 풀이가 우연히 답을 냅니다.");
      return {
        branch: one ? "절댓값의 범위가 0을 포함, 한 조각" : "절댓값의 범위가 0보다 큼, 두 조각",
        slots: [p, q, arg],
        answer: `$${v}$`,
        steps: [
          `$f(x)\\ge 0$의 해가 $x\\le ${p}$ 또는 $x\\ge ${q}$이므로 $y=f(x)$의 그래프는 아래로 볼록하고 $f(x)<0$은 $${p}<x<${q}$일 때만 성립한다.`,
          `따라서 $f(${arg})<0$이려면 $${p}<${arg}<${q}$, 곧 $${lo}<|x|<${hi}$이어야 한다.`,
          one
            ? `$|x|\\ge 0$이므로 $|x|>${lo}$는 늘 성립하고, $|x|<${hi}$에서 $${-hi}<x<${hi}$이다.`
            : `$|x|>${lo}$이고 $|x|<${hi}$이므로 $${-hi}<x<${-lo}$ 또는 $${lo}<x<${hi}$이다.`,
          `따라서 정수 $x$는 $${v}$개이다.`,
        ],
        wrong: pick(v, wrongs, under),
      };
    },
    check([p, q, arg]) {
      const f = E(`(x-(${p}))(x-(${q}))`);
      need(regionText(xSet(`${polyText(f)}\\ge 0`), "x") === `$x\\le ${p}$ 또는 $x\\ge ${q}$`, "주어진 해와 다릅니다.");
      const c = Number(String(arg).replace("|x|", ""));
      let count = 0;
      for (let x = -80; x <= 80; x++) if (val(put(f, "x", abs(x) + c)).cmp(Qn(0)) < 0) count++;
      return res(n(count), [rat(Qn(Number(p) - c)), rat(Qn(Number(q) - c))]);
    },
  }),
  spec({
    key: "double-root-solution-then-new-integer-count",
    format: "단답형",
    difficulty: "심화상",
    title: "해가 한 점을 뺀 모든 실수인 이차부등식의 계수로 만든 부등식의 정수인 해의 개수",
    ability: "understanding",
    plan: "해가 한 점을 뺀 모든 실수라는 것에서 이차항의 계수의 부호와 중근을 읽어 세 계수의 관계를 구하고, 새 부등식을 이차항의 계수로 나누어 푼다.",
    why: "해가 한 점을 뺀 모든 실수라는 말을 그래프가 x축에 접하는 것으로 읽고, 음수로 나눌 때 부등호의 방향을 바꾸어야 한다.",
    concepts: [2, 3],
    pre: [SOLVE_QUAD, VERTEX],
    prompt: [
      "이차부등식 $ax^2+bx+c<0$의 해가 $x\\ne @$인 모든 실수일 때, 부등식 $bx^2+cx@\\le 0$을 만족시키는 정수 $x$의 개수를 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
      "이차부등식 $ax^2+bx+c<0$의 해가 $x\\ne @$인 모든 실수일 때, 부등식 $bx^2+cx@\\ge 0$을 만족시키는 정수 $x$의 개수를 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
    ],
    args: [
      [0, 1, 10],
      [0, 2, 24],
      [0, 3, 15],
      [1, -1, -21],
      [1, -2, -48],
    ] as [form: number, p: number, d: number][],
    make(form: number, p: number, d: number) {
      const le = form === 0;
      // bx^2+cx+da = a(-2p x^2 + p^2 x + d), a<0
      const g = P.coef([-2 * p, p * p, d]);
      // a<0 으로 나누면: le → g ≥ 0, ge → g ≤ 0. 이차항의 계수가 양수가 되도록 쓴 식 h ≤ 0
      const h = le ? g.times(-1) : g;
      need(h.at("x", 2).n > 0, "해가 끝없이 많습니다.");
      const [A, B, C] = [h.at("x", 2).n, h.at("x", 1).n, h.at("x", 0).n];
      const disc = B * B - 4 * A * C;
      const sq = Math.sqrt(disc);
      need(Number.isInteger(sq), "근이 유리수가 아닙니다.");
      const [r1, r2] = [(-B - sq) / (2 * A), (-B + sq) / (2 * A)];
      const v = countIn((x) => x >= r1 - 1e-9 && x <= r2 + 1e-9);
      const tail = d > 0 ? `+${d}a` : `${d}a`;
      return {
        branch: le ? "작거나 같다, 음수로 나누어 크거나 같다" : "크거나 같다, 음수로 나누어 작거나 같다",
        form,
        slots: [p, tail],
        answer: `$${v}$`,
        steps: [
          `해가 $x\\ne ${p}$인 모든 실수이므로 이차함수 $y=ax^2+bx+c$의 그래프는 위로 볼록하고 $x$축에 $x=${p}$에서 접한다. 곧 $a<0$이고 $ax^2+bx+c=a${sqT(p)}$이다.`,
          `전개하면 $ax^2+bx+c=ax^2${polyT([-2 * p, 0]).startsWith("-") ? "" : "+"}${polyT([-2 * p, 0]).replace("x", "ax")}+${p * p === 1 ? "" : p * p}a$이므로 $b=${-2 * p}a$, $c=${p * p === 1 ? "" : p * p}a$이다.`,
          le
            ? `$bx^2+cx${tail}=a(${g.tex})$이고 $a<0$이므로, 양변을 $a$로 나누면 부등식은 $${g.tex}\\ge 0$, 곧 $${h.tex}\\le 0$이다.`
            : `$bx^2+cx${tail}=a(${g.tex})$이고 $a<0$이므로, 양변을 $a$로 나누면 부등식은 $${h.tex}\\le 0$이다.`,
          `$${h.tex}\\le 0$에서 $${rangeT([r1, true], [r2, true], "x")}$이므로 정수 $x$는 $${v}$개이다.`,
        ],
      };
    },
    check([p, tail], form) {
      // a=-1 로 둔 한 예
      const base = E(`-(x-(${p}))^2`);
      need(regionText(xSet(`${polyText(base)}<0`), "x") === `$x<${p}$ 또는 $x>${p}$`, "주어진 해와 다릅니다.");
      const [a, b, c] = tri(base).map(val);
      const extra = put(E(String(tail)), "a", rat(a));
      const g = E(`(${qTex(b)})x^2+(${qTex(c)})x+(${polyText(extra)})`);
      const ps = xSet(`${polyText(g)}${form ? "\\ge " : "\\le "}0`);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "solution-and-value-then-above-line-minimum",
    format: "단답형",
    difficulty: "심화상",
    title: "해와 함숫값으로 정한 이차함수가 직선보다 늘 위에 있도록 하는 정수 k의 최솟값",
    ability: "problem_solving",
    plan: "주어진 해로 이차함수를 두 근의 꼴로 놓고 함숫값으로 이차항의 계수를 정한 뒤, 직선과의 차가 모든 실수에서 양수일 조건을 판별식으로 세우고 판별식이 0인 끝을 넣을지 따져 정수를 고른다.",
    why: "해에서 식의 꼴을, 함숫값에서 계수를 정한 뒤 판별식으로 조건을 세우고, 접하는 끝에서 부등식이 성립하지 않음을 따져 정수의 최솟값을 정해야 한다.",
    concepts: [3, 1],
    pre: [SOLVE_QUAD, DISCRIMINANT],
    prompt:
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)<0$의 해가 $@<x<@$이고 $f(0)=@$이다. 모든 실수 $x$에 대하여 부등식 $f(x)>@$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오.",
    args: [
      // 이차항의 계수와 «끝값이 정수인가»가 같으면 x 를 옮겨 같은 문항이 되므로 둘의 짝을 문항마다 다르게 둔다.
      [-1, 3, -6, 4],
      [1, 4, 20, -5],
      [-2, 1, -8, 2],
      [-3, -1, 3, 1],
      [2, 6, 36, -6],
    ] as [p: number, q: number, f0: number, m: number][],
    make(p: number, q: number, f0: number, m: number) {
      const a = f0 / (p * q);
      need(a > 0, "이차항의 계수가 양수가 아닙니다.");
      const line = `${m === 1 ? "" : m === -1 ? "-" : m}x-k`;
      const F = P.coef([a, -a * (p + q), a * p * q]);
      const B = -a * (p + q) - m;
      const C0 = a * p * q;
      // a x^2 + B x + C0 + k > 0, D = B^2 - 4a(C0 + k) < 0
      const v = (B * B) / (4 * a) - C0;
      const ans = Number.isInteger(v) ? v + 1 : Math.ceil(v);
      const aT = ft(a);
      const diff = `${a === 1 ? "" : aT}x^2${B ? polyT([B, 0]).startsWith("-") ? polyT([B, 0]) : `+${polyT([B, 0])}` : ""}${C0 > 0 ? "+" : C0 < 0 ? "-" : ""}${C0 ? abs(C0) : ""}+k`;
      return {
        branch: Number.isInteger(v) ? "끝값이 정수, 끝을 뺌" : "끝값이 분수",
        slots: [p, q, f0, line],
        answer: `$${ans}$`,
        steps: [
          `$f(x)<0$의 해가 $${p}<x<${q}$이므로 $a>0$인 $a$에 대하여 $f(x)=a${pairX(p, q)}$로 놓을 수 있다.`,
          `$f(0)=${p * q}a=${f0}$에서 $a=${aT}$이므로 $f(x)=${F.tex}$이다.`,
          `$f(x)-(${line})=${diff}$가 모든 실수 $x$에 대하여 양수이려면 이차항의 계수가 양수이므로 판별식 $D$가 $D<0$이어야 한다.`,
          `$D=${B < 0 ? `(${B})` : B}^2-${a === 1 ? "4" : `4\\times ${aT}\\times `}(${C0}+k)<0$에서 $k>${ft(v)}$이다.`.replace("(0+k)", "k"),
          Number.isInteger(v)
            ? `$k=${v}$이면 판별식이 $0$이 되어 $y=f(x)$의 그래프가 직선에 접하고, 접하는 점에서 두 값이 같아 부등식이 성립하지 않는다. 따라서 정수 $k$의 최솟값은 $${ans}$이다.`
            : `$k>${ft(v)}$인 정수 가운데 가장 작은 것은 $${ans}$이므로 정수 $k$의 최솟값은 $${ans}$이다.`,
        ],
      };
    },
    check([p, q, f0, line]) {
      const base = E(`(x-(${p}))(x-(${q}))`);
      const a = Qn(Number(f0)).div(val(put(base, "x", 0)));
      const f = times(base, rat(a));
      need(regionText(xSet(`${polyText(f)}<0`), "x") === `$${p}<x<${q}$`, "주어진 해와 다릅니다.");
      const g = minus(f, E(String(line)));
      const ps = kRegionOf(g, ">", (s) => s === "all", true, "k");
      need(ps.length === 1 && ps[0].lo !== null && ps[0].hi === null && !ps[0].loIn, "끝이 열린 반직선이 아닙니다.");
      const lo = ps[0].lo!;
      // lo 보다 큰 가장 작은 정수
      const fl = lo.n / lo.d - (lo.n % lo.d < BigInt(0) ? BigInt(1) : BigInt(0));
      return res(n(Number(fl) + 1), [f], [rat(lo)]);
    },
  }),
  spec({
    key: "product-of-coefficients-maximum-written",
    format: "서술형",
    difficulty: "심화상",
    title: "모든 실수에서 0 이상인 이차함수의 두 계수의 곱의 최댓값",
    ability: "reasoning",
    plan: "함숫값으로 한 계수를 다른 계수의 식으로 바꾸고, 판별식으로 남은 계수의 범위를 구한 뒤 그 범위에서 두 계수의 곱의 최댓값을 찾는다.",
    why: "판별식의 조건이 계수의 범위를 정한다는 것과, 그 범위 안에 꼭짓점이 드는지 따지는 것을 스스로 해야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, MINIMUM],
    prompt:
      "이차함수 $f(x)=x^2+ax+b$가 모든 실수 $x$에 대하여 $f(x)\\ge 0$을 만족시키고 $f(@)=@$일 때, $ab$의 최댓값을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이다.)",
    // 꼭짓점이 늘 범위 밖에 오게 고른다. 안에 있으면 판별식의 조건 없이 꼭짓점의 값이 답이 된다.
    args: [
      [1, 16],
      [2, 1],
      [3, 1],
      [2, 49],
      [5, 4],
    ] as [s: number, t: number][],
    make(s: number, t: number) {
      const A = P.v("a");
      const bA = A.times(-s).plus(t - s * s);
      const disc = A.times(A).minus(bA.times(4));
      const [r1, r2] = [disc.at("a", 2).n, disc.at("a", 1).n, disc.at("a", 0).n].length ? rootsOf2(disc) : [0, 0];
      const g = A.times(bA);
      const [g2, g1] = [g.at("a", 2).n, g.at("a", 1).n];
      const a0 = -g1 / (2 * g2);
      const inside = a0 >= r1 - 1e-9 && a0 <= r2 + 1e-9;
      need(!inside, "꼭짓점이 범위 안에 있으면 판별식의 조건을 쓰지 않아도 답이 나옵니다.");
      const best = abs(a0 - r1) < abs(a0 - r2) ? r1 : r2;
      const v = g2 * best * best + g1 * best;
      const top = g2 * a0 * a0 + g1 * a0;
      const sq = `${g2 === -1 ? "-" : g2}${sqT(a0, "a")}`;
      return {
        branch: best < 0 ? "꼭짓점이 범위 밖, 음수인 끝" : "꼭짓점이 범위 밖, 양수인 끝",
        slots: [s, t],
        answer: `$${ft(v)}$`,
        steps: [
          [
            `$f(${s})=${s * s}${s === 1 ? "+a" : `+${s}a`}+b=${t}$이므로 $b=${bA.tex}$이다.`,
            "$f(" + s + ")$의 값을 식으로 세웠으나 $b$를 $a$의 식으로 나타내지 못했다.",
            `$b$ 대신 $a$를 $b$의 식으로 나타내어 풀어도 된다.`,
            `$f(${s})$에서 $${s * s}$을 빠뜨려 $${s === 1 ? "" : s}a+b=${t}$로 놓았다.`,
          ],
          `$f(x)$의 이차항의 계수가 $1$로 양수이므로, 모든 실수 $x$에 대하여 $f(x)\\ge 0$이려면 $y=f(x)$의 그래프가 $x$축과 만나지 않거나 접해야 한다.`,
          [
            `곧 판별식 $D$가 $D\\le 0$이어야 하므로 $D=a^2-4b=${disc.tex}\\le 0$이고, 좌변을 인수분해하면 $${factorK(disc, "a")}\\le 0$이므로 $${rangeT([r1, true], [r2, true], "a")}$이다.`,
            "판별식의 조건은 세웠으나 $a$의 범위를 구하지 못했다.",
            "$f(x)$를 완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 $0$ 이상일 조건으로 세워도 된다.",
            "판별식의 조건을 $D<0$으로 세워 범위의 끝을 뺐다.",
          ],
          [
            `$ab=a(${bA.tex})=${g.tex}=${sq}${top < 0 ? "" : "+"}${ft(top)}$이므로 $ab$는 $a=${ft(a0)}$에서 멀어질수록 작아진다. $a=${ft(a0)}$${after(a0)} $${rangeT([r1, true], [r2, true], "a")}$의 ${a0 > r2 ? "오른쪽" : "왼쪽"} 밖에 있으므로 범위의 ${a0 > r2 ? "오른쪽" : "왼쪽"} 끝 $a=${best}$일 때 가장 크다.`,
            "$ab$를 $a$의 이차식으로 나타냈으나 범위 안에서 가장 큰 값을 찾지 못했다.",
            "꼭짓점이 범위 밖임을 확인하고 범위의 두 끝에서의 $ab$의 값만 견주어도 된다.",
            `범위를 생각하지 않고 꼭짓점의 값 $${ft(top)}$${after(top, "을를")} 답으로 하였다.`,
          ],
          `따라서 $ab$의 최댓값은 $${ft(v)}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const f = E("x^2+ax+b");
      const cond = minus(put(f, "x", Number(s)), n(Number(t)));
      const [bOf] = [minus(E("b"), cond)];
      const g = put(f, "b", bOf);
      const ps = kRegionOf(g, "\\ge", (sh) => sh === "all", true, "a");
      need(ps.length === 1 && ps[0].lo !== null && ps[0].hi !== null, "범위가 닫힌 구간이 아닙니다.");
      const [lo, hi] = [ps[0].lo!, ps[0].hi!];
      const ab = times(E("a"), bOf);
      const [c2, c1, c0] = tri(ab, "a").map(val);
      const [h] = vertex([c2, c1, c0]);
      const at = (x: Q) => c2.mul(x).mul(x).add(c1.mul(x)).add(c0);
      const cands = [lo, hi, ...(h.cmp(lo) >= 0 && h.cmp(hi) <= 0 ? [h] : [])];
      let best = cands[0];
      for (const x of cands) if (at(x).cmp(at(best)) > 0) best = x;
      return res(rat(at(best)), [bOf], [rat(lo), rat(hi)], [eq("a", best)]);
    },
  }),
  spec({
    key: "coefficients-from-k-range-written",
    format: "서술형",
    difficulty: "심화상",
    title: "모든 실수에서 성립할 k의 범위가 주어진 이차부등식의 두 상수",
    ability: "problem_solving",
    plan: "판별식을 k의 이차식으로 세우고, 주어진 k의 범위가 그 이차부등식의 해가 되도록 두 끝을 넣어 두 상수를 구한다.",
    why: "판별식의 조건을 k에 대한 이차부등식으로 세운 뒤, 그 해가 주어진 범위라는 것을 거꾸로 써서 계수를 구해야 한다.",
    concepts: [1, 3],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차부등식 $x^2-2(@)x+2k^2+ak+b>0$이 모든 실수 $x$에 대하여 성립하도록 하는 실수 $k$의 값의 범위가 $k<@$ 또는 $k>@$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 이차부등식 $x^2-2(@)x+2k^2+ak+b\\ge 0$이 모든 실수 $x$에 대하여 성립하도록 하는 실수 $k$의 값의 범위가 $k\\le @$ 또는 $k\\ge @$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 1, 1, 3],
      [1, 2, -4, -1],
      [0, -2, -3, 2],
      [1, 3, -1, 6],
      [0, -1, 1, 4],
    ] as [form: number, h: number, p: number, q: number][],
    make(form: number, h: number, p: number, q: number) {
      const strict = form === 0;
      const a = 2 * h - p - q;
      const b = p * q + h * h;
      need(a !== 0, "a가 0입니다.");
      const kh = P.v("k").plus(h);
      const rel = strict ? "<" : "\\le ";
      const flip = strict ? ">" : "\\ge ";
      const lin = `a${h > 0 ? "-" : "+"}${abs(2 * h)}`;
      const con = `b-${h * h}`;
      const d4 = `-k^2-(${lin})k+${h * h}-b`;
      const quad = `k^2+(${lin})k+${con}`;
      const target = P.v("k").minus(p).times(P.v("k").minus(q));
      const pairK = `(k${p > 0 ? "-" : "+"}${abs(p)})(k${q > 0 ? "-" : "+"}${abs(q)})`.replace("(k+0)", "k").replace("(k-0)", "k");
      const pairFlip = `(k${p < 0 ? "-" : "+"}${abs(p)})(k${q < 0 ? "-" : "+"}${abs(q)})`.replace("(k+0)", "k").replace("(k-0)", "k");
      const wa = p * q !== 0 && after(p * q) === "이" ? "과" : "와";
      return {
        branch: strict ? "0보다 크다, 끝을 뺀 범위" : "0 이상, 끝을 넣은 범위",
        form,
        slots: [kh.tex, p, q],
        answer: `$${a + b}$`,
        steps: [
          `이차항의 계수가 $1$로 양수이므로 모든 실수 $x$에 대하여 성립하려면 판별식 $D$가 $D${rel}0$이어야 한다.`,
          [
            `$\\dfrac{D}{4}=(${kh.tex})^2-(2k^2+ak+b)=${d4}${rel}0$이므로 양변에 $-1$을 곱하면 $${quad}${flip}0$이다.`,
            "판별식의 조건은 세웠으나 $k$에 대한 이차부등식으로 정리하지 못했다.",
            `$4$로 나누지 않은 판별식 $D=4(${kh.tex})^2-4(2k^2+ak+b)$에서 시작하여 양변을 $-4$로 나누어 정리해도 된다.`,
            `$\\dfrac{D}{4}$의 괄호를 풀면서 $b$의 부호를 바꾸지 않아 $k^2+(${lin})k-b-${h * h}${flip}0$으로 놓았다.`,
          ],
          [
            `이차항의 계수가 $1$인 이 부등식의 해가 ${strict ? `$k<${p}$ 또는 $k>${q}$` : `$k\\le ${p}$ 또는 $k\\ge ${q}$`}이므로 좌변은 $${pairK}=${target.tex}$${wa} 같아야 한다.`,
            "해의 범위를 보고 이차식이 두 끝을 근으로 가져야 함은 밝혔으나 식으로 나타내지 못했다.",
            `$k=${p}$, $k=${q}$를 $k$에 대한 이차방정식 $${quad}=0$에 넣은 두 식을 연립해도 된다.`,
            `좌변을 $${pairFlip}$로 놓았다.`,
          ],
          [
            `계수를 견주면 $${lin}=${-(p + q)}$, $${con}=${p * q}$이므로 $a=${a}$, $b=${b}$이다.`,
            "계수를 견주는 식을 세웠으나 $a$, $b$의 값을 구하지 못했다.",
            "두 식에서 $a$, $b$를 차례로 구해도 된다.",
            `일차항의 계수를 견줄 때 $${lin}=${p + q}$로 놓았다.`,
          ],
          `따라서 $a+b=${a + b}$이다.`,
        ],
      };
    },
    check([kh, p, q], form) {
      const { f: g } = readIneq(`x^2-2(${kh})x+2k^2+ak+b${form ? "\\ge " : ">"}0`);
      const [A, B, C] = tri(g);
      const d4 = minus(times(times(B, B), n(1, 4)), times(A, C));
      // 범위의 두 끝에서 판별식이 0
      const [a, b] = solve([put(d4, "k", Number(p)), put(d4, "k", Number(q))], ["a", "b"]);
      const sub = put(put(g, "a", rat(a)), "b", rat(b));
      const ps = kRegionOf(sub, form ? "\\ge" : ">", (s) => s === "all", true);
      const want = form ? `$k\\le ${p}$ 또는 $k\\ge ${q}$` : `$k<${p}$ 또는 $k>${q}$`;
      need(regionText(ps) === want, "범위가 맞지 않습니다.");
      return res(rat(a.add(b)), [d4], [rat(Qn(Number(p))), rat(Qn(Number(q)))], [eq("a", a), eq("b", b)]);
    },
  }),
];

/** a의 이차식의 두 근(작은 것부터) */
function rootsOf2(f: P): [number, number] {
  const [A, B, C] = [f.at("a", 2).n, f.at("a", 1).n, f.at("a", 0).n];
  const s = Math.sqrt(B * B - 4 * A * C);
  need(Number.isInteger(s), "범위의 끝이 유리수가 아닙니다.");
  const xs = [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((x, y) => x - y);
  return [xs[0], xs[1]];
}
