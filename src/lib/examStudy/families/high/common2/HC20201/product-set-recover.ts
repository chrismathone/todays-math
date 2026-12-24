/**
 * HC20201 T2 — 곱 여섯 가운데 같은 것이 있다는 조건과 B={xy ∣ x∈A, y∈A} 의 가장 큰 원소에서 A={1, a, b} 를
 * 되찾기(심화상 단답형 · 묶음 D). 원소의 개수(HC20202)는 쓰지 않는다.
 * 곱 여섯(1, a, b, a², ab, b²) 가운데 같은 것이 있어야 한다. a, b 가 정수이고 a<b, 1∉{a, b}, 0∉{a, b} 이면
 * 겹칠 수 있는 짝은 넷뿐이다: b=a² · a=−1(a²=1) · b=−1(b²=1) · a=−b(a²=b²). 가장 큰 원소가 m² 이면
 * 경우마다 A 가 정해진다: b=a² 이면 a=±√m(m 이 제곱수일 때만), a=−1 이면 b=m, b=−1 이면 a=−m, a=−b 이면 b=m.
 * 묻는 것은 셋(a 가 될 수 있는 값의 합 · B 의 원소의 합이 될 수 있는 값의 합 · a+b 가 될 수 있는 값의 합) — 앞의 둘은
 * 같은 값이 두 경우에서 나와(a=−m · 합 m²) 한 번만 더한다. 흔한 잘못(경우 하나를 빠뜨림 · −√m 을 빠뜨림 · 같은 값을
 * 두 번 더함)은 모두 다른 답이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { sum } from "../sets/core";
import { sumTex } from "../sets/fmt";

/** [묻는 것 0 ~ 2, m] — 가장 큰 원소는 m² */
type A = [number, number];
/** a 로 만든 B(작은 것부터, 같은 값은 한 번) */
export const productsT2 = (a: number, b: number) =>
  [...new Set([1, a, b].flatMap((x) => [1, a, b].map((y) => x * y)))].sort(
    (u, v) => u - v,
  );
/** 조건에 맞는 (a, b) 를 모두 — 정수 범위를 직접 훑는다 */
export function configsT2(M: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = -M; a <= M; a += 1)
    for (let b = a + 1; b <= M; b += 1) {
      if ([a, b].includes(1) || [a, b].includes(0)) continue;
      // 여섯 곱 가운데 같은 것이 있다(0 · 1 이 아니면 꼭 한 쌍이다)
      const B = productsT2(a, b);
      if (B.length < 6 && B[B.length - 1] === M) out.push([a, b]);
    }
  return out;
}
const root = (m: number) => {
  const r = Math.round(Math.sqrt(m));
  return r * r === m ? r : 0;
};
/** (a, b) 가 어느 겹침인가 */
const kindT2 = (a: number, b: number) =>
  b === a * a
    ? "b=a²"
    : a === -1
      ? "a=−1"
      : b === -1
        ? "b=−1"
        : a === -b
          ? "a=−b"
          : "?";
const quantity = (ask: number, cs: readonly [number, number][]) => {
  const vals =
    ask === 0
      ? cs.map(([a]) => a)
      : ask === 1
        ? cs.map(([a, b]) => sum(productsT2(a, b)))
        : cs.map(([a, b]) => a + b);
  return sum([...new Set(vals)]);
};
const repeated = (ask: number, cs: readonly [number, number][]) =>
  sum(
    ask === 0
      ? cs.map(([a]) => a)
      : ask === 1
        ? cs.map(([a, b]) => sum(productsT2(a, b)))
        : cs.map(([a, b]) => a + b),
  );
/** 정답과 흔한 잘못의 값 */
export function valuesT2(ask: number, m: number) {
  const cs = configsT2(m * m);
  const without = (k: string) =>
    quantity(
      ask,
      cs.filter(([a, b]) => kindT2(a, b) !== k),
    );
  // 묻는 것마다 답을 바꾸는 잘못만 — 같은 값이 두 경우에서 나오면 그 하나를 빠뜨려도 답이 같다
  // (a 의 값 −m 은 b=−1 과 a=−b 에서 · B 의 합 m² 은 a=−1 과 b=−1 에서 · a+b 의 값 0 은 a=−b 에서만인데 더해도 0)
  const misses: Record<number, string[]> = {
    0: ["a=−1"],
    1: ["a=−b"],
    2: ["b=−1", "a=−1"],
  };
  return {
    cs,
    right: quantity(ask, cs),
    slips: {
      ...Object.fromEntries(
        misses[ask]!.map((k) => [`${k} 를 빠뜨려도 같음`, without(k)]),
      ),
      ...(root(m)
        ? {
            "−√m 을 빠뜨려도 같음": quantity(
              ask,
              cs.filter(([a]) => a !== -root(m)),
            ),
          }
        : {}),
      ...(ask !== 2
        ? { "같은 값을 두 번 더해도 같음": repeated(ask, cs) }
        : {}),
    } as Record<string, number>,
  };
}
const ASKS = [
  "$a$의 값이 될 수 있는 모든 수의 합을 구하시오.",
  "집합 $B$의 모든 원소의 합이 될 수 있는 모든 수의 합을 구하시오.",
  "$a+b$의 값이 될 수 있는 모든 수의 합을 구하시오.",
];
const PROMPT = (ask: string) =>
  `$0$도 $1$도 아닌 두 정수 $a$, $b$ $(a<b)$에 대하여 여섯 수 $1$, $a$, $b$, $a^2$, $ab$, $b^2$ 가운데 서로 같은 것이 있다. 집합 $A=\\{1, a, b\\}$에 대하여 집합 $B=\\{xy\\mid x\\in A,\\ y\\in A\\}$의 원소 가운데 가장 큰 수가 $@$일 때, ${ask}`;

