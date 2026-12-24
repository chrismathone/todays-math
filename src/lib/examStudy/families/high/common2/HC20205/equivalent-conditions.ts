/**
 * HC20205 M5 — 조건(A−B=∅ · A−B=A · Bᶜ⊂Aᶜ · Aᶜ∪B=U · B−A=B · A∩Bᶜ=∅) 이 주어질 때 <보기> 셋 가운데 항상 옳은 것(심화중
 * 객관식 · 묶음 E).
 *
 * 판단 둘 이상(심화중): ① 주어진 조건을 «비어 있는 칸»으로 바꾼다 — A−B=∅ 은 A 에만 있는 부분, A−B=A 는 A∩B 가 빈다
 * (A⊂B · 서로소) ② 보기마다 두 식을 칸으로 읽어 다른 칸이 그 빈 칸뿐인지 본다 — 식마다 차집합 · 여집합을 칸으로 읽어야 하고,
 * 다른 칸이 비지 않아도 되면 반례가 있다. 조건과 상관없이 늘 옳은 보기와 조건과 같은 글의 보기는 두지 않는다.
 * 교환 · 결합 · 분배 · 드모르간 법칙은 쓰지 않는다(칸으로만 읽는다).
 * 같은 문항: 조건이 비우는 칸과 보기 셋의 글이 같은 것. `audit` 은 U={1, 2, 3, 4} 의 모든 (A, B) 로 보기의 참을 다시 센다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { boxed } from "../../common1/kit";
import { CELLS, type Cell, cellWords, regionOf } from "./region";

type A = [number, number, number, number];
const CONDS = [
  "A-B=\\varnothing",
  "A-B=A",
  "B^{C}\\subset A^{C}",
  "A^{C}\\cup B=U",
  "B-A=B",
  "A\\cap B^{C}=\\varnothing",
];
const POOL = [
  "A\\cap B=A",
  "A\\cup B=B",
  "B^{C}\\subset A^{C}",
  "A\\cap B=\\varnothing",
  "A^{C}\\subset B^{C}",
  "B-A=\\varnothing",
  "A\\cup B=A",
  "A\\subset B^{C}",
  "A^{C}\\cap B=\\varnothing",
  "U-B\\subset U-A",
  "A\\cap B^{C}=A",
  "B\\subset A^{C}",
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
const side = (t: string) => (t === "\\varnothing" ? "" : regionOf(t));
/** «X=Y» · «X⊂Y» 를 [관계, 왼쪽 칸, 오른쪽 칸] 으로 */
function parseRel(t: string): [string, string, string] | null {
  const sub = t.split("\\subset");
  const [rel, l, r] = sub.length === 2 ? ["⊂", sub[0], sub[1]] : ["=", ...t.split("=")];
  if (l === undefined || r === undefined) return null;
  const [x, y] = [side(l), side(r)];
  return x === null || y === null ? null : [rel, x, y];
}
/** 관계가 어긋나는 칸 — 이 칸이 모두 비어 있어야 관계가 성립한다 */
function badCells(t: string): string {
  const p = parseRel(t);
  need(!!p, "관계를 읽을 수 없다");
  const [rel, x, y] = p!;
  return CELLS.filter((c) => (rel === "=" ? x.includes(c) !== y.includes(c) : x.includes(c) && !y.includes(c))).join("");
}
/** 조건이 비우는 칸 아래에서 보기가 항상 성립하나 — 보기가 어긋나는 칸이 모두 조건이 비우는 칸이면 참 */
const always = (cond: string, stmt: string) => [...badCells(stmt)].every((c) => badCells(cond).includes(c));
/** U={1, 2, 3, 4} 의 모든 (A, B) 로 셈 — 칸과 따로 */
function brute(cond: string, stmt: string) {
  const holds = (t: string, A: number[], B: number[]) => {
    const p = parseRel(t)!;
    const set = (key: string) =>
      [1, 2, 3, 4].filter((x) => {
        const c: Cell = A.includes(x) ? (B.includes(x) ? "c" : "a") : B.includes(x) ? "b" : "o";
        return key.includes(c);
      });
    const [x, y] = [set(p[1]), set(p[2])];
    return p[0] === "=" ? x.join() === y.join() : x.every((v) => y.includes(v));
  };
  for (let m = 0; m < 256; m += 1) {
    const A = [1, 2, 3, 4].filter((_, i) => m & (1 << i));
    const B = [1, 2, 3, 4].filter((_, i) => m & (1 << (i + 4)));
    if (holds(cond, A, B) && !holds(stmt, A, B)) return false;
  }
  return true;
}

