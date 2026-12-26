/**
 * HC20205 T6 — 전체집합 U 의 세 부분집합 A, B, C 가 차집합 · 여집합의 조건 둘을 함께 만족시킬 때 <보기> 셋 가운데 항상
 * 옳은 것(심화상 객관식 · 묶음 E).
 *
 * 판단 셋이 얽힘(심화상): ① 두 조건을 저마다 «비는 칸»으로 바꾼다(A−B=∅ 은 A 에 있고 B 에 없는 칸, B∩C=∅ 은 B 와 C
 * 가 겹치는 칸 …) ② 두 조건이 함께 비우는 칸을 모은다 ③ 보기마다 두 식이 어긋나는 칸이 그 모음 안인지 본다 — 옳은 보기
 * 가운데 하나는 꼭 두 조건을 함께 써야 옳다(한 조건만으로는 반례가 있다). 교환 · 결합 · 분배 · 드모르간 법칙은 쓰지 않는다.
 * 조건과 상관없이 늘 옳은 보기 · 조건과 같은 글의 보기는 두지 않는다.
 * 같은 문항: 두 조건과 보기 셋의 글이 같은 것. `audit` 은 U={1, 2, 3} 의 모든 (A, B, C) 로 보기의 참을 다시 센다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { boxes, flipsHold } from "./boxes";
import { cellWords3, regionOf3 } from "./region";

type A = [number, number, number, number, number];
const CONDS = [
  "A-B=\\varnothing",
  "B\\cap C=\\varnothing",
  "C-A=\\varnothing",
  "B-C=B",
  "A\\cap C^{C}=\\varnothing",
  "C-B=C",
  // 재검토(HC20205b) 4: 다른 조건 짝을 위해 뒤에만 더한다(앞의 차례는 남긴 문항의 인자다)
  "A\\cap B=\\varnothing",
  "A\\cup B=U",
  "A\\cap C=\\varnothing",
];
const POOL = [
  "A\\cap C=\\varnothing",
  "A-C=A",
  "C\\subset A",
  "A\\subset C",
  "A\\cap B\\cap C=\\varnothing",
  "C-B=\\varnothing",
  "A\\cup B=B",
  "B\\subset C^{C}",
  "C\\subset B",
  "A-C=\\varnothing",
  "A\\cap C\\subset B",
  "C\\cap B^{C}=C",
  "A\\subset B\\cap C",
  "C-A=C",
];
const L = ["ㄱ", "ㄴ", "ㄷ"];
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const cellsOf = (t: string): number[] | null => {
  if (t === "\\varnothing") return [];
  const r = regionOf3(t);
  return r === null ? null : r ? r.split(",").map(Number) : [];
};
/** 관계가 어긋나는 칸 — 이 칸이 모두 비어 있어야 관계가 성립한다 */
function badCells(t: string): number[] {
  const sub = t.split("\\subset");
  const [rel, l, r] =
    sub.length === 2 ? ["⊂", sub[0], sub[1]] : ["=", ...t.split("=")];
  need(l !== undefined && r !== undefined, "관계를 읽을 수 없다");
  const [x, y] = [cellsOf(l!), cellsOf(r!)];
  need(!!x && !!y, "식을 읽을 수 없다");
  return ALL.filter((c) =>
    rel === "="
      ? x!.includes(c) !== y!.includes(c)
      : x!.includes(c) && !y!.includes(c),
  );
}
const emptied = (conds: string[]) =>
  [...new Set(conds.flatMap(badCells))].sort((a, b) => a - b);
const always = (conds: string[], stmt: string) =>
  badCells(stmt).every((c) => emptied(conds).includes(c));
/** U={1, 2, 3} 의 모든 (A, B, C) 로 셈 — 칸과 따로(반례는 원소 하나로 충분하다) */
function brute(conds: string[], stmt: string) {
  const holds = (t: string, S: number[][]) => {
    const bad = badCells(t);
    return [1, 2, 3].every(
      (x) =>
        !bad.includes(
          S.reduce((m, s, i) => m | (s.includes(x) ? 1 << i : 0), 0),
        ),
    );
  };
  for (let mask = 0; mask < 512; mask += 1) {
    const S = [0, 1, 2].map((i) =>
      [1, 2, 3].filter((_, j) => mask & (1 << (i * 3 + j))),
    );
    if (conds.every((c) => holds(c, S)) && !holds(stmt, S)) return false;
  }
  return true;
}
const key = (xs: number[]) => xs.join(",");
/** 재검토(HC20205b) 4: 집합 하나를 ∅ 로 놓은 경우 — 그 집합에 드는 칸을 더해 비운 칸. 거름에만 쓴다(만드는 보기는 그대로) */
const emptyCasesOf = (conds: string[], st: readonly string[]) =>
  [0, 1, 2]
    .map((bit) => [
      ...new Set([...ALL.filter((c) => c & (1 << bit)), ...emptied(conds)]),
    ])
    .filter((empty) => empty.length < ALL.length)
    .map((empty) => st.map((s) => badCells(s).every((c) => empty.includes(c))));
