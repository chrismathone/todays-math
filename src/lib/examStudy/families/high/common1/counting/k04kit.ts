/**
 * HC10304 조 나누기의 저작 도구. 검산(`check.ts`)은 이 파일을 가져오지 않는다.
 *
 * 묶음을 고르는 조합의 수를 곱한 뒤 인원이 같은 묶음끼리의 차례를 나누어 지우고, 이름이 있는 곳에 배정하면
 * 그 차례를 다시 곱한다. 대진표는 결승에서 맞붙는 두 쪽으로 팀을 나눈 뒤 쪽마다 넣는 방법을 곱한다.
 */
import { C, bracketFigure, cEq, cT, fact, type Draw } from "./kit";
import { need } from "./check";

/** `{}_{n}\mathrm{C}_{r}`, 하나를 고르면 그 수만 */
export const cv = (n: number, r: number) => (r === 1 ? `${n}` : cT(n, r));
/** `{}_{n}\mathrm{C}_{r}=…`, 하나를 고르면 그 수만 */
export const cWays = (n: number, r: number) => (r === 1 ? `${n}` : cEq(n, r));
/** 사람 수를 글로: 하나면 `한 `, 아니면 `$k$` (뒤에 «명»을 붙여 쓴다) */
export const many = (k: number) => (k === 1 ? "한 " : `$${k}$`);
/** 잘못된 풀이가 우연히 정답과 같아지는 조건값을 막는다. */
export const strict = (
  v: number,
  slips: readonly (readonly [number, string])[],
) => {
  const same = slips.find(([x]) => x === v);
  need(!same, `잘못된 풀이가 정답과 같습니다. ${same?.[1].slice(0, 50)}`);
  return slips as [number, string][];
};
/** 차례대로 sizes개씩 고르는 조합의 수의 곱(마지막 묶음은 남은 것으로 정해지므로 곱하지 않는다) */
export const prodC = (sizes: readonly number[]) => {
  let left = sizes.reduce((s, x) => s + x, 0);
  let out = 1;
  sizes.slice(0, -1).forEach((s) => {
    out *= C(left, s);
    left -= s;
  });
  return out;
};
/** prodC의 식. `{}_{9}\mathrm{C}_{3}\times {}_{6}\mathrm{C}_{3}` */
export const prodCT = (sizes: readonly number[]) => {
  let left = sizes.reduce((s, x) => s + x, 0);
  return sizes
    .slice(0, -1)
    .map((s) => {
      const t = cv(left, s);
      left -= s;
      return t;
    })
    .join("\\times ");
};
/** 크기가 같은 묶음끼리의 차례: 같은 크기가 j개면 j!을 곱한다. */
export const repeats = (sizes: readonly number[]) => {
  const by = new Map<number, number>();
  for (const s of sizes) by.set(s, (by.get(s) ?? 0) + 1);
  return [...by.values()].filter((j) => j > 1);
};
export const repeatDiv = (sizes: readonly number[]) =>
  repeats(sizes).reduce((p, j) => p * fact(j), 1);
/** `2!` 또는 `(2!\times 2!)` */
export const repeatT = (sizes: readonly number[]) => {
  const js = repeats(sizes).map((j) => `${j}!`);
  return js.length > 1 ? `(${js.join("\\times ")})` : js[0];
};
/** 이름 없는 묶음으로 나누는 경우의 수 */
export const groupWays = (sizes: readonly number[]) =>
  prodC(sizes) / repeatDiv(sizes);
/** 이름 없는 묶음으로 나누는 식과 값. 크기가 같은 묶음이 없으면 나누지 않는다. */
export const groupT = (sizes: readonly number[]) => {
  const sorted = [...sizes].sort((a, b) => b - a);
  // 한 개짜리 묶음도 고르는 식으로 쓴다. 나누는 수 앞의 맨 수(`\times 2\div 2!`)는 어디서 왔는지 안 보인다.
  let left = sorted.reduce((s, x) => s + x, 0);
  const head = sorted
    .slice(0, -1)
    .map((s) => {
      const t = cT(left, s);
      left -= s;
      return t;
    })
    .join("\\times ");
  const v = groupWays(sorted);
  if (!repeats(sorted).length)
    return sorted.length === 2
      ? cWays(sorted[0] + sorted[1], sorted[0])
      : `${head}=${v}`;
  return `${head}\\div ${repeatT(sorted)}=${v}`;
};
/** n개를 parts개(0이면 두 개 이상 몇 개든)의 묶음으로, 묶음마다 min개 이상 나누는 크기들(큰 것부터) */
export function sizePatterns(n: number, parts: number, min: number) {
  const out: number[][] = [];
  const go = (left: number, cap: number, cur: number[]) => {
    if (left === 0) {
      if (parts ? cur.length === parts : cur.length >= 2) out.push([...cur]);
      return;
    }
    for (let s = Math.min(cap, left); s >= min; s--)
      go(left - s, s, [...cur, s]);
  };
  go(n, n, []);
  return out;
}
/** `$(3, 1, 1)$` */
export const sizeT = (sizes: readonly number[]) => `$(${sizes.join(", ")})$`;

