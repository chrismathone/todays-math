/**
 * HC20207 H6 — 세 원의 벤다이어그램에서 (A△B)△C 를 원소나열로 고르기(심화하 객관식 · 묶음 S · 그림).
 * 원소마다 «몇 개의 집합에 드는가»로 읽는다: △ 를 한 번 할 때마다 드는 집합의 수의 홀짝이 이어지므로 (A△B)△C 는
 * 홀수 개(하나 또는 셋)의 집합에 든 원소의 집합이다.
 *
 * 같은 문항: 칸마다의 원소 수가 같은 것(원소의 이름만 · 두 원 밖만 다른 것) · A, B, C 를 서로 바꾼 것((A△B)△C 는 세 집합에 대해 대칭).
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 집합이다: 세 집합에 모두 든 칸을 뺌(한 집합에만) · A△B 만 · 짝수 번 든 원소
 * (두 집합에만) · A∪B∪C.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { listMath, norm, parseRoster, rosterTex, span, sym } from "./sets";

/** 칸의 원소 수 [A만, B만, C만, A∩B만, B∩C만, A∩C만, 셋 다, 밖] */
type A = [number, number, number, number, number, number, number, number];
const KEYS = ["A", "B", "C", "A,B", "B,C", "A,C", "A,B,C", ""] as const;
const PERMS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
export function cellsH6(sz: readonly number[]) {
  let seed = 7 + sz.reduce((s, v, i) => s + v * (i * 13 + 5), 0);
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  // 세 원의 칸은 좁아 칸마다 한 자리 수 하나만 든다(HC20201 과 같다)
  const order = span(1, 9)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const out: number[][] = [];
  let at = 0;
  for (const n of sz) {
    out.push(norm(order.slice(at, at + n)));
    at += n;
  }
  return out;
}
export function partsH6(sz: readonly number[]) {
  const c = cellsH6(sz);
  const [a, b, cc, ab, bc, ac, abc] = c;
  const A = norm([...a, ...ab, ...ac, ...abc]);
  const B = norm([...b, ...ab, ...bc, ...abc]);
  const C = norm([...cc, ...bc, ...ac, ...abc]);
  const one = norm([...a, ...b, ...cc]);
  const two = norm([...ab, ...bc, ...ac]);
  return { c, A, B, C, one, two, abc, s: sym(sym(A, B), C) };
}
function wrongH6(sz: readonly number[]): Wrong[] {
  const t = partsH6(sz);
  return [
    [`$${rosterTex(t.one)}$`, "세 집합에 모두 속하는 원소를 뺐다."],
    [
      `$${rosterTex(sym(t.A, t.B))}$`,
      "$A\\triangle B$만 구하고 $C$와의 연산을 빠뜨렸다.",
    ],
    [
      `$${rosterTex(norm([...t.two, ...t.abc]))}$`,
      "두 집합 이상에 속하는 원소를 모았다.",
    ],
    [
      `$${rosterTex(norm([...t.A, ...t.B, ...t.C]))}$`,
      "대칭차집합을 합집합으로 보았다.",
    ],
    [
      `$${rosterTex(norm([...t.one, ...t.two]))}$`,
      "세 집합에 모두 속하는 원소를 빼고 두 집합에만 속하는 원소를 넣었다.",
    ],
  ];
}
const canonKey = (sz: readonly number[]) => {
  const all = PERMS.map((p) => {
    const single = p.map((i) => sz[i]);
    // 두 집합의 칸은 빠진 집합으로 이름 붙인다: A∩B 는 C 가 빠짐(2) · B∩C 는 A(0) · A∩C 는 B(1)
    const pairByMissing = [sz[4], sz[5], sz[3]];
    const pair = p.map((i) => pairByMissing[i]);
    // 두 원 밖의 칸은 어느 답에도 들지 않아 열쇠에서 뺀다
    return [...single, ...pair, sz[6]].join("");
  });
  return all.sort()[0];
};