/** 지름길의 경우(fix205a 5): A=U · B=U · C=U 에 두 조건이 비우는 칸을 더해 비운 칸 — 보기마다 그 경우에 참인가 */
const casesOf = (conds: string[], st: readonly string[]) =>
  [0, 1, 2]
    .map((bit) => [
      ...new Set([...ALL.filter((c) => !(c & (1 << bit))), ...emptied(conds)]),
    ])
    .filter((empty) => empty.length < ALL.length)
    .map((empty) => st.map((s) => badCells(s).every((c) => empty.includes(c))));
/**
 * 판단(fix205a 8): 두 조건이 저마다 비우는 칸과 보기마다 어긋나는 칸 · 참 — 세 집합의 이름을 바꾼 것은 같다.
 * 칸은 «A · B · C 에 드는가»의 세 자리 수(0 ~ 7)이므로 이름을 바꾸면 자리를 바꾼다.
 */
function judgment(conds: string[], st: readonly string[]) {
  return judgmentOf(conds, st);
}
/**
 * 재검토(HC20205b) 4: 판단의 열쇠 — 세 집합의 이름 바꾸기와 여집합 바꾸기(B→Bᶜ …)를 함께 본다(254·257). 보기는 옳으면
 * «어느 조건 하나만으로 옳은가(아니면 둘 다 써야)», 옳지 않으면 «비지 않아도 되는 칸»으로 적는다 — 두 조건이 비우는 칸이
 * 같고 보기 셋이 이 판단으로 같으면 글이 달라도 같은 문항이다(251·255 · 253·258 · 251·253).
 */
function judgmentOf(conds: string[], st: readonly string[]) {
  const perms = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const ok = st.map((s) => always(conds, s));
  const empty = emptied(conds);
  const keys: string[] = [];
  for (const pm of perms)
    for (let f = 0; f < 8; f += 1) {
      const move = (xs: number[]) =>
        key(
          xs
            .map((c) =>
              [0, 1, 2].reduce(
                (m, i) =>
                  m | (((c >> i) & 1) ^ ((f >> i) & 1) ? 1 << pm[i] : 0),
                0,
              ),
            )
            .sort((a, b) => a - b),
        );
      const tag = (s: string, n: number) =>
        ok[n]
          ? `+${
              conds
                .filter((c) => always([c], s))
                .map((c) => move(badCells(c)))
                .sort()
                .join("&") || "*"
            }`
          : `-${move(badCells(s).filter((c) => !empty.includes(c)))}`;
      keys.push(
        `${conds
          .map((c) => move(badCells(c)))
          .sort()
          .join("/")}|${st.map(tag).sort().join(" ")}`,
      );
    }
  return keys.sort()[0];
}
/**
 * 두 조건이 비우는 칸의 열쇠 — 같은 조건 짝인지. 이름 바꾸기만 본다(여집합까지 바꾸면 포함과 서로소가 한 꼴이 되어 조건이
 * 모두 하나로 묶인다).
 */
function condKey(conds: string[]) {
  return judgmentOld(conds, []).split("|")[0];
}
/** 옛 판단 열쇠(이름 바꾸기만) — 남긴 문항의 «같은 수» 열쇠가 그대로이게 */
function judgmentOld(conds: string[], st: readonly string[]) {
  const perms = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const ok = st.map((s) => always(conds, s));
  return perms
    .map((p) => {
      const move = (xs: number[]) =>
        key(
          xs
            .map((c) =>
              [0, 1, 2].reduce((m, i) => m | (c & (1 << i) ? 1 << p[i] : 0), 0),
            )
            .sort((a, b) => a - b),
        );
      return `${conds
        .map((c) => move(badCells(c)))
        .sort()
        .join("/")}|${st
        .map((s, n) => `${move(badCells(s))}${ok[n] ? "+" : "-"}`)
        .sort()
        .join(" ")}`;
    })
    .sort()[0];
}

