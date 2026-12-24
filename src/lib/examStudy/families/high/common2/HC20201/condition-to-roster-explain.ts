/**
 * HC20201 B5 — 조건제시법의 조건을 풀어 원소를 빠짐없이 나열하고 모든 원소의 합을 구한다(기본 서술형).
 *
 * 채점 줄 다섯: 범위 → 가장 작은 원소 → 가장 큰 원소 → 원소나열 → 합. 흔한 오류(k 에 0 을 넣음 · 끝을 포함함 ·
 * 마지막 원소를 빠뜨림 · 양 끝만 더함)는 끝까지 이어 가면 정답과 다른 합이 된다(`audit`가 센다).
 */
import { int, n, need, range, res } from "../../check";
import { spec } from "../../spec";
import { span, sum } from "../sets/core";
import { ratTex, rosterTex } from "../sets/fmt";
import { LINEAR_INEQ } from "./pre";

/** [꼴, p, q, n]: 0 {pk+q ∣ k 는 n 이하의 자연수} · 1 {k²+q ∣ k 는 n 이하의 자연수} · 2 {x ∣ p < 2x+1 ≤ q, x 는 정수} */
type A = [number, number, number, number];
export function rosterB5(
  form: number,
  p: number,
  q: number,
  k: number,
): number[] {
  if (form === 0) return span(1, k).map((t) => p * t + q);
  if (form === 1) return span(1, k).map((t) => t * t + q);
  return span(-40, 40).filter((x) => p < 2 * x + 1 && 2 * x + 1 <= q);
}
/** 줄마다의 흔한 오류를 끝까지 이어 간 합 */
function errorsB5(form: number, p: number, q: number, k: number) {
  const xs = rosterB5(form, p, q, k);
  const range0 =
    form === 0
      ? sum(span(0, k).map((t) => p * t + q))
      : form === 1
        ? sum(span(0, k).map((t) => t * t + q))
        : sum(span(-40, 40).filter((x) => p <= 2 * x + 1 && 2 * x + 1 <= q));
  return {
    range: range0,
    first: sum(xs) - xs[0] + (form === 2 ? xs[0] - 1 : q),
    last: sum(xs.slice(0, -1)),
    ends: xs[0] + xs.at(-1)!,
  };
}
const KIND = ["일차식 pk+q", "제곱 k²+q", "일차부등식의 정수"];

