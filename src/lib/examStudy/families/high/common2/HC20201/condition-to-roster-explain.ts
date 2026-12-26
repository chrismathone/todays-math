/**
 * HC20201 B5 — 조건제시법의 조건을 풀어 원소를 빠짐없이 나열하고 모든 원소의 합을 구한다(기본 서술형).
 *
 * 채점 줄 셋: 범위 → 값마다 원소를 구해 나열 → 합. 발문이 묻지 않는 «가장 작은 원소 · 가장 큰 원소»는 기준에
 * 두지 않는다(끝 원소로 푸는 길은 다른 풀이 — 검토 11). 줄마다의 흔한 오류(k 에 0 을 넣음 · 왼쪽 끝을 포함함 ·
 * 식을 잘못 읽음 · 양 끝만 더함)는 끝까지 이어 가면 정답과 다른 합이 되고, 앞 줄의 오류를 뒤 줄에서 다시 쓰지
 * 않는다(`audit`). 0 이 원소이면 0 을 빠뜨려도 합이 같으므로 0 이 든 집합은 쓰지 않는다(검토 5).
 */
import { int, n, need, range, res } from "../../check";
import { spec } from "../../spec";
import { span, sum } from "../sets/core";
import { rosterTex, sumTex } from "../sets/fmt";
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
export function errorsB5(form: number, p: number, q: number, k: number) {
  const xs = rosterB5(form, p, q, k);
  return {
    range:
      form === 0
        ? sum(span(0, k).map((t) => p * t + q))
        : form === 1
          ? sum(span(0, k).map((t) => t * t + q))
          : sum(xs) + xs[0] - 1,
    read:
      form === 0
        ? sum(span(1, k).map((t) => p * (t + q)))
        : form === 1
          ? sum(span(1, k).map((t) => 2 * t + q))
          : sum(xs.map((x) => 2 * x + 1)),
    ends: xs[0] + xs.at(-1)!,
    natural: sum(xs.filter((x) => x > 0)),
  };
}
const KIND = ["일차식 pk+q", "제곱 k²+q", "일차부등식의 정수"];

