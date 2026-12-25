/**
 * 심화중 · 객관식 — 표로 준 함수 f: X→X 에서 fⁿ(x)=x 를 만족시키는 x 의 값의 합(설계 유형 11).
 * 결정적인 판단: ① 원소마다 따라가면 되풀이의 길이가 다르다(1 · 2 · 3 · 4) — 되풀이에 들지 않는 원소는 다시 돌아오지 않는다.
 * ② 길이 L 인 되풀이의 원소는 n 이 L 의 배수일 때만 fⁿ(x)=x 이다 — n 이 그 길이의 배수인 되풀이의 원소만 모은다.
 * 묶음 «거듭 합성»에 더하는 판단: 한 원소의 값이 아니라 모든 원소의 «돌아오는 길이»를 견준다.
 * 오답(모두 실제 오해로 끝까지 푼 값): 길이를 따지지 않고 되풀이의 원소를 모두 모음 · 모든 원소가 돌아온다고 봄 · n 이 길이의 배수가
 * 아닌 되풀이를 모음 · f(x)=x 인 원소만 모음 · 되풀이에 들어가는 원소(되풀이 밖)까지 모음.
 * 정답 번호에 ⑤ 가 없다: «모든 원소가 돌아온다»(X 의 원소의 합)가 늘 가장 큰 보기다.
 * 문항은 넷 — 칸 하나를 바꾸면 답이 바뀌어야 해서(되풀이 밖 원소가 가리키는 칸까지) 고를 수 있는 표가 적다. 채우지 않는다.
 */
import { int, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { spread } from "../../common1/grid";
import { pickFour, picksByMark, realValues, steady } from "./kit";

const DEF = "$f^1=f$, $f^{n+1}=f\\circ f^n$ ($n$은 자연수)";
const SIZES = [6, 7] as const;
const promptOf = (N: number) => {
  const xs = Array.from({ length: N }, (_, i) => i + 1);
  return `집합 $X=\\{${xs.join(", ")}\\}$에서 $X$로의 함수 $f$가 다음 표와 같다.\n\n$\\begin{array}{c|${"c".repeat(N)}}x&${xs.join("&")}\\\\ \\hline f(x)&${xs.map(() => "@").join("&")}\\end{array}$\n\n${DEF}이라 할 때, $f^{@}(x)=x$를 만족시키는 $X$의 모든 원소 $x$의 값의 합은?`;
};
/** 되풀이의 길이들과 되풀이 밖 원소의 수 */
const SHAPES: Record<number, { cycles: number[]; tails: number }[]> = {
  6: [
    { cycles: [2, 3], tails: 1 },
    { cycles: [1, 2, 2], tails: 1 },
    { cycles: [1, 4], tails: 1 },
    { cycles: [1, 1, 3], tails: 1 },
    { cycles: [1, 3], tails: 2 },
  ],
  7: [
    { cycles: [1, 2, 3], tails: 1 },
    { cycles: [2, 4], tails: 1 },
    { cycles: [1, 1, 4], tails: 1 },
    { cycles: [1, 2, 2], tails: 2 },
    { cycles: [2, 3], tails: 2 },
    { cycles: [1, 4], tails: 2 },
  ],
};
const NS = [10, 12, 15, 20, 21, 27, 30, 50, 100];
/** 수 뒤의 «은 · 는»(끝자리를 읽는 소리로) */
const topic = (v: number) =>
  [2, 4, 5, 9].includes(Math.abs(v) % 10) ? "는" : "은";

/** X 의 크기 N, 모양의 차례 shape, 원소를 놓는 순열(자릿수), 합성 횟수 n, 보일 오답의 차례 o */
type A = [N: number, shape: number, perm: number, n: number, o: number];
type Base = [N: number, shape: number, perm: number, n: number];

const digits = (perm: number) => String(perm).split("").map(Number);
function build(...[N, shape, perm, n]: Base) {
  const { cycles, tails } = SHAPES[N]![shape]!;
  const p = digits(perm);
  const f = new Map<number, number>();
  const groups: number[][] = [];
  let at = 0;
  for (const L of cycles) {
    const g = p.slice(at, at + L);
    g.forEach((v, i) => f.set(v, g[(i + 1) % L]!));
    groups.push(g);
    at += L;
  }
  const tail = p.slice(at, at + tails);
  // 되풀이 밖 원소는 사슬로 이어 되풀이로 들어간다. 마지막 원소 t 는 t−1 이 되풀이에 있으면 그리로(표의 그 칸을 1 바꾸면
  // t 가 제자리가 되어 답이 바뀐다 — 칸마다 답에 닿게), 아니면 첫 되풀이의 첫 원소로.
  const last = tail[tail.length - 1]!;
  const onCycle = groups.flat();
  const target = onCycle.includes(last - 1) ? last - 1 : groups[0]![0]!;
  tail.forEach((v, i) => f.set(v, i + 1 < tail.length ? tail[i + 1]! : target));
  const landing = groups.find((g) => g.includes(target))!;
  const cells = Array.from({ length: N }, (_, i) => f.get(i + 1)!);
  const sum = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0);
  const counted = groups.filter((g) => n % g.length === 0);
  const ans = sum(counted.flat());
  return { f, cells, groups, tail, counted, ans, sum, landing };
}
function misreads(...base: Base): [number, string][] {
  const [N, , , n] = base;
  const { groups, tail, ans, sum, counted, landing } = build(...base);
  const first = counted.includes(landing);
  return [
    [
      sum(groups.flat()),
      "되풀이의 길이를 따지지 않고 되풀이에 드는 원소를 모두 모았다.",
    ],
    [
      (N * (N + 1)) / 2,
      "모든 원소가 언젠가 제자리로 돌아온다고 보아 모두 더했다.",
    ],
    [
      sum(groups.filter((g) => n % g.length !== 0).flat()),
      `$${n}$을 되풀이의 길이로 나눈 나머지가 있는 원소를 모았다.`,
    ],
    [
      sum(groups.filter((g) => g.length === 1).flat()),
      "$f(x)=x$인 원소만 모았다.",
    ],
    [
      first ? ans + sum(tail) : NaN,
      "되풀이 밖의 원소도 따라가면 그 되풀이에 들어가므로 함께 모았다.",
    ],
  ];
}
const valuesOf = (...base: Base) =>
  realValues(
    build(...base).ans,
    misreads(...base).filter(([v]) => v > 0),
  );

