/**
 * HC20203 A1 — A⊂X⊂B 를 만족시키는 집합 X 의 개수(응용 객관식 · 묶음 S1). A 의 원소는 반드시 넣고, B 에만 있는
 * 원소만 넣거나 뺀다 — 2^(n(B)−n(A)). «X≠A» · «X≠B» 가 붙으면 그 하나씩을 뺀다(갈래).
 *
 * 같은 문항: B 를 나타낸 꼴이나 A 의 원소만 바꾼 것 — 열쇠는 «n(B) · n(A) · 뺄 것의 수».
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, isPrime, listMath, pickAt, rosterTex, span } from "./sets";

/** [B 의 꼴(0 약수 · 1 소수), N, A 의 원소 차례(B 의 원소 목록에서, «13» 꼴), 뺄 것(0 없음 · 1 X≠B · 2 X≠A, X≠B)] */
type A = [number, number, string, number];
const bOf = (kind: number, n: number) =>
  kind === 0 ? divisors(n) : span(2, n).filter(isPrime);
const aOf = (kind: number, n: number, at: string) =>
  [...at].map((c) => bOf(kind, n)[Number(c)]);
function wrongA1(kind: number, n: number, at: string, c: number): Wrong[] {
  const [m, k] = [bOf(kind, n).length, at.length];
  const free = m - k;
  const right = 2 ** free - c;
  const tail = c
    ? ` 그 뒤 같지 않다는 조건으로 $${c}$${c === 1 ? "을" : "를"} 뺐다.`
    : "";
  const list: Wrong[] = [
    [2 ** m - c, `$A$의 원소를 반드시 넣어야 함을 보지 않고 $B$의 부분집합을 모두 세었다.${tail}`],
    ...(c > 0
      ? [[2 ** free, `$X\\ne ${c === 1 ? "B" : "A$, $X\\ne B"}$인 조건을 보지 않았다.`] as Wrong]
      : [[2 ** free - 1, `$X$가 $B$와 같을 수 없다고 보아 $B$ 자신을 뺐다.`] as Wrong]),
    ...(c === 2
      ? [[2 ** free - 1, `$X\\ne A$, $X\\ne B$ 가운데 하나만 보고 하나만 뺐다.`] as Wrong]
      : c === 1
        ? [[2 ** free - 2, `$X\\ne B$뿐 아니라 $X\\ne A$이어야 한다고 보아 $A$도 뺐다.`] as Wrong]
        : []),
    [2 ** m - 2 ** k - c, `$B$의 부분집합의 개수 $2^{${m}}$에서 $A$의 부분집합의 개수 $2^{${k}}$를 뺐다.${tail}`],
    [2 * free - c, `남은 원소의 개수 $${free}$에 $2$를 곱했다.${tail}`],
    [2 ** (free - 1) - c, `남은 원소 가운데 하나를 빠뜨려 $2^{${free - 1}}$으로 셌다.${tail}`],
    [2 ** (free + 1) - c, `$A$의 원소 가운데 하나를 남은 원소로 보아 $2^{${free + 1}}$으로 셌다.${tail}`],
  ];
  const out: Wrong[] = [];
  for (const w of list)
    if (w[0] !== right && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  // 보기가 수의 차례로 서므로 정답보다 작은 오답의 수를 문항마다 달리해 정답 번호를 옮긴다(조건의 꼴로 번호가 정해지지 않게)
  return pickAt(out as [number, string][], right, n + k * 2 + c * 3);
}
const ASK = ["", ", $X\\ne B$", ", $X\\ne A$, $X\\ne B$"];
const BRANCH = ["뺄 것 없음", "X≠B", "X≠A, X≠B"];

export const sandwichCount = spec<A>({
  key: "sandwich-count",
  format: "객관식",
  difficulty: "응용",
  title: "두 집합 사이에 끼인 집합의 개수",
  ability: "understanding",
  plan: "A⊂X 이면 A 의 원소는 반드시 X 에 들고, X⊂B 이면 X 의 원소는 B 의 원소이므로 B 에만 있는 원소만 넣거나 뺀다.",
  why: "포함관계 두 개를 «반드시 넣는 원소»와 «넣을 수 있는 원소»로 바꾸고, 같지 않다는 조건이 빼는 집합을 찾는다.",
  concepts: [1, 2, 7],
  pre: [DIVISORS],
  bundle: "S1",
  idle: { slots: [0], why: "A 의 원소를 B 의 다른 원소로 바꾸어도 X 가 자유롭게 고르는 원소의 수는 같다." },
  prompt: [0, 1].flatMap((kind) =>
    ASK.map(
      (ask) =>
        `두 집합 $A=\\{@\\}$, $B=\\{x\\mid x\\text{는 }@\\text{${kind ? " 이하의 소수" : "의 양의 약수"}}\\}$에 대하여 $A\\subset X\\subset B$${ask}를 만족시키는 집합 $X$의 개수는?`,
    ),
  ),
  args: [],
  more: {
    domain: "B 는 약수가 다섯 ~ 여덟인 수의 양의 약수 · 13 ~ 19 이하의 소수, A 는 B 의 원소 하나 ~ 셋",
    when: "B 에만 있는 원소가 셋 이상(남은 원소의 수에 2 를 곱한 오답이 다른 수가 되게). 오답 넷이 서로 다르다.",
    branch: "뺄 것 없음 / X≠B / X≠A, X≠B",
    load: "2⁶ = 64 이하",
    each: () => {
      const out: A[] = [];
      const plan: [number, number, string][] = [
        [0, 12, "13"],
        [1, 13, "0"],
        [0, 24, "125"],
        [0, 16, "1"],
        [1, 17, "13"],
        [0, 30, "24"],
        [0, 64, "36"],
        [1, 19, "024"],
        [0, 18, "4"],
        [0, 20, "235"],
        [1, 11, "4"],
        [0, 36, "157"],
      ];
      plan.forEach(([kind, n, at], i) => {
        for (const c of [i % 3, (i + 1) % 3, (i + 2) % 3]) out.push([kind, n, at, c]);
      });
      return out;
    },
    test: (kind, n, at, c) => {
      const m = bOf(kind, n).length;
      if ([...at].some((d) => Number(d) >= m)) return "차례가 범위 밖";
      if (m - at.length < 3) return "남은 원소가 셋보다 적음";
      return wrongA1(kind, n, at, c).length < 4 && "오답이 모자람";
    },
    count: 10,
    twin: (kind, n, at, c) => `${bOf(kind, n).length}:${at.length}:${c}`,
    same: (kind, n, at, c) => [`sandwich:${bOf(kind, n).length}:${at.length}:${c}`],
    // 바탕 판단(원소마다 두 가지)만 — A 의 원소를 고정하지 않은 수
    drop: (kind, n, _at, c) => 2 ** bOf(kind, n).length - c,
    audit: (kind, n, at, c) => {
      const right = 2 ** (bOf(kind, n).length - at.length) - c;
      return wrongA1(kind, n, at, c).some(([v]) => v === right) && "오답이 정답과 같다";
    },
  },
  make(kind, n, at, c) {
    const b = bOf(kind, n);
    const a = aOf(kind, n, at);
    const rest = b.filter((x) => !a.includes(x));
    const [m, k] = [b.length, a.length];
    const all = 2 ** (m - k);
    const value = all - c;
    return {
      branch: BRANCH[c],
      form: kind * 3 + c,
      slots: [a.join(", "), n],
      answer: `$${value}$`,
      wrong: wrongA1(kind, n, at, c),
      steps: [
        `$${n}$${kind ? " 이하의 소수" : "의 양의 약수"}는 ${listMath(b)}이므로 $B=${rosterTex(b)}$이다.`,
        `$A\\subset X$이므로 $X$는 ${listMath(a)}를 반드시 원소로 갖고, $X\\subset B$이므로 $X$의 원소는 모두 $B$의 원소이다.`,
        `따라서 $X$는 $B$의 원소 가운데 $A$에 없는 ${listMath(rest)}의 $${m - k}$개를 넣거나 넣지 않아 정해지고, 그 개수는 $2^{${m - k}}=${all}$이다.`,
        c === 0
          ? `구하는 개수는 $${value}$이다.`
          : c === 1
            ? `이 가운데 $X=B$인 것은 남은 원소를 모두 넣은 하나이므로 빼면 $${all}-1=${value}$이다.`
            : `이 가운데 $X=A$인 것은 남은 원소를 하나도 넣지 않은 것, $X=B$인 것은 모두 넣은 것이므로 둘을 빼면 $${all}-2=${value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [kind, c] = [Math.floor(form / 3), form % 3];
    const a = slots[0].split(",").map((t) => int(t.trim()));
    const n = int(slots[1]);
    const b =
      kind === 0
        ? range(1, n).filter((d) => n % d === 0)
        : range(2, n).filter((x) => range(2, x - 1).every((d) => x % d !== 0));
    need(a.every((x) => b.includes(x)) && new Set(a).size === a.length);
    const free = b.length - a.length;
    const all = 2 ** free;
    // n 을 그대로 — «13 이하의 소수»를 «14 이하»로 바꾸면 B 는 같아도 해설의 첫 줄이 다르다
    return res(all - c, [n, free, all]);
  },
});
