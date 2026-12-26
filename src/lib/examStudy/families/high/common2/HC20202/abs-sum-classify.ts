/**
 * HC20202 M2 — A_k = {x ∣ |x − p| + |x − q| = k, x 는 실수} 에서 k = 1, 2, …, N 가운데 A_k 가 유한집합인 k 에 대한
 * n(A_k) 의 합(심화중 서술형 · 공통수학1 HC10207 통합).
 *
 * d = q − p 라 하면 |x − p| + |x − q| 는 p ≤ x ≤ q 에서 늘 d, 그 바깥에서 d 보다 크다. 그래서 k < d 이면 공집합(원소 0),
 * k = d 이면 p ≤ x ≤ q 의 모든 실수(무한집합 — 합에서 뺀다), k > d 이면 x = (p + q ± k)/2 의 두 원소다.
 * 채점 줄 셋의 흔한 오류: k < d 도 식을 풀어 원소 둘로 봄 · k = d 를 원소 둘로 봄 · k > d 의 개수를 하나로 봄 — 모두 다른 합이다.
 * 평행이동(p, q 에 같은 수를 더함)하면 같은 문항이므로 (d, N) 이 열쇠다.
 *
 * 재검토 HC20202a(결정 16 · 20 · 붙임 2 의 2 · 3 · 14 · 20): 거리가 같으면 평행이동한 같은 식이라 225 · 226 · 232 만 남기고
 * 나머지는 거리를 2 · 6 · 7 로 바꾼다. 다섯은 «A_k 가 유한집합이 되도록 하는 k 의 개수»를 물어 공집합을 유한집합으로 보지
 * 않으면 틀리게 한다(합을 물으면 공집합은 0 을 더해 판단이 드러나지 않는다). 기준 1 에 범위마다의 식의 값(까닭)을 넣는다.
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_CASES } from "./pre";

/** [p, d, N, 묻는 것(0 n(A_k) 의 합 · 1 유한집합인 k 의 개수)] — q = p + d */
type A = [number, number, number, number];
export function partsM2(p: number, d: number, N: number, ask = 0) {
  const q = p + d;
  const big = N - d;
  if (ask === 1) {
    const answer = N - 1;
    return {
      q,
      small: d - 1,
      big,
      answer,
      errors: {
        // 공집합을 유한집합으로 보지 않음
        noEmpty: answer - (d - 1),
        // k = d 를 원소 둘(유한)로 봄
        equalTwo: answer + 1,
        // k > d 도 구간 전체로 봄
        bigWide: answer - big,
      },
    };
  }
  const answer = 2 * big;
  return {
    q,
    small: d - 1,
    big,
    answer,
    errors: {
      smallTwo: answer + 2 * (d - 1),
      equalTwo: answer + 2,
      bigOne: big,
    },
  };
}
/** 정수 a ~ b 의 개수 n — 하나면 «a 의 1개» */
const span = (a: number, b: number, n: number) =>
  n === 1 ? `$${a}$의 $1$개` : `$${a}$부터 $${b}$까지 $${n}$개`;
const term = (c: number) => (c < 0 ? `x+${-c}` : c === 0 ? "x" : `x-${c}`);