/** 인쇄된 표에서 원소마다 N 번 안에 제자리로 돌아오는지 따라가 길이를 재고, 오해마다의 값을 다시 구한다 */
function auditOf(...base: Base): string | false {
  const [N, , , n] = base;
  const { cells, ans } = build(...base);
  const f = (x: number) => cells[x - 1]!;
  const len = (x: number) => {
    let v = f(x);
    for (let k = 1; k <= N; k++) {
      if (v === x) return k;
      v = f(v);
    }
    return 0;
  };
  const xs = Array.from({ length: N }, (_, i) => i + 1);
  const on = xs.filter((x) => len(x) > 0);
  const off = xs.filter((x) => len(x) === 0);
  const sum = (v: readonly number[]) => v.reduce((s, x) => s + x, 0);
  const good = on.filter((x) => n % len(x) === 0);
  if (sum(good) !== ans) return "따라간 값이 정답과 다름";
  // 되풀이 밖 원소는 모두 한 되풀이로 들어간다 — 그 되풀이가 셈에 들 때만 «함께 모음»이 선다
  let land = off[0] ?? 0;
  while (land && len(land) === 0) land = f(land);
  const found = [
    sum(on),
    sum(xs),
    sum(on.filter((x) => n % len(x) !== 0)),
    sum(on.filter((x) => len(x) === 1)),
    land && n % len(land) === 0 ? ans + sum(off) : NaN,
  ];
  const said = misreads(...base);
  if (
    said.some(
      ([v], i) =>
        !(Number.isNaN(v) && Number.isNaN(found[i]!)) && v !== found[i],
    )
  )
    return "오답 설명과 값이 다름";
  if (found.includes(ans)) return "오해가 정답을 냄";
  return false;
}

/** 인쇄된 표 칸 N 개와 n 으로 원소마다 n 번을 그대로 따라가 제자리로 오는 것의 합 */
function solveSlots(slots: readonly string[]) {
  const N = slots.length - 1;
  const cells = slots.slice(0, N).map((v) => int(v));
  need(
    cells.every((v) => v >= 1 && v <= N),
    "함숫값이 X 밖",
  );
  const n = int(slots[N]!);
  need(n >= 1 && n <= 300, "합성 횟수");
  let total = 0;
  for (let x = 1; x <= N; x++) {
    let v = x;
    for (let i = 0; i < n; i++) v = cells[v - 1]!;
    if (v === x) total += x;
  }
  return total;
}
function perms(xs: readonly number[]): number[][] {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) =>
    perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]),
  );
}
function* candidates(N: number): Generator<A> {
  const xs = Array.from({ length: N }, (_, i) => i + 1);
  const bases: Base[] = [];
  for (const p of perms(xs))
    for (let shape = 0; shape < SHAPES[N]!.length; shape++)
      for (const n of NS) bases.push([N, shape, Number(p.join("")), n]);
  for (const base of spread(bases, `h2-0305-iter-fixed-${N}`)) {
    const { ans, groups, counted } = build(...base);
    if (counted.length === 0 || counted.length === groups.length) continue;
    // 답이 표의 원소 · n 이면 발문에 보인다
    if (ans <= N || ans === base[3]) continue;
    const vs = valuesOf(...base);
    if (vs.length < 4) continue;
    for (const o of picksByMark(
      vs.map(([v]) => v),
      ans,
    ))
      yield [...base, o] as A;
  }
}
const label = (...[N, shape]: Base) =>
  `되풀이 ${SHAPES[N]![shape]!.cycles.join(" · ")}`;

