/**
 * HC10203 켤레복소수의 성질 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 첫 판단이 다른 구조만 둔다. 공개한 서른 유형이 이 차시의 성질(정의, 합 · 곱 · 몫의 켤레, 실수 · 순허수의
 * 판정, z+z̄ · zz̄가 실수)을 거의 다 쓰고 있어, 판단이 새로운 것은 넷뿐이다(나머지 칸은 비워 두고 보고서에 까닭을 적는다).
 * `args`는 비우고 `more`로 조건을 고른다. 이 차시까지의 도구만 쓴다. i의 거듭제곱의 규칙, 판별식, 근과 계수의 관계는 쓰지
 * 않는다.
 *
 * HC10202 검토(총괄 2026-12-24)의 결정을 처음부터 따른다.
 * - 판단이 같은 묶음은 다섯 이하(새 유형은 넷). 갈래 둘이 저마다 절반을 넘지 않는다.
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되고, `audit`이 인쇄된 수에서 같은 잘못을 따로 계산해 견준다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다. 부분 점수는 «덜 된 상태»이다.
 * - `twin`은 답에 쓰이는 값만으로 적고, 실수배 · 부호 · 켤레 · 평행이동 · 차례만 다른 것을 같은 열쇠로 본다.
 */
import {
  E,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
import { P, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { C, at, conj, div, im, mul, re } from "./check";
import { flip, quotient, zmul, zt, type Z } from "./kit";
import { aimAmong, gcd, least, mismatch, same, seatsFor } from "./xkit";

const DIVIDE = "h1-02-02-c1";
const MULTIPLY = "h1-02-02-c3";
const LAWS = "h1-02-02-c4";
const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const FACTOR = "m3-02-02-c7";
const BZ = "\\overline{z}";
const BW = "\\overline{w}";
const isInt = (v: number) => Number.isInteger(v) && Number.isFinite(v);
const neg = (z: Z): Z => [-z[0], -z[1]];
/** 실수배(부호 포함)를 걷어 낸 꼴 */
function shape([a, b]: Z): string {
  const g = gcd(Math.abs(a), Math.abs(b)) || 1;
  const s = (a || b) < 0 ? -1 : 1;
  return `${(s * a) / g},${(s * b) / g}`;
}
/** 오답을 정답의 위아래로 나누어, 놓을 수 있는 자리 가운데 조건마다 정답 자리를 돌린다(`aimAmong`). */
const placed = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): Wrong[] => [
  ...(aimAmong(
    {
      branch: "",
      slots: [],
      answer: `$${answer}$`,
      steps: [],
      wrong: [...wrong],
    } as HighCase,
    answer,
    args,
  ).wrong ?? []),
];
const ints = (wrong: readonly Wrong[]): Wrong[] =>
  wrong.filter(([v]) => isInt(Number(v)));
/** 앞의 서로 다른 네 오답이 정답과 다르고, 보기 다섯이 가까이 모여 있는가(동떨어진 보기는 풀지 않고 지울 수 있다) */
function fourNear(
  answer: number,
  wrong: readonly Wrong[],
  gap: number,
): boolean {
  const vs = [answer];
  for (const [v] of wrong) {
    const k = Number(v);
    if (!vs.includes(k)) vs.push(k);
    if (vs.length === 5) break;
  }
  return (
    vs.length === 5 &&
    vs.every(
      (x, i) =>
        Math.min(...vs.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <=
        gap,
    )
  );
}
/** 정답을 놓을 자리가 있고, 놓은 뒤의 보기 다섯이 가까이 모이는가 */
function ready(
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
  gap = 12,
): string | false {
  const w = ints(wrong);
  if (!seatsFor(answer, w).length) return "정답 자리";
  return (
    !fourNear(answer, placed(answer, w, args), gap) &&
    "오답이 넷이 아니거나 보기가 멀다"
  );
}
/** 감사에서 쓰는 보기 목록(정답 자리까지 문항과 같다) */
const shown = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
) =>
  ({
    branch: "",
    slots: [],
    steps: [],
    answer: `$${answer}$`,
    wrong: placed(answer, ints(wrong), args),
  }) as HighCase;

/* ── 기본 · 객관식: z w̄ + z̄ w ── */
type Mx = [a: number, b: number, c: number, d: number];
const MX = {
  plain:
    "켤레복소수를 쓰지 않고 $zw+\\overline{z}\\times \\overline{w}$를 계산했다.",
  half: "$z\\overline{w}$의 실수부분만 구하고 두 배 하지 않았다.",
  // 값은 -w̄, -z̄를 넣은 것(허수부분은 그대로 두고 실수부분의 부호만 바꿈 — 검토 6 ~ 9).
  sign: "켤레복소수를 쓸 때 허수부분 대신 실수부분의 부호를 바꾸었다.",
  imag: "$z\\overline{w}$의 실수부분 대신 허수부분을 두 배 했다.",
  self: "짝을 잘못 지어 $z\\overline{z}+w\\overline{w}$를 계산했다.",
} as const;
function mxParts(a: readonly number[]) {
  const [z, w]: [Z, Z] = [
    [a[0], a[1]],
    [a[2], a[3]],
  ];
  const p = zmul(z, flip(w));
  return { z, w, p };
}
function mxWrong(a: readonly number[]): Wrong[] {
  const { z, w, p } = mxParts(a);
  const zw = zmul(z, w);
  return [
    [2 * zw[0], MX.plain],
    [p[0], MX.half],
    [-2 * p[0], MX.sign],
    [2 * p[1], MX.imag],
    [z[0] ** 2 + z[1] ** 2 + w[0] ** 2 + w[1] ** 2, MX.self],
  ];
}

/* ── 심화하 · 객관식: z² = z̄² ── */
type Sq = [r1: number, m: number, r2: number];
const SQ = {
  onlyPure: "$z+\\overline{z}=0$인 경우만 구했다.",
  onlyReal: "$z-\\overline{z}=0$인 경우만 구했다.",
  signRe: "실수부분이 $0$이 되는 $a$를 구할 때 부호를 틀렸다.",
  signIm: "허수부분이 $0$이 되는 $a$를 구할 때 부호를 틀렸다.",
  both: "두 경우의 $a$의 부호를 모두 반대로 썼다.",
} as const;
const sqTex = (r1: number, m: number, r2: number) => [
  P.v("a").plus(-r1).tex,
  P.v("a")
    .times(m)
    .plus(-m * r2).tex,
];
const sqWrong = (r1: number, r2: number): Wrong[] => [
  [r1, SQ.onlyPure],
  [r2, SQ.onlyReal],
  [-r1 + r2, SQ.signRe],
  [r1 - r2, SQ.signIm],
  [-(r1 + r2), SQ.both],
];

export const x03Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 서로 켤레인 두 수 z w̄와 z̄ w의 합이 z w̄의 실수부분의 두 배임을 쓴다. 공개한 기본 객관식은 한 수와 그
   * 켤레복소수의 실수배의 합, 한 수와 그 켤레복소수의 합 · 곱이다. */
  spec<Mx>({
    key: "mixed-conjugate-sum",
    format: "객관식",
    difficulty: "기본",
    title: "한 수와 다른 수의 켤레복소수의 곱과 그 켤레의 합",
    ability: "calculation",
    plan: "z w̄를 계산하고, z̄ w가 그 켤레복소수임을 써서 두 수의 합을 실수부분의 두 배로 구한다.",
    why: "z̄ w는 z w̄의 켤레복소수이므로 허수부분이 지워지고 실수부분의 두 배가 남는다.",
    concepts: [1, 4],
    pre: [MULTIPLY, PARTS],
    prompt: `두 복소수 $z=@$, $w=@$에 대하여 $z${BW}+${BZ}w$의 값은?`,
    args: [],
    more: {
      domain: "z, w의 두 부분은 절댓값 1~4",
      when: "z w̄의 두 부분이 모두 0이 아니다. 오답 넷이 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch: "값이 양수 / 값이 음수",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(4), nonzero(4)) as Mx[],
          "mixed-conjugate-sum",
        ),
      test(...a) {
        const { p } = mxParts(a);
        if (!p[0] || !p[1]) return "z w̄가 실수이거나 순허수";
        // 값이 음수이면 오답이 대개 정답보다 커서 정답이 ①에 몰린다. 정답 자리를 둘 이상 고를 수 있을 때만 둔다.
        if (seatsFor(2 * p[0], ints(mxWrong(a))).length < 2)
          return "정답 자리가 하나";
        return ready(2 * p[0], mxWrong(a), a);
      },
      count: 4,
      // 두 수의 맞바꿈, 모두 켤레, 어느 한 수의 실수배(부호 포함)는 같은 계산이다.
      twin: (...a) => {
        const { z, w } = mxParts(a);
        const k = (u: Z, v: Z) => `${shape(u)}|${shape(v)}`;
        return [
          least(k(z, w), k(w, z), k(flip(z), flip(w)), k(flip(w), flip(z))),
          // 한 수에 i를 곱하거나 두 부분을 맞바꾼 것도 같다(검토 공통 결정).
          least(same([z, w]), same([w, z])),
        ];
      },
      audit(...a) {
        // 인쇄된 두 수를 식으로 읽어 각 잘못을 따로 계산한다.
        const [z, w] = [C(zt([a[0], a[1]])), C(zt([a[2], a[3]]))];
        const p = mul(z, conj(w));
        const ans = 2 * int(re(p));
        const zw = mul(z, w);
        // 실수부분의 부호까지 바꾼 «켤레»는 -w̄, -z̄이다.
        const bad = plus(
          mul(z, times(n(-1), conj(w))),
          mul(times(n(-1), conj(z)), w),
        );
        const self = plus(mul(z, conj(z)), mul(w, conj(w)));
        return mismatch(shown(ans, mxWrong(a), a), {
          [MX.plain]: 2 * int(re(zw)),
          [MX.half]: int(re(p)),
          [MX.sign]: int(re(bad)),
          [MX.imag]: 2 * int(im(p)),
          [MX.self]: int(re(self)),
        });
      },
    },
    make(...a) {
      const { z, w, p } = mxParts(a);
      const ans = 2 * p[0];
      return {
        branch: ans > 0 ? "값이 양수" : "값이 음수",
        slots: [zt(z), zt(w)],
        answer: `$${ans}$`,
        steps: [
          `$${BW}=${zt(flip(w))}$이므로 $z${BW}=(${zt(z)})(${zt(flip(w))})=${zt(p)}$이다.`,
          `$${BZ}w$는 $z${BW}$의 켤레복소수이므로 $${BZ}w=${zt(flip(p))}$이다.`,
          `따라서 $z${BW}+${BZ}w=(${zt(p)})+(${zt(flip(p))})=${ans}$이다. 서로 켤레인 두 수의 합이므로 실수부분 $${p[0]}$의 두 배이다.`,
        ],
        wrong: placed(ans, ints(mxWrong(a)), a),
      };
    },
    check([zs, ws]) {
      const [z, w] = [C(zs), C(ws)];
      const p = mul(z, conj(w));
      const q = mul(conj(z), w);
      need(!im(plus(p, q)).size, "합이 실수가 아닙니다.");
      return res(int(re(plus(p, q))), eq(`z${BW}`, p), eq(`${BZ}w`, q));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 계수가 실수인 이차식은 f(z̄)가 f(z)의 켤레복소수임을 쓴다(계수를 몰라도 값을 안다). 공개한 기본 단답형은
   * 몫의 켤레복소수와 합 · 차로 정하는 수이다. */
  spec<[z: Z, p: number, q: number]>({
    key: "real-coefficient-conjugate-value",
    format: "단답형",
    difficulty: "기본",
    title: "계수가 실수인 이차식에 켤레복소수를 넣은 값",
    ability: "calculation",
    plan: "계수가 실수이면 켤레복소수의 성질로 f(z̄)가 f(z)의 켤레복소수임을 보이고, 주어진 값의 켤레복소수를 구한다.",
    why: "p, q를 구하지 않아도 켤레복소수의 합과 곱의 성질에서 f(z̄)=f(z)의 켤레복소수가 된다.",
    concepts: [1],
    pre: [LAWS, PARTS],
    prompt:
      "실수 $p$, $q$에 대하여 $f(x)=x^2+px+q$이고 $f(@)=@$일 때, $f(@)$의 값을 구하시오.",
    args: [],
    more: {
      domain: "z의 두 부분은 절댓값 1~3, p는 절댓값 1~6, q는 절댓값 1~9",
      when: "f(z)의 두 부분이 모두 0이 아니고 절댓값이 30 이하이다.",
      branch: "주어진 값의 허수부분이 양수 / 음수",
      load: "f(z)의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            grid(nonzero(3), nonzero(3)) as unknown as Z[],
            nonzero(6),
            nonzero(9),
          ),
          "real-coefficient-conjugate-value",
        ) as [Z, number, number][],
      test(z, p, q) {
        const v = fz(z, p, q);
        if (!v[0] || !v[1]) return "주어진 값이 실수이거나 순허수";
        return Math.max(...v.map(Math.abs)) > 30 && "값이 큼";
      },
      count: 4,
      // 답은 주어진 값의 켤레복소수뿐이다. 모든 수를 켤레로 바꾼 것, z를 -z로 · p를 -p로 바꾼 것은 같은 문항이다.
      // 넣는 수가 같으면(켤레 · 부호 포함) p, q만 다른 같은 문항이다(검토 공통 결정 — 27 · 28, 두 문항 모두 f(2-2i)).
      twin: (z) => least(zt(z), zt(flip(z)), zt(neg(z)), zt(neg(flip(z)))),
    },
    make(z, p, q) {
      const v = fz(z, p, q);
      return {
        branch:
          v[1] > 0
            ? "주어진 값의 허수부분이 양수"
            : "주어진 값의 허수부분이 음수",
        slots: [zt(z), zt(v), zt(flip(z))],
        answer: `$${zt(flip(v))}$`,
        steps: [
          `$p$, $q$가 실수이므로 $\\overline{p}=p$, $\\overline{q}=q$이다. 켤레복소수의 합과 곱의 성질에서 $\\overline{f(z)}=(${BZ})^2+p${BZ}+q=f(${BZ})$이다.`,
          `$z=${zt(z)}$이면 $${BZ}=${zt(flip(z))}$이므로 $f(${zt(flip(z))})$는 $f(${zt(z)})=${zt(v)}$의 켤레복소수이다.`,
          `따라서 $f(${zt(flip(z))})=${zt(flip(v))}$이다.`,
        ],
      };
    },
    check([zs, vs, ws]) {
      const [z, v, w] = [C(zs), C(vs), C(ws)];
      need(!minus(w, conj(z)).size, "넣는 수가 켤레복소수가 아닙니다.");
      // 발문의 값으로 p, q를 구한 뒤 f(z̄)를 직접 계산한다.
      const f = (x: Sum, p: Sum, q: Sum) =>
        plus(plus(mul(x, x), times(p, x)), q);
      const [p, q] = solve(
        [
          re(minus(f(z, E("p"), E("q")), v)),
          im(minus(f(z, E("p"), E("q")), v)),
        ],
        ["p", "q"],
      ).map(rat);
      const value = f(w, n(int(p)), n(int(q)));
      return res(value, value);
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 몫의 켤레복소수가 켤레복소수끼리의 몫과 같음을 두 쪽을 따로 계산하여 보인다. 공개한 기본 서술형은 합 · 곱의
   * 켤레복소수와, 한 수와 그 켤레복소수의 합 · 곱 · 차이다. */
  spec<[q: Z, w: Z]>({
    key: "conjugate-of-quotient-shown",
    format: "서술형",
    difficulty: "기본",
    title: "몫의 켤레복소수와 켤레복소수끼리의 몫",
    ability: "reasoning",
    plan: "z/w를 계산한 뒤 켤레복소수를 구하고, z̄와 w̄로 몫을 따로 계산하여 두 값을 견준다.",
    why: "두 몫을 모두 분모를 실수로 고쳐 계산해야 하고, 두 값이 같다는 결론까지 써야 한다.",
    concepts: [1],
    pre: [DIVIDE, PARTS],
    prompt: `두 복소수 $z=@$, $w=@$에 대하여 $\\overline{\\left(\\dfrac{z}{w}\\right)}$와 $\\dfrac{${BZ}}{${BW}}$가 같음을 각각 계산하여 보이시오.`,
    args: [],
    more: {
      domain: "몫 q의 두 부분은 절댓값 1~4, w의 두 부분은 절댓값 1~3(z=qw)",
      when: "z의 두 부분이 모두 0이 아니고 절댓값 20 이하이다.",
      branch: "몫의 허수부분이 양수 / 음수",
      load: "z의 두 부분의 절댓값 20 이하",
      each: () =>
        spread(
          grid(
            grid(nonzero(4), nonzero(4)) as unknown as Z[],
            grid(nonzero(3), nonzero(3)) as unknown as Z[],
          ),
          "conjugate-of-quotient-shown",
        ) as [Z, Z][],
      test(q, w) {
        const z = zmul(q, w);
        if (!z[0] || !z[1]) return "z가 실수이거나 순허수";
        return Math.max(...z.map(Math.abs)) > 20 && "z가 큼";
      },
      count: 4,
      // 답은 몫의 켤레복소수뿐이다. w를 실수배하면 z도 같이 실수배되어 몫이 같다. 모든 수를 켤레로 바꾼 것도 같다.
      twin: (q, w) =>
        least(`${zt(q)}|${shape(w)}`, `${zt(flip(q))}|${shape(flip(w))}`),
    },
    make(q, w) {
      const z = zmul(q, w);
      const c = flip(q);
      const left = `\\overline{\\left(\\dfrac{z}{w}\\right)}`;
      const right = `\\dfrac{${BZ}}{${BW}}`;
      return {
        branch: q[1] > 0 ? "몫의 허수부분이 양수" : "몫의 허수부분이 음수",
        slots: [zt(z), zt(w)],
        answer: `$${zt(c)}$`,
        steps: [
          "두 쪽의 값을 따로 구하여 견준다.",
          [
            `$\\dfrac{z}{w}=${quotient(z, w)}$이므로 $${left}=${zt(c)}$이다.`,
            "몫을 구하는 식은 세웠으나 분모를 실수로 고치는 계산을 끝내지 못했다.",
            `$\\dfrac{z}{w}=x+yi$($x$, $y$는 실수)로 놓고 $z=w(x+yi)$의 두 부분을 견주어 몫을 구한 뒤 켤레복소수를 구해도 된다.`,
            "분모의 켤레복소수를 분자에만 곱했다.",
          ],
          [
            `$${BZ}=${zt(flip(z))}$, $${BW}=${zt(flip(w))}$이므로 $${right}=${quotient(flip(z), flip(w))}$이다.`,
            "두 켤레복소수를 썼으나 몫을 끝까지 계산하지 못했다.",
            `$${right}=x+yi$로 놓고 $${BZ}=${BW}(x+yi)$의 두 부분을 견주어 구해도 된다.`,
            `분모의 켤레복소수를 쓰지 않고 $${BZ}$를 $w$로 나누었다.`,
          ],
          [
            `두 값이 모두 $${zt(c)}$이므로 $${left}=${right}$이다.`,
            "두 값을 구했으나 서로 같다는 결론을 쓰지 않았다.",
            `$z=w\\times \\dfrac{z}{w}$의 양변의 켤레복소수를 구하면 곱의 성질에서 $${BZ}=${BW}\\times ${left}$이므로, $${BW}$로 나누어 같음을 보여도 된다. 이때도 값은 $${zt(c)}$이다.`,
            "한쪽 값만 구하고 다른 쪽도 같다고 하였다.",
          ],
          `그러므로 두 값은 $${zt(c)}$로 같다.`,
        ],
      };
    },
    check([zs, ws]) {
      const [z, w] = [C(zs), C(ws)];
      const q = div(z, w);
      const l = conj(q);
      const r = div(conj(z), conj(w));
      need(!minus(l, r).size, "두 값이 다릅니다.");
      return res(l, [q, l], [conj(z), conj(w), r], [l]);
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: z²=z̄²을 (z+z̄)(z-z̄)=0으로 인수분해하여 «순허수(또는 0)인 경우»와 «실수인 경우» 둘로 나누고 두 경우의 값을
   * 모두 모은다. 공개한 심화하 객관식은 ㄱㄴㄷ 판정과 같은 곱을 가진 두 수의 역수의 합이다. 공개한 응용 서술형(real-or-
   * pure-by-conjugate)은 z+z̄=0이나 z-z̄=0 가운데 하나만 주어진다. */
  spec<Sq>({
    key: "square-equals-conjugate-square",
    format: "객관식",
    difficulty: "심화하",
    title: "제곱이 켤레복소수의 제곱과 같은 복소수",
    ability: "problem_solving",
    plan: "z²-z̄²=(z+z̄)(z-z̄)=0에서 실수부분이 0인 경우와 허수부분이 0인 경우로 나누어 a를 모두 구한다.",
    why: "곱이 0이므로 두 경우가 생기고, 한 경우만 구하면 값을 빠뜨린다.",
    concepts: [3],
    pre: [FACTOR, KINDS],
    prompt:
      "실수 $a$에 대하여 복소수 $z=(@)+(@)i$가 $z^2=(\\overline{z})^2$을 만족할 때, 모든 $a$의 값의 합은?",
    args: [],
    more: {
      domain:
        "실수부분이 0이 되는 a와 허수부분이 0이 되는 a는 -6~6, 허수부분의 a의 계수는 ±2, ±3",
      when: "두 a가 0이 아니고 서로 다르며 절댓값도 다르다(오답 넷이 서로 다르다). 합이 0이 아니다.",
      branch: "값의 합이 양수 / 음수",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(6), [-3, -2, 2, 3], nonzero(6)) as Sq[],
          "square-equals-conjugate-square",
        ),
      test(r1, _m, r2) {
        if (Math.abs(r1) === Math.abs(r2)) return "두 값의 절댓값이 같음";
        return ready(r1 + r2, sqWrong(r1, r2), [r1, _m, r2]);
      },
      count: 4,
      // a를 평행이동하면 두 값이 함께 움직일 뿐이고, 허수부분의 부호만 바꾼 것도 같은 판단이다.
      // a를 -a로 바꾼 것(두 값의 부호가 함께 바뀜)도 같다(검토 공통 결정).
      twin: (r1, m, r2) => `${Math.abs(m)}|${Math.abs(r1 - r2)}`,
      audit(r1, m, r2) {
        // 인쇄된 두 일차식에서 0이 되는 a를 따로 구해 각 잘못을 다시 계산한다.
        const [u, v] = sqTex(r1, m, r2).map((t) => E(t));
        const [x] = solve([u], ["a"]).map((s) => int(rat(s)));
        const [y] = solve([v], ["a"]).map((s) => int(rat(s)));
        return mismatch(shown(x + y, sqWrong(r1, r2), [r1, m, r2]), {
          [SQ.onlyPure]: x,
          [SQ.onlyReal]: y,
          [SQ.signRe]: -x + y,
          [SQ.signIm]: x - y,
          [SQ.both]: -x - y,
        });
      },
    },
    make(r1, m, r2) {
      const [u, v] = sqTex(r1, m, r2);
      const ans = r1 + r2;
      return {
        branch: ans > 0 ? "값의 합이 양수" : "값의 합이 음수",
        slots: [u, v],
        answer: `$${ans}$`,
        steps: [
          `$z^2-(\\overline{z})^2=(z+\\overline{z})(z-\\overline{z})=0$이므로 $z+\\overline{z}=0$ 또는 $z-\\overline{z}=0$이다.`,
          `$z+\\overline{z}$는 실수부분의 두 배이므로 $z+\\overline{z}=0$이면 $${u}=0$, 곧 $a=${r1}$이다. 이때 허수부분은 $${m * (r1 - r2)}$이므로 $z$는 순허수이다.`,
          `$z-\\overline{z}$는 허수부분의 두 배에 $i$를 곱한 수이므로 $z-\\overline{z}=0$이면 $${v}=0$, 곧 $a=${r2}$이다. 이때 실수부분은 $${r2 - r1}$이므로 $z$는 실수이다.`,
          `따라서 모든 $a$의 값의 합은 $${r1}+${wrap(r2)}=${ans}$이다.`,
        ],
        wrong: placed(ans, ints(sqWrong(r1, r2)), [r1, m, r2]),
      };
    },
    check([us, vs]) {
      const [u, v] = [E(us), E(vs)];
      const x = int(rat(only(solve([u], ["a"]))));
      const y = int(rat(only(solve([v], ["a"]))));
      // 정수 a마다 z=(u)+(v)i를 만들어 z²-z̄²=0인 a가 꼭 이 둘인지 확인한다(z=0인 a는 없어야 한다).
      const hits = span(-30, 30).filter((a) => {
        const z = plus(n(at(u, "a", a)), times(n(at(v, "a", a)), E("i")));
        return !minus(mul(z, z), mul(conj(z), conj(z))).size;
      });
      need(
        hits.length === 2 && hits.includes(x) && hits.includes(y),
        "z²=z̄²인 a가 둘이 아닙니다.",
      );
      return res(x + y, eq("a", x), eq("a", y));
    },
  }),
];

/** f(z)=z²+pz+q */
function fz(z: Z, p: number, q: number): Z {
  const s = zmul(z, z);
  return [s[0] + p * z[0] + q, s[1] + p * z[1]];
}
