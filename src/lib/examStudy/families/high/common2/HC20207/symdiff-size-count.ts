/**
 * HC20207 M4 — X⊂B, n(X)=m, n(A△X)=k 인 U 의 부분집합 X 의 개수(심화중 단답형 · 묶음 X).
 * 원소마다 A 와 X 에 드는지로 나눈다. X⊂B 이므로 A−B 의 원소 f 개는 늘 A△X 에 든다. A∩B 에서 X 에 든 것을 i 개,
 * B−A 에서 X 에 든 것을 j 개라 하면 n(X)=i+j=m, n(A△X)=f+(c−i)+j=k — 두 크기 조건을 함께 풀어 i, j 를 정하고
 * 개수는 ₍c₎C_i × ₍g₎C_j 다.
 *
 * H5 와 다른 판단: H5 는 크기 조건이 하나라 B 에서 고르는 수만 정하면 되고, 이 유형은 A∩B 와 B−A 가 A△X 에 드는 방식이
 * 거꾸로라(A∩B 는 X 에 «안» 들 때 든다) 두 조건을 함께 풀어야 한다.
 * 칸의 크기: A−B f · A∩B c · B−A g · 둘 밖 o. 같은 문항: (f, c, g, m, k) 가 같은 것(원소의 이름 · U 의 크기만 다른 것).
 * 흔한 잘못(A∩B 를 늘 X 에 넣음 · 크기 조건 하나만 · A−B 를 빠뜨림)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, SUBSET } from "./pre";
import { choose, minus, parseRoster, rosterTex, span } from "./sets";
import { setsH5 } from "./symdiff-subset-count";

/** [f, c, g, o, m, k] */
type A = [number, number, number, number, number, number];
/** i, j 가 정수이고 범위 안이면 [i, j] */
function ijOf(f: number, c: number, g: number, m: number, k: number) {
  const twoJ = m + k - f - c;
  if (twoJ % 2 !== 0) return undefined;
  const j = twoJ / 2;
  const i = m - j;
  return i >= 0 && i <= c && j >= 0 && j <= g ? ([i, j] as const) : undefined;
}
const countOf = (f: number, c: number, g: number, m: number, k: number) => {
  const ij = ijOf(f, c, g, m, k);
  return ij ? choose(c, ij[0]) * choose(g, ij[1]) : 0;
};
export function partsM4(f: number, c: number, g: number, m: number, k: number) {
  return {
    ij: ijOf(f, c, g, m, k),
    value: countOf(f, c, g, m, k),
    errors: {
      // A∩B 를 늘 X 에 넣음 — B−A 에서 m−c 개
      fixCap: m >= c ? choose(g, m - c) : 0,
      // n(X)=m 만 · n(A△X)=k 만(H5 처럼 다른 원소를 고르는 수만)
      sizeOnly: choose(c + g, m),
      diffOnly: k >= f ? choose(c + g, k - f) : 0,
      // A−B 를 빠뜨림
      noOnlyA: countOf(0, c, g, m, k),
    },
  };
}

