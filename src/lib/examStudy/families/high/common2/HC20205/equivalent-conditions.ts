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
import { boxes, flipsHold } from "./boxes";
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
  // fix205a 5: 두 원 밖 칸을 보는 보기 — 집합 하나를 U 로 놓아도 오답이 남게 한다(뒤에만 더한다)
  "A\\cup B=U",
  "A^{C}\\subset B",
  "B^{C}\\subset A",
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
const side = (t: string) => (t === "\\varnothing" ? "" : regionOf(t));
/** «X=Y» · «X⊂Y» 를 [관계, 왼쪽 칸, 오른쪽 칸] 으로 */
function parseRel(t: string): [string, string, string] | null {
  const sub = t.split("\\subset");
  const [rel, l, r] =
    sub.length === 2 ? ["⊂", sub[0], sub[1]] : ["=", ...t.split("=")];
  if (l === undefined || r === undefined) return null;
  const [x, y] = [side(l), side(r)];
  return x === null || y === null ? null : [rel, x, y];
}
/** 관계가 어긋나는 칸 — 이 칸이 모두 비어 있어야 관계가 성립한다 */
function badCells(t: string): string {
  const p = parseRel(t);
  need(!!p, "관계를 읽을 수 없다");
  const [rel, x, y] = p!;
  return CELLS.filter((c) =>
    rel === "="
      ? x.includes(c) !== y.includes(c)
      : x.includes(c) && !y.includes(c),
  ).join("");
}
/** 조건이 비우는 칸 아래에서 보기가 항상 성립하나 — 보기가 어긋나는 칸이 모두 조건이 비우는 칸이면 참 */
const always = (cond: string, stmt: string) =>
  [...badCells(stmt)].every((c) => badCells(cond).includes(c));
/**
 * 기호만 다른 같은 식을 하나로(fix205a 4): U−X 는 Xᶜ, X−Y 는 X∩Yᶜ 로 적고 ∩ · ∪ 의 두 쪽을 차례대로 놓는다.
 * 이 꼴이 같은 두 보기, 이 꼴이 조건과 같은 보기(조건을 그대로 옮긴 것)는 두지 않는다.
 */
function normForm(t: string) {
  const side = (s: string) => {
    const x = s
      .replace(/U-([AB])/g, "$1^{C}")
      .replace(/^([AB](?:\^\{C\})?)-([AB])$/, "$1\\cap $2^{C}");
    for (const op of ["\\cap ", "\\cup "])
      if (x.includes(op)) return x.split(op).sort().join(op);
    return x;
  };
  const rel = t.includes("\\subset") ? "\\subset" : "=";
  return t.split(rel).map(side).join(rel);
}
/** 지름길의 경우(fix205a 5): A=U · B=U 에 조건이 비우는 칸을 더해 비운 칸 — 칸이 모두 빈 것은 뺀다 */
const SHORTCUTS = ["bo", "ao"];
const casesOf = (cond: string, st: readonly string[]) =>
  SHORTCUTS.map((e) => e + badCells(cond))
    .filter((empty) => CELLS.some((c) => !empty.includes(c)))
    .map((empty) =>
      st.map((s) => [...badCells(s)].every((c) => empty.includes(c))),
    );
