/**
 * HC20207 T4 — A△X=B△Y, n(X)=k, n(Y)=m 인 U 의 두 부분집합의 순서쌍 (X, Y) 의 개수(심화상 단답형 · 묶음 X).
 * 얽힘 하나: 원소마다 보면 A△X=B△Y 는 «A△B 의 원소는 X, Y 가운데 한쪽에만, 나머지 원소는 X, Y 에 함께 들거나 함께 안 듦»,
 * 곧 X△Y=A△B 다 — X 를 정하면 Y 가 하나로 정해진다. 얽힘 둘: X 가 A△B 에서 j 개, 나머지에서 k−j 개를 가지면
 * n(Y)=(d−j)+(k−j)=m 이라 j=(k+d−m)/2 — 두 크기 조건을 함께 써서 고르는 수를 정한다. 개수는 ₍d₎C_j × ₍N−d₎C_{k−j}.
 *
 * H5 · M4 와 다른 판단: 이 유형은 두 집합의 △ 가 같다는 조건을 원소마다 읽어 Y 를 X 로 정하는 데서 시작한다.
 * 칸의 크기: A−B f · A∩B c · B−A g · 둘 밖 o(d=f+g, N=f+c+g+o). 같은 문항: (N, d, k, m) 이 같은 것.
 * 흔한 잘못(Y 를 따로 고름 · n(Y) 조건을 빠뜨림 · j 를 k−j 와 바꿈)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, SUBSET } from "./pre";
import { choose, parseRoster, rosterTex, sym } from "./sets";
import { setsH5 } from "./symdiff-subset-count";

/** [f, c, g, o, k, m] */
type A = [number, number, number, number, number, number];
export function partsT4(
  f: number,
  c: number,
  g: number,
  o: number,
  k: number,
  m: number,
) {
  const N = f + c + g + o;
  const d = f + g;
  const twoJ = k + d - m;
  const j = twoJ % 2 === 0 ? twoJ / 2 : -1;
  const ok = j >= 0 && j <= d && k - j >= 0 && k - j <= N - d;
  const value = ok ? choose(d, j) * choose(N - d, k - j) : 0;
  return {
    N,
    d,
    j,
    ok,
    value,
    errors: {
      freeY: choose(N, k) * choose(N, m),
      noM: choose(N, k),
      swapJ:
        ok && k - j <= d && j <= N - d
          ? choose(d, k - j) * choose(N - d, j)
          : -1,
    },
  };
}