export const iterFixed = spec<A>({
  key: "iterate-table-fixed-points",
  format: "객관식",
  difficulty: "심화중",
  title: "표로 준 함수에서 fⁿ(x)=x 인 원소",
  ability: "reasoning",
  plan: "원소마다 함숫값을 따라가 되풀이의 길이를 재고, n 이 그 길이의 배수인 되풀이의 원소만 모은다 — 되풀이 밖의 원소는 돌아오지 않는다.",
  why: "길이 L 인 되풀이의 원소는 L 번마다 제자리로 온다 — fⁿ(x)=x 는 n 이 L 의 배수일 때뿐이고, 되풀이에 들지 않는 원소는 어느 n 에서도 제자리가 아니다.",
  concepts: [3],
  pre: ["m2-04-01-c3"],
  bundle: "거듭 합성",
  prompt: SIZES.map(promptOf),
  args: [],
  more: {
    domain:
      "X 는 6 · 7 이하의 자연수 전체, 표는 되풀이 둘 ~ 셋(길이 1 ~ 4)과 되풀이 밖 원소 하나 · 둘, n 은 10 · 12 · 15 · 20 · 21 · 27 · 30 · 50 · 100",
    when: "셈에 드는 되풀이와 들지 않는 되풀이가 다 있다. 오해로 끝까지 푼 값 가운데 정답과 다른 양의 정수가 넷 이상.",
    branch: "되풀이의 길이들",
    load: "합성 횟수 100 이하",
    each: () => {
      const out: A[] = [];
      for (const N of SIZES) for (const a of candidates(N)) out.push(a);
      return out;
    },
    test: (N, shape, perm, n, o) => {
      const base: Base = [N, shape, perm, n];
      if (pickFour(valuesOf(...base), o).length < 4) return "오답이 모자람";
      // 표의 칸 하나 · n 을 바꾸면 답이 바뀐다(되풀이 밖 원소가 가리키는 곳도 답에 닿아야 한다)
      const slots = [...build(...base).cells.map(String), String(n)];
      if (steady(slots, (x) => String(solveSlots(x))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (N, shape, perm, n) => auditOf(N, shape, perm, n),
    twin: (N, shape, perm, n) => `${N}|${shape}|${perm}|${n}`,
    // 원소의 이름만 바꾼 표 · 같은 되풀이가 셈에 드는 n 은 같은 문항이다.
    same: (N, shape, perm, n) => {
      const { groups } = build(N, shape, perm, n);
      return [
        `h2f5:fix:${N}|${shape}|${groups.map((g) => (n % g.length === 0 ? 1 : 0)).join("")}`,
      ];
    },
    // 묶음 «거듭 합성»이 40 을 넘지 않게(유형 6 ~ 10 이 35) 다섯만 낸다.
    count: 5,
    // 묶음에 더하는 판단: 되풀이마다 길이를 견준다. 빼면 되풀이의 원소를 모두 모은다.
    drop: (N, shape, perm, n) => `$${misreads(N, shape, perm, n)[0]![0]}$`,
  },
  make(N, shape, perm, n, o) {
    const base: Base = [N, shape, perm, n];
    const { groups, tail, counted, ans, f } = build(...base);
    const cyc = (g: number[]) =>
      g.length === 1
        ? `$f(${g[0]})=${g[0]}$`
        : `$${[...g, g[0]].join("\\to ")}$`;
    const others = groups.filter((g) => !counted.includes(g));
    const elems = counted.flat().sort((a, b) => a - b);
    return {
      branch: label(...base),
      form: SIZES.indexOf(N as 6 | 7),
      slots: [...build(...base).cells.map(String), String(n)],
      answer: `$${ans}$`,
      steps: [
        `표에서 함숫값을 따라가면 되풀이는 ${groups.map(cyc).join(", ")}이다.`,
        `${tail.map((v) => `$${v}$`).join(", ")}${topic(tail[tail.length - 1]!)} $${[...tail, f.get(tail[tail.length - 1]!)!].join("\\to ")}$와 같이 되풀이에 들어가 다시 돌아오지 않으므로 어느 $n$에서도 $f^{n}(x)\\neq x$이다.`,
        `길이가 $L$인 되풀이의 원소 $x$는 $n$이 $L$의 배수일 때만 $f^{n}(x)=x$이다. $${n}$은 ${counted.map((g) => `$${g.length}$`).join(", ")}의 배수이고 ${others.map((g) => `$${g.length}$`).join(", ")}의 배수가 아니다.`,
        `따라서 구하는 합은 $${elems.join("+")}=${ans}$이다.`,
      ],
      wrong: pickFour(valuesOf(...base), o).map(
        ([v, why]) => [`$${v}$`, why] as const,
      ),
    };
  },
  check(slots) {
    // 인쇄된 표로 원소마다 n 번을 그대로 따라가 제자리로 오는 것을 모은다.
    return res(num(solveSlots(slots.map(String))));
  },
});