export const symdiffSizeCount = spec<A>({
  key: "symdiff-size-count",
  format: "단답형",
  difficulty: "심화중",
  title: "부분집합과 대칭차집합의 원소의 개수가 함께 주어질 때 부분집합의 개수",
  ability: "reasoning",
  plan: "X⊂B 에서 A−B 의 원소는 늘 A△X 에 듦을 읽고, A∩B · B−A 에서 X 에 드는 수를 i, j 로 놓아 두 크기 조건을 함께 푼 뒤 조합을 곱한다.",
  why: "A∩B 의 원소는 X 에 안 들 때, B−A 의 원소는 X 에 들 때 A△X 에 든다 — 두 칸이 거꾸로라 크기 조건 둘을 함께 써야 고르는 수가 정해진다.",
  concepts: [6],
  pre: [SUBSET, COMBINATION],
  bundle: "X",
  idle: {
    slots: [0, 1, 2],
    why: "답은 칸의 크기(A−B · A∩B · B−A)와 두 크기 조건으로만 정해진다 — U 를 늘리거나 원소를 같은 칸의 다른 수로 바꾸어도 개수는 같다.",
  },
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $X\\subset B$, $n(X)=@$, $n(A\\triangle X)=@$를 만족시키는 집합 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "f 는 1 ~ 2, c · g 는 2 ~ 3, o 는 1 ~ 2, n 은 9 이하, m · k 는 i, j 가 정수로 정해지는 값",
    when: "답이 3 이상 · i, j 가 모두 0 보다 크다 · 흔한 잘못의 값이 정답과 다르다 · m, k 를 1 키우면 값이 달라진다.",
    branch: "A∩B 가 둘 / 셋",
    load: "U 의 원소 아홉 이하",
    each: () => {
      const out: A[] = [];
      for (let f = 1; f <= 2; f += 1)
        for (let c = 2; c <= 3; c += 1)
          for (let g = 2; g <= 3; g += 1)
            for (let o = 1; o <= 2; o += 1)
              for (let m = 1; m <= c + g; m += 1)
                for (let k = f; k <= f + c + g; k += 1)
                  out.push([f, c, g, o, m, k]);
      const h = ([f, c, g, o, m, k]: A) =>
        (f * 7 + c * 11 + g * 5 + o * 3 + m * 13 + k * 17) % 19;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (f, c, g, o, m, k) => {
      if (f + c + g + o > 9) return "U 의 크기";
      const t = partsM4(f, c, g, m, k);
      if (!t.ij || t.ij[0] === 0 || t.ij[1] === 0) return "i, j";
      if (t.value < 3) return "답이 작음";
      if (Object.values(t.errors).includes(t.value)) return "잘못해도 같음";
      if (
        countOf(f, c, g, m + 1, k) === t.value ||
        countOf(f, c, g, m, k + 1) === t.value
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (f, c, g, _o, m, k) => `${f}:${c}:${g}:${m}:${k}`,
    // 답을 정하는 값은 A∩B · B−A 의 개수와 고르는 두 수 i, j 다(검토 HC20207a 나-4 · 191 과 194)
    same: (f, c, g, _o, m, k) => [
      `M4:${f}:${c}:${g}:${m}:${k}`,
      `M4u:${c}:${g}:${ijOf(f, c, g, m, k)?.join(",")}`,
    ],
    // 묶음 X 의 바탕(원소마다 A 와 같은지 다른지)만 하고 n(X) 조건을 쓰지 않은 값
    drop: (f, c, g, _o, m, k) => `$${partsM4(f, c, g, m, k).errors.diffOnly}$`,
  },
  make(f, c, g, o, m, k) {
    const s = setsH5(f, c, g, o);
    const t = partsM4(f, c, g, m, k);
    const [i, j] = t.ij!;
    const capAB = s.A.filter((x) => s.B.includes(x));
    const onlyB = minus(s.B, s.A);
    return {
      branch: c === 2 ? "A∩B 가 둘" : "A∩B 가 셋",
      slots: [s.n, rosterTex(s.A), rosterTex(s.B), m, k],
      answer: `$${t.value}$`,
      steps: [
        `$X\\subset B$이므로 $A-B=${rosterTex(s.AB)}$의 원소 $${f}$개는 $X$에 들지 않고 늘 $A\\triangle X$에 든다.`,
        `$A\\cap B=${rosterTex(capAB)}$의 원소 가운데 $X$에 든 것을 $i$개, $B-A=${rosterTex(onlyB)}$의 원소 가운데 $X$에 든 것을 $j$개라 하면 $n(X)=i+j=${m}$이다.`,
        `$A\\cap B$의 원소는 $X$에 들지 않을 때, $B-A$의 원소는 $X$에 들 때 $A\\triangle X$에 들므로 $n(A\\triangle X)=${f}+(${c}-i)+j=${k}$이다.`,
        `두 식을 함께 풀면 $i=${i}$, $j=${j}$이다.`,
        `따라서 $X$의 개수는 $_{${c}}\\mathrm{C}_{${i}}\\times{}_{${g}}\\mathrm{C}_{${j}}=${choose(c, i)}\\times${choose(g, j)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const n = int(slots[0]);
    const A = parseRoster(String(slots[1]));
    const B = parseRoster(String(slots[2]));
    const m = int(slots[3]);
    const k = int(slots[4]);
    need(n >= 1 && n <= 12 && !!A && !!B);
    // B 의 부분집합을 모두 만들어 정의대로 센다
    let count = 0;
    for (let mask = 0; mask < 1 << B!.length; mask += 1) {
      const X = B!.filter((_, i) => mask & (1 << i));
      if (X.length !== m) continue;
      const d = span(1, n).filter((x) => A!.includes(x) !== X.includes(x));
      if (d.length === k) count += 1;
    }
    return res(count);
  },
});
