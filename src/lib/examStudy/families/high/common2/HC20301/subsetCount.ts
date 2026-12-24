/**
 * 응용 · 단답형 (통합 — HC10301 곱의 법칙 · HC10207 절댓값 방정식) — f=g가 되게 하는 정의역 X의 개수.
 * 결정적인 판단: f=g이면 X의 모든 원소가 방정식 f(x)=g(x)의 해이므로, X는 해의 집합의 공집합이 아닌 부분집합이다.
 * 해의 개수 k를 구한 뒤 원소마다 «넣는다 · 넣지 않는다»로 센다(곱의 법칙). 묶음 «같은 함수»에 더하는 판단이
 * «X는 해의 집합의 부분집합»이다 — 빼면 해의 개수 k를 답으로 낸다.
 */
import { E, eq, n, res } from "../../check";
import { spec, type Fact } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  cubicRealCount,
  diffCoefs,
  factorText,
  polyText,
  rootsKey,
  steady,
} from "./kit";

const PRODUCT = "h1-03-01-c2";
const ABSEQ = "h1-02-07-c3";
const FUNC = "m2-04-01-c2";

/** 묻는 것: 모든 X · 원소가 둘 이상인 X · 원소의 개수가 홀수인 X */
const ASK = [
  "집합 $X$의 개수를",
  "집합 $X$ 가운데 원소가 두 개 이상인 것의 개수를",
  "집합 $X$ 가운데 원소의 개수가 홀수인 것의 개수를",
];
const countOf = (k: number, form: number) =>
  form === 0 ? 2 ** k - 1 : form === 1 ? 2 ** k - 1 - k : 2 ** (k - 1);
/**
 * 꼴 0: f(x)=x³+ex, g(x)=f(x)−(x−r₁)(x−r₂)(x−r₃) (근 셋 중 둘이 같을 수 있음)
 * 꼴 1: f(x)=|x²−c|, g(x)=d
 */
type A = [
  kind: number,
  form: number,
  e: number,
  rs: number[],
  c: number,
  d: number,
];

function parts(
  kind: number,
  e: number,
  rs: readonly number[],
  c: number,
  d: number,
) {
  if (kind === 1) return { f: `|x^2-${c}|`, g: `${d}` };
  const [r1, r2, r3] = rs;
  // D(x)=(x−r₁)(x−r₂)(x−r₃)=x³−s₁x²+s₂x−s₃
  const [s1, s2, s3] = [
    r1 + r2 + r3,
    r1 * r2 + r2 * r3 + r3 * r1,
    r1 * r2 * r3,
  ];
  return { f: polyText([1, 0, e, 0]), g: polyText([s1, e - s2, s3]) };
}
const rootsOf = (kind: number, rs: readonly number[], c: number, d: number) =>
  kind === 1 ? (d < c ? 4 : d === c ? 3 : 2) : new Set(rs).size;
/**
 * 인쇄된 두 식에서 해의 개수와 해설에 있어야 할 중간값을 다시 구한다. 절댓값 꼴은 x²의 두 값, 삼차 꼴은 f−g 의 식.
 * 해의 개수는 수가 조금 바뀌어도 그대로인 일이 많아(c, d의 크기 견줌 · 판별식의 부호) 중간값이 변조를 가른다.
 */
function solveAll(
  f: string,
  g: string,
): { k: number; facts: Fact[]; key: string } {
  const m = /^\|x\^2-(\d+)\|$/.exec(f.trim());
  if (m) {
    const [c, d] = [Number(m[1]), Number(g)];
    if (!Number.isInteger(d) || d <= 0) throw Error("상수가 아니다");
    return {
      k: d < c ? 4 : d === c ? 3 : 2,
      facts: [eq("x^2", n(c + d)), eq("x^2", n(c - d))],
      key: `${c + d}|${c - d}`,
    };
  }
  const cs = diffCoefs(f, g);
  return { k: cubicRealCount(cs), facts: [E(polyText(cs))], key: `${cs}` };
}
const solveSlots =
  (form: number) =>
  ([f, g]: readonly string[]) => {
    const { k, key } = solveAll(f, g);
    if (k < 1) throw Error("해가 없다");
    return `${countOf(k, form)}|${key}`;
  };

