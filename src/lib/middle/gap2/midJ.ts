/**
 * 중학 보강 4차 2차 — 중3-1 넷째 묶음 M3-143 ~ M3-146 (규칙 fix-mid2a · fix-mid3a · fix-mid3b).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례(검토 번호)다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(`midKit`). 넷이 안 되면 단답형만.
 * 🔴 보기는 처음부터 «값이 될 수 있는 범위 안의 실수»로만 만든다(총괄 msg_3fe74b80ef4b) —
 *    범위 밖(풀지 않고 지워지는 값)의 실수는 보기에서 뺀다. 그래서 넷이 안 되면 단답형만.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 * 🔴 단원의 자리 — 그 단원까지 배운 도구만으로 풀려야 한다(fix-mid3a 1 · 3, 총괄 msg_0e63e134da12 의 넓힌 표).
 *    중3-1 의 차례와 도구(앞 단원은 `midH.ts` 머리의 표):
 *
 * | 단원 | 쓸 수 있는 도구 | 쓰면 안 되는 도구(뒤에서 배움) |
 * |---|---|---|
 * | 다항식의 곱셈 | 곱셈 공식 · 분모가 √p±√n, √m±c 꼴인 수의 유리화 | 인수분해 · 이차방정식 |
 * | 인수분해의 응용 | 인수분해 공식(합차 · 완전제곱식) · 거듭 인수분해 · 수의 계산에 인수분해 | 이차방정식 · 이차함수 |
 * | 이차방정식(풀이 · 활용) | 인수분해 · 완전제곱식 · 근의 공식 | 근과 계수의 관계 · 판별식(중3 밖) |
 * | 이차함수와 그래프 | y=ax² · y=a(x−p)²+q 의 꼴 · 평행이동 · 꼭짓점 · 축 · 중2 의 경우의 수와 확률 | 일반형 y=ax²+bx+c 를 완전제곱식으로 고치기 |
 * | 이차함수 y=ax²+bx+c의 그래프 | 완전제곱식으로 고쳐 꼭짓점 · 축 · y절편 · 사분면 · 증가와 감소 · 이차방정식 풀이 | 근과 계수의 관계 · 판별식 · 미분 |
 *
 * 시험이 단원마다 발문과 해설을 이 표로 거른다(`gap2MidJ.test.ts`).
 */
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { eulReul, iGa, waGwa } from "../m2Josa";
import type { TypeEntry } from "../types";
import {
  type Built,
  choose5,
  fixedCatalog,
  lin,
  type Named,
  type Opt,
  type WrongOpt,
  wrongs4,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────────── M3-143 인수분해의 응용 ─────────────────────────────

/** a^{2^r}−1 의 거듭 인수분해 — 위 인수부터 [a^{2^{r−1}}+1, …, a²+1, a+1, a−1] */
function chain(a: number, r: number): { tex: string; v: number }[] {
  const out: { tex: string; v: number }[] = [];
  for (let i = r - 1; i >= 0; i -= 1) {
    const e = 2 ** i;
    out.push({ tex: `${a}${e === 1 ? "" : `^{${e}}`}+1`, v: a ** e + 1 });
  }
  out.push({ tex: `${a}-1`, v: a - 1 });
  return out;
}

/**
 * 030 `div` — $a^{2^r}-1$ 을 합차 공식으로 거듭 인수분해해, 보기 다섯 가운데 약수가 **아닌** 것.
 * 약수인 보기는 인수 몇 개의 곱이고, 아닌 보기는 «같은 인수가 두 번 들어 있다고 본» 수다.
 * 값의 약속: 정답과 실수의 값은 **고른 번호**(1 ~ 5). 보기마다 까닭을 해설에 쓴다.
 */
type DivRow = { tag: "div"; a: number; r: number; opts: readonly number[] };
function divFrom({ a, r, opts }: DivRow): Built {
  const fs = chain(a, r).filter((f) => f.v > 1);
  const N = a ** (2 ** r) - 1;
  // 보기는 작은 수부터(fix-mid4a 1 — 정답만 차례를 깨면 풀지 않고 드러난다)
  if (opts.length !== 5 || opts.some((v, i) => i > 0 && v <= opts[i - 1]!))
    throw new Error(`보기는 서로 다른 다섯 수를 작은 수부터: ${a} ${r}`);
  /** 그 수가 되는 인수의 곱(인수가 가장 적은 것) — 없으면 null */
  const factorsOf = (v: number): number[] | null => {
    let best: number[] | null = null;
    for (let mask = 1; mask < 1 << fs.length; mask += 1) {
      const idx = fs.flatMap((_, i) => ((mask >> i) & 1 ? [i] : []));
      if (idx.reduce((s, i) => s * fs[i]!.v, 1) !== v) continue;
      if (!best || idx.length < best.length) best = idx;
    }
    return best;
  };
  const bad = opts.flatMap((v, i) => (N % v === 0 ? [] : [i]));
  if (bad.length !== 1)
    throw new Error(`약수가 아닌 보기가 하나가 아니다: ${a} ${r} ${bad}`);
  const at = bad[0]!;
  type Opt5 = { v: number; reason: string; idx?: number[] };
  const five: Opt5[] = opts.map((v, i) => {
    if (i === at)
      return {
        v,
        reason: `$${N}\\div ${v}$의 나머지가 $${N % v}$이므로 약수가 아니다.`,
      };
    const idx = factorsOf(v);
    if (!idx) throw new Error(`인수의 곱이 아닌 약수 보기: ${a} ${r} ${v}`);
    return {
      v,
      idx,
      reason:
        idx.length === 1
          ? `$${v}=${fs[idx[0]!]!.tex}$은 인수이므로 약수이다.`
          : `$${v}=${idx.map((j) => `(${fs[j]!.tex})`).join("\\times")}$이고 모두 인수이므로 약수이다.`,
    };
  });
  // 가장 많은 인수의 곱인 보기를 약수가 아니라고 보는 것이 핵심 실수(끝까지 인수분해하지 않음)
  const named: Named[] = five.flatMap((o, i) =>
    o.idx
      ? [
          {
            name:
              o.idx.length === 1
                ? `${o.v} 가 인수임을 못 봄`
                : `${o.v} 가 인수 ${o.idx.length} 개의 곱임을 못 봄`,
            v: i + 1,
          },
        ]
      : [],
  );
  const most = five
    .map((o, i) => ({ n: o.idx?.length ?? 0, i }))
    .sort((x, y) => y.n - x.n || x.i - y.i)[0]!;
  const full = chain(a, r);
  const e = 2 ** r;
  return {
    key: `div|${a}|${r}`,
    tag: "div",
    answer: at + 1,
    named,
    core: [named.find((x) => x.v === most.i + 1)!.name],
    body: {
      content: [
        `다음 중 $${a}^{${e}}-1$의 약수가 아닌 것은?`,
        ...five.map((o, i) => `${CHOICE_MARKS[i]} $${o.v}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[at]!,
      solution: [
        `$a^{2}-b^{2}=(a+b)(a-b)$를 거듭 쓰면 $${a}^{${e}}-1=${full.map((f) => `(${f.tex})`).join("")}=${full.map((f) => f.v).join("\\times ")}$이다.`,
        ...five.map((o, i) => `${CHOICE_MARKS[i]} ${o.reason}`),
        `따라서 약수가 아닌 것은 ${CHOICE_MARKS[at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, r, N, at, fake: opts[at]! },
    },
  };
}

/**
 * 030 `pair` — $a^{2k}-1$ 이 $L$ 과 $H$ 사이의 두 자연수로 나누어떨어질 때 두 수의 합.
 * $(a^{k}-1)(a^{k}+1)$ 로 나눈다 — 범위 안의 약수가 그 둘뿐인 줄만(지으며 센다).
 * $a^{2k}-1$ 을 $(a^{k}-1)^{2}$ 처럼 보는 실수가 핵심.
 */
type PairRow = { tag: "pair"; a: number; k: number; L: number; H: number };
function pairFrom({ a, k, L, H }: PairRow): Built {
  const N = a ** (2 * k) - 1;
  const lo = a ** k - 1;
  const hi = a ** k + 1;
  const inRange: number[] = [];
  for (let d = L + 1; d < H; d += 1) if (N % d === 0) inRange.push(d);
  if (inRange.join() !== `${lo},${hi}`)
    throw new Error(`범위 안의 약수가 둘이 아니다: ${a} ${k} ${inRange}`);
  const ans = lo + hi;
  const named: Named[] = [
    { name: "(a^k−1)² 로 보고 a^k−1 을 두 번 더함", v: 2 * lo },
    { name: "두 수의 차를 구함", v: hi - lo },
    { name: "a^k+1 하나만 답함", v: hi },
    { name: "a^k−1 하나만 답함", v: lo },
  ];
  const ak = `${a}^{${k}}`;
  return {
    key: `pair|${a}|${k}|${L}|${H}`,
    tag: "pair",
    answer: ans,
    named,
    core: ["(a^k−1)² 로 보고 a^k−1 을 두 번 더함"],
    body: {
      content: `$${a}^{${2 * k}}-1$은 $${L}$${waGwa(L)} $${H}$ 사이의 두 자연수로 나누어떨어진다. 이 두 자연수의 합을 구하시오.`,
      answer: M(ans),
      // 보기는 값이 될 수 있는 범위(L 과 H 사이 두 수의 합 → 2L 과 2H 사이) 안의 실수만(msg_3fe74b80ef4b)
      distractors: wrongs4(
        ans,
        named.filter((x) => x.v > 2 * L && x.v < 2 * H),
      ),
      solution: [
        `$${a}^{${2 * k}}-1=(${ak})^{2}-1^{2}=(${ak}+1)(${ak}-1)$이다.`,
        `$${ak}=${a ** k}$이므로 $${a}^{${2 * k}}-1=${hi}\\times ${lo}$이고, $${hi}$${waGwa(hi)} $${lo}$${iGa(lo)} 모두 $${L}$${waGwa(L)} $${H}$ 사이에 있다.`,
        `따라서 두 자연수의 합은 $${hi}+${lo}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, k, L, H },
    },
  };
}

// ───────────────────────────── M3-144 이차함수 y=ax²+bx+c 의 그래프 ─────────────────────────────

const QUAD_NAME = ["", "제1사분면", "제2사분면", "제3사분면", "제4사분면"];
/** 점 (x, y) 가 놓인 사분면(축 위면 0) */
const quadOf = (x: number, y: number) =>
  x > 0 && y > 0
    ? 1
    : x < 0 && y > 0
      ? 2
      : x < 0 && y < 0
        ? 3
        : x > 0 && y < 0
          ? 4
          : 0;

/**
 * 023 `quad` — $y=ax^{2}+bx+k$ 의 그래프가 사분면 하나(`Q`)를 지나지 않게 하는 $k$ 의 최솟값($a>0$) · 최댓값($a<0$).
 * 축이 그 사분면 쪽에 있으면 꼭짓점의 $y$좌표가, 반대쪽에 있으면 $y$절편이 조건을 정한다(fix-mid4a 라 —
 * 여섯 가운데 둘은 $y$절편 쪽). 앞쪽은 $y$절편만 보는 실수, 뒤쪽은 꼭짓점만 보는 실수가 핵심.
 */
type QuadRow = { tag: "quad"; a: number; b: number; Q: 1 | 2 | 3 | 4 };
/** 그 사분면의 x 쪽(+1 · −1)과 y 쪽 */
const quadSide = (Q: number) => ({
  sx: Q === 1 || Q === 4 ? 1 : -1,
  sy: Q === 1 || Q === 2 ? 1 : -1,
});
/**
 * 원점 · x축 · y축 대칭을 지운 열쇠 — 대칭으로 옮긴 문항은 같은 문항이다(fix-mid4a 라).
 * y축 대칭 (a, −b, x 쪽 반대) · x축 대칭 (−a, −b, y 쪽 반대) · 원점 대칭 (−a, b, 둘 다 반대).
 */
export function quadSymKey(a: number, b: number, Q: number): string {
  const { sx, sy } = quadSide(Q);
  const q = (x: number, y: number) => (x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3);
  return [
    [a, b, q(sx, sy)],
    [a, -b, q(-sx, sy)],
    [-a, -b, q(sx, -sy)],
    [-a, b, q(-sx, -sy)],
  ]
    .map((v) => v.join(","))
    .sort()[0]!;
}
function quadFrom({ a, b, Q }: QuadRow): Built {
  const { sx, sy } = quadSide(Q);
  // 아래로 볼록이면 아래쪽 사분면, 위로 볼록이면 위쪽 사분면을 묻는다
  if (Math.sign(a) !== -sy) throw new Error(`볼록한 쪽과 사분면이 맞지 않는다`);
  if (b % (2 * a) !== 0 || (b * b) % (4 * a) !== 0)
    throw new Error(`축과 꼭짓점이 정수가 아니다: ${a} ${b}`);
  const h = -b / (2 * a);
  const top = (b * b) / (4 * a); // 꼭짓점의 y좌표 = k − top
  if (h === 0) throw new Error(`축이 y축이다`);
  const near = Math.sign(h) === sx; // 축이 그 사분면 쪽
  const ans = near ? top : 0;
  const sg = Math.sign(a);
  // 차례는 검토의 보기(fix-mid4a 라)가 나오는 차례 — 앞의 것부터 넷
  const named: Named[] = [
    { name: "축의 위치를 안 보고 꼭짓점의 y좌표만 봄", v: top },
    { name: "y절편만 보고 k 의 부호로 정함", v: 0 },
    { name: "a 로 나누지 않고 (b/2)² 을 씀", v: (sg * b * b) / 4 },
    { name: "(b/2)² 을 a² 으로 나눔", v: (sg * b * b) / (4 * a * a) },
    { name: "b/2 를 제곱하지 않음", v: (sg * Math.abs(b)) / 2 },
    { name: "꼭짓점의 x좌표를 답함", v: sg * Math.abs(h) },
    { name: "4a 대신 2a 로 나눔", v: 2 * top },
    { name: "b² 을 그대로 씀", v: sg * b * b },
  ];
  const ax2 = `${a === 1 ? "" : a === -1 ? "-" : a}x^{2}`;
  const bx = `${b > 0 ? "+" : "-"}${Math.abs(b)}x`;
  const vy = `k${top > 0 ? "-" : "+"}${Math.abs(top)}`;
  const up = a > 0;
  const word = up ? "최솟값" : "최댓값";
  const xSide = sx > 0 ? "x>0" : "x<0";
  const hSide = h > 0 ? "x>0" : "x<0";
  const sq = `${a === 1 ? "" : a === -1 ? "-" : a}(x${h > 0 ? "-" : "+"}${Math.abs(h)})^{2}`;
  const first = `$y=${ax2}${bx}+k=${sq}+${vy}$이므로 꼭짓점은 $(${h}, ${vy})$이고 축은 직선 $x=${h}$이다.`;
  // x 쪽에서 축에서 멀어질수록 y 가 커지는지(아래로 볼록) 작아지는지
  const grow = sx > 0 ? "커질수록" : "작아질수록";
  const solution = near
    ? [
        first,
        `그래프가 ${up ? "아래로 볼록" : "위로 볼록"}하고 축이 $${xSide}$인 쪽에 있으므로, $${xSide}$에서 $y$의 ${up ? "가장 작은" : "가장 큰"} 값은 꼭짓점의 $y$좌표이다.`,
        `${QUAD_NAME[Q]}을 지나지 않으려면 $${vy}${up ? "\\ge" : "\\le"} 0$, 곧 $k${up ? "\\ge" : "\\le"} ${ans}$이어야 한다. 꼭짓점의 $y$좌표가 $0$일 때는 그래프가 $x$축에 닿기만 하므로 그 사분면을 지나지 않는다.`,
        `따라서 $k$의 ${word}은 $${ans}$이다.`,
      ]
    : [
        first,
        `축이 $${hSide}$인 쪽에 있고 ${up ? "아래로" : "위로"} 볼록하므로 $${xSide}$에서 $x$의 값이 ${grow} $y$의 값이 ${up ? "커진다" : "작아진다"}.`,
        `$y$축과 만나는 점의 $y$좌표 $k$가 $0$ ${up ? "이상" : "이하"}이면 $${xSide}$에서 늘 $y${up ? ">" : "<"}0$이고, $0$보다 ${up ? "작으면" : "크면"} ${QUAD_NAME[Q]}을 지난다.`,
        `따라서 $k$의 ${word}은 $0$이다.`,
      ];
  // «사분면» · «값» 은 받침이 있어 조사는 늘 «을» · «은»
  return {
    key: `quad|${quadSymKey(a, b, Q)}`,
    tag: "quad",
    answer: ans,
    named,
    core: [
      near
        ? "y절편만 보고 k 의 부호로 정함"
        : "축의 위치를 안 보고 꼭짓점의 y좌표만 봄",
    ],
    body: {
      content: `이차함수 $y=${ax2}${bx}+k$의 그래프가 ${QUAD_NAME[Q]}을 지나지 않도록 하는 상수 $k$의 ${word}을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { a, b, Q, h, top },
    },
  };
}

/**
 * 062 `vertex` — (가) $y=ax^{2}$ 과 포개어진다 (나) 꼭짓점이 직선 위 · 정한 사분면 위 (다) $y$절편.
 * 꼭짓점의 $x$좌표 $p$ 에 대한 이차방정식의 두 근 가운데 사분면 조건으로 하나를 고른다 — 다른 근을 쓰는 실수가 핵심.
 */
type VertexRow = {
  tag: "vertex";
  a: number;
  p1: number;
  p2: number;
  n: number;
};
function vertexFrom({ a, p1, p2, n }: VertexRow): Built {
  const m = -a * (p1 + p2);
  const c0 = n - a * p1 * p2;
  const q1 = m * p1 + n;
  const q2 = m * p2 + n;
  const Q = quadOf(p1, q1);
  if (!Q || quadOf(p2, q2) === Q || !quadOf(p2, q2))
    throw new Error(`사분면으로 근이 갈리지 않는다`);
  const ans = p1 + q1;
  const named: Named[] = [
    { name: "사분면 조건으로 고르지 않고 다른 근을 씀", v: p2 + q2 },
    { name: "꼭짓점의 x좌표만 답함", v: p1 },
    { name: "꼭짓점의 y좌표만 답함", v: q1 },
    { name: "합 대신 곱을 구함", v: p1 * q1 },
  ];
  const line = lin([
    [m, "x"],
    [n, ""],
  ]);
  const ax2 = `${a === 1 ? "" : a === -1 ? "-" : a}x^{2}`;
  const eq = lin([
    [a, "p^{2}"],
    [m, "p"],
    [n - c0, ""],
  ]);
  const pn = (v: number) => (v < 0 ? `(${v})` : `${v}`);
  return {
    key: `vertex|${a}|${p1}|${p2}|${n}`,
    tag: "vertex",
    answer: ans,
    named,
    core: ["사분면 조건으로 고르지 않고 다른 근을 씀"],
    body: {
      content: [
        `이차함수 $y=ax^{2}+bx+c$의 그래프가 다음 조건을 모두 만족시킬 때, 꼭짓점의 $x$좌표와 $y$좌표의 합을 구하시오.`,
        `(가) $y=${ax2}$의 그래프를 평행이동하면 완전히 포개어진다.`,
        `(나) 꼭짓점은 직선 $y=${line}$ 위에 있고, ${QUAD_NAME[Q]} 위에 있다.`,
        `(다) $y$축과 점 $(0, ${c0})$에서 만난다.`,
      ].join("\n"),
      answer: M(ans),
      // 보기는 값이 될 수 있는 범위 안의 실수만(msg_3fe74b80ef4b) — 직선 위 · 그 사분면 위 점 (p, mp+n) 의 p+q 가 닿는 범위
      distractors: wrongs4(
        ans,
        named.filter((x) => {
          const ss: number[] = [];
          for (let p = -200; p <= 200; p += 0.01)
            if (quadOf(p, m * p + n) === Q) ss.push((1 + m) * p + n);
          return (
            ss.length > 0 && x.v > Math.min(...ss) && x.v < Math.max(...ss)
          );
        }),
      ),
      solution: [
        `(가)에서 $a=${a}$이므로 꼭짓점을 $(p, q)$라 하면 $y=${a === 1 ? "" : a === -1 ? "-" : a}(x-p)^{2}+q$이다.`,
        `(나)에서 $q=${lin([
          [m, "p"],
          [n, ""],
        ])}$이고, (다)에서 $x=0$일 때 $y=${a === 1 ? "" : a === -1 ? "-" : a}p^{2}+q=${c0}$이다.`,
        `두 식에서 $${eq}=0$이고, 이를 풀면 $p=${p1}$ 또는 $p=${p2}$이다.`,
        `꼭짓점은 $p=${p1}$일 때 $(${p1}, ${q1})$, $p=${p2}$일 때 $(${p2}, ${q2})$이고, 이 가운데 ${QUAD_NAME[Q]} 위에 있는 점은 $(${p1}, ${q1})$이다.`,
        `따라서 꼭짓점은 $(${p1}, ${q1})$이고, 구하는 합은 $${p1}+${pn(q1)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, p1, p2, n, m, c0 },
    },
  };
}

// ───────────────────────────── M3-145 이차함수와 그래프 — 주사위로 정하는 평행이동 ─────────────────────────────

const gcdJ = (x: number, y: number): number =>
  y ? gcdJ(y, x % y) : Math.abs(x);
/** 확률 K/36 — 기약분수(1 이면 1, 0 이면 0) */
const probTex = (K: number) => {
  if (K === 0) return "0";
  if (K === 36) return "1";
  const g = gcdJ(K, 36);
  return `\\dfrac{${K / g}}{${36 / g}}`;
};
/** 계수 [분자, 분모] 의 x² 항 — 1 이면 x², 분수면 \dfrac{1}{2}x² */
const sqTerm = ([p, q]: readonly [number, number], body = "x^{2}") => {
  const sign = p < 0 ? "-" : "";
  const a = Math.abs(p);
  if (q === 1) return `${sign}${a === 1 ? "" : a}${body}`;
  return `${sign}\\dfrac{${a}}{${q}}${body}`;
};
const PAIRS = Array.from({ length: 36 }, (_, i) => [
  Math.floor(i / 6) + 1,
  (i % 6) + 1,
]) as [number, number][];
/** 첫째 눈 m 마다 맞는 둘째 눈을 «m=1 일 때 n=2, 3 · …» 로 */
function listByM(ok: (m: number, n: number) => boolean): string {
  const parts: string[] = [];
  for (let m = 1; m <= 6; m += 1) {
    const ns = [1, 2, 3, 4, 5, 6].filter((n) => ok(m, n));
    if (ns.length)
      parts.push(`$m=${m}$일 때 $n=${ns.join(", ")}$의 $${ns.length}$가지`);
  }
  return parts.join(", ");
}

/**
 * 029 `allq` — $y=\pm cx^{2}$ 의 그래프를 x축의 방향으로 m(첫째 눈), y축의 방향으로 ∓n(둘째 눈)만큼 옮긴 그래프가
 * 네 사분면을 모두 지날 확률. 꼭짓점은 x축 너머에 있으므로 y절편의 부호가 정한다($cm^{2}<n$).
 * 꼭짓점만 보고 늘 지난다고 보는 실수가 핵심.
 */
type AllqRow = {
  tag: "allq";
  dir: 1 | -1;
  /** |계수| = c[0]/c[1] */
  c: readonly [number, number];
  salt?: number;
};
function allqFrom({ dir, c, salt = 0 }: AllqRow): Built {
  const cv = c[0] / c[1];
  const cnt = (ok: (m: number, n: number) => boolean) =>
    PAIRS.filter(([m, n]) => ok(m, n)).length;
  const good = (m: number, n: number) => cv * m * m < n - 1e-9;
  const K = cnt(good);
  if (K === 0 || K === 36) throw new Error(`확률이 0 또는 1`);
  const o = (k: number): Opt => ({ tex: probTex(k), v: k / 36 });
  const right = o(K);
  const wrong: WrongOpt[] = [
    // 보기 1 은 (6, 1) 하나만 대어 보면 지워진다 — 여사건을 답한 값으로(fix-mid4a 사)
    { name: "여사건의 확률을 답함", ...o(36 - K) },
    {
      name: "y절편이 0 인 경우도 셈",
      ...o(cnt((m, n) => cv * m * m <= n + 1e-9)),
    },
    {
      name: "y절편의 부호 조건을 반대로",
      ...o(cnt((m, n) => cv * m * m > n + 1e-9)),
    },
    {
      name: "y절편을 구할 때 m 을 제곱하지 않음",
      ...o(cnt((m, n) => cv * m < n - 1e-9)),
    },
  ];
  const ch = choose5(right, wrong, [dir, c[0], c[1], salt]);
  if (!ch) throw new Error(`보기가 모자란다: allq ${dir} ${c}`);
  const base = sqTerm([dir * c[0], c[1]]);
  const moved = sqTerm([dir * c[0], c[1]], "(x-m)^{2}");
  const up = dir === 1;
  const cm2 =
    c[1] === 1
      ? `${c[0] === 1 ? "" : c[0]}m^{2}`
      : `\\dfrac{${c[0]}}{${c[1]}}m^{2}`;
  return {
    key: `allq|${dir}|${c[0]}|${c[1]}`,
    tag: "allq",
    answer: K / 36,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["y절편의 부호 조건을 반대로"],
    body: {
      content: [
        `주사위 한 개를 두 번 던져 처음에 나온 눈의 수를 $m$, 두 번째에 나온 눈의 수를 $n$이라 하자. 이차함수 $y=${base}$의 그래프를 $x$축의 방향으로 $m$만큼, $y$축의 방향으로 $${up ? "-n" : "n"}$만큼 평행이동한 그래프가 제1사분면, 제2사분면, 제3사분면, 제4사분면을 모두 지날 확률은?`,
        ...ch.lines,
      ].join("\n"),
      answer: CHOICE_MARKS[ch.at]!,
      solution: [
        `평행이동한 그래프의 식은 $y=${moved}${up ? "-n" : "+n"}$이고, 꼭짓점 $(m, ${up ? "-n" : "n"})$은 ${up ? "제4사분면" : "제1사분면"} 위에 있다.`,
        `그래프가 ${up ? "아래로" : "위로"} 볼록하고 축 $x=m$이 $y$축의 오른쪽에 있으므로, $x<0$에서는 $x$의 값이 작아질수록 $y$의 값이 ${up ? "커진다" : "작아진다"}.`,
        // 늘 지나는 세 사분면(fix-mid4a 아)
        up
          ? `꼭짓점이 제4사분면 위에 있고 그래프가 아래로 볼록하므로 제1사분면, 제2사분면, 제4사분면은 늘 지난다. 따라서 제3사분면을 지나는지만 보면 된다.`
          : `꼭짓점이 제1사분면 위에 있고 그래프가 위로 볼록하므로 제1사분면, 제3사분면, 제4사분면은 늘 지난다. 따라서 제2사분면을 지나는지만 보면 된다.`,
        `$y$축과 만나는 점의 $y$좌표는 $${up ? `${cm2}-n` : `-${cm2}+n`}$이다. 이 값이 ${up ? "$0$ 이상이면 $x<0$에서 늘 $y>0$이라 제3사분면" : "$0$ 이하이면 $x<0$에서 늘 $y<0$이라 제2사분면"}을 지나지 않고, ${up ? "$0$보다 작으면" : "$0$보다 크면"} 네 사분면을 모두 지난다.`,
        `따라서 $${cm2}<n$이어야 하고, 이를 만족시키는 $(m, n)$은 ${listByM(good)}${listByM(good).includes("가지, ") ? `로 모두 $${K}$가지` : "뿐"}이다.`,
        `구하는 확률은 $\\dfrac{${K}}{36}${gcdJ(K, 36) === 1 ? "" : `=${probTex(K)}`}$이고, 답은 ${CHOICE_MARKS[ch.at]}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { dir, c0: c[0], c1: c[1], K },
    },
  };
}

/**
 * 035 `point` — $y=ax^{2}$ 의 그래프를 x축의 방향으로 m, y축의 방향으로 −n 만큼 옮긴 그래프가 점 (s, t) 를 지날 확률.
 * $n=a(s-m)^{2}-t$ 가 1 ~ 6 인 m 을 센다. 평행이동한 식을 $(x+m)^{2}$ 으로 쓰는 실수가 핵심.
 */
type PointRow = {
  tag: "point";
  a: number;
  s: number;
  t: number;
  salt?: number;
};
function pointFrom({ a, s, t, salt = 0 }: PointRow): Built {
  const die = (v: number) => Number.isInteger(v) && v >= 1 && v <= 6;
  const cnt = (f: (m: number) => number) =>
    [1, 2, 3, 4, 5, 6].filter((m) => die(f(m))).length;
  const nOf = (m: number) => a * (s - m) ** 2 - t;
  const K = cnt(nOf);
  if (K < 2) throw new Error(`맞는 경우가 모자란다: point ${a} ${s} ${t}`);
  const o = (k: number): Opt => ({ tex: probTex(k), v: k / 36 });
  const right = o(K);
  const wrong: WrongOpt[] = [
    {
      name: "x축 방향의 평행이동을 (x+m)² 으로 씀",
      ...o(cnt((m) => a * (s + m) ** 2 - t)),
    },
    {
      name: "점의 y좌표를 대입할 때 부호를 반대로",
      ...o(cnt((m) => a * (s - m) ** 2 + t)),
    },
    // a=1 이면 «a 를 곱하지 않음»은 실수가 아니다
    ...(a === 1
      ? []
      : [{ name: "a 를 곱하지 않음", ...o(cnt((m) => (s - m) ** 2 - t)) }]),
    {
      name: "y축의 방향으로 −n 을 +n 으로 씀",
      ...o(cnt((m) => t - a * (s - m) ** 2)),
    },
  ];
  // 실수의 값이 겹쳐 보기 넷을 못 채우면 단답형만(fix-mid2a)
  const ch = choose5(right, wrong, [a, s, t, salt]);
  const ok = (m: number) => die(nOf(m));
  const ms = [1, 2, 3, 4, 5, 6].filter(ok);
  const ax = a === 1 ? "" : `${a}`;
  return {
    key: `point|${a}|${s}|${t}`,
    tag: "point",
    answer: K / 36,
    named: wrong.map((w) => ({ name: w.name, v: w.v })),
    core: ["x축 방향의 평행이동을 (x+m)² 으로 씀"],
    body: {
      content: [
        `주사위 한 개를 두 번 던져 처음에 나온 눈의 수를 $m$, 두 번째에 나온 눈의 수를 $n$이라 하자. 이차함수 $y=${ax}x^{2}$의 그래프를 $x$축의 방향으로 $m$만큼, $y$축의 방향으로 $-n$만큼 평행이동한 그래프가 점 $(${s}, ${t})$${eulReul(Math.abs(t))} 지날 확률${ch ? "은?" : "을 구하시오."}`,
        ...(ch ? ch.lines : []),
      ].join("\n"),
      answer: ch ? CHOICE_MARKS[ch.at]! : `$${probTex(K)}$`,
      ...(ch ? {} : { distractors: [] }),
      solution: [
        `평행이동한 그래프의 식은 $y=${ax}(x-m)^{2}-n$이다.`,
        `점 $(${s}, ${t})$${eulReul(Math.abs(t))} 지나므로 $${t}=${ax}(${s}-m)^{2}-n$, 곧 $n=${ax}(${s}-m)^{2}${t < 0 ? `+${-t}` : t > 0 ? `-${t}` : ""}$이다.`,
        `$m=1, 2, \\cdots, 6$을 넣으면 $n$은 차례로 ${[1, 2, 3, 4, 5, 6].map((m) => `$${nOf(m)}$`).join(", ")}이고, 이 가운데 주사위의 눈인 것은 ${ms.map((m) => `$m=${m}$일 때의 $${nOf(m)}$`).join(", ")}이다.`,
        `따라서 $(m, n)$은 ${ms.map((m) => `$(${m}, ${nOf(m)})$`).join(", ")}의 $${K}$가지이고, 구하는 확률은 $${gcdJ(K, 36) === 1 ? "" : `\\dfrac{${K}}{36}=`}${probTex(K)}$이다.${ch ? ` 답은 ${CHOICE_MARKS[ch.at]}이다.` : ""}`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, s, t, K },
    },
  };
}

// ───────────────────────────── M3-146 이차함수 y=ax²+bx+c 의 그래프 — 축 · 증가와 감소 ─────────────────────────────

const pmJ = (v: number) => (v < 0 ? `-${-v}` : `+${v}`);
/** ax²+bx+c 의 글 — 0 인 항은 뺀다 */
const polyTex = (a: number, b: number, c: number) =>
  `${sqTerm([a, 1])}${b === 0 ? "" : `${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}x`}${c === 0 ? "" : pmJ(c)}`;
/** 증가 · 감소의 말 — a>0 이면 경계 왼쪽이 감소 */
const incDec = (a: number, s: number) =>
  a > 0
    ? `$x<${s}$일 때 $x$의 값이 증가하면 $y$의 값은 감소하고, $x>${s}$일 때 $x$의 값이 증가하면 $y$의 값도 증가한다`
    : `$x<${s}$일 때 $x$의 값이 증가하면 $y$의 값도 증가하고, $x>${s}$일 때 $x$의 값이 증가하면 $y$의 값은 감소한다`;

/**
 * 031 `shift` — $y=ax^{2}+bx+c$ 의 그래프를 x축의 방향으로 m 만큼 옮겼더니 증가 · 감소가 x=s 에서 바뀐다 → m.
 * 축 $x=-\frac{b}{2a}$ 의 부호를 놓치는 실수가 핵심.
 */
type ShiftRow = { tag: "shift"; a: number; b: number; c: number; s: number };
function shiftFrom({ a, b, c, s }: ShiftRow): Built {
  if (b % (2 * a) !== 0 || b === 0)
    throw new Error(`축이 0 이 아닌 정수가 아니다`);
  const h = -b / (2 * a);
  const ans = s - h;
  const named: Named[] = [
    { name: "축을 x=b/(2a) 로(부호를 놓침)", v: s + h },
    { name: "빼는 차례를 바꿈(h−s)", v: h - s },
    { name: "축을 x=−b/a 로(2 를 빠뜨림)", v: s + b / a },
    { name: "경계의 x좌표를 그대로 답함", v: s },
  ];
  const q = c - a * h * h;
  return {
    key: `shift|${a}|${b}|${c}|${s}`,
    tag: "shift",
    answer: ans,
    named,
    core: ["축을 x=b/(2a) 로(부호를 놓침)"],
    body: {
      content: `이차함수 $y=${polyTex(a, b, c)}$의 그래프를 $x$축의 방향으로 $m$만큼 평행이동하였더니 ${incDec(a, s)}. 상수 $m$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `$y=${polyTex(a, b, c)}=${sqTerm([a, 1], `(x${pmJ(-h)})^{2}`)}${q === 0 ? "" : pmJ(q)}$이므로 축은 직선 $x=${h}$이다.`,
        `$x$축의 방향으로 $m$만큼 평행이동하면 축은 직선 $x=${h}+m$이 된다.`,
        `${a > 0 ? "아래로" : "위로"} 볼록한 그래프에서 증가와 감소가 바뀌는 곳은 축이므로 $${h}+m=${s}$, 곧 $m=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, c, s, h },
    },
  };
}

/**
 * 058 `coef` — $y=ax^{2}+kx+c$ 의 증가 · 감소가 x=s 에서 바뀐다 → k → 꼭짓점의 두 좌표의 합.
 * 완전제곱식으로 고칠 때 상수항의 부호를 틀리는 실수가 핵심.
 */
type CoefRow = { tag: "coef"; a: number; c: number; s: number };
function coefFrom({ a, c, s }: CoefRow): Built {
  const k = -2 * a * s;
  const q = c - a * s * s;
  const ans = s + q;
  const named: Named[] = [
    { name: "꼭짓점의 y좌표를 c+as² 로(부호를 틀림)", v: s + c + a * s * s },
    { name: "k 의 부호를 반대로 구해 꼭짓점을 (−s, q) 로", v: -s + q },
    { name: "꼭짓점의 y좌표만 답함", v: q },
    { name: "y절편을 꼭짓점의 y좌표로 봄", v: s + c },
  ];
  return {
    key: `coef|${a}|${c}|${s}`,
    tag: "coef",
    answer: ans,
    named,
    core: ["꼭짓점의 y좌표를 c+as² 로(부호를 틀림)"],
    body: {
      content: `이차함수 $y=${sqTerm([a, 1])}+kx${pmJ(c)}$의 그래프에서 ${incDec(a, s)}. 이 그래프의 꼭짓점의 좌표를 $(p, q)$라 할 때, $p+q$의 값을 구하시오. (단, $k$는 상수)`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `증가와 감소가 바뀌는 곳이 축이므로 축은 직선 $x=${s}$이다.`,
        // 축의 식은 완전제곱식에서(fix-mid4a 아)
        `$y=${sqTerm([a, 1])}+kx${pmJ(c)}=${a === 1 ? "" : a === -1 ? "-" : a}\\left(x${a > 0 ? "+" : "-"}\\dfrac{k}{${2 * Math.abs(a)}}\\right)^{2}${a > 0 ? "-" : "+"}\\dfrac{k^{2}}{${4 * Math.abs(a)}}${pmJ(c)}$이므로 축은 직선 $x=${a > 0 ? "-" : ""}\\dfrac{k}{${2 * Math.abs(a)}}$이다.`,
        `두 축이 같으므로 $${a > 0 ? "-" : ""}\\dfrac{k}{${2 * Math.abs(a)}}=${s}$, $k=${k}$이다.`,
        `$y=${polyTex(a, k, c)}=${sqTerm([a, 1], `(x${pmJ(-s)})^{2}`)}${q === 0 ? "" : pmJ(q)}$이므로 꼭짓점은 $(${s}, ${q})$이다.`,
        `따라서 $p+q=${s}+${q < 0 ? `(${q})` : q}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, c, s, k, q },
    },
  };
}

/**
 * 071 `roots` — $y=ax^{2}+bx+c$ 의 그래프가 $y=ax^{2}$ 과 포개어지고, 축이 x=h, x축과 만나는 두 점 사이의 거리가 D → a+b+c.
 * 두 점은 $h\pm\frac{D}{2}$ — D 를 축에서의 거리로 보는 실수가 핵심.
 */
type RootsRow = { tag: "roots"; a: number; h: number; D: number };
function rootsFrom({ a, h, D }: RootsRow): Built {
  if (D % 2 !== 0) throw new Error(`D 는 짝수`);
  const d = D / 2;
  // x=1 이 축이면 a+b+c 가 꼭짓점의 y좌표 그대로, 근이면 a 와 상관없이 0 — 핵심 판단 없이 맞는다(fix-mid4a 바)
  if (h === 1 || h - d === 1 || h + d === 1)
    throw new Error(`x=1 이 축이거나 근이다: ${a} ${h} ${D}`);
  const at1 = (hh: number, dd: number, aa = a) =>
    aa * (1 - hh) ** 2 - aa * dd * dd;
  const b = -2 * a * h;
  const c = a * (h * h - d * d);
  const ans = a + b + c;
  const named: Named[] = [
    { name: "D 를 축에서 한 점까지의 거리로 봄", v: at1(h, D) },
    { name: "축을 x=−h 로(b 의 부호를 틀림)", v: at1(-h, d) },
    { name: "꼭짓점의 y좌표에 a 를 곱하지 않음", v: a * (1 - h) ** 2 - d * d },
    { name: "a 를 빼고 b+c 만 더함", v: b + c },
  ];
  const q = -a * d * d;
  return {
    key: `roots|${a}|${h}|${D}`,
    tag: "roots",
    answer: ans,
    named,
    core: ["D 를 축에서 한 점까지의 거리로 봄"],
    body: {
      content: [
        `이차함수 $y=ax^{2}+bx+c$의 그래프가 다음 조건을 모두 만족시킬 때, $a+b+c$의 값을 구하시오.`,
        `(가) $y=${sqTerm([a, 1])}$의 그래프를 평행이동하면 완전히 포개어진다.`,
        `(나) 축은 직선 $x=${h}$이다.`,
        `(다) $x$축과 만나는 두 점 사이의 거리는 $${D}$이다.`,
      ].join("\n"),
      answer: M(ans),
      // a+b+c 는 x=1 에서의 y — x축 아래(위)로 내려간 꼭짓점의 y좌표 q 보다 작을(클) 수 없다.
      // 보기는 그 범위 안의 실수만(msg_3fe74b80ef4b)
      distractors: wrongs4(
        ans,
        named.filter((x) => (a > 0 ? x.v >= q : x.v <= q)),
      ),
      solution: [
        `(가) · (나)에서 $y=${sqTerm([a, 1], `(x${pmJ(-h)})^{2}`)}+q$로 놓을 수 있다.`,
        `(다)에서 $x$축과 만나는 두 점은 축에서 $${d}$씩 떨어져 있으므로 $x=${h - d}$, $x=${h + d}$이다.`,
        `$x=${h + d}$일 때 $y=0$이므로 $${a === 1 ? "" : `${a}\\times `}${d}^{2}+q=0$, $q=${q}$이다.`,
        `따라서 $y=${sqTerm([a, 1], `(x${pmJ(-h)})^{2}`)}${pmJ(q)}=${polyTex(a, b, c)}$이고, $a+b+c=${a}${pmJ(b)}${pmJ(c)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, h, D, b, c },
    },
  };
}

/**
 * 076 `both` — $y=ax^{2}$ 의 그래프를 x축의 방향으로 m, y축의 방향으로 n 만큼 옮긴 그래프가 (0, y₁), (x₂, y₂) 를 지난다 → m+n.
 * 두 식을 빼면 m 의 일차방정식. 평행이동을 $(x+m)^{2}$ 으로 쓰는 실수가 핵심.
 */
type BothRow = { tag: "both"; a: number; m: number; n: number; x2: number };
function bothFrom({ a, m, n, x2 }: BothRow): Built {
  const y1 = a * m * m + n;
  const y2 = a * (x2 - m) ** 2 + n;
  const ans = m + n;
  const named: Named[] = [
    { name: "평행이동을 (x+m)² 으로 씀", v: -m + n },
    { name: "y축의 방향 n 을 빼서 씀", v: m - n },
    { name: "m 만 답함", v: m },
    { name: "n 만 답함", v: n },
  ];
  const ax = a === 1 ? "" : `${a}`;
  // y₂−y₁ = a(x₂² − 2x₂m)
  const lhs = a * x2 * x2;
  const coefM = 2 * a * x2;
  return {
    key: `both|${a}|${m}|${n}|${x2}`,
    tag: "both",
    answer: ans,
    named,
    core: ["평행이동을 (x+m)² 으로 씀"],
    body: {
      content: `이차함수 $y=${ax}x^{2}$의 그래프를 $x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 평행이동한 그래프가 두 점 $(0, ${y1})$, $(${x2}, ${y2})$${eulReul(Math.abs(y2))} 지날 때, $m+n$의 값을 구하시오.`,
      answer: M(ans),
      distractors: wrongs4(ans, named),
      solution: [
        `평행이동한 그래프의 식은 $y=${ax}(x-m)^{2}+n$이다.`,
        `점 $(0, ${y1})$${eulReul(Math.abs(y1))} 지나므로 $${ax}m^{2}+n=${y1}$ ……㉠`,
        `점 $(${x2}, ${y2})$${eulReul(Math.abs(y2))} 지나므로 $${ax}(${x2}-m)^{2}+n=${y2}$, 곧 $${ax}m^{2}${pmJ(-coefM)}m${pmJ(lhs)}+n=${y2}$ ……㉡`,
        `㉡에서 ㉠을 빼면 $${-coefM}m${pmJ(lhs)}=${y2 - y1}$이므로 $m=${m}$이고, ㉠에서 $n=${y1}-${a * m * m}=${n}$이다.`,
        `따라서 $m+n=${m}${pmJ(n)}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, m, n, x2, y1, y2 },
    },
  };
}

// ───────────────────────────── 줄 ─────────────────────────────

export const MID_J_FROM = {
  divFrom,
  pairFrom,
  quadFrom,
  vertexFrom,
  allqFrom,
  pointFrom,
  shiftFrom,
  coefFrom,
  rootsFrom,
  bothFrom,
};

const FACTOR_ROWS: readonly (DivRow | PairRow)[] = [
  // 보기는 작은 수부터 — 수는 검토(fix-mid4a 가)의 것
  { tag: "div", a: 2, r: 3, opts: [9, 15, 17, 51, 255] },
  // 9 는 위 줄과 정답 · 까닭이 같아 25 로(fix-mid4a 가)
  { tag: "div", a: 2, r: 4, opts: [3, 15, 25, 85, 257] },
  // 3⁴−1=80 은 바로 나누면 끝난다 — 11⁴−1 로(fix-mid4a 나)
  { tag: "div", a: 11, r: 2, opts: [10, 36, 120, 122, 1220] },
  { tag: "div", a: 3, r: 3, opts: [2, 10, 20, 40, 64] },
  { tag: "div", a: 5, r: 2, opts: [4, 24, 26, 36, 156] },
  { tag: "div", a: 6, r: 2, opts: [5, 35, 37, 49, 259] },
  { tag: "pair", a: 2, k: 5, L: 30, H: 35 },
  { tag: "pair", a: 3, k: 3, L: 25, H: 30 },
  { tag: "pair", a: 2, k: 7, L: 120, H: 130 },
  // 5⁴−1 · 6⁴−1 은 div 의 보기가 두 답을 알려 주고, 지수 4 는 «반»을 잘못 봐도 맞는다 —
  // 2¹² − 1 · 2¹⁸ − 1 로(fix-mid4a 다)
  { tag: "pair", a: 2, k: 6, L: 60, H: 70 },
  { tag: "pair", a: 2, k: 9, L: 505, H: 515 },
  { tag: "pair", a: 7, k: 2, L: 45, H: 55 },
];
export const FACTOR_CATALOG = fixedCatalog(FACTOR_ROWS, (row) =>
  row.tag === "div" ? divFrom(row) : pairFrom(row),
);

const GRAPH_ROWS: readonly (QuadRow | VertexRow)[] = [
  // 원점 · 축 대칭으로 겹치던 넷을 검토(fix-mid4a 라)의 수로 — y절편으로 정해지는 줄이 둘
  { tag: "quad", a: 3, b: -18, Q: 4 },
  { tag: "quad", a: 1, b: 10, Q: 3 },
  { tag: "quad", a: 2, b: 8, Q: 4 },
  { tag: "quad", a: -2, b: 12, Q: 1 },
  { tag: "quad", a: -1, b: -6, Q: 2 },
  { tag: "quad", a: -2, b: 4, Q: 2 },
  { tag: "vertex", a: 1, p1: 2, p2: -3, n: 1 },
  // 꼭짓점 · 답이 다른 줄과 같던 둘(fix-mid4a 마)
  { tag: "vertex", a: 2, p1: -2, p2: 3, n: 1 },
  { tag: "vertex", a: -1, p1: 3, p2: 1, n: -5 },
  { tag: "vertex", a: 1, p1: -2, p2: 4, n: -1 },
  { tag: "vertex", a: -2, p1: 3, p2: -2, n: -2 },
  { tag: "vertex", a: 3, p1: -1, p2: 2, n: 4 },
];
export const GRAPH_CATALOG = fixedCatalog(GRAPH_ROWS, (row) =>
  row.tag === "quad" ? quadFrom(row) : vertexFrom(row),
);

const DICE_ROWS: readonly (AllqRow | PointRow)[] = [
  { tag: "allq", dir: 1, c: [1, 1] },
  { tag: "allq", dir: 1, c: [1, 2] },
  { tag: "allq", dir: 1, c: [1, 3] },
  // c=1/4 이면 «부호 조건을 반대로»가 정답과 같은 17가지 — 1/6 으로
  { tag: "allq", dir: -1, c: [1, 6] },
  { tag: "allq", dir: -1, c: [2, 1] },
  { tag: "allq", dir: -1, c: [1, 5] },
  // 실수의 값이 0 으로 겹쳐 보기 넷을 못 채운다 — 단답형만
  { tag: "point", a: 1, s: 3, t: -2 },
  { tag: "point", a: 1, s: 2, t: -1 },
  { tag: "point", a: 2, s: 3, t: 5 },
  { tag: "point", a: 2, s: 4, t: -4 },
  { tag: "point", a: 3, s: 3, t: 1 },
  { tag: "point", a: 3, s: 2, t: -2 },
];
export const DICE_CATALOG = fixedCatalog(DICE_ROWS, (row) =>
  row.tag === "allq" ? allqFrom(row) : pointFrom(row),
);

const AXIS_ROWS: readonly (ShiftRow | CoefRow | RootsRow | BothRow)[] = [
  { tag: "shift", a: 1, b: -6, c: 4, s: 5 },
  { tag: "shift", a: -1, b: 4, c: 1, s: -3 },
  { tag: "shift", a: 2, b: 8, c: -3, s: 1 },
  { tag: "coef", a: 1, c: 5, s: 2 },
  { tag: "coef", a: 2, c: 3, s: -2 },
  { tag: "coef", a: -1, c: 2, s: 3 },
  // x=1 이 축 · 근이던 둘을 검토(fix-mid4a 바)의 수로
  { tag: "roots", a: 2, h: 2, D: 6 },
  { tag: "roots", a: -1, h: 3, D: 2 },
  { tag: "roots", a: 3, h: -2, D: 2 },
  { tag: "both", a: 1, m: 3, n: -2, x2: 2 },
  { tag: "both", a: 2, m: -1, n: 3, x2: 1 },
  { tag: "both", a: 1, m: 4, n: -6, x2: 2 },
];
export const AXIS_CATALOG = fixedCatalog(AXIS_ROWS, (row) =>
  row.tag === "shift"
    ? shiftFrom(row)
    : row.tag === "coef"
      ? coefFrom(row)
      : row.tag === "roots"
        ? rootsFrom(row)
        : bothFrom(row),
);

export const GAP2_MID_J: TypeEntry[] = [
  midGapEntry(
    "중3",
    "인수분해의 응용",
    "M3-143",
    "거듭제곱의 차를 거듭 인수분해해 찾는 약수",
    FACTOR_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차함수 y=ax^2+bx+c의 그래프",
    "M3-144",
    "사분면 조건과 꼭짓점이 놓인 직선으로 정하는 이차함수",
    GRAPH_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차함수와 그래프",
    "M3-145",
    "주사위의 눈으로 정하는 평행이동과 확률",
    DICE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차함수 y=ax^2+bx+c의 그래프",
    "M3-146",
    "증가와 감소 · 축 · x축과 만나는 점으로 정하는 이차함수",
    AXIS_CATALOG.pick,
  ),
];
