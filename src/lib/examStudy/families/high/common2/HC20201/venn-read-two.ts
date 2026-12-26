/**
 * HC20201 A1 — 두 원의 벤다이어그램에서 한 집합을 원소나열법으로 읽는다(응용 객관식 · 그림).
 * 두 원이 겹친 칸의 원소는 두 집합 모두의 원소다. 오답은 저마다 칸을 잘못 읽은 것(겹친 칸을 빠뜨림 · 겹친 칸만 ·
 * 다른 원 · 그림의 원소 전부 · 겹친 칸을 빼고 두 원의 나머지)을 그대로 모은 것이다.
 * 발문에는 칸의 원소가 없다 — 그림에서만 풀린다. 검산은 `graph.venn`으로 그림의 칸을 거꾸로 읽는다.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";
import { span } from "../sets/core";

/** [A 에만, 겹친 칸, B 에만, 묻는 것(0 A · 1 B)] */
type A = [number, number, number, number];
const NAMES = ["A", "B"];
/**
 * 칸마다의 원소 — 1 ~ 12 를 칸의 수로 정해지는 차례로 섞어 앞에서부터 나누어 준다(문항마다 원소가 다르고, 칸의
 * 원소가 이어진 수 덩어리가 되지 않는다). 같은 칸의 수면 늘 같은 원소다.
 */