export const subsetCount = spec<A>({
  key: "domains-making-two-functions-equal",
  format: "단답형",
  difficulty: "응용",
  title: "f=g가 되게 하는 정의역의 개수",
  ability: "reasoning",
  plan: "방정식 f(x)=g(x)의 서로 다른 실근을 모두 구하고, 정의역은 그 해의 집합의 공집합이 아닌 부분집합임을 써서 센다.",
  why: "정의역의 원소는 모두 f(x)=g(x)의 해여야 하고, 해의 집합의 부분집합이면 어느 것이나 정의역이 될 수 있다.",
  concepts: [4, 2],
  pre: [FUNC, PRODUCT, ABSEQ],
  bundle: "같은 함수",
  // «원소가 두 개 이상» · «홀수 개»는 공집합을 이미 뺀다. 모든 X를 세는 꼴에만 «공집합이 아닌»을 둔다.
  prompt: ASK.map(
    (ask, i) =>
      `정의역이 $X$이고 공역이 실수 전체의 집합인 두 함수 $f(x)=@$, $g(x)=@$에 대하여 $f=g$가 되도록 하는 ${ask} 구하시오. (단, $X$는 실수 전체의 집합의 ${i ? "" : "공집합이 아닌 "}부분집합이다.)`,
  ),
  args: [],
  more: {
    domain:
      "꼴 0 은 f(x)=x³+ex(e는 −2~2), f(x)−g(x)=(x−r₁)(x−r₂)(x−r₃)(근은 −3~3, 둘이 같을 수 있음). 꼴 1 은 f(x)=|x²−c|, g(x)=d(c, d는 1~6)",
    when: "g의 계수는 절댓값 12 이하이고 x²의 계수가 0 이 아니다. 묻는 것이 «홀수 개»이면 해가 셋 이상이다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "해가 둘 / 셋 / 넷",
    load: "해 넷 이하",
    each: () =>
      spread(
        [
          ...grid(
            [0],
            [0, 1, 2],
            span(-2, 2),
            grid(span(-3, 3), span(-3, 3), span(-3, 3)),
            [0],
            [0],
          ).filter(
            ([, , , [r1, r2, r3]]) =>
              r1 <= r2 && r2 <= r3 && !(r1 === r2 && r2 === r3),
          ),
          ...grid([1], [0, 1, 2], [0], [[]], span(1, 6), span(1, 6)),
        ],
        "h2-0301-subset-count",
      ) as A[],
    test: (kind, form, e, rs, c, d) => {
      const k = rootsOf(kind, rs, c, d);
      const { f, g } = parts(kind, e, rs, c, d);
      const cs = kind ? [] : diffCoefs(f, g);
      const gs = kind ? [] : [cs[1], cs[2], cs[3]].map((v) => -v);
      return (
        (form === 2 && k === 2 && "홀수 개에 해가 둘") ||
        // |x²−c|=d 에서 x²−c=d 만 풀어도 같은 개수가 나오면(d>c) 절댓값의 두 쪽을 푸는 판단이 답에 드러나지 않는다(재검토 6).
        (kind === 1 && d > c && "한쪽만 풀어도 같은 해의 개수") ||
        (kind === 0 &&
          (!gs[0] || gs.some((v) => Math.abs(v) > 12)) &&
          "g의 계수") ||
        (countOf(k, form) === k && "해의 개수와 같은 답") ||
        (steady([f, g], solveSlots(form)) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (kind, form, e, rs, c, d) => `${kind}|${form}|${e}|${rs}|${c}|${d}`,
    // 식의 꼴과 해의 개수가 같으면 묻는 것을 달리한다(HC20301 첫 검토 82·85, 87·90).
    // 삼차 꼴은 «서로 같은 두 함수의 나머지 원소»(sameElement)와 근의 모음 열쇠를 함께 쓴다.
    same: (kind, form, _e, rs, c, d) => [
      `h2f1:subset:${kind}|${rootsOf(kind, rs, c, d)}|${form}`,
      ...(kind ? [] : [rootsKey(rs)]),
    ],
    count: 10,
    drop: (kind, _form, _e, rs, c, d) => `$${rootsOf(kind, rs, c, d)}$`,
  },
  make(kind, form, e, rs, c, d) {
    const { f, g } = parts(kind, e, rs, c, d);
    const k = rootsOf(kind, rs, c, d);
    const roots = [...new Set(rs)].sort((p, q) => p - q);
    const solve =
      kind === 0
        ? `$f(x)-g(x)=${polyText(diffCoefs(f, g))}=${factorText(rs)}$이므로 방정식 $f(x)=g(x)$의 해는 ${roots.map((r) => `$x=${r}$`).join(", ")}이다.`
        : `$|x^2-${c}|=${d}$에서 $x^2=${c + d}$ 또는 $x^2=${c - d}$이다. ${
            d < c
              ? `두 식이 모두 서로 다른 두 실근을 가지므로 해는 네 개이다.`
              : d === c
                ? `$x^2=${c + d}$의 두 실근과 $x=0$이므로 해는 세 개이다.`
                : `$x^2=${c - d}$는 실근이 없으므로 해는 $x^2=${c + d}$의 두 실근이다.`
          }`;
    // 원소가 셋인 부분집합: 해가 셋이면 해 전체 하나, 넷이면 한 해를 빼는 것 넷
    const three = k === 3 ? 1 : k === 4 ? 4 : 0;
    const count = [
      `$X$는 공집합이 아니므로 $2^${k}-1=${countOf(k, 0)}$`,
      `원소가 두 개 이상인 것은 공집합과 원소가 하나인 것 $${k}$개를 빼어 $2^${k}-1-${k}=${countOf(k, 1)}$`,
      `원소의 개수가 홀수인 것은 원소가 $1$개인 것 $${k}$개와 원소가 $3$개인 것 $${three}$개이므로 $${k}+${three}=${countOf(k, 2)}$`,
    ][form];
    return {
      branch: ["", "", "해가 둘", "해가 셋", "해가 넷"][k],
      form,
      slots: [f, g],
      answer: `$${countOf(k, form)}$`,
      steps: [
        `두 함수의 정의역은 $X$로 같고 공역도 실수 전체의 집합으로 같으므로, $f=g$이려면 정의역 $X$의 모든 원소 $x$에서 $f(x)=g(x)$이어야 한다.`,
        solve,
        `따라서 $X$는 서로 다른 해 $${k}$개로 이루어진 집합의 부분집합이어야 하고, 공집합이 아닌 부분집합은 어느 것이나 정의역이 될 수 있다.`,
        `각각의 해를 $X$에 넣거나 넣지 않을 수 있으므로 부분집합은 $2^${k}=${2 ** k}$개이다.`,
        `${count}이다.`,
      ],
    };
  },
  check([f, g], form) {
    // 인쇄된 두 식으로 f(x)=g(x)의 서로 다른 실근의 개수를 다시 구해 센다.
    const { k, facts } = solveAll(f, g);
    return res(n(countOf(k, form)), facts);
  },
});