export const symdiffPairCount = spec<A>({
  key: "symdiff-pair-count",
  format: "단답형",
  difficulty: "심화상",
  title: "두 대칭차집합이 같은 부분집합의 순서쌍의 개수",
  ability: "reasoning",
  plan: "A△X=B△Y 를 원소마다 읽어 X△Y=A△B 로 바꾸고, X 가 A△B 에서 가지는 원소의 수를 두 크기 조건으로 정해 조합을 곱한다.",
  why: "Y 는 X 를 정하면 하나로 정해진다 — Y 를 따로 고르면 조건을 어기는 순서쌍까지 센다.",
  concepts: [6],
  pre: [SUBSET, COMBINATION],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "답은 U 의 크기 · n(A△B) · 두 크기 조건으로만 정해진다 — A, B 의 원소를 같은 칸의 다른 수로 바꾸어도 개수는 같다.",
  },
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $A\\triangle X=B\\triangle Y$, $n(X)=@$, $n(Y)=@$를 만족시키는 $U$의 두 부분집합 $X$, $Y$의 순서쌍 $(X, Y)$의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "f · g 는 1 ~ 2, c 는 1 ~ 2, o 는 1 ~ 3, N 은 5 ~ 8, k · m 은 1 ~ N−1",
    when: "답이 3 이상 · j 와 k−j 가 모두 0 보다 크다 · 흔한 잘못의 값이 정답과 다르다 · N · k · m 을 1 키우면 값이 달라진다.",
    branch: "n(Y) 가 n(X) 보다 큼 / 작거나 같음",
    load: "U 의 원소 여덟 이하",
    each: () => {
      const out: A[] = [];
      for (let f = 1; f <= 2; f += 1)
        for (let c = 1; c <= 2; c += 1)
          for (let g = 1; g <= 2; g += 1)
            for (let o = 1; o <= 3; o += 1) {
              const N = f + c + g + o;
              for (let k = 1; k < N; k += 1)
                for (let m = 1; m < N; m += 1) out.push([f, c, g, o, k, m]);
            }
      const h = ([f, c, g, o, k, m]: A) =>
        ((f * 31 + c * 17 + g * 13 + o * 7 + k * 5 + m * 3) * 2654435761) %
        1000003;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (f, c, g, o, k, m) => {
      const t = partsT4(f, c, g, o, k, m);
      if (t.N < 5 || t.N > 8) return "U 의 크기";
      if (!t.ok || t.j === 0) return "j";
      if (k - t.j === 0) return "k−j";
      if (t.value < 3) return "답이 작음";
      if (Object.values(t.errors).includes(t.value)) return "잘못해도 같음";
      const near = [
        partsT4(f, c, g, o + 1, k, m).value,
        partsT4(f, c, g, o, k + 1, m).value,
        partsT4(f, c, g, o, k, m + 1).value,
      ];
      if (near.includes(t.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (f, c, g, o, k, m) => `${f + c + g + o}:${f + g}:${k}:${m}`,
    same: (f, c, g, o, k, m) => [`T4:${f + c + g + o}:${f + g}:${k}:${m}`],
    // 묶음 X 의 바탕(원소마다 갈래를 세기)만 하고 Y 가 X 로 정해짐을 쓰지 않아 Y 를 따로 고른 값
    drop: (f, c, g, o, k, m) => `$${partsT4(f, c, g, o, k, m).errors.freeY}$`,
  },
  make(f, c, g, o, k, m) {
    const s = setsH5(f, c, g, o);
    const t = partsT4(f, c, g, o, k, m);
    const D = sym(s.A, s.B);
    return {
      branch: m > k ? "n(Y) 가 n(X) 보다 큼" : "n(Y) 가 n(X) 보다 작거나 같음",
      slots: [t.N, rosterTex(s.A), rosterTex(s.B), k, m],
      answer: `$${t.value}$`,
      steps: [
        "원소마다 보면 $A\\triangle X=B\\triangle Y$는 «$A$, $X$ 가운데 한쪽에만 드는가»와 «$B$, $Y$ 가운데 한쪽에만 드는가»가 같다는 뜻이다.",
        `그래서 $A\\triangle B=${rosterTex(D)}$의 원소는 $X$, $Y$ 가운데 한쪽에만 들고, 나머지 원소는 $X$, $Y$에 함께 들거나 함께 들지 않는다. 곧 $X\\triangle Y=A\\triangle B$이고, $X$를 정하면 $Y$가 하나로 정해진다.`,
        `$X$가 $A\\triangle B$의 원소 $${t.d}$개 가운데 $j$개, 나머지 $${t.N - t.d}$개 가운데 $${k}-j$개를 가지면 $n(Y)=(${t.d}-j)+(${k}-j)=${m}$이므로 $j=${t.j}$이다.`,
        `따라서 순서쌍의 개수는 $_{${t.d}}\\mathrm{C}_{${t.j}}\\times{}_{${t.N - t.d}}\\mathrm{C}_{${k - t.j}}=${choose(t.d, t.j)}\\times${choose(t.N - t.d, k - t.j)}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const N = int(slots[0]);
    const A = parseRoster(String(slots[1]));
    const B = parseRoster(String(slots[2]));
    const k = int(slots[3]);
    const m = int(slots[4]);
    need(N >= 1 && N <= 10 && !!A && !!B);
    const bits = (xs: readonly number[]) =>
      xs.reduce((s, x) => s | (1 << (x - 1)), 0);
    const pop = (v: number) => v.toString(2).replace(/0/g, "").length;
    const [a, b] = [bits(A!), bits(B!)];
    // X, Y 를 모두 만들어 정의대로 센다
    let count = 0;
    for (let X = 0; X < 1 << N; X += 1) {
      if (pop(X) !== k) continue;
      for (let Y = 0; Y < 1 << N; Y += 1)
        if (pop(Y) === m && (a ^ X) === (b ^ Y)) count += 1;
    }
    return res(count);
  },
});