export function cellsA1(p: number, q: number, r: number) {
  let seed = 7 + 31 * p + 17 * q + 11 * r;
  const next = () =>
    (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const order = span(1, 12)
    .map((v) => [next(), v] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
  const pick = (from: number, n: number) =>
    order.slice(from, from + n).sort((s, t) => s - t);
  return { onlyA: pick(0, p), both: pick(p, q), onlyB: pick(p + q, r) };
}
const tex = (xs: readonly number[]) =>
  `$\\{${[...xs].sort((s, t) => s - t).join(", ")}\\}$`;
/** 정답과 흔한 잘못 다섯(서로 다르고 정답과 다른 것만, 앞에서 넷) */
export function choicesA1(p: number, q: number, r: number, ask: number) {
  const { onlyA, both, onlyB } = cellsA1(p, q, r);
  const [mine, other] = ask ? [onlyB, onlyA] : [onlyA, onlyB];
  const right = tex([...mine, ...both]);
  const list: [string, string][] = [
    [
      tex(mine),
      `겹친 칸의 원소를 빠뜨리고 $${NAMES[ask]}$에만 속하는 칸만 읽었다.`,
    ],
    [tex(both), "겹친 칸만 그 집합의 원소로 보았다."],
    [tex([...other, ...both]), `$${NAMES[1 - ask]}$의 원을 읽었다.`],
    [tex([...onlyA, ...both, ...onlyB]), "그림에 있는 원소를 모두 적었다."],
    [tex([...mine, ...other]), "겹친 칸을 빼고 두 원의 나머지 칸을 읽었다."],
  ];
  const seen = new Set([right]);
  const wrongs = list.filter(([t]) => !seen.has(t) && !!seen.add(t));
  return { right, wrongs };
}

export const vennReadTwo = spec<A>({
  key: "venn-read-two",
  format: "객관식",
  // 한 집합의 원 안을 읽는 것뿐이라 기본(검토 13). 두 집합을 모두 읽어야 하는 응용 벤은 바탕의 그림 열쇠 뒤에.
  difficulty: "기본",
  title: "벤다이어그램을 보고 집합을 원소나열법으로 나타내기",
  ability: "understanding",
  plan: "구하는 집합의 원 안에 있는 칸을 모두 찾는다. 두 원이 겹친 칸도 그 원 안에 있다.",
  why: "두 원이 겹친 칸의 원소가 두 집합 모두의 원소임을 그림에서 읽어야 한다.",
  concepts: [5, 3],
  pre: [],
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt: [
    "그림과 같이 두 집합 $A$, $B$를 벤다이어그램으로 나타내었을 때, 집합 $@$를 원소나열법으로 바르게 나타낸 것은?",
  ],
  args: [],
  more: {
    domain:
      "A 에만 · 겹친 칸 · B 에만 의 원소는 각각 1 ~ 3 개, 모두 7 개 이하, 묻는 집합은 A 또는 B",
    when: "흔한 잘못 다섯 가운데 서로 다르고 정답과 다른 것이 넷 이상이다.",
    branch: "겹친 칸의 원소 1개 / 2개 / 3개",
    load: "원소 일곱 개 이하",
    each: () => {
      const out: A[] = [];
      for (const ask of [0, 1])
        for (const p of [1, 2, 3])
          for (const q of [1, 2, 3])
            for (const r of [1, 2, 3])
              if (p + q + r <= 7) out.push([p, q, r, ask]);
      return out;
    },
    test: (p, q, r, ask) =>
      choicesA1(p, q, r, ask).wrongs.length < 4 && "오답이 넷보다 적음",
    count: 10,
    // A, B 를 맞바꾸면 같은 문항 — 묻는 쪽을 앞으로 놓은 칸의 수가 열쇠
    twin: (p, q, r, ask) => (ask ? `${r},${q},${p}` : `${p},${q},${r}`),
    // 같은 그림(칸의 원소는 칸의 수로 정해진다)에서 A 와 B 를 하나씩 묻는 두 문항은 유형의 중복 검사(발문 + 그림 열쇠)가
    // 같은 문항으로 본다 — 그림 하나는 한 번만 쓴다.
    same: (p, q, r, ask) => [
      `venn2:${ask ? `${r},${q},${p}` : `${p},${q},${r}`}`,
      `venn2fig:${p},${q},${r}`,
    ],
    audit: (p, q, r, ask) => {
      const { onlyA, both, onlyB } = cellsA1(p, q, r);
      const { right, wrongs } = choicesA1(p, q, r, ask);
      // 정답은 묻는 원의 두 칸을 모은 것이고, 오답은 그 두 칸이 아니다.
      if (right !== tex(ask ? [...onlyB, ...both] : [...onlyA, ...both]))
        return "정답이 두 칸의 합이 아니다";
      return (
        wrongs.slice(0, 4).some(([t]) => t === right) && "오답이 정답과 같다"
      );
    },
  },
  make(p, q, r, ask) {
    const { onlyA, both, onlyB } = cellsA1(p, q, r);
    const { right, wrongs } = choicesA1(p, q, r, ask);
    const [name, mine] = [NAMES[ask], ask ? onlyB : onlyA];
    const words = (xs: readonly number[]) => xs.map((v) => `$${v}$`).join(", ");
    return {
      branch: `겹친 칸의 원소 ${q}개`,
      slots: [name],
      answer: right,
      steps: [
        `집합 $${name}$의 원 안에는 $${name}$에만 속하는 칸과 두 원이 겹친 칸이 있다.`,
        `$${name}$에만 속하는 칸의 원소는 ${words(mine)}이고, 두 원이 겹친 칸의 원소는 ${words(both)}이다.`,
        // «\}$» 뒤에 조사를 두지 않는다(조사를 정할 수 없다).
        `따라서 두 칸의 원소를 모두 모아 원소나열법으로 나타내면 다음과 같다.`,
        `$${name}=${right.slice(1, -1)}$`,
      ],
      wrong: wrongs.slice(0, 4).map(([t, why]): Wrong => [t, why]),
      figure: venn({
        sets: NAMES,
        cells: [
          { in: ["A"], items: onlyA.map(String) },
          { in: ["A", "B"], items: both.map(String) },
          { in: ["B"], items: onlyB.map(String) },
        ],
      }),
    };
  },
  check([name], _form, choices, graph) {
    need(NAMES.includes(name));
    const read = graph.venn;
    need(
      !!read && read.sets.join() === "A,B" && read.layout === "meet",
      "두 원이 만나는 벤 그림이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const [mine, both] = [cell(name), cell("A,B")];
    need([...mine, ...both].every(Number.isInteger) && both.length > 0);
    const want = `$\\{${[...mine, ...both].sort((s, t) => s - t).join(", ")}\\}$`;
    const ok = choices.filter((c) => c.trim() === want);
    need(ok.length === 1, "정답인 보기가 하나가 아니다");
    return withGraph(res(ok[0], [...both]), {
      venn: {
        sets: read!.sets,
        cells: Object.entries(read!.cells).map(([k, items]) => ({
          in: k ? k.split(",") : [],
          items,
        })),
      },
    });
  },
});