export const absSumClassify = spec<A>({
  key: "abs-sum-classify",
  format: "서술형",
  difficulty: "심화중",
  title:
    "절댓값의 합이 상수인 방정식의 해의 집합 — 공집합 · 무한집합 · 원소 둘",
  ability: "reasoning",
  plan: "x 의 범위를 셋으로 나누어 |x−p|+|x−q| 의 값을 구하고, k 가 그 최솟값보다 작은지 · 같은지 · 큰지로 해의 집합을 가른다.",
  why: "범위를 나누어 식의 값을 구한 뒤, k 와 d 의 대소로 공집합 · 무한집합 · 원소 둘의 세 경우를 판단하고 유한집합인 것만 더해야 한다.",
  concepts: [1, 3],
  pre: [ABS_CASES],
  prompt: [
    "자연수 $k$로 만든 집합 $A_k=\\{x\\mid |@|+|@|=k,\\ x\\text{는 실수}\\}$에 대하여 $k=1, 2, 3, \\cdots, @$ 가운데 $A_k$가 유한집합이 되는 모든 $k$의 $n(A_k)$의 값을 더한 합을 구하고, 그 과정을 서술하시오.",
    "자연수 $k$로 만든 집합 $A_k=\\{x\\mid |@|+|@|=k,\\ x\\text{는 실수}\\}$에 대하여 $k=1, 2, 3, \\cdots, @$ 가운데 $A_k$가 유한집합이 되도록 하는 $k$의 개수를 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "p 는 −5 ~ 4, d = q − p 는 2 ~ 7, N 은 d + 2 ~ d + 8 · 묻는 것 둘(합 · 유한집합인 k 의 개수)",
    when: "흔한 오류 셋의 합이 정답과 다르다.",
    branch: "왼쪽 끝이 음수 / 0 이상",
    load: "범위 셋",
    // 열 문항을 적어 둔다 — 225 · 226 · 232 는 그대로, 나머지는 거리가 다른 식(재검토 HC20202a 결정 16)
    each: () => [
      [3, 3, 10, 0],
      [-4, 5, 8, 0],
      [3, 6, 11, 0],
      [0, 2, 8, 1],
      [1, 6, 10, 1],
      [-5, 7, 9, 1],
      [-3, 7, 12, 0],
      [-3, 4, 11, 0],
      [2, 2, 6, 1],
      [-3, 6, 12, 1],
    ],
    test: (p, d, N, ask) => {
      const t = partsM2(p, d, N, ask);
      const errs = Object.values(t.errors);
      return (
        (errs.includes(t.answer) && "오류의 합이 같음") ||
        (new Set(errs).size < errs.length && "오류 둘의 답이 같음") ||
        ([Math.abs(p), Math.abs(t.q), N].includes(t.answer) &&
          "답이 발문에 있음")
      );
    },
    count: 10,
    // 평행이동하면 같은 문항 — 간격과 끝 N 이 열쇠
    twin: (_p, d, N, ask) => `${ask},${d},${N}`,
    audit: (p, d, N, ask) => {
      const t = partsM2(p, d, N, ask);
      // 이 감사는 k 마다 해를 따로 센다: 범위마다 일차방정식을 풀어 범위 안의 해만
      let s = 0;
      for (let k = 1; k <= N; k += 1) {
        const q = p + d;
        const sols = new Set<number>();
        const l = (p + q - k) / 2;
        const r = (p + q + k) / 2;
        if (l < p) sols.add(l);
        if (r > q) sols.add(r);
        const middle = k === d;
        if (!middle) s += ask === 1 ? 1 : sols.size;
      }
      if (s !== t.answer) return "따로 센 합과 다르다";
      return (
        Object.values(t.errors).includes(t.answer) && "오류의 합이 정답과 같다"
      );
    },
  },
  make(p, d, N, ask) {
    const t = partsM2(p, d, N, ask);
    const q = t.q;
    const f = `|${term(p)}|+|${term(q)}|`;
    const values =
      `$x<${p}$이면 $${f}=${-2}x${p + q < 0 ? "-" : "+"}${Math.abs(p + q)}>${d}$, $${p}\\le x\\le ${q}$이면 $${f}=${d}$, $x>${q}$이면 $${f}=2x${p + q < 0 ? "+" : "-"}${Math.abs(p + q)}>${d}$이다.`.replace(
        /([+-])0(?![\d.])/g,
        "",
      );
    const roots =
      `$x=\\dfrac{${p + q}-k}{2}$, $x=\\dfrac{${p + q}+k}{2}$`.replace(
        /\\dfrac\{0([+-])k\}\{2\}/g,
        (_m, sg: string) => (sg === "-" ? "-\\dfrac{k}{2}" : "\\dfrac{k}{2}"),
      );
    const distance = `$${f}$는 수직선 위에서 $x$와 두 점 $${p}$, $${q}$ 사이의 거리의 합이므로 그 최솟값 $${d}$보다 작을 수 없다고 보아도 된다.`;
    const noReason = `최솟값이 $${d}$임은 구했으나 $k<${d}$일 때 공집합임을 밝히지 않았다.`;
    const flat = `$k=${d}$일 때 그래프의 바닥이 $${p}\\le x\\le ${q}$에서 평평함을 보아도 된다.`;
    const each = "$k$의 값마다 해를 직접 구해 원소가 둘임을 보여도 된다.";
    const intro = `$x$의 범위를 $x<${p}$, $${p}\\le x\\le ${q}$, $x>${q}$의 셋으로 나누어 $${f}$의 값을 구한다.`;
    if (ask === 1)
      return {
        branch: p < 0 ? "왼쪽 끝이 음수" : "왼쪽 끝이 0 이상",
        form: 1,
        slots: [term(p), term(q), N],
        answer: `$${t.answer}$`,
        steps: [
          intro,
          [
            `${values} 따라서 $k<${d}$이면 해가 없어 $A_k$는 공집합이고, 공집합은 원소가 없으므로 유한집합이다. 이런 $k$는 ${span(1, d - 1, d - 1)}이다.`,
            noReason,
            distance,
            `공집합을 유한집합으로 보지 않아 $k<${d}$인 $k$를 빼고 세었다(답 $${t.errors.noEmpty}$).`,
          ],
          [
            `$k=${d}$이면 $${p}\\le x\\le ${q}$인 모든 실수가 해이므로 $A_${d}$는 무한집합이다.`,
            `$k=${d}$일 때 해가 범위 전체임은 보았으나 무한집합임을 밝히지 않았다.`,
            flat,
            `$k=${d}$일 때 두 끝 $x=${p}$, $x=${q}$만 해로 보아 유한집합으로 셌다(답 $${t.errors.equalTwo}$).`,
          ],
          [
            `$k>${d}$이면 $x<${p}$와 $x>${q}$에서 해가 하나씩 있어 ${roots}이고 $n(A_k)=2$이므로 유한집합이다. 이런 $k$는 ${span(d + 1, N, t.big)}이다.`,
            `$k>${d}$일 때 유한집합임은 보았으나 그런 $k$의 개수를 잘못 셌다.`,
            each,
            `$k>${d}$일 때도 해가 범위 전체라고 보아 무한집합으로 셌다(답 $${t.errors.bigWide}$).`,
          ],
          `따라서 구하는 개수는 $${d - 1}+${t.big}=${t.answer}$이다.`,
        ],
      };
    return {
      branch: p < 0 ? "왼쪽 끝이 음수" : "왼쪽 끝이 0 이상",
      form: 0,
      slots: [term(p), term(q), N],
      answer: `$${t.answer}$`,
      steps: [
        intro,
        [
          `${values} 따라서 $k<${d}$이면 해가 없어 $A_k$는 공집합이고, $k=1$부터 $${d - 1}$까지 $n(A_k)=0$이다.`,
          noReason,
          distance,
          `$k<${d}$일 때도 두 범위의 식을 풀어 원소를 둘로 보았다(답 $${t.errors.smallTwo}$).`,
        ],
        [
          `$k=${d}$이면 $${p}\\le x\\le ${q}$인 모든 실수가 해이므로 $A_${d}$는 무한집합이고 합에서 뺀다.`,
          `$k=${d}$일 때 해가 범위 전체임은 보았으나 무한집합임을 밝히지 않았다.`,
          flat,
          `$k=${d}$일 때 두 끝 $x=${p}$, $x=${q}$만 해로 보아 원소를 둘로 셌다(답 $${t.errors.equalTwo}$).`,
        ],
        [
          `$k>${d}$이면 $x<${p}$와 $x>${q}$에서 해가 하나씩 있어 ${roots}이고 $n(A_k)=2$이다. 이런 $k$는 ${span(d + 1, N, t.big)}이다.`,
          `$k>${d}$일 때 원소가 둘임은 보았으나 그런 $k$의 개수를 잘못 셌다.`,
          each,
          `$k>${d}$일 때 한쪽 범위의 해만 구해 원소를 하나로 보았다(답 $${t.errors.bigOne}$).`,
        ],
        `따라서 구하는 합은 $0\\times ${d - 1}+2\\times ${t.big}=${t.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    need(slots.length === 3);
    const read = (t: string) => {
      if (t === "x") return 0;
      const m = /^x([+-])(\d+)$/.exec(t);
      need(m !== null);
      return m![1] === "-" ? Number(m![2]) : -Number(m![2]);
    };
    const [p, q] = [read(String(slots[0])), read(String(slots[1]))];
    const N = int(slots[2]!);
    need(q > p && N > q - p);
    // 이 검사는 k 마다 x 를 촘촘히 대어 해의 꼴을 정한다(0.5 간격 · 해는 정수 또는 반정수)
    let s = 0;
    let two = 0;
    let finite = 0;
    for (let k = 1; k <= N; k += 1) {
      const hits: number[] = [];
      for (let x = 2 * p - 2 * N; x <= 2 * q + 2 * N; x += 1)
        if (Math.abs(x / 2 - p) + Math.abs(x / 2 - q) === k) hits.push(x / 2);
      if (hits.length > 2) continue; // 무한집합(구간)
      s += hits.length;
      finite += 1;
      if (hits.length === 2) two += 1;
    }
    // 가운데 범위의 식의 값 «|x−p|+|x−q|=d» 가 해설에 있어야 한다 — 유한집합인 k 의 개수(N − 1)는 식을 바꿔도 같다
    const middle = eq(`|${String(slots[0])}|+|${String(slots[1])}|`, q - p);
    return res(form === 1 ? finite : s, [middle, q - p - 1], [q - p], [two, N]);
  },
});