export const threeSetConditions = spec<A>({
  key: "three-set-conditions",
  format: "객관식",
  difficulty: "심화상",
  title: "세 집합의 차집합 조건 둘이 함께일 때 옳은 관계 고르기",
  ability: "understanding",
  plan: "두 조건이 저마다 비우는 칸을 모으고, 보기마다 두 식이 어긋나는 칸이 그 모음 안인지 본다.",
  why: "조건 둘이 함께 주어지면 비는 칸이 늘어 한 조건만으로는 옳지 않던 관계가 옳아진다 — 칸으로 읽으면 반례도 함께 보인다.",
  concepts: [2, 3, 4],
  pre: [],
  bundle: "E",
  prompt:
    "전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 $@$, $@$일 때, <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  args: [],
  more: {
    domain: "조건 아홉에서 둘 × 보기 열넷에서 셋",
    when: "옳은 보기 가운데 하나는 두 조건을 함께 써야 옳음 · 늘 옳은 보기와 조건과 같은 보기는 없음.",
    branch: "옳은 것이 하나 / 둘 이상",
    load: "보기 셋",
    // 재검토(HC20205b) 4: 검토를 지난 250 · 251 · 254 · 256 을 앞에 두고, 나머지는 이 넷과 다른 조건 짝으로.
    // 252 는 250 과 A→C, B→Bᶜ, C→A 로 같은 판단이라(254 · 257 과 같은 바꾸기) 남기지 않는다.
    each: () => {
      const KEEP: A[] = [
        [0, 3, 0, 4, 5],
        [0, 1, 8, 9, 13],
        [0, 5, 0, 4, 9],
        [0, 4, 1, 10, 12],
      ];
      const kept = new Set(KEEP.map(([a, b]) => condKey([CONDS[a], CONDS[b]])));
      const out: A[] = [];
      for (let c1 = 0; c1 < CONDS.length; c1 += 1)
        for (let c2 = c1 + 1; c2 < CONDS.length; c2 += 1)
          for (let i = 0; i < POOL.length; i += 1)
            for (let j = i + 1; j < POOL.length; j += 1)
              for (let k = j + 1; k < POOL.length; k += 1)
                out.push([c1, c2, i, j, k]);
      const h = ([c1, c2, i, j, k]: A) =>
        (c1 * 7 + c2 * 13 + i * 11 + j * 5 + k * 3) % 37;
      // 남긴 문항과 판단이 같은 새 후보는 고르는 차례에서 남긴 것을 밀어낼 수 있으므로 미리 뺀다
      const judged = new Set(
        KEEP.map(([a, b, i, j, k]) =>
          judgment(
            [CONDS[a], CONDS[b]],
            [i, j, k].map((x) => POOL[x]),
          ),
        ),
      );
      return [
        ...KEEP,
        ...out
          .filter(([a, b]) => !kept.has(condKey([CONDS[a], CONDS[b]])))
          .filter(
            ([a, b, i, j, k]) =>
              !judged.has(
                judgment(
                  [CONDS[a], CONDS[b]],
                  [i, j, k].map((x) => POOL[x]),
                ),
              ),
          )
          .sort((x, y) => h(x) - h(y)),
      ];
    },
    test: (c1, c2, i, j, k) => {
      const conds = [CONDS[c1], CONDS[c2]];
      // 두 조건이 같은 칸만 비우면 둘째 조건이 쓸모없다
      if (key(badCells(conds[0])) === key(badCells(conds[1])))
        return "조건이 겹침";
      if (badCells(conds[0]).every((c) => badCells(conds[1]).includes(c)))
        return "조건 하나가 다른 것에 들어 있음";
      if (badCells(conds[1]).every((c) => badCells(conds[0]).includes(c)))
        return "조건 하나가 다른 것에 들어 있음";
      // 두 조건이 함께 집합 하나를 ∅ 이나 U 로 만들면(A⊂B 와 A∩B=∅ 이면 A=∅) 보기가 풀지 않고 정해진다
      const both = emptied(conds);
      if (
        [0, 1, 2].some(
          (bit) =>
            ALL.filter((c) => c & (1 << bit)).every((c) => both.includes(c)) ||
            ALL.filter((c) => !(c & (1 << bit))).every((c) => both.includes(c)),
        )
      )
        return "조건이 집합을 ∅ 이나 U 로 만든다";
      const st = [i, j, k].map((x) => POOL[x]);
      if (st.some((s) => conds.includes(s))) return "조건과 같은 보기";
      if (st.some((s) => badCells(s).length === 0)) return "늘 옳은 보기";
      const ok = st.map((s) => always(conds, s));
      if (!ok.some(Boolean)) return "옳은 것이 없음";
      if (ok.every(Boolean)) return "셋 다 옳음";
      // 옳은 보기 가운데 하나는 한 조건만으로는 옳지 않다
      const needsBoth = st.some(
        (s, n) => ok[n] && !always([conds[0]], s) && !always([conds[1]], s),
      );
      if (!needsBoth) return "두 조건을 함께 쓰지 않음";
      // fix205a 4: 늘 참 · 거짓이 같은 두 보기, 조건 하나와 같은 뜻인 보기는 두지 않는다(풀지 않고 보기가 지워진다)
      const bad = st.map((s) => key(badCells(s)));
      if (new Set(bad).size < 3) return "같은 뜻의 보기";
      if (conds.some((c) => bad.includes(key(badCells(c)))))
        return "조건을 옮긴 보기";
      // fix205a 5: 집합 하나를 U 로 놓아도 앞의 오답 넷 가운데 하나 이상이 남는다
      if (!boxes(ok, ["", "", ""], casesOf(conds, st)).covered)
        return "지름길로 정답만 남음";
      // 재검토(HC20205b) 4: 집합 하나를 ∅ 로 놓아도 오답이 남는다
      if (!boxes(ok, ["", "", ""], emptyCasesOf(conds, st)).covered)
        return "공집합을 넣어 정답만 남음";
      return false;
    },
    count: 10,
    twin: (c1, c2, i, j, k) =>
      judgment(
        [CONDS[c1], CONDS[c2]],
        [i, j, k].map((x) => POOL[x]),
      ),
    same: (c1, c2, i, j, k) => [
      `T6:${judgmentOld(
        [CONDS[c1], CONDS[c2]],
        [i, j, k].map((x) => POOL[x]),
      )}`,
    ],
    // 묶음 E 의 바탕(칸 읽기)만 하고 둘째 조건을 안 쓴 풀이가 고르는 보기
    drop: (c1, c2, i, j, k) =>
      L.filter((_, n) => always([CONDS[c1]], POOL[[i, j, k][n]])).join(", ") ||
      "옳은 것 없음",
    audit: (c1, c2, i, j, k) => {
      const conds = [CONDS[c1], CONDS[c2]];
      if (
        [i, j, k].some((x) => brute(conds, POOL[x]) !== always(conds, POOL[x]))
      )
        return "칸으로 읽은 참이 직접 센 것과 다르다";
      const st = [i, j, k].map((x) => POOL[x]);
      const ok = st.map((s) => always(conds, s));
      // 오답 설명에 적힌 잘못을 모두 정답에 적용하면 그 보기가 된다(fix205a 3)
      return (
        !flipsHold(ok, boxes(ok, ["", "", ""], casesOf(conds, st))) &&
        "오답 설명의 잘못으로 그 보기가 나오지 않는다"
      );
    },
  },
  make(c1, c2, i, j, k) {
    const conds = [CONDS[c1], CONDS[c2]];
    const st = [i, j, k].map((x) => POOL[x]);
    const ok = st.map((s) => always(conds, s));
    const empty = emptied(conds);
    const rest = (s: string) =>
      key(badCells(s).filter((c) => !empty.includes(c)));
    const why = st.map((s, n) =>
      ok[n]
        ? // 재검토(HC20205b) 2: 조건 하나로 옳은 보기는 그 조건만 적는다
          ((one) =>
            one
              ? `${L[n]}에서 조건 $${one}$로 어긋나는 칸이 비어 있음을 놓쳤다.`
              : `${L[n]}에서 두 조건을 함께 써서 어긋나는 칸이 모두 비어 있음을 놓쳤다.`)(
            conds.find((c) => always([c], s)),
          )
        : `${L[n]}에서 ${cellWords3(rest(s))}이 비지 않아도 됨을 놓쳤다.`,
    ) as [string, string, string];
    const { answer, wrong } = boxes(ok, why, casesOf(conds, st));
    // fix205a 21: 어긋나는 칸이 하나뿐이면 «모두»라 쓰지 않는다
    const line = (s: string, n: number) =>
      ok[n]
        ? badCells(s).length === 1
          ? `${L[n]}. $${s}$가 어긋나는 칸은 ${cellWords3(key(badCells(s)))}뿐이고 이 칸은 비어 있으므로 항상 옳다.`
          : `${L[n]}. $${s}$가 어긋나는 칸은 ${cellWords3(key(badCells(s)))}이고 이 칸들은 모두 비어 있으므로 항상 옳다.`
        : `${L[n]}. $${s}$가 어긋나는 칸 가운데 ${cellWords3(rest(s))}은 비지 않아도 되므로 항상 옳지는 않다.`;
    return {
      branch:
        ok.filter(Boolean).length === 1
          ? "옳은 것이 하나"
          : "옳은 것이 둘 이상",
      slots: [...conds, ...st],
      answer,
      wrong: wrong as Wrong[],
      steps: [
        `조건 $${conds[0]}$에서 ${cellWords3(key(badCells(conds[0])))}이 비고, 조건 $${conds[1]}$에서 ${cellWords3(key(badCells(conds[1])))}이 빈다.`,
        ...st.map(line),
        `따라서 항상 옳은 것은 ${answer}이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 5);
    const conds = slots.slice(0, 2);
    const ok = slots.slice(2).map((s) => always(conds, s));
    need(ok.some(Boolean));
    return res(L.filter((_, n) => ok[n]).join(", "));
  },
});
