/** HC10228 이차부등식의 해의 조건 — 심화하. 판별식의 범위에 대한 설명, 해에서 계수를 거꾸로 읽기, 문자의 자리를 바꾸어 보기. */
import { E, eq, minus, n, need, put, rat, res, scale, times, val, type Sum } from "../../check";
import { spec, type HighCase, type HighSpec } from "../../spec";
import {
  Qn,
  chosenOf,
  endsOf,
  integersIn,
  kRegion,
  kRegionOf,
  readIneq,
  regionText,
  touchX,
  tri,
  within,
  xSet,
  zerosOf,
} from "./check";
import { DISCRIMINANT, INEQUALITY, MINIMUM, SOLVE_QUAD, VERTEX, ineq, polyText } from "./c28a";
import {
  P,
  countT,
  discOf,
  factorK,
  ft,
  judged,
  pick,
  polyT,
  pquad,
  rangeT,
  sqT,
  toCo,
  type Claim,
  type Co,
} from "./kit";

/** 범위 안의 정수의 합(끝이 없으면 NaN) */
const sumIn = (lo: number, hi: number, inc: boolean) => {
  if (!(lo <= hi)) return NaN;
  let s = 0;
  for (let v = Math.ceil(lo - 1); v <= Math.floor(hi + 1); v++)
    if (inc ? v >= lo - 1e-9 && v <= hi + 1e-9 : v > lo + 1e-9 && v < hi - 1e-9) s += v;
  return s;
};
/** 범위 안의 정수의 개수 */
const countIn = (lo: number, hi: number, inc: boolean) => {
  let s = 0;
  for (let v = Math.ceil(lo - 1); v <= Math.floor(hi + 1); v++)
    if (inc ? v >= lo - 1e-9 && v <= hi + 1e-9 : v > lo + 1e-9 && v < hi - 1e-9) s++;
  return s;
};
const integerIn = (lo: number, hi: number, inc: boolean) => countIn(lo, hi, inc) > 0;
/** 분수의 글 */
const fracT = (a: number, b: number) => ft(a / b);
/** k와 x를 바꾼 식(k의 부등식으로 읽으려고) */
const swapKX = (f: Sum) => put(put(put(f, "x", E("t")), "k", E("x")), "t", E("k"));

/**
 * kx^2+2hx+c 가 0보다 작은(lt) 또는 큰 해를 가지는 k 의 범위. k=0 이면 일차부등식이 되어 해가 있고, 늘 해가 있는 쪽의 k 와
 * 판별식이 양수인 쪽의 k 를 합한다.
 */
function linearAtZero(lt: boolean, h: number, c: number): HighCase {
  const t = (h * h) / c;
  const rel = lt ? "<" : ">";
  const root = -c / (2 * h);
  // 2hx+c rel 0 의 해의 방향
  const right = lt ? h < 0 : h > 0;
  const x0 = right ? Math.floor(root) + 1 : Math.ceil(root) - 1;
  const f = `kx^2${h > 0 ? "+" : "-"}${Math.abs(2 * h)}x${c > 0 ? "+" : "-"}${Math.abs(c)}`;
  const q4 = `${h * h}${c > 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}k`;
  const [always, cond] = lt ? ["<", ">"] : [">", "<"];
  const ans = `$k${lt ? "<" : ">"}${ft(t)}$`;
  return {
    branch: lt ? "k=0이면 일차부등식, 0보다 작은 해" : "k=0이면 일차부등식, 0보다 큰 해",
    form: lt ? 0 : 1,
    slots: [f],
    answer: ans,
    steps: [
      "이차항의 계수 $k$의 부호에 따라 그래프의 모양이 바뀌므로 $k=0$, $k>0$, $k<0$인 경우로 나눈다.",
      [
        `$k=0$이면 부등식은 일차부등식 $${polyT([2 * h, c])}${rel}0$이 되어 $x${right ? ">" : "<"}${ft(root)}$인 $x$에서 성립하므로 해가 있다. 곧 $k=0$은 조건에 맞는다.`,
        "$k=0$인 경우를 따로 살폈으나 해가 있는지 판단하지 못했다.",
        `$k=0$을 넣은 일차부등식에 $x=${x0}$을 넣어 성립함을 보여도 된다.`,
        "$k=0$이면 이차부등식이 아니라고 보아 $k=0$을 뺐다.",
      ],
      [
        `$k${always}0$이면 판별식 $\\dfrac{D}{4}=${q4}$가 늘 양수이므로 그래프가 $x$축과 서로 다른 두 점에서 만나고, ${lt ? "위로" : "아래로"} 볼록하므로 두 점의 바깥에서 부등식이 성립한다. 곧 해가 있다.`,
        `$k${always}0$인 경우를 살폈으나 해가 늘 있는 까닭을 밝히지 못했다.`,
        `$k${always}0$이면 그래프가 ${lt ? "위로" : "아래로"} 볼록하여 $x$의 값이 한없이 커지면 함숫값이 한없이 ${lt ? "작아짐" : "커짐"}을 들어도 된다.`,
        `$k${cond}0$인 경우만 보고 $k${always}0$인 경우를 빠뜨렸다.`,
      ],
      [
        `$k${cond}0$이면 그래프가 ${lt ? "아래로" : "위로"} 볼록하므로, 해가 있으려면 그래프가 $x$축과 서로 다른 두 점에서 만나야 한다. 곧 $\\dfrac{D}{4}=${q4}>0$에서 $k${lt ? "<" : ">"}${ft(t)}$이다.`,
        "볼록한 방향은 밝혔으나 판별식의 조건을 세우지 못했다.",
        `완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 $0$보다 ${lt ? "작을" : "클"} 조건으로 세워 풀어도 된다.`,
        `그래프가 $x$축에 접할 때도 해가 있다고 보아 $k=${ft(t)}$를 넣었다.`,
      ],
      `$k${always}0$, $k=0$, $${lt ? `0<k<${ft(t)}` : `${ft(t)}<k<0`}$를 합하면 구하는 $k$의 값의 범위는 ${ans}이다.`,
    ],
  };
}