export const equivalentConditions = spec<A>({
  key: "equivalent-conditions",
  format: "객관식",
  difficulty: "심화중",
  title: "차집합 · 여집합의 조건과 같은 뜻의 관계 고르기",
  ability: "understanding",
  plan: "주어진 조건이 비우는 칸을 정하고, 보기마다 두 식을 칸으로 읽어 다른 칸이 그 빈 칸뿐인지 본다.",
  why: "차집합 · 여집합의 조건은 «어느 칸이 비었다»는 뜻이다 — 보기도 칸으로 읽으면 항상 옳은지와 반례가 함께 보인다.",
  concepts: [2, 3, 4],
  pre: [],
  bundle: "E",
  prompt:
    "전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $@$일 때, <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  args: [],
  more: {
    domain: "조건 여섯 × 보기 열둘에서 셋",
    when: "보기 가운데 하나 이상이 옳음 · 조건과 상관없이 늘 옳은 보기 · 조건과 같은 글의 보기는 없음.",
    branch: "옳은 것이 하나 / 둘 이상",
    load: "보기 셋",
    each: () => {
      const out: A[] = [];
      for (let c = 0; c < CONDS.length; c += 1)
        for (let i = 0; i < POOL.length; i += 1)
          for (let j = i + 1; j < POOL.length; j += 1) for (let k = j + 1; k < POOL.length; k += 1) out.push([c, i, j, k]);
      const key = ([c, i, j, k]: A) => (c * 7 + i * 11 + j * 5 + k * 3) % 23;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (c, i, j, k) => {
      const cond = CONDS[c];
      const st = [i, j, k].map((x) => POOL[x]);
      if (st.includes(cond)) return "조건과 같은 보기";
      if (st.some((s) => badCells(s) === "")) return "늘 옳은 보기";
      const ok = st.map((s) => always(cond, s));
      if (!ok.some(Boolean)) return "옳은 것이 없음";
      // 옳은 보기를 모두 고르거나 하나도 못 고르면 셈이 쉽다 — 셋 다 옳은 것은 둘 가운데 하나만
      if (ok.every(Boolean) && (i + j + k) % 2) return "셋 다 옳음";
      return false;
    },
    count: 10,
    twin: (c, i, j, k) => `${badCells(CONDS[c])}:${[i, j, k].map((x) => (always(CONDS[c], POOL[x]) ? 1 : 0)).join("")}`,
    same: (c, i, j, k) => [`M5:${badCells(CONDS[c])}:${[i, j, k].join(",")}`],
    // 묶음 E 의 바탕(칸 읽기)만 하고 조건이 비우는 칸을 안 쓴 풀이 — 늘 옳은 보기만 고르므로 «없음»이 되어 보기에 없다
    drop: () => "옳은 것 없음",
    audit: (c, i, j, k) =>
      [i, j, k].some((x) => brute(CONDS[c], POOL[x]) !== always(CONDS[c], POOL[x])) && "칸으로 읽은 참이 직접 센 것과 다르다",
  },
  make(c, i, j, k) {
    const cond = CONDS[c];
    const st = [i, j, k].map((x) => POOL[x]);
    const ok = st.map((s) => always(cond, s));
    const empty = badCells(cond);
    const why = st.map((s, n) =>
      ok[n]
        ? `${L[n]}에서 두 식이 다른 칸이 비어 있음을 놓쳤다.`
        : `${L[n]}에서 ${cellWords(badCells(s).replace(new RegExp(`[${empty}]`, "g"), ""))}이 비지 않아도 됨을 놓쳤다.`,
    ) as [string, string, string];
    const { answer, wrong } = boxed(ok, why);
    const line = (s: string, n: number) => {
      const bad = badCells(s);
      const rest = bad.replace(new RegExp(`[${empty}]`, "g"), "");
      return ok[n]
        ? `${L[n]}. $${s}$가 어긋나는 칸은 ${cellWords(bad)}뿐이고 이 칸은 비어 있으므로 항상 옳다.`
        : `${L[n]}. $${s}$가 어긋나는 칸 가운데 ${cellWords(rest)}은 비지 않아도 되므로 항상 옳지는 않다.`;
    };
    return {
      branch: ok.filter(Boolean).length === 1 ? "옳은 것이 하나" : "옳은 것이 둘 이상",
      slots: [cond, ...st],
      answer,
      wrong: wrong as Wrong[],
      steps: [
        `조건 $${cond}$에서 ${cellWords(empty)}이 비어 있다.`,
        ...st.map(line),
        `따라서 항상 옳은 것은 ${answer}이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 4);
    const [cond, ...st] = slots;
    const ok = st.map((s) => always(cond, s));
    need(ok.some(Boolean));
    return res(L.filter((_, n) => ok[n]).join(", "));
  },
});
