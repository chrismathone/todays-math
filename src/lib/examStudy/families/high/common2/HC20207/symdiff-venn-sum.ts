/**
 * HC20207 B4 — 네모(전체집합) 안 두 원의 벤다이어그램에서 A△B · (A△B)ᶜ · (A∪B)△B 의 원소의 합
 * (기본 단답형 · 묶음 S · 그림). X△Y=(X−Y)∪(Y−X) 를 발문에서 정한다.
 * 칸을 «어느 집합에 드는가»로 읽는다: A△B 는 A 에만 · B 에만 칸, (A△B)ᶜ 는 A∩B 칸과 두 원 밖, (A∪B)△B 는 A 에만 칸.
 *
 * 같은 문항: 수만 바꾼 그림 — 열쇠는 «묻는 집합 · 묻는 칸의 원소 수». 두 집합을 맞바꾼 그림도 같다.
 * 흔한 잘못(교집합을 넣음 · 한쪽 차집합만 · 원 밖 칸을 빠뜨림)은 늘 다른 합이다(원소는 모두 자연수 · 칸은 비지 않는다).
 */
import { E, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import { venn } from "../../venn";
import { listMath, rosterTex, sum, sumTex } from "./sets";

/** [묻는 집합, A 에만, A∩B, B 에만, 두 원 밖] — 칸은 «1,4» 꼴 */
type A = [number, string, string, string, string];
const nums = (s: string) => (s ? s.split(",").map(Number) : []);
const ASK = ["A\\triangle B", "(A\\triangle B)^{C}", "(A\\cup B)\\triangle B"];
const NAME = ["A△B", "(A△B)ᶜ", "(A∪B)△B"];
function regionB4(
  form: number,
  oa: string,
  ab: string,
  ob: string,
  out: string,
) {
  const [a, c, b, o] = [oa, ab, ob, out].map(nums);
  return [[...a, ...b], [...c, ...o], a][form].sort((x, y) => x - y);
}
/** 칸을 잘못 고른 합 — 교집합까지 넣음 · 원 밖을 빠뜨림 · (A∪B)△B 를 A△B 로 봄 */
function slipB4(
  form: number,
  oa: string,
  ab: string,
  ob: string,
  _out: string,
) {
  const [a, c, b] = [oa, ab, ob].map(nums);
  return [sum([...a, ...c, ...b]), sum(c), sum([...a, ...b])][form];
}
const keyB4 = (
  form: number,
  oa: string,
  ab: string,
  ob: string,
  out: string,
) => {
  const n = [oa, ab, ob, out].map((s) => nums(s).length);
  return form === 0
    ? `0:${[n[0], n[2]].sort().join()}`
    : form === 1
      ? `1:${n[1]}:${n[3]}`
      : `2:${n[0]}`;
};
const PLAN: readonly A[] = [
  [0, "2,5", "3", "4,7", "1,6"],
  [0, "1,6,8", "2,4", "3", "5,9"],
  [0, "4,9", "1,6", "2,8,10", "3"],
  [0, "3", "5,8", "1,2,6", "4,7"],
  [1, "3,8", "2,4", "5,6", "1"],
  // 원 밖의 원소는 둘까지 — 셋이면 이름표 A 밑에 붙어 A 의 원소처럼 읽힌다(검토 HC20207a 가-4 · 38 과 45)
  [1, "2,7", "5,9", "1", "3,6"],
  [1, "1,5", "4", "3,7", "2,8"],
  [1, "6", "1,3,7", "2,5", "4,8"],
  [2, "1,7", "3", "2,5", "4"],
  [2, "4,6,9", "1,8", "3", "2,7"],
  [2, "2,6", "5", "1,7", "3,9"],
  [2, "3,5,8,10", "6", "4", "1,7"],
];

export const symdiffVennSum = spec<A>({
  key: "symdiff-venn-sum",
  format: "단답형",
  difficulty: "기본",
  title: "벤다이어그램의 칸으로 구한 대칭차집합의 원소의 합",
  ability: "understanding",
  plan: "묻는 집합이 벤다이어그램의 어느 칸인지 정의대로 정하고, 그 칸의 원소를 모아 더한다.",
  why: "대칭차집합은 두 집합 가운데 어느 한쪽에만 있는 칸이다 — 두 집합에 모두 있는 칸은 들지 않는다.",
  concepts: [6, 7],
  pre: [],
  bundle: "S",
  figure: { only: "네모 안 두 원의 각 칸에 적힌 원소" },
  prompt: ASK.map(
    (a) =>
      `두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 그림과 같이 전체집합 $U$의 두 부분집합 $A$, $B$를 벤다이어그램으로 나타냈을 때, 집합 $${a}$의 모든 원소의 합을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "원소 1 ~ 10, 칸마다 하나 ~ 넷",
    when: "네 칸이 모두 비지 않는다 · 칸을 잘못 고른 합이 정답과 다르다.",
    branch: "A△B / (A△B)ᶜ / (A∪B)△B",
    load: "원소 열 이하",
    each: () => PLAN,
    test: (form, oa, ab, ob, out) => {
      const all = [oa, ab, ob, out].flatMap(nums);
      if (new Set(all).size !== all.length) return "원소가 겹침";
      if (![oa, ab, ob, out].every((s) => nums(s).length)) return "빈 칸";
      if (nums(out).length > 2) return "원 밖의 원소가 셋 이상";
      // 칸을 거꾸로 골라(구하는 집합의 여집합) 더해도 같으면 칸을 읽지 않아도 맞는다(검토 HC20207a 가-4 · 44)
      if (2 * sum(regionB4(form, oa, ab, ob, out)) === sum(all))
        return "여집합의 합과 같음";
      return (
        slipB4(form, oa, ab, ob, out) ===
          sum(regionB4(form, oa, ab, ob, out)) && "칸을 잘못 골라도 같음"
      );
    },
    count: 10,
    twin: (form, oa, ab, ob, out) => keyB4(form, oa, ab, ob, out),
    same: (form, oa, ab, ob, out) => [`S:venn:${keyB4(form, oa, ab, ob, out)}`],
    drop: (form, oa, ab, ob, out) => slipB4(form, oa, ab, ob, out),
  },
  make(form, oa, ab, ob, out) {
    const [a, c, b, o] = [oa, ab, ob, out].map(nums);
    const r = regionB4(form, oa, ab, ob, out);
    const A0 = [...a, ...c].sort((x, y) => x - y);
    const B0 = [...c, ...b].sort((x, y) => x - y);
    const s = [...a, ...b].sort((x, y) => x - y);
    const lines = [
      [
        `$A-B=${rosterTex(a)}$, $B-A=${rosterTex(b)}$이므로 $A\\triangle B=${rosterTex(s)}$이다.`,
      ],
      [
        `$A-B=${rosterTex(a)}$, $B-A=${rosterTex(b)}$이므로 $A\\triangle B=${rosterTex(s)}$이다.`,
        `$(A\\triangle B)^{C}$은 $U$의 원소 가운데 $A\\triangle B$에 속하지 않는 것, 곧 두 집합에 모두 있는 칸과 두 원 밖 칸의 원소 ${listMath(r)}의 집합이다.`,
      ],
      [
        `$A\\cup B=${rosterTex([...A0, ...b].sort((x, y) => x - y))}$이다. $(A\\cup B)-B=${rosterTex(a)}$이고, $B$의 원소는 모두 $A\\cup B$에 속하므로 $B-(A\\cup B)=\\varnothing$이다.`,
        `따라서 $(A\\cup B)\\triangle B=${rosterTex(a)}$이다.`,
      ],
    ][form];
    return {
      branch: NAME[form],
      form,
      slots: [],
      answer: `$${sum(r)}$`,
      steps: [
        `그림에서 $A=${rosterTex(A0)}$, $B=${rosterTex(B0)}$이다.`,
        ...lines,
        `구하는 합은 $${sumTex(r)}=${sum(r)}$이다.`,
      ],
      figure: venn({
        universe: "U",
        sets: ["A", "B"],
        layout: "meet",
        cells: [
          { in: ["A"], items: a.map(String) },
          { in: ["A", "B"], items: c.map(String) },
          { in: ["B"], items: b.map(String) },
          { in: [], items: o.map(String) },
        ],
      }),
    };
  },
  check(_slots, form, _choices, graph) {
    const read = graph.venn;
    need(
      !!read &&
        read.universe === "U" &&
        read.sets.join() === "A,B" &&
        read.layout === "meet",
      "네모 안 두 원이 아니다",
    );
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const U = ["A", "A,B", "B", ""].flatMap(cell);
    need(U.every(Number.isInteger) && new Set(U).size === U.length);
    const inA = new Set([...cell("A"), ...cell("A,B")]);
    const inB = new Set([...cell("A,B"), ...cell("B")]);
    // 원소마다 정의대로 판정한다(칸의 이름을 쓰지 않는다)
    const symOf = (
      p: (x: number) => boolean,
      q: (x: number) => boolean,
      x: number,
    ) => p(x) !== q(x);
    const a = (x: number) => inA.has(x);
    const b = (x: number) => inB.has(x);
    const keep = U.filter((x) =>
      form === 0
        ? symOf(a, b, x)
        : form === 1
          ? !symOf(a, b, x)
          : symOf((y) => a(y) || b(y), b, x),
    ).sort((x, y) => x - y);
    need(keep.length > 0);
    return withGraph(
      res(
        keep.reduce((s, x) => s + x, 0),
        [E(keep.join("+"))],
      ),
      {
        venn: {
          universe: "U",
          sets: read!.sets,
          layout: "meet",
          cells: Object.entries(read!.cells).map(([k, items]) => ({
            in: k ? k.split(",") : [],
            items,
          })),
        },
      },
    );
  },
});