/**
 * (ma-n)(x^2+2hx)+c 의 해가 없도록 하는 a 의 최댓값(form 2, 부등호 ≥) 또는 최솟값(form 3, 부등호 ≤). 이차항의 계수가
 * 0이면 좌변이 상수 c 로 늘 성립하고, 그 a 가 범위의 닫힌 끝이 되어 답이 된다. 판별식 쪽 끝은 열려 있다.
 */
function zeroGivesEnd(form: number, h: number, c: number, m: number, nn: number) {
  const down = form === 2;
  need(down ? c < 0 : c > 0, "이차항의 계수가 0일 때 부등식이 성립하지 않습니다.");
  const z = nn / m;
  const t = c / (h * h);
  const other = (t + nn) / m;
  need(Number.isInteger(z) && Number.isInteger(other), "끝이 정수가 아닙니다.");
  const A: Co = [1, m, -nn];
  const B: Co = [2 * h, m, -nn];
  const C: Co = [c, 0, 1];
  const f = pquad(A, B, C, "x", "a");
  const d = discOf(A, B, C, "a");
  const L = P.v("a").times(m).minus(nn);
  const top = L.times(-h * h).plus(c);
  const [lo, hi] = down ? [other, z] : [z, other];
  const rel = down ? "\\ge " : "\\le ";
  const opp = down ? "<" : ">";
  const whole = rangeT([lo, !down], [hi, down], "a");
  return {
    branch: down ? "계수가 0일 때 성립, 최댓값" : "계수가 0일 때 성립, 최솟값",
    form,
    slots: [f],
    answer: `$${z}$`,
    steps: [
      `부등식 $${f}${rel}0$의 해가 없으려면 모든 실수 $x$에 대하여 $${f}${opp}0$이 성립해야 한다.`,
      `$a=${z}$이면 좌변은 $x$에 관계없이 $${c}$이고 $${c}${opp}0$이므로 모든 실수 $x$에 대하여 성립한다. 곧 $a=${z}$는 조건에 맞는다.`,
      `$a\\ne ${z}$이면 이차부등식이므로 그래프가 ${down ? "위로" : "아래로"} 볼록해야 한다. 곧 $${L.tex}${down ? "<" : ">"}0$에서 $a${down ? "<" : ">"}${z}$이고, 그래프가 $x$축과 만나지 않아야 하므로 판별식 $D$가 $D<0$이어야 한다.`,
      `$${d.name}=${d.raw}=${d.tex}<0$, 곧 $${factorK(d.poly, "a")}<0$이므로 $${rangeT([lo, false], [hi, false], "a")}$이고, 이 범위의 $a$는 모두 $a${down ? "<" : ">"}${z}$를 만족시킨다. 좌변을 $${L.par}${sqT(-h)}${top.tex.startsWith("-") ? "" : "+"}${top.tex}$로 고쳐 축 $x=${-h}$에서의 값 $${top.tex}$이 $0$보다 ${down ? "작을" : "클"} 조건으로 보아도 같다.`,
      `여기에 $a=${z}$를 더하면 $${whole}$이므로 구하는 ${down ? "최댓값" : "최솟값"}은 $${z}$이다. 판별식 쪽의 끝 $a=${other}$에서는 그래프가 $x$축에 접하여 접하는 점에서 좌변이 $0$이 되므로 넣지 않는다.`,
    ],
  };
}

/* ── 심화하 1: <보기> ── */

/** 판별식의 두 근 r1 < r2, 접하는 점을 옮기는 a. ㄱ의 k, ㄴ의 개수, ㄷ의 합, 정답 자리 */
type Judge28 = readonly [a: number, r1: number, r2: number, v: number, count: number, total: number, place: number];
const JUDGE28: readonly Judge28[] = [
  [1, -1, 3, 1, 5, 2, 5],
  [-2, -3, 2, 2, 6, -1, 4],
  [2, 1, 8, 3, 6, 9, 3],
  [-2, -2, 1, 0, 4, 1, 2],
  [3, -1, 5, 2, 5, -4, 1],
];
/** f(x)=x^2-2(k+a)x+bk+c, 판별식의 4분의 1이 (k-r1)(k-r2) */
const judgeQuad = ([a, r1, r2]: Judge28): [Co, Co, Co] => {
  const b = 2 * a + r1 + r2;
  const c = a * a - r1 * r2;
  return [[1, 0, 1], [-2, 1, a], toCo(P.v("k").times(b).plus(c))];
};