export const conditionToRosterExplain = spec<A>({
  key: "condition-to-roster-explain",
  format: "서술형",
  difficulty: "기본",
  title: "조건을 풀어 원소를 나열하고 합 구하기",
  ability: "reasoning",
  plan: "조건의 범위를 정하고, 그 범위의 값마다 원소를 구해 빠짐없이 나열한 뒤 더한다.",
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
      "일차식: p 2 ~ 5, q ±1 · ±2, k 는 4 · 5 이하 · 제곱: q −2 ~ 3, k 는 3 ~ 5 이하 · 부등식: 두 끝이 홀수",
    when: "원소가 셋 이상이고 0 이 원소가 아니다. 부등식은 x 의 두 끝이 정수이고 왼쪽 끝이 0 이 아니다(등호가 답을 가른다 — 검토 52).",
    branch: "일차식 / 제곱 / 일차부등식의 정수",
    load: "원소 여덟 개 이하",
    each: () => [
      ...[2, 3, 4, 5].flatMap((p) =>
        [-1, 1, 2, -2].flatMap((q) => [4, 5].map((k) => [0, p, q, k] as A)),
      ),
      ...[1, -2, 3, 2].flatMap((q) => [3, 4, 5].map((k) => [1, 0, q, k] as A)),
      ...([
        [2, 3, 11, 0],
        [2, -13, -3, 0],
        [2, 5, 17, 0],
        [2, -17, -3, 0],
        [2, 3, 19, 0],
        [2, 7, 17, 0],
      ] as A[]),
    ],
    test: (form, p, q, k) => {
      const xs = rosterB5(form, p, q, k);
      return (
        (xs.length < 3 && "원소가 적음") ||
        (xs.length > 8 && "원소가 많음") ||
        (xs.includes(0) && "0 이 원소") ||
        (form === 2 &&
          ((p - 1) % 2 !== 0 || (q - 1) % 2 !== 0) &&
          "끝이 정수가 아님")
      );
    },
    count: 10,
    // 식을 평행이동한 것(q 만 바꿈)은 같은 문항 — 일차식은 간격 p, 제곱은 k, 부등식은 폭이 열쇠(검토 48·55 · 51·53)
    twin: (form, p, q, k) =>
      form === 0 ? `0,${p}` : form === 1 ? `1,${k}` : `2,${q - p}`,
    same: (form, p, q, k) => [`roster:${rosterB5(form, p, q, k).join(",")}`],
    audit: (form, p, q, k) => {
      const xs = rosterB5(form, p, q, k);
      const total = sum(xs);
      for (const [name, v] of Object.entries(errorsB5(form, p, q, k)))
        if (v === total && !(name === "natural" && xs.every((x) => x > 0)))
          return `오류 «${name}»의 합이 정답과 같다`;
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
    const e = errorsB5(form, p, q, k);
    const [lo, hi] = [xs[0], xs.at(-1)!];
    const ks = span(1, k);
    const f = (t: number) =>
      form === 0
        ? `${p}\\times ${t}${q < 0 ? q : `+${q}`}`
        : `${t}^2${q < 0 ? q : `+${q}`}`;
    const L1 =
      form === 2
        ? [
            `$${p}<2x+1\\le ${q}$에서 $${p - 1}<2x\\le ${q - 1}$이므로 $${(p - 1) / 2}<x\\le ${(q - 1) / 2}$이다.`,
            "부등식을 $2x$에 대하여 정리했으나 $x$의 범위로 나타내지 않았다.",
            `$x$에 차례로 정수를 넣어 $2x+1$이 조건을 만족시키는 것만 골라도 된다. 이때 $x=${lo - 1}$이면 $2x+1=${2 * lo - 1}$, $x=${hi + 1}$이면 $2x+1=${2 * hi + 3}$이므로 조건을 만족시키지 않음을 밝힌다.`,
            `왼쪽 끝을 포함하여 $${lo - 1}\\le x\\le ${hi}$로 보았다(원소의 합 $${e.range}$).`,
          ]
        : [
            `$k$는 $${k}$ 이하의 자연수이므로 $k=${ks.join(", ")}$이다.`,
            "$k$가 자연수임은 밝혔으나 $k$의 값을 모두 정하지 않았다.",
            "$k$의 값마다 표를 만들어 정해도 된다.",
            `$k$에 $0$도 넣어 $k=0, ${ks.join(", ")}$로 보았다(원소의 합 $${e.range}$).`,
          ];
    const L2 =
      form === 2
        ? [
            `$x=${lo - 1}$은 등호가 없는 쪽의 끝이라 빠지고 $x=${hi}$는 등호가 있는 쪽의 끝이라 들어가므로 $A=${rosterTex(xs)}$이다.`,
            "범위 안의 정수를 나열했으나 하나를 빠뜨리거나 더 넣었다.",
            "수직선 위에 범위를 나타내어 그 안의 정수를 모두 찾아도 된다.",
            `원소를 $x$가 아니라 $2x+1$의 값으로 적었다(원소의 합 $${e.read}$).`,
          ]
        : [
            `${ks.map((t) => `$k=${t}$일 때 $${f(t)}=${form === 0 ? p * t + q : t * t + q}$`).join(", ")}이므로 $A=${rosterTex(xs)}$이다.`,
            "$k$의 값마다 원소를 구했으나 계산이 틀린 것이 하나 있다.",
            form === 0
              ? `$k=1$일 때의 원소 $${lo}$에서 $${p}$씩 커짐을 이용하여 나열해도 된다.`
              : "$k$의 값마다 표를 만들어 원소를 구해도 된다.",
            form === 0
              ? `$${p}k${q < 0 ? q : `+${q}`}$를 $${p}(k${q < 0 ? q : `+${q}`})$로 계산하였다(원소의 합 $${e.read}$).`
              : `$k^2$을 $2k$로 계산하였다(원소의 합 $${e.read}$).`,
          ];
    const alt =
      form === 1
        ? `$${ks.map((t) => `${t}^2`).join("+")}=${sum(ks.map((t) => t * t))}$에 $${q}$을 $${k}$번 더해도 된다.`
        : `양 끝을 짝지어 $(${lo}${hi < 0 ? hi : `+${hi}`})\\times ${xs.length}\\div 2$로 구해도 된다.`;
    return {
      branch: KIND[form],
      form,
      slots: form === 0 ? [p, q, k] : form === 1 ? [q, k] : [p, q],
      answer: `$${total}$`,
      steps: [
        form === 2
          ? "조건을 만족시키는 정수 $x$를 빠짐없이 찾아 원소나열법으로 나타낸 뒤 더한다."
          : "$k$의 값마다 원소를 구해 원소나열법으로 나타낸 뒤 더한다.",
        L1 as unknown as [string, string, string, string],
        L2 as unknown as [string, string, string, string],
        [
          `모든 원소의 합은 $${sumTex(xs)}=${total}$이다.`,
          "원소를 모두 더하는 식은 맞으나 계산이 틀렸다.",
          alt,
          `가장 작은 원소와 가장 큰 원소만 더해 $${lo + hi}$로 보았다.`,
        ],
        `따라서 구하는 합은 $${total}$이다.`,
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
    if (form === 2)
      return res(
        total,
        [n(v[0] - 1, 2), n(v[1] - 1, 2)],
        [lo - 1, hi, ...xs.slice(1, -1)],
        [total],
      );
    return res(
      total,
      [form === 0 ? v[2] : v[1]],
      [lo, hi, ...xs.slice(1, -1)],
      [total],
    );
  },
});
