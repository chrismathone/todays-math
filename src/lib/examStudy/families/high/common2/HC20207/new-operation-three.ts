/**
 * HC20207 T3 — 새 연산 X★Y 를 세 집합에 두 번 쓴 (A★B)★C 또는 A★(B★C) 를 원소나열로 고르기(심화하 객관식 · 묶음 N — 검토 HC20207a 나-7 로 심화상에서 내림).
 * U={1, …, N} 의 세 부분집합 A(m 의 배수) · B(n 의 배수) · C(p 의 약수) 를 조건으로 준다.
 * 얽힘 하나: 안쪽 연산의 결과를 다시 한 집합으로 보고 바깥 연산에 넣는다(여집합은 U 에서 잡는다). 얽힘 둘: 이 연산은 결합법칙이
 * 성립하지 않아 괄호의 자리를 바꾸면 다른 집합이 된다 — 원소마다 정의대로 따진다.
 *
 * 연산 다섯: 0 Xᶜ∪Y · 1 X∩Yᶜ · 2 (X∪Y)ᶜ · 3 (X∩Y)ᶜ · 4 X∪Yᶜ. 같은 문항: 연산과 괄호의 자리가 같은 것(조건의 수만 다른 것).
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 집합이다: 괄호의 자리를 바꿈 · 안쪽 두 집합의 차례를 바꿈 · 안쪽 연산만 함 ·
 * 정의의 여집합을 빠뜨림 · 여집합을 U 가 아니라 A∪B∪C 에서 잡음. 정답과 같거나 앞의 것과 같은 오답은 빼고 넷 이상이 남아야 한다.
 * 여덟 문항에서 멈춘다: (X∪Y)ᶜ 는 «여집합을 빠뜨림»과 «A∪B∪C 에서 잡음»이 정답이나 서로와 겹쳐 서로 다른 오답이 넷이 안 된다
 * — 연산 넷 × 괄호 둘이 판단이 다른 문항의 전부다.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { cup, divisors, gcd, norm, parseRoster, rosterTex, span } from "./sets";

/** [연산, 괄호(0 앞 · 1 뒤), N, m, n, p] */
type A = [number, number, number, number, number, number];
type F = (x: boolean, y: boolean) => boolean;
const OPS: readonly [string, F, F][] = [
  ["X^{C}\\cup Y", (x, y) => !x || y, (x, y) => x || y],
  ["X\\cap Y^{C}", (x, y) => x && !y, (x, y) => x && y],
  ["(X\\cup Y)^{C}", (x, y) => !(x || y), (x, y) => x || y],
  ["(X\\cap Y)^{C}", (x, y) => !(x && y), (x, y) => x && y],
  ["X\\cup Y^{C}", (x, y) => x || !y, (x, y) => x || y],
];
const ASK = ["(A\\star B)\\star C", "A\\star(B\\star C)"];
const setsT3 = (N: number, m: number, n: number, p: number) => {
  const U = span(1, N);
  return {
    U,
    A: U.filter((x) => x % m === 0),
    B: U.filter((x) => x % n === 0),
    C: divisors(p).filter((x) => x <= N),
  };
};
/** 원소마다 정의대로 — W 는 여집합을 잡는 집합 */
const apply = (
  W: readonly number[],
  f: F,
  X: readonly number[],
  Y: readonly number[],
) => W.filter((x) => f(X.includes(x), Y.includes(x)));
export function partsT3(
  op: number,
  form: number,
  N: number,
  m: number,
  n: number,
  p: number,
) {
  const t = setsT3(N, m, n, p);
  const [, f, plain] = OPS[op]!;
  const two = (
    W: readonly number[],
    g: F,
    X: readonly number[],
    Y: readonly number[],
    Z: readonly number[],
    front: boolean,
  ) =>
    front
      ? apply(W, g, apply(W, g, X, Y), Z)
      : apply(W, g, X, apply(W, g, Y, Z));
  const value = two(t.U, f, t.A, t.B, t.C, form === 0);
  const inner = form === 0 ? apply(t.U, f, t.A, t.B) : apply(t.U, f, t.B, t.C);
  const W = cup(cup(t.A, t.B), t.C);
  return {
    ...t,
    inner,
    value,
    wrongs: [
      [
        two(t.U, f, t.A, t.B, t.C, form !== 0),
        "괄호의 자리를 바꾸어 연산의 순서를 바꾸었다.",
      ],
      [
        form === 0
          ? two(t.U, f, t.B, t.A, t.C, true)
          : two(t.U, f, t.A, t.C, t.B, false),
        "안쪽 연산에서 두 집합의 차례를 바꾸었다.",
      ],
      [inner, "안쪽 연산만 하고 바깥 연산을 빠뜨렸다."],
      [
        two(t.U, plain, t.A, t.B, t.C, form === 0),
        "정의의 여집합을 빠뜨리고 계산했다.",
      ],
      [
        two(W, f, t.A, t.B, t.C, form === 0),
        "여집합을 $U$가 아니라 $A\\cup B\\cup C$에서 잡았다.",
      ],
    ] as [number[], string][],
  };
}
/** 정답과 다르고 서로 다른 오답만(앞의 것 하나) */
const distinctT3 = (
  op: number,
  form: number,
  N: number,
  m: number,
  n: number,
  p: number,
) => {
  const t = partsT3(op, form, N, m, n, p);
  const seen = new Set([t.value.join()]);
  return t.wrongs.filter(([w]) => !seen.has(w.join()) && !!seen.add(w.join()));
};