export const c28c: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "judge-discriminant-range-statements",
    format: "객관식",
    difficulty: "심화하",
    title: "모든 실수에서 성립할 조건과 해가 하나뿐일 조건에 대한 설명의 참과 거짓",
    ability: "reasoning",
    plan: "판별식을 k의 이차식으로 인수분해해 두고, 보기마다 부등호와 등호가 무엇을 요구하는지 따져 판별식의 부호 조건으로 바꾼다.",
    why: "보기마다 부등호의 방향과 등호가 다르므로, 판별식이 0인 끝을 넣을지 뺄지를 보기마다 따로 정해야 한다.",
    concepts: [1, 2],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt:
      "이차함수 $f(x)=@$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. $k=@$이면 모든 실수 $x$에 대하여 $f(x)>0$이다.\nㄴ. 부등식 $f(x)<0$의 해가 없도록 하는 정수 $k$의 개수는 $@$이다.\nㄷ. 부등식 $f(x)\\le 0$의 해가 오직 하나가 되도록 하는 모든 실수 $k$의 값의 합은 $@$이다.",
    args: [[0], [1], [2], [3], [4]] as [i: number][],
    make(i: number) {
      const J = JUDGE28[i];
      const [a, r1, r2, v, count, total, place] = J;
      const [A, B, C] = judgeQuad(J);
      const d = discOf(A, B, C);
      const at = (k: number) => (k - r1) * (k - r2);
      const dv = at(v);
      const [h1, h2] = [r1 + a, r2 + a];
      const claimA: Claim =
        dv < 0
          ? ["", true, "", "판별식이 음수인데도 $f(x)>0$이 아닌 $x$가 있다고 보았다."]
          : dv === 0
            ? ["", false, "", "판별식이 $0$일 때도 모든 실수 $x$에 대하여 $f(x)>0$이라고 보았다."]
            : ["", false, "", "판별식의 부호를 거꾸로 읽었다."];
      const claimB: Claim =
        count === r2 - r1 + 1
          ? ["", true, "", "판별식이 $0$인 두 끝을 빼고 정수를 세었다."]
          : ["", false, "", "판별식이 $0$인 두 끝을 빼고 정수를 세어 옳다고 보았다."];
      const claimC: Claim =
        total === r1 + r2
          ? ["", true, "", "해가 오직 하나일 조건을 판별식이 음수일 때로 보았다."]
          : ["", false, "", "판별식을 전개한 식의 $k$의 계수를 그대로 두 값의 합으로 읽었다."];
      const { answer, wrong } = judged([claimA, claimB, claimC], place);
      const f = pquad(A, B, C);
      return {
        branch: dv < 0 ? "ㄱ의 k에서 판별식이 음수" : dv === 0 ? "ㄱ의 k가 판별식이 0인 끝" : "ㄱ의 k에서 판별식이 양수",
        slots: [f, v, count, total],
        answer,
        steps: [
          `이차방정식 $f(x)=0$의 판별식을 $D$라 하면 $${d.name}=${d.raw}=${d.tex}=${factorK(d.poly)}$이다. 이차항의 계수가 $1$로 양수이므로 그래프는 아래로 볼록하다.`,
          dv < 0
            ? `ㄱ. $k=${v}$이면 $${d.name}=${dv}<0$이므로 그래프가 $x$축과 만나지 않아 모든 실수 $x$에 대하여 $f(x)>0$이다. 그러므로 ㄱ은 옳다.`
            : dv === 0
              ? `ㄱ. $k=${v}$이면 $${d.name}=0$이므로 그래프가 $x$축에 접하고, 접하는 점에서 $f(x)=0$이다. 그러므로 ㄱ은 옳지 않다.`
              : `ㄱ. $k=${v}$이면 $${d.name}=${dv}>0$이므로 $f(x)<0$인 $x$가 있다. 그러므로 ㄱ은 옳지 않다.`,
          `ㄴ. $f(x)<0$의 해가 없으려면 모든 실수 $x$에 대하여 $f(x)\\ge 0$이어야 하므로 $${d.name}\\le 0$, 곧 $${rangeT([r1, true], [r2, true])}$이다. 정수 $k$는 ${countT(r1, r2)}이므로 ${count === r2 - r1 + 1 ? "ㄴ은 옳다" : `$${count}$개라는 ㄴ은 옳지 않다`}.`,
          `ㄷ. $f(x)\\le 0$의 해가 오직 하나이려면 그래프가 $x$축에 접해야 하므로 $${d.name}=0$, 곧 $k=${r1}$ 또는 $k=${r2}$이다. $k=${r1}$이면 $f(x)=${sqT(h1)}$이 되어 $x=${h1}$일 때만, $k=${r2}$이면 $f(x)=${sqT(h2)}$이 되어 $x=${h2}$일 때만 성립한다. 두 값의 합은 $${r1 + r2}$이므로 ${total === r1 + r2 ? "ㄷ은 옳다" : `합이 $${total}$${[2, 4, 5, 9].includes(Math.abs(total) % 10) ? "라는" : "이라는"} ㄷ은 옳지 않다`}.`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([f, v, count, total]) {
      const all = kRegion(`${f}>0`, (s) => s === "all", true);
      const none = kRegion(`${f}<0`, (s) => s === "none", true);
      const one = kRegion(`${f}\\le 0`, (s) => s === "one", true);
      const ends = endsOf(none);
      const spots = one.map((p) => p.lo!);
      const sum = spots.reduce((s, x) => s.add(x), Qn(0));
      const truths = [
        within(all, Qn(Number(v))),
        integersIn(none).length === Number(count),
        sum.eq(Qn(Number(total))),
      ];
      const A = tri(readIneq(`${f}>0`).f);
      const at = (s: Sum) => val(put(s, "k", Number(v)));
      const dv = at(A[1]).mul(at(A[1])).div(Qn(4)).sub(at(A[0]).mul(at(A[2])));
      return res(chosenOf(truths), [
        eq("\\dfrac{D}{4}", dv),
        rat(Qn(Number(count))),
        rat(Qn(Number(total))),
        ...ends.map(rat),
        ...spots.map((s) => eq("x", touchX(`${f}\\le 0`, s))),
      ]);
    },
  }),
  spec({
    key: "reciprocal-coefficients-integer-sum",
    format: "객관식",
    difficulty: "심화하",
    title: "해가 주어진 이차부등식의 계수를 바꾸어 놓은 부등식의 정수인 해의 합",
    ability: "understanding",
    plan: "주어진 해에서 이차항의 계수의 부호와 세 계수의 비를 읽고, 새 부등식을 이차항의 계수로 나누어 인수분해한다.",
    why: "이차항의 계수가 음수임을 읽어 새 부등식을 나눌 때 부등호의 방향을 바꾸어야 한다.",
    concepts: [3],
    pre: [SOLVE_QUAD, INEQUALITY],
    prompt: [
      "이차부등식 $ax^2+bx+c\\ge 0$의 해가 $@\\le x\\le @$일 때, 부등식 $cx^2-bx+a<0$을 만족시키는 모든 정수 $x$의 값의 합은? (단, $a$, $b$, $c$는 상수이다.)",
      "이차부등식 $ax^2+bx+c\\ge 0$의 해가 $@\\le x\\le @$일 때, 부등식 $cx^2-bx+a\\ge 0$을 만족시키는 모든 정수 $x$의 값의 합은? (단, $a$, $b$, $c$는 상수이다.)",
    ],
    args: [
      [0, -1, 4, 1, 3, 3],
      [1, 1, 5, 1, 2, 0],
      [0, -1, 2, 1, 5, 1],
      [1, -1, 3, -1, 6, 4],
      [0, -1, 5, 1, 4, 2],
    ] as [form: number, pn: number, pd: number, qn: number, qd: number, under: number][],
    make(form: number, pn: number, pd: number, qn: number, qd: number, under: number) {
      const [p, q] = [pn / pd, qn / qd];
      const strict = form === 0;
      need(strict ? p * q < 0 : p * q > 0, "새 부등식의 해가 끝없이 많습니다.");
      // c x^2 - b x + a = a (px+1)(qx+1) 이고 a<0
      const [s1, s2] = [-1 / p, -1 / q].sort((x, y) => x - y);
      const v = sumIn(s1, s2, !strict);
      const [pT, qT] = [fracT(pn, pd), fracT(qn, qd)];
      const pq = p * q;
      const lin = (t: number) => (Number.isInteger(1 / t) ? `${polyT([1 / t, 0]) === "x" ? "" : ""}` : "");
      void lin;
      const fac = (t: number) => {
        // tx+1
        return `\\left(${ft(t)}x+1\\right)`.replace("\\left(1x+1\\right)", "(x+1)");
      };
      const [m1, m2] = [-1 / s1, -1 / s2];
      void m1;
      void m2;
      // 잘못 구한 해의 범위마다 정수의 합. 범위에 정수가 없으면 합을 0으로 본 것까지 적는다.
      const sumOf = (lo: number, hi: number, inc: boolean, why: string): [number, string] => {
        const w = sumIn(lo, hi, inc);
        const none = !integerIn(lo, hi, inc);
        return [w, none ? `${why} 그 범위에 정수가 없으므로 합을 $0$으로 보았다.` : why];
      };
      const wrongs: [number, string][] = [
        sumOf(-s2, -s1, !strict, "$-bx$ 대신 $bx$로 계산하여 두 근의 부호를 모두 바꾸었다."),
        sumOf(s1, s2, strict, strict ? "등호가 없는데도 범위의 끝을 넣었다." : "등호가 있는데도 범위의 끝을 뺐다."),
        sumOf(Math.min(p, q), Math.max(p, q), true, `새 부등식의 해가 처음 해 $${pT}\\le x\\le ${qT}$와 같다고 보았다.`),
        sumOf(Math.min(1 / p, 1 / q), Math.max(1 / p, 1 / q), !strict, "두 근의 역수를 구하면서 부호를 바꾸지 않았다."),
        sumOf(Math.min(-p, -q), Math.max(-p, -q), true, "두 근의 역수를 취하지 않고 부호만 바꾸었다."),
        sumOf(-s2, -s1, strict, "$-bx$ 대신 $bx$로 계산하고 범위의 끝을 넣고 빼는 것도 거꾸로 하였다."),
        [countIn(s1, s2, !strict), "해는 바르게 구하였으나 정수 $x$의 값의 합 대신 개수를 구하였다."],
      ];
      return {
        branch: strict ? "두 근의 부호가 다름" : "두 근의 부호가 같음",
        form,
        slots: [pT, qT],
        answer: `$${v}$`,
        steps: [
          `해가 $${pT}\\le x\\le ${qT}$이므로 $a<0$이고, $ax^2+bx+c=a\\left(x-${p < 0 ? `\\left(${pT}\\right)` : pT}\\right)\\left(x-${q < 0 ? `\\left(${qT}\\right)` : qT}\\right)$이다.`,
          `전개하면 $b=${ft(-(p + q))}a$, $c=${ft(pq)}a$이므로 $cx^2-bx+a=a\\left(${ft(pq)}x^2${p + q > 0 ? "+" : "-"}${ft(Math.abs(p + q))}x+1\\right)=a${fac(p)}${fac(q)}$이다.`,
          `$a<0$이므로 양변을 $a$로 나누면 부등호의 방향이 바뀌어 $${fac(p)}${fac(q)}${strict ? ">" : "\\le "}0$이다. 좌변이 $0$이 되는 $x$는 $x=${ft(-1 / p)}$, $x=${ft(-1 / q)}$이고 이차항의 계수 $${ft(pq)}$가 ${pq < 0 ? "음수" : "양수"}이므로 해는 $${rangeT([s1, !strict], [s2, !strict], "x")}$이다.`,
          `따라서 정수 $x$는 $${Math.ceil(s1 + (strict ? 1e-9 : -1e-9))}$부터 $${Math.floor(s2 - (strict ? 1e-9 : -1e-9))}$까지이고 그 합은 $${v}$이다.`,
        ],
        wrong: pick(v, wrongs, under),
      };
    },
    check([p, q], form) {
      // 이차항의 계수를 -1로 둔 한 예: 해가 p ≤ x ≤ q 인 이차부등식의 좌변
      const f = E(`-(x-(${p}))(x-(${q}))`);
      need(regionText(xSet(`${polyText(f)}\\ge 0`), "x") === `$${p}\\le x\\le ${q}$`, "주어진 해와 다릅니다.");
      const [a, b, c] = tri(f).map(val);
      const g = E(`(${polyText(rat(c))})x^2-(${polyText(rat(b))})x+(${polyText(rat(a))})`);
      const ps = xSet(`${polyText(g)}${form ? "\\ge " : "<"}0`);
      return res(n(integersIn(ps).reduce((s, x) => s + x, 0)), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "no-solution-letter-leading-extreme-value",
    format: "단답형",
    difficulty: "심화하",
    title: "이차항의 계수와 상수항에 같은 문자가 든 부등식의 해가 없을 때의 최댓값 또는 최솟값",
    ability: "problem_solving",
    plan: "해가 없다는 조건을 반대쪽 부등식이 모든 실수에서 성립하는 조건으로 바꾸고, 문자가 0인 경우와 볼록한 방향을 함께 따져 범위의 끝을 찾는다.",
    why: "문자가 0이면 일차부등식이 되는 경우를 따로 보고, 그래프의 볼록한 방향으로 판별식의 두 범위 가운데 하나를 골라야 한다.",
    concepts: [2],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 부등식 $@>0$의 해가 없도록 하는 실수 $a$의 최댓값을 구하시오.",
      "$x$에 대한 부등식 $@<0$의 해가 없도록 하는 실수 $a$의 최솟값을 구하시오.",
      "$x$에 대한 부등식 $@\\ge 0$의 해가 없도록 하는 실수 $a$의 최댓값을 구하시오.",
      "$x$에 대한 부등식 $@\\le 0$의 해가 없도록 하는 실수 $a$의 최솟값을 구하시오.",
    ],
    // form 2, 3 은 (ma-n)(x^2+2hx)+c 꼴: 이차항의 계수가 0이면 상수 c 만 남아 부등식이 성립하고, 그 값이 답이 된다.
    args: [
      [0, 6, -9],
      [3, 2, 12, 1, 5],
      [0, 4, 6],
      [2, 3, -18, 1, -6],
      [1, 4, -15],
    ] as [form: number, b: number, c: number, m?: number, n?: number][],
    make(form: number, b: number, c: number, m = 0, n = 0) {
      if (form >= 2) return zeroGivesEnd(form, b, c, m, n);
      const [A, B, C]: Co[] = [[1, 1, 0], [2 * b, 0, 1], [1, 1, c]];
      const down = form === 0;
      const d = discOf(A, B, C, "a");
      const neg = d.poly.times(-1);
      const [r1, r2] = [(-c - Math.sqrt(c * c + 4 * b * b)) / 2, (-c + Math.sqrt(c * c + 4 * b * b)) / 2];
      need(Number.isInteger(r1) && Number.isInteger(r2), "끝이 정수가 아닙니다.");
      const ans = down ? r1 : r2;
      const root = -c / (2 * b);
      const rel = down ? ">" : "<";
      const opp = down ? "\\le " : "\\ge ";
      const f = pquad(A, B, C, "x", "a");
      const right = down ? b > 0 : b < 0;
      return {
        branch: down ? "0보다 큰 해가 없음, 최댓값" : "0보다 작은 해가 없음, 최솟값",
        form,
        slots: [f],
        answer: `$${ans}$`,
        steps: [
          `부등식 $${f}${rel}0$의 해가 없으려면 모든 실수 $x$에 대하여 $${f}${opp}0$이 성립해야 한다.`,
          `$a=0$이면 부등식은 $${polyT([2 * b, c])}${rel}0$이 되어 $x${right ? ">" : "<"}${ft(root)}$인 $x$에서 성립하므로 해가 있다. 곧 $a=0$은 조건에 맞지 않는다.`,
          `$a\\ne 0$이면 그래프가 ${down ? "위로" : "아래로"} 볼록해야 하므로 $a${down ? "<" : ">"}0$이고, 판별식 $D$가 $D\\le 0$이어야 한다. $${d.name}=${d.raw}=${d.tex}\\le 0$에서 $${factorK(neg, "a")}\\ge 0$이므로 $a\\le ${r1}$ 또는 $a\\ge ${r2}$이다.`,
          `이 가운데 $a${down ? "<" : ">"}0$인 것은 $a${down ? "\\le " : "\\ge "}${ans}$이므로 구하는 ${down ? "최댓값" : "최솟값"}은 $${ans}$이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, [">", "<", "\\ge ", "\\le "][form]);
      const min = form % 2 === 1;
      const ps = kRegion(text, (s) => s === "none", false, "a");
      need(ps.length === 1, "범위가 한 조각이 아닙니다.");
      const end = min ? ps[0].lo : ps[0].hi;
      need(!!end && (min ? ps[0].loIn : ps[0].hiIn), "최댓값 또는 최솟값이 없습니다.");
      const { f: g } = readIneq(text);
      const [A, B, C] = tri(g);
      const q4 = times(minus(times(B, B), times(scale(A, 4), C)), n(1, 4));
      const zeros = zerosOf(q4, "a").exact.map(rat);
      if (form >= 2) {
        // 이차항의 계수가 0인 a 에서는 좌변이 상수만 남는다.
        const [p] = zerosOf(A, "a").exact;
        const a1 = rat(p.add(Qn(1)));
        const axis = val(put(B, "a", a1)).neg().div(val(put(A, "a", a1)).add(val(put(A, "a", a1))));
        return res(rat(end!), [rat(val(put(C, "a", rat(p))))], zeros, [eq("x", axis)]);
      }
      const at = (s: Sum) => val(put(s, "a", 0));
      const root = at(C).neg().div(at(B));
      return res(rat(end!), [rat(root), ...zeros]);
    },
  }),
  spec({
    key: "single-solution-then-function-value",
    format: "단답형",
    difficulty: "심화하",
    title: "해가 하나뿐인 이차부등식에서 이차함수의 식을 정해 함숫값 구하기",
    ability: "understanding",
    plan: "해가 하나뿐이라는 조건에서 이차함수를 완전제곱식으로 놓고, 두 함숫값의 비로 접하는 점의 후보 둘을 구한 뒤 정수인 것을 고른다.",
    why: "해가 하나뿐인 까닭이 그래프가 x축에 접하는 것임을 읽어 식을 놓고, 두 함숫값에서 나오는 접점의 후보 둘 가운데 조건에 맞는 것을 골라야 한다.",
    concepts: [2],
    pre: [VERTEX, SOLVE_QUAD],
    prompt: [
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)\\le 0$의 해가 오직 하나이고 그 해는 정수이다. $f(@)=@$, $f(@)=@$일 때, $f(@)$의 값을 구하시오.",
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)\\ge 0$의 해가 오직 하나이고 그 해는 정수이다. $f(@)=@$, $f(@)=@$일 때, $f(@)$의 값을 구하시오.",
    ],
    // f(x)=m(x-p)^2. 두 함숫값의 비 (u2-p)^2:(u1-p)^2 의 제곱근 R 이 문항마다 다르다(2, 3, 3/2, -4, 4).
    args: [
      [0, -1, 1, 1, 3, 2],
      [1, 2, -1, 1, -1, 4],
      [0, 1, 2, 3, 4, 5],
      [1, 1, -2, 2, -3, 3],
      [0, -2, 3, -1, 2, 0],
    ] as [form: number, p: number, m: number, u1: number, u2: number, ask: number][],
    make(form: number, p: number, m: number, u1: number, u2: number, ask: number) {
      const up = form === 0;
      need(up ? m > 0 : m < 0, "이차항의 계수의 부호가 맞지 않습니다.");
      const at = (x: number) => m * (x - p) * (x - p);
      const [y1, y2, v] = [at(u1), at(u2), at(ask)];
      need(y1 !== 0 && y2 !== 0 && ![y1, y2].includes(v), "주어진 값이 답과 겹칩니다.");
      const rho = Math.abs((u2 - p) / (u1 - p));
      need(rho !== 1 && u1 !== 0 && u2 !== 0, "두 점이 알맞지 않습니다.");
      const pPlus = (rho * u1 - u2) / (rho - 1);
      const pMinus = (u2 + rho * u1) / (1 + rho);
      const other = Math.abs(pPlus - p) < 1e-9 ? pMinus : pPlus;
      need(!Number.isInteger(Math.round(other * 1e9) / 1e9), "다른 후보도 정수입니다.");
      const lin = (u: number) => `${u}-p`;
      const sq = (u: number) => `(${u}-p)^2`;
      const fr = (q: number) => {
        const d = [1, 2, 3, 4, 5, 6, 8, 9].find((k) => Number.isInteger(Math.round(q * k * 1e9) / 1e9))!;
        const nn = Math.round(q * d);
        return d === 1 ? `${nn}` : `${nn < 0 ? "-" : ""}\\dfrac{${Math.abs(nn)}}{${d}}`;
      };
      const rhoT = fr(rho);
      const d1 = (u1 - p) * (u1 - p);
      const mt = m < 0 ? `(${m})` : `${m}`;
      return {
        branch: up ? "작거나 같다, 아래로 볼록" : "크거나 같다, 위로 볼록",
        form,
        slots: [u1, y1, u2, y2, ask],
        answer: `$${v}$`,
        steps: [
          `이차부등식 $f(x)${up ? "\\le " : "\\ge "}0$의 해가 오직 하나이려면 $y=f(x)$의 그래프가 $x$축에 접하고 ${up ? "아래로" : "위로"} 볼록해야 한다. ${up ? "위로" : "아래로"} 볼록하면 접하는 점 밖에서도 부등식이 성립한다. 그러므로 해를 $x=p$라 하면 $m${up ? ">" : "<"}0$인 $m$에 대하여 $f(x)=m(x-p)^2$으로 놓을 수 있다.`,
          `$f(${u1})=m${sq(u1)}=${y1}$, $f(${u2})=m${sq(u2)}=${y2}$이다. 아래 식을 위 식으로 나누면 $${sq(u2)}=${fr(rho * rho)}${sq(u1)}$이므로 $${lin(u2)}=${rhoT}(${lin(u1)})$ 또는 $${lin(u2)}=-${rhoT}(${lin(u1)})$이다.`,
          `앞의 식에서 $p=${fr(pPlus)}$, 뒤의 식에서 $p=${fr(pMinus)}$이고, 해는 정수이므로 $p=${p}$이다. $p=${fr(other)}$는 정수가 아니어서 버린다.`,
          d1 === 1
            ? `$p=${p}$를 $f(${u1})=${y1}$에 넣으면 $m=${m}$이고, $m${up ? ">" : "<"}0$이므로 조건에 맞는다.`
            : `$p=${p}$를 $f(${u1})=${y1}$에 넣으면 $${d1}m=${y1}$에서 $m=${m}$이고, $m${up ? ">" : "<"}0$이므로 조건에 맞는다.`,
          `따라서 $f(${ask})=${mt}\\times ${(ask - p) * (ask - p)}=${v}$이다.`,
        ],
      };
    },
    check([u1, y1, u2, y2, ask], form) {
      // 접하는 점 p 는 y2(u1-p)^2 = y1(u2-p)^2 의 근. 정수인 것 하나만 남아야 한다.
      const poly = E(`(${y2})(${u1}-x)^2-(${y1})(${u2}-x)^2`);
      const cands = zerosOf(poly, "x").exact;
      const whole = cands.filter((c) => c.d === BigInt(1));
      need(cands.length === 2 && whole.length === 1, "정수인 접점이 하나로 정해지지 않습니다.");
      const p = whole[0];
      const d = Qn(Number(u1)).sub(p);
      const m = Qn(Number(y1)).div(d.mul(d));
      const f = E(`(${polyText(rat(m))})(x-(${String(p)}))^2`);
      const one = xSet(`${polyText(f)}${form ? "\\ge " : "\\le "}0`);
      need(regionText(one, "x") === `$x=${String(p)}$`, "해가 하나뿐이 아닙니다.");
      return res(rat(val(put(f, "x", Number(ask)))), cands.map(rat), [eq("m", m)]);
    },
  }),
  spec({
    key: "all-k-holds-x-range-written",
    format: "서술형",
    difficulty: "심화하",
    title: "모든 실수 k에 대하여 성립하는 부등식에서 x의 범위",
    ability: "reasoning",
    plan: "부등식을 k에 대한 이차부등식으로 다시 읽고, 모든 실수 k에서 성립할 조건을 x의 판별식으로 세운다.",
    why: "문자 k가 변수이고 x가 상수인 것으로 보는 관점을 바꾸고, 등호가 성립하는 끝을 따로 판단해야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "모든 실수 $k$에 대하여 부등식 $@>0$이 성립하도록 하는 실수 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "모든 실수 $k$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $x$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 1, -1, 3],
      [1, -1, 1, 4],
      [0, 2, -3, 3],
      [1, 0, -4, 1],
      [0, -2, -2, 5],
    ] as [form: number, a: number, r1: number, r2: number][],
    make(form: number, a: number, r1: number, r2: number) {
      const strict = form === 0;
      const c = 2 * a - (r1 + r2);
      const d = a * a + r1 * r2;
      const X = P.v("x");
      const xa = X.plus(a);
      const rest = X.times(X).times(2).plus(X.times(c)).plus(d);
      const f = `k^2-2${a ? `(${xa.tex})` : "x"}k+${rest.tex}`;
      const q4 = xa.times(xa).minus(rest);
      const out = `$${rangeT(null, [r1, !strict], "x")}$ 또는 $${rangeT([r2, !strict], null, "x")}$`;
      const fx = (r: number) => r + a;
      return {
        branch: strict ? "0보다 크다, 끝을 뺌" : "0 이상, 끝을 넣음",
        form,
        slots: [f],
        answer: out,
        steps: [
          `주어진 부등식을 $k$에 대한 이차부등식으로 보면 이차항의 계수가 $1$로 양수이다. 모든 실수 $k$에 대하여 성립하려면 $k$에 대한 이차방정식의 판별식 $D$가 $D${strict ? "<" : "\\le "}0$이어야 한다.`,
          [
            `$\\dfrac{D}{4}=${a ? `(${xa.tex})^2` : "x^2"}-(${rest.tex})=${q4.tex}$이다.`,
            "부등식을 $k$에 대한 이차부등식으로 보았으나 판별식을 $x$의 식으로 나타내지 못했다.",
            `좌변을 $k$에 대하여 완전제곱식으로 고쳐 $(k-${a ? `(${xa.tex})` : "x"})^2${q4.times(-1).tex.startsWith("-") ? "" : "+"}${q4.times(-1).tex}$의 꼴로 나타내도 된다.`,
            "판별식을 세울 때 $x$의 식을 $k$의 계수로 보지 않고 $x$에 대한 판별식을 세웠다.",
          ],
          [
            `$${q4.tex}${strict ? "<" : "\\le "}0$에서 $${factorK(q4.times(-1), "x")}${strict ? ">" : "\\ge "}0$이므로 ${out}이다.`,
            "$x$에 대한 이차부등식은 세웠으나 부등호의 방향을 바꾸어 풀지 못했다.",
            `$x$에 범위의 안과 밖의 값을 하나씩 넣어 판별식의 부호를 확인해도 된다.`,
            `음수를 곱하면서 부등호의 방향을 바꾸지 않아 $${rangeT([r1, !strict], [r2, !strict], "x")}$로 답하였다.`,
          ],
          [
            strict
              ? `$x=${r1}$이면 좌변은 $${sqT(fx(r1), "k")}$이 되어 $k=${fx(r1)}$일 때 $0$이므로 성립하지 않는다. $x=${r2}$이면 $k=${fx(r2)}$일 때 좌변이 $0$이 되어 성립하지 않는다. 그러므로 두 끝은 뺀다.`
              : `$x=${r1}$이면 좌변은 $${sqT(fx(r1), "k")}$이 되어 $k=${fx(r1)}$일 때도 $0$이므로 성립한다. $x=${r2}$이면 $k=${fx(r2)}$일 때 좌변이 $0$이 되어 성립한다. 그러므로 두 끝은 넣는다.`,
            "판별식에서 범위는 구했으나 끝에서 부등식이 성립하는지 판단하지 못했다.",
            `처음에 판별식의 조건을 $D${strict ? "<" : "\\le "}0$으로 바르게 세워 풀었으면 끝의 판단이 그 안에 들어 있으므로 이 기준을 채운 것으로 본다.`,
            strict ? "판별식이 $0$인 끝에서도 부등식이 성립한다고 보아 끝을 넣었다." : "판별식이 $0$인 끝에서는 부등식이 성립하지 않는다고 보아 끝을 뺐다.",
          ],
          `따라서 구하는 $x$의 값의 범위는 ${out}이다.`,
        ],
      };
    },
    check([f], form) {
      const { f: g, rel } = readIneq(ineq(f, form ? "\\ge " : ">"));
      // k를 변수로, x를 상수로 바꾸어 읽는다.
      const h = swapKX(g);
      const ps = kRegionOf(h, rel, (s) => s === "all", true, "k");
      const [A, B, C] = tri(g, "k");
      const q4 = times(minus(times(B, B), times(scale(A, 4), C)), n(1, 4));
      const ends = endsOf(ps);
      const touch = ends.map((e) => {
        const [a, b] = [val(put(A, "x", rat(e))), val(put(B, "x", rat(e)))];
        return eq("k", b.neg().div(a.add(a)));
      });
      return res(regionText(ps, "x"), [q4], ends.map(rat), touch);
    },
  }),
  spec({
    key: "has-solution-letter-leading-range-written",
    format: "서술형",
    difficulty: "심화하",
    title: "이차항의 계수가 k인 부등식이 해를 가지도록 하는 k의 범위",
    ability: "problem_solving",
    plan: "이차항의 계수가 0, 양수, 음수인 세 경우로 나누어, 볼록한 방향과 꼭짓점의 y좌표로 해가 있는지 판단한다.",
    why: "볼록한 방향에 따라 해가 늘 있는 경우와 조건이 필요한 경우가 갈리므로 세 경우를 나누어 판단해야 한다.",
    concepts: [2],
    pre: [VERTEX, MINIMUM],
    prompt: [
      "$x$에 대한 부등식 $@<0$이 해를 가지도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 부등식 $@>0$이 해를 가지도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    // 셋째 값이 1이면 일차항의 계수가 k의 배수가 아닌 식 kx^2+2hx+c 이다. 이때는 k=0 이 일차부등식이 되어 답에 든다.
    args: [
      [0, 1, 3, 0],
      [1, 1, -5, 0],
      [0, 2, 2, 1],
      [1, -2, -12, 0],
      [1, 3, -3, 1],
    ] as [form: number, h: number, c: number, kind: number][],
    make(form: number, h: number, c: number, kind: number) {
      const lt = form === 0;
      need(lt ? c > 0 : c < 0, "k=0일 때 좌변이 상수인 경우가 맞지 않습니다.");
      if (kind === 1) return linearAtZero(lt, h, c);
      const t = c / (h * h);
      need(Number.isInteger(t), "끝이 정수가 아닙니다.");
      const [A, B, C]: Co[] = [[1, 1, 0], [2 * h, 1, 0], [c, 0, 1]];
      const f = pquad(A, B, C);
      const ans = lt ? `$k<0$ 또는 $k>${t}$` : `$k<${t}$ 또는 $k>0$`;
      const K = P.v("k");
      const top = K.times(-h * h).plus(c);
      return {
        branch: lt ? "0보다 작은 해, 위로 볼록이면 늘 있음" : "0보다 큰 해, 아래로 볼록이면 늘 있음",
        form,
        slots: [f],
        answer: ans,
        steps: [
          "이차항의 계수 $k$의 부호에 따라 그래프의 모양이 바뀌므로 $k=0$, $k>0$, $k<0$인 경우로 나눈다.",
          [
            `$k=0$이면 좌변은 $x$에 관계없이 $${c}$이고 $0$보다 ${lt ? "크므로" : "작으므로"} 부등식을 만족시키는 $x$가 없다. 곧 $k=0$은 조건에 맞지 않는다.`,
            "$k=0$인 경우를 따로 살폈으나 해가 있는지 판단하지 못했다.",
            `$k=0$이면 $x$가 없어져 수 $${c}$와 $0$의 크기를 견주는 거짓인 부등식이 됨을 밝혀도 된다.`,
            "$k=0$이면 해가 있다고 보아 $k=0$을 넣었다.",
          ],
          [
            `$k${lt ? "<" : ">"}0$이면 그래프가 ${lt ? "위로" : "아래로"} 볼록하고 축이 직선 $x=${-h}$이므로, 축에서 멀어질수록 함숫값이 한없이 ${lt ? "작아져" : "커져"} 부등식을 만족시키는 $x$가 있다.`,
            `$k${lt ? "<" : ">"}0$인 경우를 살폈으나 해가 늘 있는 까닭을 밝히지 못했다.`,
            `$k${lt ? "<" : ">"}0$이면 판별식 $\\dfrac{D}{4}=${h * h === 1 ? "" : h * h}k^2-${c}k$가 양수임을 보여도 된다.`.replace("-" + "-", "+"),
            `$k${lt ? ">" : "<"}0$인 경우만 보고 $k${lt ? "<" : ">"}0$인 경우를 빠뜨렸다.`,
          ],
          [
            `$k${lt ? ">" : "<"}0$이면 $${f}=k${sqT(-h)}${top.tex.startsWith("-") ? "" : "+"}${top.tex}$이므로 ${lt ? "최솟값" : "최댓값"} $${top.tex}$이 $0$${lt ? "보다 작아야" : "보다 커야"} 한다. 곧 $k${lt ? ">" : "<"}${t}$이다.`,
            "볼록한 방향은 밝혔으나 꼭짓점의 $y$좌표에 대한 조건을 세우지 못했다.",
            `판별식을 써서 $\\dfrac{D}{4}>0$으로 세워 풀어도 된다.`,
            `꼭짓점의 $y$좌표가 $0$${lt ? " 이하" : " 이상"}이면 된다고 보아 $k=${t}$를 넣었다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? ">" : "<");
      const ps = kRegion(text, (s) => s !== "none", false);
      const { f: g } = readIneq(text);
      const [A, B, C] = tri(g);
      const b0 = val(put(B, "k", 0));
      if (!b0.eq(Qn(0))) {
        // 일차항의 계수가 k의 배수가 아니면 k=0 에서 일차부등식이 된다.
        const root = val(put(C, "k", 0)).neg().div(b0);
        const q4 = minus(times(times(B, B), n(1, 4)), times(A, C));
        return res(regionText(ps), [rat(root)], [eq("\\dfrac{D}{4}", q4)], zerosOf(q4).exact.map(rat));
      }
      const axis = touchX(text, Qn(1));
      const top = put(g, "x", rat(axis));
      return res(regionText(ps), [rat(val(put(C, "k", 0)))], [eq("x", axis)], [top, ...zerosOf(top).exact.filter((z) => !z.eq(Qn(0))).map(rat)]);
    },
  }),
];
