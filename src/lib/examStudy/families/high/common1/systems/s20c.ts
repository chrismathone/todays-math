/**
 * HC10220 미지수가 2개인 연립이차방정식(2) — 심화상.
 *
 * 해가 세 쌍이 되는 두 까닭(한 경우의 중근, 두 경우에 함께 나오는 해)을 견주는 것, 해의 개수에 대한 설명의
 * 참과 거짓을 반례로 가리는 것, 공통인 근에서 근과 계수의 관계로 계수를 정하는 것, 상수가 든 두 이차방정식을
 * 인수분해하여 공통인 근이 될 수 있는 경우를 빠짐없이 나누는 것을 학생이 스스로 정한다. 상수의 범위는
 * 일차부등식으로만 따지고, 이차부등식은 쓰지 않는다.
 */
import {
  coef,
  eq,
  minus,
  n,
  need,
  plus,
  put,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { quadRoots, reduce, roots } from "../equations/check";
import { Y, factors, isConstant, side, size, tex } from "./check";
import { SYSTEM, cases, ft, linT, slips, times1, xy } from "./kit";
import { DISC, FACTOR, SUBST, VIETA, close } from "./s19a";
import { solvedLine } from "./s20a";
import { realAt, turning, turningWith } from "./s20b";

const sg = (v: number) => (v < 0 ? "-" : "+");
/** 앞에 더하는 항. 0이면 쓰지 않는다. */
const tm = (v: number, body: string) =>
  v ? `${sg(v)}${body ? times1(Math.abs(v), body) : Math.abs(v)}` : "";
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 정수 n/d 를 약분한 글 */
const frac = (top: number, bottom: number) => {
  const g = gcd(top, bottom) * Math.sign(bottom);
  const [t, b] = [top / g, bottom / g];
  if (b === 1) return `${t}`;
  return `${t < 0 ? "-" : ""}\\dfrac{${Math.abs(t)}}{${b}}`;
};
/** 음수이면 괄호로 묶은 분수 */
const wrapFrac = (top: number, bottom: number) => {
  const t = frac(top, bottom);
  return !t.startsWith("-") ? t : t.includes("\\dfrac") ? `\\left(${t}\\right)` : `(${t})`;
};
const num = (v: number) => n(v);

/* ── 26: <보기> ── */

/** `[보기의 글, 참인가, 해설]` */
const claims: readonly (readonly [string, boolean, string])[] = [
  [
    "해가 오직 세 쌍이 되도록 하는 실수 $k$의 값은 두 개이다.",
    true,
    "$D_1=0$, 곧 $k=-\\dfrac{9}{2}$일 때 $y=x$인 경우의 해가 한 쌍이고, $D_2=0$, 곧 $k=-\\dfrac{9}{5}$일 때 $y=-2x$인 경우의 해가 한 쌍이다. 해의 개수는 $k<-\\dfrac{9}{2}$일 때 $0$, $k=-\\dfrac{9}{2}$일 때 $1$, $-\\dfrac{9}{2}<k<-\\dfrac{9}{5}$일 때 $2$, $k=-\\dfrac{9}{5}$일 때 $3$, $k>-\\dfrac{9}{5}$일 때 $4$이고, 다만 $k=0$일 때는 $(0, 0)$이 겹쳐 $3$이다. 해가 오직 세 쌍인 $k$의 값은 $-\\dfrac{9}{5}$, $0$의 두 개이다.",
  ],
  [
    "$k=-2$이면 해는 두 쌍이다.",
    true,
    "$k=-2$이면 $D_1=36-16=20$으로 양수이므로 $y=x$인 경우의 해가 두 쌍이고, $D_2=36-40=-4$로 음수이므로 $y=-2x$인 경우의 해는 없다. 해는 두 쌍이다.",
  ],
  [
    "$k=0$이면 해는 네 쌍이다.",
    false,
    "$k=0$이면 $2x^2-6x=0$에서 $x=0$ 또는 $x=3$이므로 $(0, 0)$, $(3, 3)$이고, $5x^2-6x=0$에서 $x=0$ 또는 $x=\\dfrac{6}{5}$이므로 $(0, 0)$, $\\left(\\dfrac{6}{5}, -\\dfrac{12}{5}\\right)$이다. $(0, 0)$이 겹치므로 해는 세 쌍이다.",
  ],
  [
    "$k=-4$이면 해가 없다.",
    false,
    "$k=-4$이면 $y=x$인 경우의 식은 $2x^2-6x+4=0$, 곧 $2(x-1)(x-2)=0$이므로 $(1, 1)$, $(2, 2)$가 해이다.",
  ],
  [
    "해가 네 쌍일 때, 네 쌍의 해의 $x$의 값의 합은 $\\dfrac{21}{5}$이다.",
    true,
    "해가 네 쌍이면 $k>-\\dfrac{9}{5}$이고 $k\\ne 0$이다. 이때 두 이차방정식은 각각 서로 다른 두 실근을 가지고 두 경우에 함께 나오는 해가 없으므로, $x$의 값의 합은 두 이차방정식의 두 근의 합을 더한 $3+\\dfrac{6}{5}=\\dfrac{21}{5}$이다.",
  ],
  [
    "해가 네 쌍일 때, 네 쌍의 해의 $y$의 값의 합은 $\\dfrac{21}{5}$이다.",
    false,
    "해가 네 쌍일 때 $y=x$인 해의 $y$의 값의 합은 $3$이고, $y=-2x$인 해의 $y$의 값의 합은 $-2\\times\\dfrac{6}{5}=-\\dfrac{12}{5}$이므로, 모두 더하면 $\\dfrac{3}{5}$이다.",
  ],
];
/**
 * 보기를 잘못 판단하게 만드는 풀이와, 그 풀이를 따르면 판단이 뒤집히는 보기 전부.
 * 예: $(0, 0)$을 두 번 세면 «$k=0$이면 네 쌍»이 옳아 보이고, 세 쌍인 $k$는 $-\dfrac{9}{5}$ 하나가 된다.
 */
const misreads: readonly (readonly [flips: readonly number[], because: string])[] = [
  [[0], "해가 세 쌍이 되는 $k$를 한 경우의 판별식이 $0$일 때에서만 찾아 $k=-\\dfrac{9}{5}$ 하나로 보았다."],
  [[1], "$D_2$에 $k=-2$를 넣을 때 부호를 잘못 넣어 $D_2=76$으로 보았다."],
  [[0, 2], "두 경우에 함께 나오는 해 $(0, 0)$을 두 번 세었다."],
  [[0, 1], "$y=-2x$인 경우의 판별식을 $D_2=36-20k$로 잘못 구했다."],
  [[3], "$k=-4$일 때 $y=-2x$인 경우만 보고 $y=x$인 경우를 따지지 않았다."],
  [[4], "$y=-2x$인 경우의 $x$의 값의 합을 $-\\dfrac{6}{5}$로 보았다."],
  [[5], "$y=-2x$인 해의 $y$의 값의 합을 구할 때 $-2$를 곱하지 않았다."],
];
/**
 * 고른 보기 묶음마다, 실수 하나(없으면 서로 다른 보기를 뒤집는 실수 둘)로 그 묶음이 나오는지 찾는다.
 * 실수로 설명되지 않는 묶음은 틀린 보기로 쓰지 않는다.
 */
function judged(keys: readonly number[], place: number) {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const text = (s: readonly number[]) => s.map((i) => "ㄱㄴㄷ"[i]).join(", ");
  const within = (flips: readonly number[]) =>
    flips.map((c) => keys.indexOf(c)).filter((i) => i >= 0).sort().join();
  type Why = readonly [count: 1 | 2, because: string];
  const why = (s: readonly number[]): Why | undefined => {
    const missed = [0, 1, 2].filter((i) => s.includes(i) !== claims[keys[i]][1]).join();
    const one = misreads.find(([f]) => within(f) === missed);
    if (one) return [1, one[1]] as const;
    for (const [f, a] of misreads)
      for (const [h, b] of misreads) {
        // x의 값의 합을 잘못 본 풀이와 y의 값의 합에서 -2를 빠뜨린 풀이가 겹치면 y의 값의 합이 9/5가 되어 판단이 뒤집히지 않는다.
        if ((f.includes(4) && h.includes(5)) || (f.includes(5) && h.includes(4))) continue;
        const [p, q] = [within(f), within(h)];
        if (!p || !q || p.split(",").some((i) => q.split(",").includes(i))) continue;
        if ([...p.split(","), ...q.split(",")].sort().join() === missed) return [2, `${a} ${b}`] as const;
      }
    return undefined;
  };
  const right = sets.findIndex((s) => [0, 1, 2].every((i) => s.includes(i) === claims[keys[i]][1]));
  const pick = (list: readonly number[][], count: number) => {
    const ok = list
      .map((s) => [s, why(s)] as const)
      .filter((p): p is readonly [number[], Why] => !!p[1])
      .sort((p, q) => p[1][0] - q[1][0]);
    need(ok.length >= count, "실수로 설명되는 틀린 보기가 모자랍니다.");
    return ok.slice(0, count).map(([s, [, because]]): [string, string] => [text(s), because]);
  };
  return {
    answer: text(sets[right]),
    wrong: [...pick(sets.slice(0, right), place - 1), ...pick(sets.slice(right + 1), 5 - place)],
  };
}
const FIRST = "2x^2-xy-y^2=0";
const SECOND = "x^2+y^2-6x=k";
/** 검산: 보기마다 연립방정식을 직접 풀어 본다. */
const pairsAt = (k: number) => realAt(side(FIRST), side(SECOND), num(k));
/** 해가 네 쌍인 몇 개의 k에서 x(0) 또는 y(1)의 값의 합이 늘 v인가 */
const sumsAre = (i: 0 | 1, v: number) =>
  [-1, 1, 2, 7]
    .map(pairsAt)
    .every(
      (p) =>
        p.length === 4 &&
        close(
          p.reduce((t, pair) => t + size(pair[i]), 0),
          v,
        ),
    );
const holds: readonly (() => boolean)[] = [
  () => turningWith(side(FIRST), side(SECOND), 3).length === 2,
  () => pairsAt(-2).length === 2,
  () => pairsAt(0).length === 4,
  () => pairsAt(-4).length === 0,
  () => sumsAre(0, 21 / 5),
  () => sumsAre(1, 21 / 5),
];
/** 형식마다 보기 셋과 정답의 자리(참 거짓의 짜임이 다섯 가지로 다르다) */
const boxes: readonly (readonly [keys: readonly number[], place: number])[] = [
  [[1, 4, 0], 5],
  [[3, 1, 4], 4],
  [[0, 4, 5], 3],
  [[2, 0, 3], 2],
  [[1, 5, 2], 1],
];

/* ── 28: y=cx 꼴의 두 일차식 ── */

/** 직선 y=cx 를 x의 계수가 양수인 일차식으로. `x-y`, `3x+y` */
const lineOf = (c: number) =>
  c > 0 ? `${times1(c, "x")}-y` : `${times1(-c, "x")}+y`;
/** 두 일차식의 곱을 x^2의 계수가 양수가 되게 전개한 계수 */
const productOf = (c: number, d: number) => {
  const s = Math.sign(c * d);
  return [s * c * d, -s * (c + d), s, 0, 0, 0];
};

/* ── 30: 상수가 든 두 이차방정식 ── */

/** 다항식의 근을 모두 찾는다. 일차이면 풀고, 그보다 높으면 정수인 근이 차수만큼 있어야 한다. */
function allRoots(f: Sum, letter: string): Sum[] {
  const top = [3, 2, 1].find((e) => coef(f, letter, e).size);
  need(top !== undefined, "근을 찾을 식이 아닙니다.");
  if (top === 1) return [rat(solve([f], [letter])[0])];
  const found = roots(f, letter);
  need(found.length === top, "근을 모두 찾지 못했습니다.");
  return found.map(num);
}

export const top20: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "product-of-constants-for-three-pairs-on-slanted-line",
    format: "객관식",
    difficulty: "심화상",
    title: "상수항이 있는 일차식으로 나뉘는 연립방정식의 해가 세 쌍이 되는 상수의 곱",
    ability: "reasoning",
    plan: "상수항이 있는 첫째 식을 인수분해하고, 한 경우는 제곱의 꼴로, 다른 경우는 판별식으로 해의 개수가 바뀌는 k를 구한 뒤 두 일차식이 만나는 점까지 따져 해가 세 쌍이 되는 k를 모두 모은다.",
    why: "해가 세 쌍이 되는 까닭이 한 경우의 중근과 두 경우에 함께 나오는 해 두 가지임을 스스로 찾고, 두 끝값 가운데 어느 것에서 세 쌍이 되는지 정해야 한다.",
    concepts: [2, 1],
    pre: [FACTOR, SUBST, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 세 쌍이 되도록 하는 모든 실수 $k$의 값의 곱은?`,
    args: [
      [2, 12, -2, -3, 1],
      [1, 3, 4, 2, 2],
      [1, 8, -3, -2, 3],
      [3, 9, -2, 3, 4],
      [2, 4, -4, 2, 3],
    ] as [m: number, nn: number, b: number, p: number, under: number][],
    make(m: number, nn: number, b: number, p: number, under: number) {
      const A = m * m + nn;
      need((nn * b * b) % A === 0, "끝값이 정수가 아닙니다.");
      const [k1, k2] = [p * p, (nn * b * b) / A];
      need(k1 !== k2 && p !== b, "두 경우의 끝값이 같습니다.");
      const y3 = (p - b) / m;
      const k3 = p * p + nn * y3 * y3;
      const [hi, lo] = [Math.max(k1, k2), Math.min(k1, k2)];
      need(k3 > hi && Number.isInteger(k3), "만나는 점의 k가 끝값보다 크지 않습니다.");
      const fromX = k1 > k2;
      const x0 = (b * nn) / A;
      need(fromX || x0 !== p, "중근인 해가 다른 경우에도 나옵니다.");
      const ans = hi * k3;
      const y3w = (p + b) / m;
      const k3w = p * p + nn * y3w * y3w;
      const k3m = p * p + nn * (p - b) * (p - b);
      const k3n = p * p + y3 * y3;
      // 잘못 구한 만나는 점의 k가 끝값과 같으면 그 풀이의 답이 곱으로 갈리지 않으므로 오답에 쓰지 않는다.
      const apart = (v: number) => (v === hi || v === lo || v === k3 ? Number.NaN : v);
      const lineT = linT(m, b, "y");
      const y0 = (-m * b) / A;
      const tangent = fromX
        ? `(${p}, 0)`
        : Number.isInteger(x0) && Number.isInteger(y0)
          ? `(${x0}, ${y0})`
          : `\\left(${ft(x0)}, ${ft(y0)}\\right)`;
      const shared = Number.isInteger(y3) ? `(${p}, ${y3})` : `\\left(${p}, ${ft(y3)}\\right)`;
      return {
        branch: fromX ? "x가 정해진 경우의 끝값이 큼" : "기울어진 경우의 끝값이 큼",
        slots: [
          `${xy([1, -m, 0, -(p + b), p * m, p * b])}=0`,
          `x^2${tm(nn, "y^2")}=k`,
        ],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${linT(1, -p)})(x${tm(-m, "y")}${tm(-b, "")})=0$이므로 $x=${p}$ 또는 $x=${lineT}$이다.`,
          `$x=${p}$이면 $${times1(nn, "y^2")}=k-${p * p}$이므로 이 경우의 해는 $k>${k1}$일 때 두 쌍, $k=${k1}$일 때 $(${p}, 0)$ 한 쌍이고, $k<${k1}$일 때 없다.`,
          `$x=${lineT}$를 둘째 식에 대입하면 $${A}y^2${tm(2 * m * b, "y")}+${b * b}-k=0$이고, 판별식을 $D$라 하면 $D=${(2 * m * b) ** 2}-${4 * A}(${b * b}-k)=${4 * A}k-${4 * nn * b * b}$이다. 이 경우의 해는 $k>${k2}$일 때 두 쌍, $k=${k2}$일 때 한 쌍이고, $k<${k2}$일 때 없다.`,
          `두 경우에 함께 나오는 해는 두 일차식이 만나는 점 $${shared}$이고, 이 점을 둘째 식에 넣으면 $k=${k3}$이다.`,
          `$k=${hi}$일 때 한 쌍으로 나오는 해 $${tangent}$는 다른 경우의 해가 아니므로, 해의 개수는 $k<${lo}$일 때 $0$, $k=${lo}$일 때 $1$, $${lo}<k<${hi}$일 때 $2$, $k=${hi}$일 때 $3$, $k>${hi}$일 때 $4$이다. 다만 $k=${k3}$일 때는 $${shared}$가 겹쳐 $3$이다.`,
          `따라서 해가 오직 세 쌍인 $k$의 값은 $${hi}$, $${k3}$이고, 그 곱은 $${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [hi, `두 경우에 함께 나오는 해를 두 번 세어 $k=${k3}$인 경우를 빠뜨렸다.`],
            [lo * k3, `해가 세 쌍이 되는 끝값을 큰 값 $${hi}$ 대신 작은 값 $${lo}$로 골랐다.`],
            [lo * hi * k3, `해의 개수가 바뀌는 $k$의 값 $${lo}$, $${hi}$, $${k3}$을 모두 곱했다.`],
            [hi * apart(k3w), `두 일차식이 만나는 점의 $y$의 값을 구할 때 상수항의 부호를 잘못 옮겨 $k=${ft(k3w)}$을 얻었다.`],
            [hi * apart(k3n), `두 일차식이 만나는 점을 둘째 식에 넣을 때 $y^2$의 계수 $${nn}$을 빠뜨려 $k=${ft(k3n)}$을 얻었다.`],
            [
              Math.abs(m) === 1 ? Number.NaN : hi * apart(k3m),
              `두 일차식이 만나는 점의 $y$의 값을 구할 때 $${m}$로 나누지 않아 $k=${k3m}$을 얻었다.`,
            ],
          ],
          under,
          (w) => ft(w),
        ),
      };
    },
    check([f, g]) {
      const [F, G] = [side(f), side(g)];
      const ks = turningWith(F, G, 3);
      need(ks.length > 0, "해가 세 쌍인 k가 없습니다.");
      return res(
        ks.reduce((t, k) => times(t, k), num(1)),
        ks.map((k) => eq("k", k)),
      );
    },
  }),
  spec({
    key: "judge-statements-on-counts-of-factored-system",
    format: "객관식",
    difficulty: "심화상",
    title: "인수분해되는 연립방정식의 해의 개수와 해의 합에 대한 설명의 참과 거짓",
    ability: "understanding",
    plan: "첫째 식을 인수분해한 두 경우마다 x에 대한 이차방정식의 판별식을 k의 식으로 구하고, 해의 개수는 두 판별식의 부호와 두 경우에 함께 나오는 해로, 해의 합은 근과 계수의 관계로 따지며 거짓은 계산으로 보인다.",
    why: "보기마다 두 경우를 함께 따져야 하고, 두 경우에 함께 나오는 해와 경우마다 y의 값이 x의 값의 몇 배인지를 스스로 살펴야 한다.",
    concepts: [2, 1],
    pre: [FACTOR, SUBST, DISC, VIETA],
    prompt: boxes.map(
      ([keys]) =>
        `연립방정식 $${cases(FIRST, SECOND)}$에 대한 <보기>의 설명 가운데 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이고, 해는 $x$, $y$가 모두 실수인 것만 생각한다.)\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
    ),
    args: [[0], [1], [2], [3], [4]] as [form: number][],
    make(form: number) {
      const [keys, place] = boxes[form];
      const three = keys.map((k) => claims[k]);
      const { answer, wrong } = judged(keys, place);
      return {
        branch: three.every((c) => c[1]) ? "모두 옳음" : "계산으로 거짓을 보임",
        form,
        slots: [],
        answer,
        steps: [
          "첫째 식의 좌변을 인수분해하면 $(2x+y)(x-y)=0$이므로 $y=x$ 또는 $y=-2x$이다. $y=x$를 둘째 식에 대입하면 $2x^2-6x-k=0$이고, 판별식을 $D_1$이라 하면 $D_1=36+8k$이다. $y=-2x$를 대입하면 $5x^2-6x-k=0$이고, 판별식을 $D_2$라 하면 $D_2=36+20k$이다. 두 경우 모두 $x$의 값 하나에 해가 한 쌍씩 정해지고, 두 경우에 함께 나오는 해는 $(0, 0)$뿐이다.",
          ...three.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} 그러므로 ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check(_, form) {
      const ok = boxes[form][0].map((k) => holds[k]());
      return res(["ㄱ", "ㄴ", "ㄷ"].filter((_c, i) => ok[i]).join(", "));
    },
  }),
  spec({
    key: "coefficient-product-from-squares-of-other-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "공통인 근이 하나인 두 이차방정식의 공통이 아닌 근으로 구하는 계수의 곱",
    ability: "calculation",
    plan: "두 방정식을 빼서 a와 b가 다르다는 조건으로 공통인 근을 구하고, 그 근을 넣어 a+b를, 두 근의 곱에서 공통이 아닌 근을 구한 뒤 제곱의 합으로 ab를 구한다.",
    why: "a와 b가 서로 다르다는 조건으로 공통인 근을 정하고, 공통이 아닌 근이 각각 b, a임을 근과 계수의 관계로 스스로 찾아야 한다.",
    concepts: [3],
    pre: [VIETA],
    prompt: `$x$에 대한 두 이차방정식 $x^2+ax@=0$, $x^2+bx@=0$이 오직 하나의 공통인 근을 가진다. 두 방정식의 공통이 아닌 근을 각각 $\\gamma$, $\\delta$라 하면 $\\gamma^2+\\delta^2=@$이다. 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오. (단, $a$, $b$는 서로 다른 실수이다.)`,
    args: [
      [1, 13],
      [2, 10],
      [-1, 25],
      [3, 17],
      [-2, 34],
    ] as [m: number, Q: number][],
    make(m: number, Q: number) {
      need((m * m - Q) % 2 === 0, "ab가 정수가 아닙니다.");
      const P = (m * m - Q) / 2;
      const d = m * m - 4 * P;
      const r = Math.sqrt(d);
      need(Number.isInteger(r) && d > 0, "a, b가 정수가 아닙니다.");
      const [u, v] = [(-m + r) / 2, (-m - r) / 2];
      need(u !== m && v !== m, "공통이 아닌 근이 공통인 근과 같습니다.");
      return {
        branch: m > 0 ? "공통인 근이 양수" : "공통인 근이 음수",
        slots: [tm(m, "b"), tm(m, "a"), `${Q}`],
        answer: `$${P}$`,
        steps: [
          `공통인 근을 $\\alpha$라 하면 $\\alpha^2+a\\alpha${tm(m, "b")}=0$, $\\alpha^2+b\\alpha${tm(m, "a")}=0$이다. 첫째 식에서 둘째 식을 빼면 $(a-b)\\alpha${tm(-m, "(a-b)")}=0$, 곧 $(a-b)(\\alpha${tm(-m, "")})=0$이고, $a\\ne b$이므로 $\\alpha=${m}$이다.`,
          Math.abs(m) === 1
            ? `$\\alpha=${m}$을 첫째 식에 넣으면 $${m * m}${tm(m, "a")}${tm(m, "b")}=0$, 곧 $a+b=${-m}$이다.`
            : `$\\alpha=${m}$을 첫째 식에 넣으면 $${m * m}${tm(m, "a")}${tm(m, "b")}=0$이고, 양변을 $${m}$로 나누면 $a+b=${-m}$이다.`,
          `첫째 방정식의 두 근의 곱은 $${times1(m, "b")}$이고 한 근이 $${m}$이므로 $\\gamma=b$이다. 같은 방법으로 둘째 방정식에서 $\\delta=a$이다.`,
          `$\\gamma^2+\\delta^2=a^2+b^2=(a+b)^2-2ab$이므로 $${Q}=${m * m}-2ab$, 곧 $ab=${P}$이다.`,
          `이때 $a$, $b$는 이차방정식 $t^2${tm(m, "t")}${tm(P, "")}=0$의 두 근 $${u}$, $${v}$이므로 서로 다른 실수이고, 두 방정식의 근은 각각 $${m}$, $b$와 $${m}$, $a$이므로 공통인 근은 $${m}$ 하나뿐이다. 따라서 $ab=${P}$이다.`,
        ],
      };
    },
    check([s1, s2, s3]) {
      const read = (t: string) => {
        const body = t.slice(0, -1);
        return body === "+" ? 1 : body === "-" ? -1 : Number(body);
      };
      const [m, m2, Q] = [read(s1), read(s2), Number(s3)];
      need(m === m2 && m !== 0, "두 식의 상수항의 꼴이 맞지 않습니다.");
      // 공통인 근이 m 이면 a+b=-m 이고, 공통이 아닌 근은 b, a 이다.
      const P = (m * m - Q) / 2;
      const d = m * m - 4 * P;
      need(d > 0, "서로 다른 실수 a, b가 없습니다.");
      const [a, b] = [(-m + Math.sqrt(d)) / 2, (-m - Math.sqrt(d)) / 2];
      // 두 방정식을 다시 풀어 발문의 조건을 모두 확인한다.
      const rootsOf = (p: number, c: number) => {
        const e = p * p - 4 * c;
        need(e >= 0, "실근이 아닙니다.");
        return [(-p + Math.sqrt(e)) / 2, (-p - Math.sqrt(e)) / 2];
      };
      const [one, two] = [rootsOf(a, m * b), rootsOf(b, m * a)];
      const common = one.filter((x) => two.some((w) => close(w, x)));
      need(common.length === 1, "공통인 근이 하나가 아닙니다.");
      const gamma = one.find((x) => !close(x, common[0]))!;
      const delta = two.find((x) => !close(x, common[0]))!;
      need(close(gamma * gamma + delta * delta, Q), "공통이 아닌 근의 제곱의 합이 다릅니다.");
      return res(n(2 * P, 2), [eq("a+b", n(-m))], [eq("ab", n(2 * P, 2))]);
    },
  }),
  spec({
    key: "sum-of-x-plus-y-at-smallest-constant-for-three-pairs",
    format: "단답형",
    difficulty: "심화상",
    title: "해가 세 쌍이 되는 가장 작은 상수에서 해의 x+y의 값의 합",
    ability: "reasoning",
    plan: "인수분해한 두 경우마다 x에 대한 이차방정식의 판별식으로 해의 개수가 바뀌는 k를 구하고, 원점이 두 경우에 함께 나오는 k까지 견주어 해가 세 쌍인 가장 작은 k를 정한 뒤 그때의 해마다 x+y를 x의 식으로 나타내어 더한다.",
    why: "해가 세 쌍이 되는 두 까닭을 모두 찾아 크기를 견주어야 하고, 두 경우의 중근이 같은 k에서 생기면 세 쌍이 되지 않는다는 것까지 따져야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST, DISC, VIETA],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 세 쌍이 되도록 하는 실수 $k$의 값 가운데 가장 작은 값을 $m$이라 하자. $k=m$일 때 세 쌍의 해 $(x, y)$마다 $x+y$의 값을 구하여 모두 더한 값을 구하시오.`,
    args: [
      [1, -3, -20],
      [2, -2, -5],
      [1, 2, 10],
      [1, -1, 4],
      [-3, 2, -12],
    ] as [c: number, d: number, qq: number][],
    make(c: number, d: number, qq: number) {
      const [Ac, Ad] = [1 + c * c, 1 + d * d];
      const tT = (A: number) => frac(-qq * qq, 4 * A);
      const caseT = (cc: number, A: number) =>
        `$y=${times1(cc, "x")}$를 둘째 식에 대입하면 $${A}x^2${tm(qq, "x")}-k=0$이고, 판별식은 $${qq * qq}+${4 * A}k$이다. 이 경우의 해는 $k>${tT(A)}$일 때 두 쌍, $k=${tT(A)}$일 때 한 쌍이고, $k<${tT(A)}$일 때 없다.`;
      const twin = Ac === Ad;
      const [big, small] = Ac > Ad ? [Ac, Ad] : [Ad, Ac];
      const [cBig, cSmall] = Ac > Ad ? [c, d] : [d, c];
      const [hiT, loT] = [tT(big), tT(small)];
      // 가장 작은 m 과 그때의 x+y의 값의 합. 둘 다 원점에서 만나는 경우는 (x, cx) 꼴이다.
      // 분자와 분모를 정수로 세어 소수 오차를 피한다.
      const top = twin
        ? -qq * (2 + c + d)
        : -qq * (1 + cBig) * small - 2 * qq * (1 + cSmall) * big;
      const ans = top / (twin ? Ac : 2 * big * small);
      need(Number.isInteger(ans) && ans !== 0, "답이 0이 아닌 정수가 아닙니다.");
      need(twin || 1 + cSmall !== 0, "x+y가 0인 경우입니다.");
      const at = (top: number, bottom: number, s: number) =>
        frac(top * s, bottom);
      const point = (top: number, bottom: number, s: number) => {
        const [u, w] = [frac(top, bottom), at(top, bottom, s)];
        return u.includes("\\dfrac") || w.includes("\\dfrac")
          ? `\\left(${u}, ${w}\\right)`
          : `(${u}, ${w})`;
      };
      const counts = twin
        ? `두 경우의 끝값이 같으므로 해의 개수는 $k<${hiT}$일 때 $0$, $k=${hiT}$일 때 $1+1=2$, $k>${hiT}$일 때 $4$이고, 다만 $k=0$일 때는 $(0, 0)$이 겹쳐 $3$이다. 따라서 해가 세 쌍인 $k$는 $0$뿐이고 $m=0$이다.`
        : `해의 개수는 $k<${loT}$일 때 $0$, $k=${loT}$일 때 $1$, $${loT}<k<${hiT}$일 때 $2$, $k=${hiT}$일 때 $3$, $k>${hiT}$일 때 $4$이고, 다만 $k=0$일 때는 $(0, 0)$이 겹쳐 $3$이다. 해가 세 쌍인 $k$는 $${hiT}$, $0$이므로 $m=${hiT}$이다.`;
      const sumT = twin
        ? `$k=0$일 때 두 경우의 식은 모두 $${Ac}x^2${tm(qq, "x")}=0$이므로 $x=0$ 또는 $x=${frac(-qq, Ac)}$이다. $(0, 0)$은 한 번만 세므로 세 쌍의 해는 $(0, 0)$, $${point(-qq, Ac, c)}$, $${point(-qq, Ac, d)}$이고, $x+y$의 값은 각각 $0$, $${at(-qq, Ac, 1 + c)}$, $${at(-qq, Ac, 1 + d)}$이다. 따라서 구하는 값은 $${ans}$이다.`
        : `$k=${hiT}$일 때 $y=${times1(cBig, "x")}$인 경우의 중근은 $x=${frac(-qq, 2 * big)}$이므로 이 경우의 해는 $${point(-qq, 2 * big, cBig)}$이고 $x+y=${at(-qq, 2 * big, 1 + cBig)}$이다. $y=${times1(cSmall, "x")}$인 경우의 두 해에서 $x+y=${times1(1 + cSmall, "x")}$이고 두 근의 합이 $${frac(-qq, small)}$이므로, 두 해의 $x+y$의 값의 합은 $${at(-qq, small, 1 + cSmall)}$이다. 따라서 구하는 값은 $${at(-qq, 2 * big, 1 + cBig)}+${wrapFrac(-qq * (1 + cSmall), small)}=${ans}$이다.`;
      return {
        branch: twin ? "두 경우의 끝값이 같음" : "두 경우의 끝값이 다름",
        slots: [`${xy(productOf(c, d))}=0`, `x^2+y^2${tm(qq, "x")}=k`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lineOf(c)})(${lineOf(d)})=0$이므로 $y=${times1(c, "x")}$ 또는 $y=${times1(d, "x")}$이다.`,
          caseT(c, Ac),
          caseT(d, Ad),
          "두 일차식이 만나는 점은 $(0, 0)$뿐이고, 이것은 $k=0$일 때 두 경우에 함께 나오는 해이다.",
          counts,
          sumT,
        ],
      };
    },
    check([f, g]) {
      const [F, G] = [side(f), side(g)];
      const ks = turningWith(F, G, 3);
      need(ks.length > 0, "해가 세 쌍인 k가 없습니다.");
      const m = ks[0];
      const pairs = realAt(F, G, m);
      need(pairs.length === 3, "가장 작은 k에서 해가 세 쌍이 아닙니다.");
      const total = reduce(pairs.reduce((t: Sum, [x, y]) => plus(plus(t, x), y), n(0)));
      return res(total, [eq("m", m)]);
    },
  }),
  spec({
    key: "range-of-constant-for-exactly-two-pairs-on-shifted-line",
    format: "서술형",
    difficulty: "심화상",
    title: "원점을 지나지 않는 일차식이 든 연립방정식의 해가 오직 두 쌍이 되는 상수의 범위",
    ability: "reasoning",
    plan: "첫째 식을 상수항이 있는 일차식과 없는 일차식의 곱으로 인수분해하고, 경우마다 해의 개수가 바뀌는 k를 구한 뒤 두 일차식이 만나는 점까지 따져 해의 개수가 2인 k의 범위를 모은다.",
    why: "한 경우는 k의 부호로, 다른 경우는 판별식으로 해의 개수가 갈리므로 두 경우의 개수를 더해 2가 되는 짝을 스스로 찾고, 두 경우에 함께 나오는 해가 범위에 드는지도 살펴야 한다.",
    concepts: [2, 1],
    pre: [FACTOR, SUBST, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해가 오직 두 쌍이 되도록 하는 실수 $k$의 값의 범위를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 3, 3, 3],
      [1, 2, 2, 2],
      [2, 3, -2, 1],
      [3, 2, -1, 2],
      [-1, 2, 3, 1],
    ] as [cc: number, d: number, e: number, nn: number][],
    make(cc: number, d: number, e: number, nn: number) {
      const [A0, A] = [cc * cc + nn, d * d + nn];
      const B = 2 * d * e;
      const t = frac(nn * e * e, A);
      // 두 일차식 x=-cy, x=-dy-e 가 만나는 점
      need(cc !== d, "두 일차식이 평행합니다.");
      const ys = e / (cc - d);
      const xs = -cc * ys;
      const k3 = xs * xs + nn * ys * ys;
      need(k3 > (nn * e * e) / A, "만나는 점의 k가 끝값보다 크지 않습니다.");
      const origin = `x=${times1(-cc, "y")}`;
      const other = `x=${linT(-d, -e, "y")}`;
      const pt = `${Number.isInteger(xs) ? xs : `${ft(xs)}`}, ${Number.isInteger(ys) ? ys : ft(ys)}`;
      const meet = Number.isInteger(xs) && Number.isInteger(ys) ? `(${pt})` : `\\left(${pt}\\right)`;
      const answer = `$0<k<${t}$`;
      return {
        branch: e > 0 ? "상수항이 양수인 일차식" : "상수항이 음수인 일차식",
        slots: [
          `${xy([1, cc + d, cc * d, e, cc * e, 0])}=0`,
          `x^2${tm(nn, "y^2")}=k`,
        ],
        answer,
        steps: [
          // 채점 기준이 단계의 글을 되풀이하므로, 단계에는 그 단계에서 얻는 것만 적고 잇는 설명은 배점 없는 줄에 둔다.
          [
            `첫째 식의 좌변을 인수분해하면 $(x${tm(cc, "y")})(x${tm(d, "y")}${tm(e, "")})=0$이므로 $${origin}$ 또는 $${other}$이다.`,
            "인수분해하였으나 두 경우로 나누지 못했다.",
            "첫째 식을 $x$에 대한 이차방정식으로 보고 풀어도 된다.",
            `인수분해할 때 상수항을 다른 일차식에 붙여 $(x${tm(d, "y")})(x${tm(cc, "y")}${tm(e, "")})=0$으로 나누었다.`,
          ],
          // 두 경우를 한 기준으로 채점한다 — 기준마다 붙는 고정 문구가 별책 한 쪽을 넘게 했다.
          [
            `$${origin}$이면 $${A0}y^2=k$이므로 해는 $k>0$일 때 두 쌍, $k=0$일 때 한 쌍, $k<0$일 때 없다. $${other}$이면 $${A}y^2${tm(B, "y")}+${e * e}-k=0$이고, 판별식 $D=${4 * A}k-${4 * nn * e * e}$는 $k=${t}$일 때 $0$이다.`,
            "두 경우 가운데 하나만 바르게 따졌다.",
            "$y$에 대한 식을 완전제곱식으로 고쳐도 된다.",
            `판별식에서 $${e * e}-k$를 $${e * e}+k$로 넣어 끝값의 부호를 잘못 구했다.`,
          ],
          `$D$는 $k$가 커질수록 커지므로 이 경우의 해는 $k>${t}$일 때 두 쌍, $k=${t}$일 때 한 쌍, $k<${t}$일 때 없다.`,
          [
            `두 일차식이 만나는 점 $${meet}$은 $k=${k3}$일 때 두 경우에 함께 나오는 해이므로, 그때 해는 네 쌍이 아니라 세 쌍이다.`,
            "만나는 점은 구했으나 그 해가 두 번 세어지는 것을 따지지 않았다.",
            "두 경우의 해의 개수를 표로 나란히 적어 더해도 된다.",
            `두 일차식이 만나는 점의 $k=${ft(k3)}$을 끝값으로 써서 $0<k<${ft(k3)}$로 답했다.`,
          ],
          `두 경우의 해의 개수를 더하면 $k<0$일 때 $0$, $k=0$일 때 $1$, $0<k<${t}$일 때 $2$, $k=${t}$일 때 $3$이고, $k>${t}$일 때 $k=${k3}$이면 $3$, 아니면 $4$이다.`,
          `따라서 해가 오직 두 쌍이 되도록 하는 $k$의 값의 범위는 ${answer}이다.`,
        ],
      };
    },
    check([f, g]) {
      const [F, G] = [side(f), side(g)];
      const split = factors(F);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const lines = split!.map(solvedLine);
      const crit = turning(F, G);
      need(crit.length === 3, "해의 개수가 바뀌는 k가 셋이 아닙니다.");
      // 끝값마다, 그리고 끝값 사이마다 해의 개수를 센다.
      const half = (u: Sum, v: Sum) => times(plus(u, v), n(1, 2));
      const probes = [
        minus(crit[0], n(1)),
        ...crit.flatMap((v, i) => (i ? [half(crit[i - 1], v), v] : [v])),
        plus(crit[2], n(1)),
      ];
      const twos = probes.map((v) => realAt(F, G, v).length === 2);
      need(
        twos.join() === [false, false, true, false, false, false, false].join(),
        "해가 두 쌍인 범위가 첫째와 둘째 끝값 사이가 아닙니다.",
      );
      return res(
        `$${tex(crit[0])}<k<${tex(crit[1])}$`,
        lines.map(([v, s]) => eq(v, s)),
        [eq("k", crit[0]), eq("k", crit[1])],
        [eq("k", crit[2])],
      );
    },
  }),
  spec({
    key: "common-roots-of-two-factored-equations-with-constant",
    format: "서술형",
    difficulty: "심화상",
    title: "상수가 든 두 이차방정식을 인수분해하여 찾는 공통인 근",
    ability: "reasoning",
    plan: "두 방정식을 각각 인수분해하여 근을 상수의 식으로 나타내고, 두 근이 같아질 수 있는 경우를 빠짐없이 나누어 k를 구한 뒤 공통인 근이 하나뿐인지 확인한다.",
    why: "둘째 방정식의 한 근을 계수의 관계로 찾아 인수분해하는 것과, 근끼리 같아지는 경우에 k가 자기 자신과 짝이 되는 경우까지 넣는 것을 스스로 해야 한다.",
    concepts: [3],
    pre: [FACTOR],
    prompt: `$x$에 대한 두 이차방정식 $@$, $@$이 오직 하나의 공통인 근을 갖도록 하는 모든 실수 $k$의 값과 그때의 공통인 근을 구하시오. 그 과정을 서술하시오.`,
    // 근이 모두 정수인 짝만 쓴다 — 분수가 많으면 채점 기준까지 든 풀이가 별책 한 쪽을 넘는다.
    args: [
      [-1, 2, 1],
      [1, 3, -1],
      [-2, 4, -1],
      [4, 2, -1],
      [2, 4, 1],
    ] as [a: number, c: number, r: number][],
    make(a: number, c: number, r: number) {
      const b = c * c;
      const ks = [b / a, r, c, -c];
      need(new Set(ks).size === 4 && a !== r && a * r !== b && a * a !== b, "경우가 겹칩니다.");
      const kText = (k: number) => ft(k);
      const sorted = [
        [b / a, a],
        [r, r],
        [c, c],
        [-c, -c],
      ].sort((u, v) => u[0] - v[0]);
      const ans = sorted
        .map(([k, x]) => `$k=${kText(k)}$일 때 공통인 근 $${ft(x)}$`)
        .join(", ");
      // 둘째 방정식: kx^2-(rk+b)x+br=0
      const second = `kx^2${r > 0 ? "-" : "+"}(${linT(Math.abs(r), r > 0 ? b : -b, "k")})x${tm(b * r, "")}=0`;
      const first = `x^2-(k${tm(a, "")})x${tm(a, "k")}=0`;
      const bk = `\\dfrac{${b}}{k}`;
      // 채점 기준이 단계의 글을 되풀이하므로, 경우마다 두 방정식의 근만 짧게 적는다.
      const caseOf = (k: number) =>
        `$k=${kText(k)}$이면 $${ft(a)}$, $${kText(k)}$와 $${r}$, $${ft(b / k)}$`;
      return {
        branch: a < 0 ? "첫째 방정식의 고정된 근이 음수" : "첫째 방정식의 고정된 근이 양수",
        slots: [first, second],
        answer: ans,
        steps: [
          `두 방정식을 인수분해하여 근끼리 같아지는 경우를 나눈다. 둘째 방정식은 $x=${r}$을 넣으면 성립하므로 $x${tm(-r, "")}$를 인수로 가진다.`,
          [
            `첫째 방정식은 $(x${tm(-a, "")})(x-k)=0$이므로 $x=${a}$ 또는 $x=k$이다. 둘째 방정식은 $k\\ne 0$이고 $(kx${tm(-b, "")})(x${tm(-r, "")})=0$이므로 $x=${r}$ 또는 $x=${bk}$이다.`,
            "한 방정식만 인수분해하고 다른 방정식의 근은 구하지 못했다.",
            "둘째 방정식을 근의 공식으로 풀어도 된다.",
            `둘째 방정식의 근을 $${r}$, $${b === 1 ? "k" : `\\dfrac{k}{${b}}`}$로 잘못 구했다.`,
          ],
          [
            `$${a}\\ne ${r}$이므로 공통인 근이 있으려면 $${a}=${bk}$ 또는 $k=${r}$ 또는 $k=${bk}$이고, 이를 풀면 $k=${kText(b / a)}$, $k=${r}$, $k=${c}$, $k=${-c}$이다.`,
            `공통인 근이 될 수 있는 경우를 나누었으나 $k=${bk}$인 경우를 빠뜨렸다.`,
            "공통인 근을 $\\alpha$라 하고 두 식을 연립해도 된다.",
            `$k^2=${b}$에서 $k=${c}$만 구했다.`,
          ],
          [
            `두 방정식의 근은 ${sorted.map(([k]) => caseOf(k)).join("이고, ")}이므로, 네 경우 모두 공통인 근이 하나뿐이다.`,
            "$k$의 값을 모두 구했으나 공통인 근이 하나뿐인지 확인하지 않았다.",
            "$k$의 값마다 두 방정식을 직접 풀어도 된다.",
            `$k=${-c}$일 때 둘째 방정식의 근 $${bk}$를 $${c}$로 보아 공통인 근이 없다고 했다.`,
          ],
          `따라서 ${ans}이다.`,
        ],
      };
    },
    check([e1, e2]) {
      const F = put(side(e1), "k", Y);
      const G = put(side(e2), "k", Y);
      const split = factors(F);
      need(!!split, "첫째 방정식이 인수분해되지 않습니다.");
      // 공통인 근은 첫째 방정식의 근이므로, 첫째 식을 x와 k의 두 일차식으로 나누어 경우마다 둘째 식에 넣는다.
      const ks: Sum[] = [];
      for (const line of split!) {
        const [letter, value] = solvedLine(line);
        const other = letter === "x" ? "y" : "x";
        for (const w of allRoots(put(G, letter, value), other)) {
          const k = letter === "x" ? w : reduce(put(value, "x", w));
          if (size(k) && !ks.some((u) => close(size(u), size(k)))) ks.push(k);
        }
      }
      const found: [Sum, Sum][] = [];
      for (const k of ks) {
        const Fk = put(F, "y", k);
        const Gk = put(G, "y", k);
        need(coef(Gk, "x", 2).size > 0, "둘째 방정식이 이차방정식이 아닙니다.");
        const one = quadRoots(Fk, "x");
        const common = one.filter(
          (z, i) =>
            one.findIndex((u) => close(size(u), size(z))) === i &&
            !reduce(put(Gk, "x", z)).size,
        );
        if (common.length === 1) found.push([k, common[0]]);
      }
      found.sort((u, v) => size(u[0]) - size(v[0]));
      need(found.length > 0, "공통인 근을 갖는 k가 없습니다.");
      const fixed = split!
        .map(solvedLine)
        .filter(([, s]) => isConstant(s))
        .map(([v, s]) => eq(v, s));
      need(fixed.length > 0, "첫째 방정식에 k에 관계없는 근이 없습니다.");
      return res(
        found.map(([k, x]) => `$k=${tex(k)}$일 때 공통인 근 $${tex(x)}$`).join(", "),
        fixed,
        found.map(([k]) => eq("k", k)),
        [eq("k", found[0][0])],
      );
    },
  }),
];