export const productSetRecover = spec<A>({
  key: "product-set-recover",
  format: "단답형",
  difficulty: "심화상",
  title: "곱이 겹치는 조건과 가장 큰 원소로 처음 집합 되찾기",
  ability: "reasoning",
  plan: "곱 여섯 가운데 같아질 수 있는 짝을 모두 찾고, 경우마다 가장 큰 원소로 a, b 를 정한 뒤 같은 값은 한 번만 더한다.",
  why: "a, b 가 0, 1 이 아니고 a<b 일 때 같아질 수 있는 곱의 짝을 모두 찾아야 하고, 그 짝(b=a², a=−1, b=−1, a=−b)으로 경우를 나누어 경우마다 가장 큰 원소가 어느 곱인지 판단해야 한다.",
  concepts: [5, 3],
  pre: [],
  bundle: "D",
  signed: true,
  prompt: ASKS.map(PROMPT),
  args: [],
  more: {
    domain:
      "m 은 3 ~ 16, 가장 큰 원소 m². m 이 제곱수이면 (a, b) 가 다섯, 아니면 셋",
    when: "흔한 잘못(경우 하나를 빠뜨림 · −√m 을 빠뜨림 · 같은 값을 두 번 더함)이 모두 정답과 다르다.",
    branch: "m 이 제곱수 / m 이 제곱수가 아님",
    load: "경우 넷 · A 다섯 이하",
    each: () => [
      [0, 4],
      [0, 9],
      [0, 5],
      [1, 4],
      [1, 9],
      [1, 3],
      [1, 6],
      [2, 4],
      [2, 16],
      [2, 7],
    ],
    test: (ask, m) => {
      const { right, slips, cs } = valuesT2(ask, m);
      return (
        (cs.length !== (root(m) ? 5 : 3) && "A 의 수가 경우의 수와 다름") ||
        Object.entries(slips).find(([, v]) => v === right)?.[0] ||
        false
      );
    },
    count: 10,
    twin: (ask, m) => `${ask}|${m}`,
    same: (ask, m) => [`productrecover:${ask}|${m}`],
    // 묶음 D 에 더하는 판단은 «곱이 겹치는 짝을 모두 찾는다» — 빼면 b=a² 만 본다
    drop: (ask, m) => {
      const cs = configsT2(m * m).filter(([a, b]) => kindT2(a, b) === "b=a²");
      return `$${cs.length ? quantity(ask, cs) : 0}$`;
    },
  },
  make(ask, m) {
    const { cs, right } = valuesT2(ask, m);
    const r = root(m);
    const M = m * m;
    const line = ([a, b]: [number, number]) =>
      `$a=${a}$, $b=${b}$이면 $B$의 원소는 ${productsT2(a, b)
        .map((v) => `$${v}$`)
        .join(", ")}`;
    const vals =
      ask === 0
        ? cs.map(([a]) => a)
        : ask === 1
          ? cs.map(([a, b]) => sum(productsT2(a, b)))
          : cs.map(([a, b]) => a + b);
    const distinct = [...new Set(vals)];
    const what = ["$a$의 값", "$B$의 원소의 합", "$a+b$의 값"][ask]!;
    return {
      branch: r ? "m 이 제곱수" : "m 이 제곱수가 아님",
      form: ask,
      slots: [M],
      answer: `$${right}$`,
      steps: [
        `$a$, $b$는 $0$, $1$이 아니고 $a<b$이므로 $1$, $a$, $b$는 서로 다르고, $a=ab$, $b=ab$, $a^2=ab$, $ab=b^2$이 될 수 없다. 또 $ab=1$이면 $a=b=\\pm 1$이어야 하고, $a=b^2$이면 $b^2<b$이어야 하므로 이것도 될 수 없다.`,
        `따라서 같을 수 있는 쌍은 $b=a^2$, $a^2=1$, $b^2=1$, $a^2=b^2$뿐이다. 곧 $b=a^2$, $a=-1$, $b=-1$, $a=-b$의 네 경우이다.`,
        `$b=a^2$이면 가장 큰 원소는 $a^4=${M}$이므로 ${r ? `$a=${r}$ 또는 $a=${-r}$, $b=${m}$이다` : `$a^4=${M}$인 정수 $a$가 없다`}. $a=-1$이면 가장 큰 원소는 $b^2$이므로 $b=${m}$이다.`,
        `$b=-1$이면 $a<-1$이고 가장 큰 원소는 $a^2$이므로 $a=${-m}$이다. $a=-b$이면 $b>0$이고 가장 큰 원소는 $b^2$이므로 $b=${m}$, $a=${-m}$이다.`,
        `${cs.map(line).join("이고, ")}이므로 어느 경우나 곱 가운데 같은 것이 있고 가장 큰 원소는 $${M}$이다.`,
        `${what}은 ${vals.map((v) => `$${v}$`).join(", ")}이고 같은 값은 한 번만 세면 $${distinct.join("$, $")}$이므로, 구하는 합은 $${sumTex(distinct)}=${right}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const M = int(slots[0]);
    const r = Math.round(Math.sqrt(M));
    need(r * r === M && r >= 2, "가장 큰 원소가 제곱수가 아니다");
    const cs = configsT2(M);
    need(cs.length >= 3);
    const answer = quantity(form, cs);
    return res(answer, [r], [answer]);
  },
});