export const conditionToRosterExplain = spec<A>({
  key: "condition-to-roster-explain",
  format: "서술형",
  difficulty: "기본",
  title: "조건을 풀어 원소를 나열하고 합 구하기",
  ability: "reasoning",
  plan: "조건의 범위를 정하고, 양 끝의 원소를 구해 원소를 빠짐없이 나열한 뒤 더한다.",
  why: "조건의 범위를 정확히 잡아 원소를 빠짐없이 나열해야 한다.",
  concepts: [3, 4],
  pre: [LINEAR_INEQ],
  signed: true,
  prompt: [
    "집합 $A=\\{@k+@\\mid k\\text{는 }@\\text{ 이하의 자연수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
    "집합 $A=\\{k^2+@\\mid k\\text{는 }@\\text{ 이하의 자연수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
    "집합 $A=\\{x\\mid @<2x+1\\le @,\\ x\\text{는 정수}\\}$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "일차식: p 2 ~ 4, q ±1, k 는 4 · 5 이하 · 제곱: q −2 ~ 3, k 는 3 ~ 5 이하 · 부등식: 끝 −5 ~ 14",
    when: "원소가 셋 이상이다. 부등식의 왼쪽 끝 (p−1)/2 은 정수이고 0 이 아니다(끝을 포함하는 오류가 다른 합이 된다).",
    branch: "일차식 / 제곱 / 일차부등식의 정수",
    load: "원소 여덟 개 이하",
    each: () => [
      ...[2, 3, 4].flatMap((p) =>
        [4, 5].map((k) => [0, p, p === 3 ? -1 : 1, k] as A),
      ),
      ...([
        [1, 0, 1, 3],
        [1, 0, -2, 4],
        [1, 0, 3, 5],
      ] as A[]),
      ...([
        [2, -5, 9, 0],
        [2, -3, 12, 0],
        [2, 3, 14, 0],
        [2, -7, 6, 0],
        [2, -1, 10, 0],
        [2, 5, 16, 0],
      ] as A[]),
    ],
    test: (form, p, q, k) => {
      const xs = rosterB5(form, p, q, k);
      return (
        (xs.length < 3 && "원소가 적음") ||
        (xs.length > 8 && "원소가 많음") ||
        (form === 2 && (p - 1) % 2 !== 0 && "왼쪽 끝이 정수가 아님")
      );
    },
    count: 10,
    twin: (form, p, q, k) =>
      form === 0
        ? `0,${p},${k}`
        : form === 1
          ? `1,${k}`
          : `2,${q - p},${p % 2}`,
    same: (form, p, q, k) => [`roster:${rosterB5(form, p, q, k).join(",")}`],
    audit: (form, p, q, k) => {
      const xs = rosterB5(form, p, q, k);
      const total = sum(xs);
      const e = errorsB5(form, p, q, k);
      for (const [name, v] of Object.entries(e))
        if (v === total) return `오류 «${name}»의 합이 정답과 같다`;
      // 대안: 양 끝을 짝지어 더한 값(일차식 · 부등식) · 제곱의 합에 q 를 k 번 더한 값(제곱)
      const alt =
        form === 1
          ? sum(span(1, k).map((t) => t * t)) + k * q
          : ((xs[0] + xs.at(-1)!) * xs.length) / 2;
      return alt !== total && "대안의 합이 정답과 다르다";
    },
  },
  make(form, p, q, k) {
    const xs = rosterB5(form, p, q, k);
    const total = sum(xs);
    const [lo, hi] = [xs[0], xs.at(-1)!];
    const f = (t: number) =>
      form === 0
        ? `${p}\\times ${t}${q < 0 ? q : `+${q}`}`
        : `${t}^2${q < 0 ? q : `+${q}`}`;
    const L =
      form === 2
        ? [
            [
              `$${p}<2x+1\\le ${q}$에서 $${p - 1}<2x\\le ${q - 1}$이므로 $${ratTex(p - 1, 2)}<x\\le ${ratTex(q - 1, 2)}$이다.`,
              "부등식을 $x$에 대하여 풀었다.",
              "$2x+1$에 차례로 정수를 넣어 부등식을 만족시키는 것만 골라도 된다.",
              `왼쪽 끝을 포함하여 $${ratTex(p - 1, 2)}\\le x$로 보았다.`,
            ],
            [
              `왼쪽은 등호가 없으므로 가장 작은 정수는 $x=${lo}$이다.`,
              "가장 작은 원소를 구했다.",
              `$x=${lo - 1}$을 넣으면 $2x+1=${2 * lo - 1}$이므로 조건을 만족시키지 않음을 확인해도 된다.`,
              `가장 작은 정수를 $${lo - 1}$로 보았다.`,
            ],
            [
              `오른쪽은 등호가 있으므로 가장 큰 정수는 $x=${hi}$이다.`,
              "가장 큰 원소를 구했다.",
              `$x=${hi}$을 넣으면 $2x+1=${2 * hi + 1}$이므로 조건을 만족시킴을 확인해도 된다.`,
              `가장 큰 정수를 $${hi - 1}$로 보아 빠뜨렸다.`,
            ],
          ]
        : [
            [
              `$k$는 $${k}$ 이하의 자연수이므로 $k=1, 2, \\cdots, ${k}$이다.`,
              "$k$의 값의 범위를 정했다.",
              "$k$의 값마다 표를 만들어 원소를 구해도 된다.",
              `$k$에 $0$을 넣어 $k=0, 1, \\cdots, ${k}$로 보았다.`,
            ],
            [
              `$k=1$일 때 가장 작은 원소는 $${f(1)}=${lo}$이다.`,
              "가장 작은 원소를 구했다.",
              "원소를 모두 구한 뒤 가장 작은 것을 골라도 된다.",
              `$k=0$을 넣어 가장 작은 원소를 $${q}$로 보았다.`,
            ],
            [
              `$k=${k}$일 때 가장 큰 원소는 $${f(k)}=${hi}$이다.`,
              "가장 큰 원소를 구했다.",
              "원소를 모두 구한 뒤 가장 큰 것을 골라도 된다.",
              `$k=${k - 1}$까지만 넣어 가장 큰 원소를 빠뜨렸다.`,
            ],
          ];
    const alt =
      form === 1
        ? `$1^2+2^2+\\cdots+${k}^2=${sum(span(1, k).map((t) => t * t))}$에 $${q}$을 $${k}$번 더해도 된다.`
        : `양 끝을 짝지어 $(${lo}${hi < 0 ? hi : `+${hi}`})\\times ${xs.length}\\div 2$로 구해도 된다.`;
    return {
      branch: KIND[form],
      form,
      slots: form === 0 ? [p, q, k] : form === 1 ? [q, k] : [p, q],
      answer: `$${total}$`,
      steps: [
        ...(L as unknown as [string, string, string, string][]),
        [
          `따라서 $A=${rosterTex(xs)}$이다.`,
          "원소나열법으로 나타냈다.",
          "원소를 수직선 위에 나타내어 빠짐없이 셌어도 된다.",
          "원소 하나를 빠뜨려 적었다.",
        ],
        [
          `모든 원소의 합은 $${xs.join("+").replace(/\+-/g, "-")}=${total}$이다.`,
          "원소를 모두 더했다.",
          alt,
          `가장 작은 원소와 가장 큰 원소만 더해 $${lo + hi}$로 보았다.`,
        ],
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const xs =
      form === 0
        ? range(1, v[2]).map((t) => v[0] * t + v[1])
        : form === 1
          ? range(1, v[1]).map((t) => t * t + v[0])
          : range(-200, 200).filter(
              (x) => v[0] < 2 * x + 1 && 2 * x + 1 <= v[1],
            );
    need(xs.length >= 3);
    const total = xs.reduce((a, b) => a + b, 0);
    const [lo, hi] = [xs[0], xs.at(-1)!];
    const first =
      form === 2
        ? [n(v[0] - 1, 2), n(v[1] - 1, 2)]
        : [form === 0 ? v[2] : v[1]];
    return res(total, first, [lo], [hi], [xs[1]], [total]);
  },
});
