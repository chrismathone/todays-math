/**
 * HC20207 M3 — 새 연산 X★Y 가 집합의 식으로 정해질 때 <보기> 셋 가운데 항상 옳은 것(심화중 객관식 · 묶음 N).
 * 판단 둘(심화중): ① 연산을 벤다이어그램의 칸으로 읽는다(X, Y 의 네 칸 가운데 어느 칸이 X★Y 에 드는가)
 * ② 보기마다 두 식을 칸으로 읽어 같은지 본다 — 다른 칸이 있으면 그 칸에 원소가 있을 때가 반례다.
 * 법칙(교환 · 결합 · 분배 · 드모르간)을 외워 쓰지 않는다 — 새 연산에는 그 법칙이 성립하는지부터 묻는다.
 *
 * 연산 넷: 0 (X∪Y)ᶜ∪(X∩Y) · 1 Xᶜ∪Y · 2 (X∪Y)ᶜ · 3 X∩Yᶜ. 보기는 두 집합 A, B 의 식 아홉에서 셋.
 * 같은 문항: 연산과 보기 셋이 같은 것 — 보기의 차례만 다른 것도 같다(차례는 정답 번호를 고르게 하려고만 바꾼다). `audit` 은 U={1, 2, 3} 의 모든 (A, B) 로 보기의 참을 다시 센다.
 * 오답 설명에는 그 번호가 되는 데 필요한 잘못을 모두 적고(`boxes`), 집합을 ∅ · U 로 놓거나 A=B 로 놓는 지름길로 정답만
 * 남는 것은 거른다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { boxes, flipsHold } from "../HC20205/boxes";

/** [연산, 보기 i, j, k] */
type A = [number, number, number, number];
type F = (x: boolean, y: boolean) => boolean;
const OPS: readonly [string, F][] = [
  ["(X\\cup Y)^{C}\\cup(X\\cap Y)", (x, y) => x === y],
  ["X^{C}\\cup Y", (x, y) => !x || y],
  ["(X\\cup Y)^{C}", (x, y) => !x && !y],
  ["X\\cap Y^{C}", (x, y) => x && !y],
];
/** 보기: [글, 왼쪽, 오른쪽] — 원소가 A, B 에 드는지(a, b)에서 그 원소가 각 쪽에 드는지 */
type Side = (f: F, a: boolean, b: boolean) => boolean;
const POOL: readonly [string, Side, Side][] = [
  ["A\\star B=B\\star A", (f, a, b) => f(a, b), (f, a, b) => f(b, a)],
  ["A\\star A=U", (f, a) => f(a, a), () => true],
  ["A\\star A=\\varnothing", (f, a) => f(a, a), () => false],
  ["A\\star U=A", (f, a) => f(a, true), (_f, a) => a],
  ["A\\star\\varnothing=A^{C}", (f, a) => f(a, false), (_f, a) => !a],
  ["(A\\star B)\\star B=A", (f, a, b) => f(f(a, b), b), (_f, a) => a],
  ["A\\star A^{C}=\\varnothing", (f, a) => f(a, !a), () => false],
  ["A^{C}\\star B^{C}=A\\star B", (f, a, b) => f(!a, !b), (f, a, b) => f(a, b)],
  [
    "(A\\star B)^{C}=A^{C}\\star B",
    (f, a, b) => !f(a, b),
    (f, a, b) => f(!a, b),
  ],
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
/** 칸: a A 에만 · b B 에만 · c 둘 다 · o 두 원 밖 */
const CELLS: readonly [string, boolean, boolean][] = [
  ["a", true, false],
  ["b", false, true],
  ["c", true, true],
  ["o", false, false],
];
const WORD: Record<string, string> = {
  a: "$A$에만 있는 칸",
  b: "$B$에만 있는 칸",
  c: "$A\\cap B$ 칸",
  o: "두 원 밖 칸",
};
const OPWORD: Record<string, string> = {
  a: "$X$에만 있는 칸",
  b: "$Y$에만 있는 칸",
  c: "$X\\cap Y$ 칸",
  o: "두 원 밖 칸",
};
const words = (cells: string, w = WORD) =>
  cells.length === 4
    ? "네 칸 모두($U$)"
    : cells
      ? [...cells].map((c) => w[c]).join(", ")
      : "공집합";
// 어긋나는 칸에 원소가 있을 때 — 네 칸이면 «U가 공집합이 아니면», 여러 칸이면 «… 가운데 하나라도»(검토 HC20207a 나-2 · 흠 6)
const whenBad = (cells: string) =>
  cells.length === 4
    ? "$U$가 공집합이 아니면"
    : cells.length === 1
      ? `${WORD[cells]}에 원소가 있으면`
      : `${[...cells]
          .slice(0, -1)
          .map((c) => WORD[c])
          .join(", ")}과 ${WORD[cells.at(-1)!]} 가운데 하나라도 원소가 있으면`;
const cellsOf = (g: (a: boolean, b: boolean) => boolean) =>
  CELLS.filter(([, a, b]) => g(a, b))
    .map(([c]) => c)
    .join("");
/** 보기가 어긋나는 칸 — 이 칸이 모두 비어야 성립 */
const badCells = (op: number, s: number) => {
  const [, l, r] = POOL[s]!;
  const f = OPS[op]![1];
  return cellsOf((a, b) => l(f, a, b) !== r(f, a, b));
};
const always = (op: number, s: number) => badCells(op, s) === "";
/** 지름길: A, B 를 ∅ · U 로 놓거나 A=B 로 놓은 경우 — 비어 있지 않은 칸 */
const SHORTCUTS = ["o", "c", "a", "b", "co"];
const casesOf = (op: number, st: readonly number[]) =>
  SHORTCUTS.map((live) =>
    st.map((s) => [...badCells(op, s)].every((c) => !live.includes(c))),
  );
/** U={1, 2, 3} 의 모든 (A, B) 로 셈 — 칸과 따로, 집합을 원소로 만들어 */
function brute(op: number, s: number) {
  const U = [1, 2, 3];
  const opOf = (X: number[], Y: number[]) =>
    U.filter((x) => OPS[op]![1](X.includes(x), Y.includes(x)));
  const comp = (X: number[]) => U.filter((x) => !X.includes(x));
  const eq = (X: number[], Y: number[]) => X.join() === Y.join();
  for (let m = 0; m < 64; m += 1) {
    const A = U.filter((_, i) => m & (1 << i));
    const B = U.filter((_, i) => m & (1 << (i + 3)));
    const ok = [
      () => eq(opOf(A, B), opOf(B, A)),
      () => eq(opOf(A, A), U),
      () => eq(opOf(A, A), []),
      () => eq(opOf(A, U), A),
      () => eq(opOf(A, []), comp(A)),
      () => eq(opOf(opOf(A, B), B), A),
      () => eq(opOf(A, comp(A)), []),
      () => eq(opOf(comp(A), comp(B)), opOf(A, B)),
      () => eq(comp(opOf(A, B)), opOf(comp(A), B)),
    ][s]!();
    if (!ok) return false;
  }
  return true;
}
const commutes = (op: number) => always(op, 0);

export const newOperationProperties = spec<A>({
  key: "new-operation-properties",
  format: "객관식",
  difficulty: "심화중",
  title: "새 연산에 대하여 항상 옳은 것 고르기",
  ability: "reasoning",
  plan: "연산을 벤다이어그램의 칸으로 읽고, 보기마다 두 식이 드는 칸을 견주어 다른 칸이 있으면 반례를 든다.",
  why: "새 연산에서는 익숙한 법칙이 성립하는지 알 수 없다 — 두 식을 칸으로 읽어 같은 칸인지 보아야 항상 옳은지 안다.",
  concepts: [6, 7],
  pre: [],
  bundle: "N",
  prompt:
    "전체집합 $U$의 두 부분집합 $X$, $Y$에 대하여 $X\\star Y=@$라 하자. 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  args: [],
  more: {
    domain: "연산 넷 × 보기 아홉에서 셋",
    when: "옳은 보기가 하나 이상 · 셋 다 옳지 않다 · 지름길로 정답만 남지 않는다 · 어긋나는 칸이 다른 보기와 같지 않다.",
    branch: "연산이 교환법칙을 만족함 / 만족하지 않음",
    load: "보기 셋",
    each: () => {
      const out: A[] = [];
      for (let op = 0; op < OPS.length; op += 1)
        for (let i = 0; i < POOL.length; i += 1)
          for (let j = 0; j < POOL.length; j += 1)
            for (let k = 0; k < POOL.length; k += 1)
              if (new Set([i, j, k]).size === 3) out.push([op, i, j, k]);
      const h = ([op, i, j, k]: A) => (op * 7 + i * 11 + j * 5 + k * 3) % 23;
      // 정답의 자리는 옳은 보기의 꼴(ㄱ · ㄴ · ㄷ · ㄱ, ㄴ · 둘에 ㄷ)로 정해진다 — 꼴마다 따로 늘어놓고 번갈아 꺼낸다
      const shape = ([op, ...st]: A) => {
        const ok = st.map((s) => always(op, s));
        const n = ok.filter(Boolean).length;
        return n === 1 ? ok.indexOf(true) : ok[2] ? 4 : 3;
      };
      const lanes = [0, 1, 2, 3, 4].map((b) =>
        out.filter((x) => shape(x) === b).sort((x, y) => h(x) - h(y)),
      );
      const most = Math.max(...lanes.map((l) => l.length));
      return Array.from({ length: most }, (_, i) => lanes.map((l) => l[i]))
        .flat()
        .filter((x): x is A => !!x);
    },
    test: (op, i, j, k) => {
      const st = [i, j, k];
      const ok = st.map((s) => always(op, s));
      if (!ok.some(Boolean)) return "옳은 것이 없음";
      if (ok.every(Boolean)) return "셋 다 옳음";
      // 보기의 차례를 바꾸면 같은 셋이 «ㄱ, ㄴ» · «ㄱ, ㄷ» 로도 온다 — «ㄴ, ㄷ» 는 두지 않아 ⑤ 에 몰리지 않게 한다
      if (!ok[0] && ok[1] && ok[2]) return "ㄴ, ㄷ 꼴";
      // 보기 셋이 어긋나는 칸이 서로 같으면 하나를 보면 다른 것도 정해진다
      const bad = st.map((s) => badCells(op, s)).filter(Boolean);
      if (new Set(bad).size < bad.length) return "어긋나는 칸이 같음";
      if (!boxes(ok, ["", "", ""], casesOf(op, st)).covered)
        return "지름길로 정답만 남음";
      return false;
    },
    count: 10,
    twin: (op, i, j, k) => `${op}:${[i, j, k].sort((x, y) => x - y).join()}`,
    // 연산이 같으면 보기 둘 이상이 겹치지 않게 한다(검토 HC20207a 나-5 · 174 와 180, 176 과 178)
    same: (op, i, j, k) => {
      const s = [i, j, k].sort((x, y) => x - y);
      return [
        `M3:${op}:${s.join()}`,
        `M3p:${op}:${s[0]},${s[1]}`,
        `M3p:${op}:${s[0]},${s[2]}`,
        `M3p:${op}:${s[1]},${s[2]}`,
      ];
    },
    // 묶음 N 의 바탕(새 연산을 정의대로 쓰기)만 하고 칸으로 견주지 않아 익숙한 법칙이 다 성립한다고 본 답(셋 다 옳은 것은 거른다)
    drop: () => "ㄱ, ㄴ, ㄷ",
    audit: (op, i, j, k) => {
      const st = [i, j, k];
      if (st.some((s) => brute(op, s) !== always(op, s)))
        return "칸으로 읽은 참이 직접 센 것과 다르다";
      const ok = st.map((s) => always(op, s));
      return (
        !flipsHold(ok, boxes(ok, ["", "", ""], casesOf(op, st))) &&
        "오답 설명의 잘못으로 그 보기가 나오지 않는다"
      );
    },
  },
  make(op, i, j, k) {
    const st = [i, j, k];
    const ok = st.map((s) => always(op, s));
    const f = OPS[op]![1];
    const why = st.map((s, n) =>
      ok[n]
        ? `${L[n]}에서 두 식이 같은 칸임을 놓쳤다.`
        : `${L[n]}에서 ${whenBad(badCells(op, s))} 두 식이 다름을 놓쳤다.`,
    );
    const { answer, wrong } = boxes(ok, why, casesOf(op, st));
    const line = (s: number, n: number) => {
      const [t, l, r] = POOL[s]!;
      const left = cellsOf((a, b) => l(f, a, b));
      const right = cellsOf((a, b) => r(f, a, b));
      return ok[n]
        ? `${L[n]}. $${t}$에서 두 식은 모두 ${words(left)}이므로 항상 옳다.`
        : `${L[n]}. $${t}$에서 왼쪽은 ${words(left)}, 오른쪽은 ${words(right)}이므로 ${whenBad(badCells(op, s))} 다르다. 항상 옳지는 않다.`;
    };
    return {
      branch: commutes(op)
        ? "연산이 교환법칙을 만족함"
        : "연산이 교환법칙을 만족하지 않음",
      slots: [OPS[op]![0], ...st.map((s) => POOL[s]![0])],
      answer,
      wrong: wrong as Wrong[],
      steps: [
        `$X\\star Y$를 벤다이어그램의 칸으로 읽으면 ${words(cellsOf(f), OPWORD)}이다.`,
        ...st.map(line),
        `따라서 항상 옳은 것은 ${answer}이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 4);
    const [opTex, ...st] = slots.map(String);
    const op = OPS.findIndex(([t]) => t === opTex);
    const idx = st.map((t) => POOL.findIndex(([p]) => p === t));
    need(op >= 0 && idx.every((x) => x >= 0), "모르는 연산이나 보기");
    // 칸 읽기와 따로, U={1, 2, 3} 의 모든 (A, B) 로 보기의 참을 센다
    const ok = idx.map((s) => brute(op, s));
    need(ok.some(Boolean));
    return res(L.filter((_, n) => ok[n]).join(", "));
  },
});