/** 판단(fix205a 9): 조건이 비우는 칸과 보기마다 어긋나는 칸 · 참 — A 와 B 를 맞바꾼 것은 같다 */
function judgment(cond: string, st: readonly string[]) {
  const swap = (k: string) =>
    [...k]
      .map((c) => (c === "a" ? "b" : c === "b" ? "a" : c))
      .sort()
      .join("");
  const key = (f: (k: string) => string) =>
    `${f(badCells(cond))}|${st
      .map((s) => `${f(badCells(s))}${always(cond, s) ? "+" : "-"}`)
      .sort()
      .join(",")}`;
  return [key((k) => [...k].sort().join("")), key(swap)].sort()[0];
}
/** U={1, 2, 3, 4} 의 모든 (A, B) 로 셈 — 칸과 따로 */
function brute(cond: string, stmt: string) {
  const holds = (t: string, A: number[], B: number[]) => {
    const p = parseRel(t)!;
    const set = (key: string) =>
      [1, 2, 3, 4].filter((x) => {
        const c: Cell = A.includes(x)
          ? B.includes(x)
            ? "c"
            : "a"
          : B.includes(x)
            ? "b"
            : "o";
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
    domain: "조건 여섯 × 보기 열다섯에서 셋",
    when: "보기 가운데 하나 이상이 옳음 · 조건과 상관없이 늘 옳은 보기 · 조건과 같은 글의 보기는 없음.",
    branch: "옳은 것이 하나 / 둘 이상",
    load: "보기 셋",
    each: () => {
      const out: A[] = [];
      for (let c = 0; c < CONDS.length; c += 1)
        for (let i = 0; i < POOL.length; i += 1)
          for (let j = i + 1; j < POOL.length; j += 1)
            for (let k = j + 1; k < POOL.length; k += 1) out.push([c, i, j, k]);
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
      const forms = st.map(normForm);
      if (new Set(forms).size < 3) return "기호만 다른 같은 식";
      if (forms.includes(normForm(cond))) return "조건을 그대로 옮긴 보기";
      if (!boxes(ok, ["", "", ""], casesOf(cond, st)).covered)
        return "지름길로 정답만 남음";
      return false;
    },
    count: 10,
    // fix205a 9: 판단마다 둘까지 — 조건이 차집합의 꼴(A−B · B−A)인 것 하나와 다른 꼴인 것 하나
    twin: (c, i, j, k) =>
      `${judgment(
        CONDS[c],
        [i, j, k].map((x) => POOL[x]),
      )}:${/-/.test(CONDS[c]) ? "차" : "여"}`,
    same: (c, i, j, k) => [
      `M5:${judgment(
        CONDS[c],
        [i, j, k].map((x) => POOL[x]),
      )}:${/-/.test(CONDS[c]) ? "차" : "여"}`,
    ],
    // 묶음 E 의 바탕(칸 읽기)만 하고 조건이 비우는 칸을 안 쓴 풀이 — 늘 옳은 보기만 고르므로 «없음»이 되어 보기에 없다
    drop: () => "옳은 것 없음",
    audit: (c, i, j, k) => {
      if (
        [i, j, k].some(
          (x) => brute(CONDS[c], POOL[x]) !== always(CONDS[c], POOL[x]),
        )
      )
        return "칸으로 읽은 참이 직접 센 것과 다르다";
      const st = [i, j, k].map((x) => POOL[x]);
      const ok = st.map((s) => always(CONDS[c], s));
      // 오답 설명에 적힌 잘못을 모두 정답에 적용하면 그 보기가 된다(fix205a 3)
      return (
        !flipsHold(ok, boxes(ok, ["", "", ""], casesOf(CONDS[c], st))) &&
        "오답 설명의 잘못으로 그 보기가 나오지 않는다"
      );
    },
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
    const { answer, wrong } = boxes(ok, why, casesOf(cond, st));
    const line = (s: string, n: number) => {
      const bad = badCells(s);
      const rest = bad.replace(new RegExp(`[${empty}]`, "g"), "");
      return ok[n]
        ? `${L[n]}. $${s}$가 어긋나는 칸은 ${cellWords(bad)}뿐이고 이 칸은 비어 있으므로 항상 옳다.`
        : `${L[n]}. $${s}$가 어긋나는 칸 가운데 ${cellWords(rest)}은 비지 않아도 되므로 항상 옳지는 않다.`;
    };
    return {
      branch:
        ok.filter(Boolean).length === 1
          ? "옳은 것이 하나"
          : "옳은 것이 둘 이상",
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