export const threeSymdiff = spec<A>({
  key: "three-symdiff",
  format: "객관식",
  difficulty: "심화하",
  title: "세 집합의 대칭차집합",
  ability: "understanding",
  plan: "원소마다 몇 개의 집합에 드는지 세고, △ 를 할 때마다 홀짝이 이어지는 것으로 (A△B)△C 를 홀수 개의 집합에 든 원소로 읽는다.",
  why: "세 집합에 모두 든 원소는 A△B 에서 빠졌다가 C 와의 △ 에서 다시 들어온다 — 짝수 개의 집합에 든 원소만 빠진다.",
  concepts: [6, 7],
  pre: [],
  bundle: "S",
  figure: { only: "세 원의 각 칸에 적힌 원소" },
  prompt:
    "두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 다음 그림은 전체집합 $U$의 세 부분집합 $A$, $B$, $C$의 각 칸에 속하는 원소를 모두 나타낸 것이다. 집합 $(A\\triangle B)\\triangle C$를 원소나열법으로 나타낸 것은?",
  args: [],
  more: {
    domain:
      "칸마다 원소 0 ~ 1 개(셋 다의 칸은 1 개, 두 원 밖은 0 ~ 2 개), 원소는 1 ~ 9",
    when: "한 집합에만의 칸 둘 이상 · 두 집합에만의 칸 둘 이상이 비지 않는다 · 오답 다섯이 서로 다르다.",
    branch: "두 집합에만의 칸이 둘 / 셋",
    load: "원소 아홉 이하",
    each: () => {
      const out: A[] = [];
      for (const a of [0, 1])
        for (const b of [0, 1])
          for (const c of [0, 1])
            for (const ab of [0, 1])
              for (const bc of [0, 1])
                for (const ac of [0, 1])
                  for (const abc of [1])
                    for (const o of [0, 1, 2])
                      out.push([a, b, c, ab, bc, ac, abc, o]);
      const h = (x: A) => x.reduce((s, v, i) => s + v * (i * 7 + 3), 0) % 13;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (...sz) => {
      if (sz[0] + sz[1] + sz[2] < 2) return "한 집합에만의 칸";
      if (sz[3] + sz[4] + sz[5] < 2) return "두 집합에만의 칸";
      const t = partsH6(sz);
      const ws = wrongH6(sz).map(([w]) => String(w));
      if (new Set([...ws, `$${rosterTex(t.s)}$`]).size !== 6)
        return "오답이 겹침";
      return false;
    },
    count: 10,
    twin: (...sz) => canonKey(sz),
    // 답을 정하는 원소(한 집합에만 · 두 집합에만 · 세 집합에 드는 원소)가 모두 같으면 칸의 모양이 달라도 같은 문항이다(검토 HC20207b 2).
    same: (...sz) => {
      const t = partsH6(sz);
      return [
        `H6:${canonKey(sz)}`,
        `H6e:${t.one.join()}|${t.two.join()}|${t.abc.join()}`,
      ];
    },
    audit: (...sz) => {
      const s = partsH6(sz).s.join();
      return (
        wrongH6(sz).some(([w]) => parseRoster(String(w))?.join() === s) &&
        "오답이 정답과 같다"
      );
    },
    // 묶음 S 의 바탕(두 집합의 △ 를 칸으로)만 하고 셋째 집합과의 △ 를 빠뜨린 답
    drop: (...sz) => {
      const t = partsH6(sz);
      return `$${rosterTex(sym(t.A, t.B))}$`;
    },
  },
  make(...sz) {
    const t = partsH6(sz);
    return {
      branch:
        sz[3] + sz[4] + sz[5] === 2
          ? "두 집합에만의 칸이 둘"
          : "두 집합에만의 칸이 셋",
      slots: [],
      answer: `$${rosterTex(t.s)}$`,
      wrong: wrongH6(sz),
      steps: [
        `그림에서 $A=${rosterTex(t.A)}$, $B=${rosterTex(t.B)}$, $C=${rosterTex(t.C)}$이다.`,
        `$A\\triangle B=${rosterTex(sym(t.A, t.B))}$이고, 이 집합과 $C$의 대칭차집합을 구하면 $(A\\triangle B)\\triangle C=${rosterTex(t.s)}$이다.`,
        `원소마다 보면 한 집합에만 속하는 ${listMath(t.one)}와 세 집합에 모두 속하는 ${listMath(t.abc)}가 남고, 두 집합에만 속하는 원소는 빠진다.`,
        `따라서 $(A\\triangle B)\\triangle C=${rosterTex(t.s)}$이다.`,
      ],
      figure: venn({
        universe: "U",
        sets: ["A", "B", "C"],
        // 좁은 칸(셋 다 · 두 집합에만)부터 자리를 잡는다
        cells: [6, 3, 4, 5, 0, 1, 2, 7].map((i) => ({
          in: KEYS[i] ? KEYS[i].split(",") : [],
          items: t.c[i].map(String),
        })),
      }),
    };
  },
  check(_slots, _form, choices, graph) {
    const read = graph.venn;
    need(!!read && read.sets.join() === "A,B,C", "세 원의 벤 그림이 아니다");
    // 원소마다 그 원소가 든 칸의 이름에서 집합의 수를 세어 홀수인 것만 모은다
    const odd: number[] = [];
    for (const [k, items] of Object.entries(read!.cells)) {
      const n = k ? k.split(",").length : 0;
      for (const v of items) if (n % 2 === 1) odd.push(Number(v));
    }
    odd.sort((x, y) => x - y);
    const ok = choices.filter((c) => parseRoster(c)?.join() === odd.join());
    need(ok.length === 1);
    return withGraph(res(ok[0]), {
      venn: {
        universe: "U",
        sets: read!.sets,
        cells: Object.entries(read!.cells).map(([k, items]) => ({
          in: k ? k.split(",") : [],
          items,
        })),
      },
    });
  },
});
