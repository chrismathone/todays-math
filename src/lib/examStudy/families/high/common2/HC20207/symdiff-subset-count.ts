/**
 * HC20207 H5 — A△X⊂B 이고 원소의 개수가 k 인 U 의 부분집합 X 의 개수(심화하 단답형 · 묶음 X).
 * 원소마다: B 밖의 원소는 A△X 에 들면 안 되므로 X 에 드는지가 A 와 같다(A−B 의 원소는 꼭 X 에, 나머지는 꼭 X 밖).
 * B 의 원소는 X 에 들어도 안 들어도 된다. 그래서 X 는 A−B 를 품고 B 에서 k−n(A−B) 개를 고른 것 — 조합의 수.
 *
 * 칸의 크기: A−B f · A∩B c · B−A g · 둘 밖 o. 같은 문항: (f, c, g, o, k) 가 같은 것(원소의 이름만 다른 것).
 * 흔한 잘못(B 밖도 자유 · A∩B 를 고정으로 · 크기 조건을 빠뜨림 · A 를 품지 않음)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, SUBSET } from "./pre";
import { choose, minus, norm, parseRoster, rosterTex, span } from "./sets";

/** [f, c, g, o, k] */
type A = [number, number, number, number, number];
/** 칸 크기대로 1 ~ n 에 원소를 흩어 놓는다(결정적) */
export function setsH5(f: number, c: number, g: number, o: number) {
  const n = f + c + g + o;
  const order = span(1, n).sort(
    (x, y) => ((x * 5 + f * 3 + g) % n) - ((y * 5 + f * 3 + g) % n) || x - y,
  );
  const AB = order.slice(0, f);
  const both = order.slice(f, f + c);
  const BA = order.slice(f + c, f + c + g);
  return {
    n,
    A: norm([...AB, ...both]),
    B: norm([...both, ...BA]),
    AB: norm(AB),
  };
}
const value = (f: number, c: number, g: number, k: number) =>
  choose(c + g, k - f);

export const symdiffSubsetCount = spec<A>({
  key: "symdiff-subset-count",
  format: "단답형",
  difficulty: "심화하",
  title: "대칭차집합이 포함되는 조건을 만족시키는 부분집합의 개수",
  ability: "reasoning",
  plan: "원소마다 B 에 드는지로 나누어, B 밖에서는 X 가 A 와 같아야 하고 B 안에서는 자유임을 읽은 뒤 원소의 개수 조건으로 고를 수를 센다.",
  why: "A△X 는 A 와 X 가 다른 원소의 집합이다 — B 밖의 원소는 A 와 X 에서 같아야 하고, B 안의 원소는 어느 쪽이든 된다.",
  concepts: [6],
  pre: [SUBSET, COMBINATION],
  idle: {
    slots: [0, 1, 2],
    why: "답은 칸의 크기(A−B · B · 둘 밖)로만 정해진다 — U 를 늘리거나 원소를 같은 칸의 다른 수로 바꾸어도 개수는 같다.",
  },
  bundle: "X",
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $A\\triangle X\\subset B$이고 원소의 개수가 $@$인 $U$의 부분집합 $X$의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "f · c 는 1 ~ 2, g 는 1 ~ 3, o 는 1 ~ 3, n 은 6 ~ 9, k 는 f+1 ~ f+c+g−1",
    when: "답이 3 이상 · 흔한 잘못의 값이 정답과 다르다.",
    branch: "A∩B 가 하나 / 둘",
    load: "U 의 원소 아홉 이하",
    each: () => {
      const out: A[] = [];
      for (let f = 1; f <= 2; f += 1)
        for (let c = 1; c <= 2; c += 1)
          for (let g = 1; g <= 3; g += 1)
            for (let o = 1; o <= 3; o += 1)
              for (let k = f + 1; k < f + c + g; k += 1)
                out.push([f, c, g, o, k]);
      const h = ([f, c, g, o, k]: A) =>
        (f * 7 + c * 11 + g * 5 + o * 3 + k * 13) % 17;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (f, c, g, o, k) => {
      const n = f + c + g + o;
      if (n < 6 || n > 9) return "U 의 크기";
      const v = value(f, c, g, k);
      if (v < 3) return "답이 작음";
      const slip = [
        choose(n, k),
        choose(g, k - f - c),
        2 ** (c + g),
        choose(c + g, k),
        choose(c + g + o, k - f),
      ];
      if (slip.includes(v)) return "잘못해도 같음";
      // X 의 원소의 수를 1 바꾸어도 조합의 수가 같으면(₅C₂=₅C₃) 변조 시험이 못 가른다
      if (k > 0 && (value(f, c, g, k + 1) === v || value(f, c, g, k - 1) === v))
        return "원소의 수를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (f, c, g, o, k) => `${f}:${c}:${g}:${o}:${k}`,
    // 답을 정하는 값은 꼭 드는 원소의 수 · B 의 원소의 수 · X 의 원소의 수다 — 쓰이지 않는 칸은 열쇠에서 뺀다(검토 HC20207a 나-4)
    same: (f, c, g, o, k) => [
      `H5:${f}:${c}:${g}:${o}:${k}`,
      `H5u:${f}:${c + g}:${k}`,
    ],
    // 묶음 X 의 바탕(원소마다 A 와 같은지 다른지)에서 B 밖도 자유로 본 답
    drop: (f, c, g, o, k) => `$${choose(f + c + g + o, k)}$`,
  },
  make(f, c, g, o, k) {
    const t = setsH5(f, c, g, o);
    const U = span(1, t.n);
    const out = minus(U, t.B);
    const v = value(f, c, g, k);
    return {
      branch: c === 1 ? "A∩B 가 하나" : "A∩B 가 둘",
      slots: [t.n, rosterTex(t.A), rosterTex(t.B), k],
      answer: `$${v}$`,
      steps: [
        "$A\\triangle X$는 $A$와 $X$ 가운데 한쪽에만 든 원소의 집합이다. $A\\triangle X\\subset B$이려면 $B$에 들지 않는 원소는 $A$와 $X$에 함께 들거나 함께 들지 않아야 한다.",
        `$B$ 밖의 원소는 ${out.map((x) => `$${x}$`).join(", ")}이고, 이 가운데 $A$의 원소 ${t.AB.map((x) => `$${x}$`).join(", ")}는 꼭 $X$에 들고 나머지는 $X$에 들지 않는다.`,
        `$B$의 원소 ${t.B.map((x) => `$${x}$`).join(", ")}는 $X$에 들어도 들지 않아도 $A\\triangle X\\subset B$를 어기지 않는다.`,
        `$X$의 원소가 $${k}$개이므로 $B$의 원소 $${c + g}$개 가운데 $${k - f}$개를 고른다.`,
        `따라서 $X$의 개수는 $_{${c + g}}\\mathrm{C}_{${k - f}}=${v}$이다.`,
      ],
    };
  },
  check(slots) {
    const n = int(slots[0]);
    const A = parseRoster(String(slots[1]));
    const B = parseRoster(String(slots[2]));
    const k = int(slots[3]);
    need(n >= 1 && n <= 12 && !!A && !!B);
    // U 의 부분집합을 모두 만들어 정의대로 센다
    let count = 0;
    for (let mask = 0; mask < 1 << n; mask += 1) {
      const X = span(1, n).filter((x) => mask & (1 << (x - 1)));
      if (X.length !== k) continue;
      const d = [
        ...A!.filter((x) => !X.includes(x)),
        ...X.filter((x) => !A!.includes(x)),
      ];
      if (d.every((x) => B!.includes(x))) count += 1;
    }
    return res(count);
  },
});