export const newOperationThree = spec<A>({
  key: "new-operation-three",
  format: "객관식",
  difficulty: "심화하",
  title: "새 연산을 세 집합에 두 번 쓴 결과",
  ability: "reasoning",
  plan: "세 집합을 원소나열로 바꾸고, 안쪽 연산의 결과를 정의대로 구해 한 집합으로 놓은 뒤 그 집합과 남은 집합으로 바깥 연산을 다시 정의대로 구한다.",
  why: "새 연산은 괄호의 자리나 두 집합의 차례를 바꾸면 결과가 달라질 수 있다 — 정의대로 안에서부터 차례로 구해야 한다.",
  concepts: [6, 7],
  pre: [],
  bundle: "N",
  prompt: ASK.map(
    (q) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $X$, $Y$에 대하여 $X\\star Y=@$라 하자. $U$의 세 부분집합 $A=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$, $B=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$, $C=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $${q}$를 원소나열법으로 나타낸 것은?`,
  ),
  args: [],
  more: {
    domain: "N 은 8 ~ 12, m < n 은 2 ~ 5 의 서로소, p 는 6 ~ 12",
    when: "정답과 오답 다섯이 서로 다르고 정답이 비지 않는다 · 안쪽 결과가 U 나 공집합이 아니다 · N, m, n, p 를 1 키우면 답이 바뀐다.",
    branch: "괄호가 앞 / 뒤",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let N = 8; N <= 12; N += 1)
        for (let m = 2; m <= 5; m += 1)
          for (let n = m + 1; n <= 5; n += 1)
            if (gcd(m, n) === 1)
              for (let p = 6; p <= 12; p += 1)
                for (let op = 0; op < OPS.length; op += 1)
                  for (const f of [0, 1]) out.push([op, f, N, m, n, p]);
      const h = ([op, f, N, m, n, p]: A) =>
        ((op * 31 + f * 17 + N * 13 + m * 7 + n * 5 + p * 3) * 2654435761) %
        1000003;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (op, form, N, m, n, p) => {
      const t = partsT3(op, form, N, m, n, p);
      if (!t.value.length || t.value.length === N) return "정답이 비거나 U";
      if (!t.inner.length || t.inner.length === N) return "안쪽이 비거나 U";
      if (t.value.length > 7) return "정답이 김";
      if (distinctT3(op, form, N, m, n, p).length < 4) return "오답이 모자람";
      const v = t.value.join();
      const near: [number, number, number, number][] = [
        [N + 1, m, n, p],
        [N, m + 1, n, p],
        [N, m, n + 1, p],
        [N, m, n, p + 1],
      ];
      if (
        near.some(
          ([a, b, c, d]) => partsT3(op, form, a, b, c, d).value.join() === v,
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (op, form) => `${op}:${form}`,
    same: (op, form) => [`T3:${op}:${form}`],
    // 묶음 N 의 바탕(연산을 정의대로 한 번 쓰기)만 한 답 — 안쪽 연산만 한 집합
    drop: (op, form, N, m, n, p) =>
      `$${rosterTex(partsT3(op, form, N, m, n, p).inner)}$`,
    // 정답과 같은 오답은 보기에서 빼므로 남은 서로 다른 오답이 넷 이상인지를 본다
    audit: (op, form, N, m, n, p) =>
      distinctT3(op, form, N, m, n, p).length < 4 &&
      "서로 다른 오답이 넷보다 적다",
  },
  make(op, form, N, m, n, p) {
    const t = partsT3(op, form, N, m, n, p);
    const [opTex] = OPS[op]!;
    const innerTex = form === 0 ? "A\\star B" : "B\\star C";
    return {
      branch: form === 0 ? "괄호가 앞" : "괄호가 뒤",
      form,
      slots: [N, opTex, m, n, p],
      answer: `$${rosterTex(t.value)}$`,
      wrong: distinctT3(op, form, N, m, n, p).map(([w, why]) => [
        `$${rosterTex(w)}$`,
        why,
      ]) as Wrong[],
      steps: [
        `$A=${rosterTex(t.A)}$, $B=${rosterTex(t.B)}$, $C=${rosterTex(t.C)}$이다.`,
        `정의의 $X$, $Y$에 차례대로 두 집합을 넣고, 여집합은 $U$에서 잡는다.`,
        `안쪽 연산부터 구하면 $${innerTex}=${rosterTex(t.inner)}$이다.`,
        `이 집합을 하나의 집합으로 놓고 바깥 연산을 정의대로 구하면 $${ASK[form]}=${rosterTex(t.value)}$이다.`,
        `따라서 구하는 집합은 $${rosterTex(norm(t.value))}$이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    need(slots.length === 5);
    const N = int(slots[0]);
    const op = OPS.findIndex(([t]) => t === String(slots[1]));
    const [m, n, p] = slots.slice(2).map(int);
    need(op >= 0 && N >= 1 && N <= 30);
    const f = OPS[op]![1];
    // 원소마다: 세 조건을 따로 판정하고, 안쪽 연산의 판정과 남은 집합으로 바깥 연산을 판정한다
    const got = span(1, N).filter((x) => {
      const [a, b, c] = [x % m! === 0, x % n! === 0, p! % x === 0];
      return form === 0 ? f(f(a, b), c) : f(a, f(b, c));
    });
    const ok = choices.filter((c) => parseRoster(c)?.join() === got.join());
    need(ok.length === 1);
    return res(ok[0]!);
  },
});