/* ── 대진표 ──────────────────────────────────────────────────────────── */

/** 결승에서 맞붙는 한 쪽의 모양 */
export type Part = "1" | "2" | "3" | "4" | "4u";
export const PART: Record<
  Part,
  { tree: Draw; size: number; ways: number; how: string }
> = {
  "1": { tree: "팀", size: 1, ways: 1, how: "" },
  "2": { tree: ["팀", "팀"], size: 2, ways: 1, how: "" },
  "3": {
    tree: [["팀", "팀"], "팀"],
    size: 3,
    ways: 3,
    how: "세 팀 가운데 부전승으로 올라갈 한 팀을 고르는 $3$가지",
  },
  "4": {
    tree: [
      ["팀", "팀"],
      ["팀", "팀"],
    ],
    size: 4,
    ways: 3,
    how: `네 팀을 두 팀씩 맞붙도록 나누는 $${cT(4, 2)}\\div 2!=3$가지`,
  },
  "4u": {
    tree: [[["팀", "팀"], "팀"], "팀"],
    size: 4,
    ways: 12,
    how: "가장 늦게 경기에 나서는 팀 $4$가지, 그다음에 나서는 팀 $3$가지로 $4\\times 3=12$가지",
  },
};
export const bracketOf = (l: Part, r: Part) =>
  bracketFigure([PART[l].tree, PART[r].tree]);
/** 결승에서 맞붙는 두 쪽으로 팀을 나누는 경우의 수와 그 설명 */
export function halves(l: Part, r: Part) {
  const [a, b] = [PART[l].size, PART[r].size];
  const n = a + b;
  if (l === r)
    return {
      n,
      ways: C(n, a) / 2,
      text: `결승에서 맞붙는 두 쪽은 모양이 같아 서로 구별되지 않으므로, $${n}$개 팀을 $${a}$개 팀씩 두 쪽으로 나누는 경우는 $${cT(n, a)}\\div 2!=${C(n, a) / 2}$가지이다.`,
    };
  if (a === b)
    return {
      n,
      ways: C(n, a),
      text: `결승에서 맞붙는 두 쪽은 팀 수가 같지만 모양이 달라 서로 구별되므로, 두 팀씩 맞붙는 쪽에 들어갈 $${a}$개 팀을 고르는 $${cEq(n, a)}$가지이다.`,
    };
  const [big, small] = a > b ? [a, b] : [b, a];
  return {
    n,
    ways: C(n, big),
    text:
      small === 1
        ? `결승에서 맞붙는 두 쪽 가운데 한 쪽에는 한 팀만 들어가 결승에 바로 오르므로, 그 팀을 고르는 $${n}$가지이다.`
        : `결승에서 맞붙는 두 쪽은 팀 수가 달라 서로 구별되므로, $${big}$개 팀이 들어갈 쪽의 팀을 고르는 $${cWays(n, big)}$가지이다.`,
  };
}
/** 쪽마다 팀을 넣는 방법. 경우가 하나뿐인 쪽은 적지 않는다. */
export function insides(l: Part, r: Part) {
  const name: Record<Part, string> = {
    "1": "한 팀만 들어간 쪽",
    "2": "두 팀이 들어간 쪽",
    "3": "세 팀이 들어간 쪽",
    "4":
      l === r || PART[l].size !== PART[r].size
        ? "네 팀이 들어간 쪽"
        : "네 팀이 두 팀씩 맞붙는 쪽",
    "4u":
      l === r || PART[l].size !== PART[r].size
        ? "네 팀이 들어간 쪽"
        : "부전승 자리가 둘인 쪽",
  };
  const said = [l, r]
    .filter((p) => PART[p].ways > 1)
    .map((p, i, all) =>
      all.length === 2 && l === r
        ? `${i === 0 ? "한 쪽" : "다른 쪽"}은 ${PART[p].how}`
        : `${name[p]}은 ${PART[p].how}`,
    );
  return {
    ways: PART[l].ways * PART[r].ways,
    text: said.length
      ? `쪽마다 팀을 넣는 방법을 센다. ${said.join(", ")}이다.`
      : "쪽마다 팀이 맞붙는 방법은 하나로 정해진다.",
  };
}
