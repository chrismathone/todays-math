/**
 * HC20205 B4 — 네모(전체집합) 안 두 원의 벤다이어그램에서 A−B · (A∪B)ᶜ · Bᶜ 의 원소의 합(기본 단답형 · 묶음 V · 그림).
 * 칸을 «어느 집합에 드는가»로 읽어 묻는 집합이 어느 칸인지 정한다: A−B 는 A 에만, (A∪B)ᶜ 는 두 원 밖(네모 안),
 * Bᶜ 는 A 에만과 두 원 밖.
 *
 * 같은 문항: 수만 바꾼 그림 — 열쇠는 «묻는 집합 · 묻는 칸의 원소 수».
 * 흔한 잘못(A∩B 칸을 넣음 · 네모 안 원 밖 칸을 빠뜨림)은 늘 다른 합이 된다(원소는 모두 자연수).
 */
import { E, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import { venn } from "../../venn";
import { listMath, rosterTex, sum, sumTex } from "./sets";

/** [묻는 집합(0 A−B · 1 (A∪B)ᶜ · 2 Bᶜ), A 에만, A∩B, B 에만, 두 원 밖] — 칸은 «1,4» 꼴 */
type A = [number, string, string, string, string];
const nums = (s: string) => (s ? s.split(",").map(Number) : []);
const ASK = ["A-B", "(A\\cup B)^{C}", "B^{C}"];
const NAME = ["A−B", "(A∪B)ᶜ", "Bᶜ"];
function cellsOf(oa: string, ab: string, ob: string, out: string) {
  return { oa: nums(oa), ab: nums(ab), ob: nums(ob), out: nums(out) };
}
function regionB4(
  form: number,
  oa: string,
  ab: string,
  ob: string,
  out: string,
) {
  const c = cellsOf(oa, ab, ob, out);
  return [c.oa, c.out, [...c.oa, ...c.out]][form].sort((x, y) => x - y);
}
/** 묶음 V 의 바탕(칸 읽기)만 하고 묻는 칸을 잘못 고른 합 — A∩B 칸을 넣거나 원 밖 칸을 빠뜨림 */
function slipB4(form: number, oa: string, ab: string, ob: string, out: string) {
  const c = cellsOf(oa, ab, ob, out);
  // A−B → A 전체 · (A∪B)ᶜ → (A∩B)ᶜ 로 읽음 · Bᶜ → 원 밖 칸을 빠뜨림
  return [
    sum([...c.oa, ...c.ab]),
    sum([...c.oa, ...c.ob, ...c.out]),
    sum(c.oa),
  ][form];
}
/**
 * fix205a 7: 다른 흔한 잘못 — A 와 B 를 바꿈(A−B → B−A · Bᶜ → Aᶜ), A−B 대신 두 원 밖을 더함.
 * 이 값들도 정답과 달라야 한다.
 */
function swapsB4(
  form: number,
  oa: string,
  ab: string,
  ob: string,
  out: string,
) {
  const c = cellsOf(oa, ab, ob, out);
  return [[sum(c.ob), sum(c.out)], [], [sum([...c.ob, ...c.out])]][form];
}
/** 묻는 칸의 원소 수만 — 묻지 않는 칸의 수는 답에 닿지 않는다 */
const keyB4 = (form: number, oa: string, out: string) =>
  `${form}:${form === 1 ? 0 : nums(oa).length}:${form === 0 ? 0 : nums(out).length}`;
const PLAN: readonly A[] = [
  [0, "2,5", "3", "4,7", "1,8"],
  [0, "1,6,8", "2,4", "3", "5,7"],
  [0, "4,9", "1,6", "2,8", "3"],
  [1, "3,8", "2", "5,6", "1,4"],
  [1, "2,7", "5,9", "1", "3,6,8"],
  [1, "1,5", "4", "3,7", "2,8"],
  [2, "1,7", "3", "2,5", "4"],
  [2, "4", "1,8", "3,6", "2,5"],
  [2, "2,6", "5", "1,8", "3,9"],
  [2, "3,5,8", "6", "4", "1,7"],
  [2, "5,9", "2,3", "8", "4,6"],
];

export const vennRegionSum = spec<A>({
  key: "venn-region-sum",
  format: "단답형",
  difficulty: "기본",
  title: "벤다이어그램의 칸으로 구한 여집합 · 차집합의 원소의 합",
  ability: "understanding",
  plan: "묻는 집합이 벤다이어그램의 어느 칸인지 정하고, 그 칸의 원소를 모아 더한다.",
  why: "차집합은 A 에만 있는 칸, 여집합은 그 집합 밖이면서 전체집합 안인 칸이다 — 칸을 바르게 골라야 한다.",
  concepts: [1, 2, 3],
  pre: [],
  bundle: "V",
  figure: { only: "네모 안 두 원의 각 칸에 적힌 원소" },
  prompt: ASK.map(
    (a) =>
      `그림과 같이 전체집합 $U$의 두 부분집합 $A$, $B$를 벤다이어그램으로 나타냈을 때, 집합 $${a}$의 모든 원소의 합을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "원소 1 ~ 9, 칸마다 하나 ~ 셋",
    when: "묻는 칸과 A∩B 칸 · 원 밖 칸에 원소가 있다.",
    branch: "A−B / (A∪B)ᶜ / Bᶜ",
    load: "원소 아홉 이하",
    each: () => PLAN,
    test: (form, oa, ab, ob, out) => {
      const all = [oa, ab, ob, out].flatMap(nums);
      if (new Set(all).size !== all.length) return "원소가 겹침";
      if (![oa, ab, ob, out].every((s) => nums(s).length)) return "빈 칸";
      if (regionB4(form, oa, ab, ob, out).length < 2)
        return "묻는 칸의 원소가 적음";
      if (
        swapsB4(form, oa, ab, ob, out).includes(
          sum(regionB4(form, oa, ab, ob, out)),
        )
      )
        return "A 와 B 를 바꾸거나 원 밖을 더해도 같음";
      return (
        slipB4(form, oa, ab, ob, out) ===
          sum(regionB4(form, oa, ab, ob, out)) && "칸을 잘못 골라도 같음"
      );
    },
    count: 10,
    twin: (form, oa, _ab, _ob, out) => keyB4(form, oa, out),
    same: (form, oa, _ab, _ob, out) => [`V:region:${keyB4(form, oa, out)}`],
    drop: (form, oa, ab, ob, out) => slipB4(form, oa, ab, ob, out),
  },
  make(form, oa, ab, ob, out) {
    const c = cellsOf(oa, ab, ob, out);
    const r = regionB4(form, oa, ab, ob, out);
    const U = [...c.oa, ...c.ab, ...c.ob, ...c.out].sort((x, y) => x - y);
    const where = [
      "$A$에는 속하고 $B$에는 속하지 않는 원소, 곧 $A$에만 있는 칸의 원소",
      "$A$에도 $B$에도 속하지 않는 원소, 곧 두 원 밖이면서 네모 안에 있는 칸의 원소",
      "$U$의 원소 가운데 $B$에 속하지 않는 원소, 곧 $A$에만 있는 칸과 두 원 밖 칸의 원소",
    ][form];
    return {
      branch: NAME[form],
      form,
      slots: [],
      answer: `$${sum(r)}$`,
      steps: [
        `그림에서 $U=${rosterTex(U)}$, $A=${rosterTex([...c.oa, ...c.ab].sort((x, y) => x - y))}$, $B=${rosterTex([...c.ab, ...c.ob].sort((x, y) => x - y))}$이다.`,
        `${where}가 $${ASK[form]}$의 원소이고, 그 원소는 ${listMath(r)}이다.`,
        `곧 $${ASK[form]}=${rosterTex(r)}$이다.`,
        `따라서 모든 원소의 합은 $${sumTex(r)}=${sum(r)}$이다.`,
      ],
      figure: venn({
        universe: "U",
        sets: ["A", "B"],
        layout: "meet",
        cells: [
          { in: ["A"], items: c.oa.map(String) },
          { in: ["A", "B"], items: c.ab.map(String) },
          { in: ["B"], items: c.ob.map(String) },
          { in: [], items: c.out.map(String) },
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
    const keep = U.filter((x) =>
      form === 0
        ? inA.has(x) && !inB.has(x)
        : form === 1
          ? !inA.has(x) && !inB.has(x)
          : !inB.has(x),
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
