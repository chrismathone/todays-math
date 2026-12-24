/**
 * HC20203 A2 — 원 B 가 원 A 안에 든 벤다이어그램에서 ∈ · ⊂ 문장의 옳고 그름(기본 객관식 · 묶음 V · 그림).
 * 그림에서 B 의 원소와 A 에만 있는 원소를 읽고, B⊂A 임을 써서 다섯 문장을 판단한다. 원소는 그림에만 있다.
 *
 * 같은 문항: 원소의 이름만 바꾼 그림, 옳은 것과 옳지 않은 것을 뒤집은 것 — 열쇠는 «칸의 원소 수 · 정답 문장의 꼴».
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec, type Wrong } from "../../spec";
import { venn } from "../../venn";

/** [A 에만 있는 원소(«5,7» 꼴), B 의 원소, 묻는 것(0 옳은 것 · 1 옳지 않은 것), 정답 문장의 꼴] */
type A = [string, string, number, number];
const nums = (s: string) => s.split(",").map(Number);
type St = { tex: string; truth: boolean; kind: number; why: string };
/** 문장 후보 — 꼴마다 하나 */
function pool(onlyA: number[], inB: number[]): St[] {
  const [x, x2] = inB;
  const y = onlyA[0];
  return [
    { tex: `$${x}\\in A$`, truth: true, kind: 0, why: `$${x}$는 원 $B$ 안에 있으므로 $A$의 원소가 아니라고 보았다.` },
    { tex: `$\\{${x}, ${x2}\\}\\subset A$`, truth: true, kind: 1, why: `두 원소가 원 $A$에만 있는 칸에 없어 $A$의 부분집합이 아니라고 보았다.` },
    { tex: "$B\\subset A$", truth: true, kind: 2, why: "안쪽 원과 바깥쪽 원의 포함관계를 거꾸로 읽었다." },
    { tex: `$\\{${x}\\}\\subset B$`, truth: true, kind: 3, why: `$${x}\\in B$이므로 $\\{${x}\\}\\subset B$는 아니라고 보았다.` },
    { tex: `$${y}\\in B$`, truth: false, kind: 4, why: `$A$의 원소는 모두 $B$의 원소라고 보아 포함관계를 거꾸로 읽었다.` },
    { tex: `$\\{${Math.min(x, y)}, ${Math.max(x, y)}\\}\\subset B$`, truth: false, kind: 5, why: `$${x}\\in B$만 보고 $${y}$도 $B$의 원소라고 보았다.` },
    { tex: "$A\\subset B$", truth: false, kind: 6, why: "안쪽 원과 바깥쪽 원의 포함관계를 거꾸로 읽었다." },
    { tex: `$\\{${x}\\}\\in A$`, truth: false, kind: 7, why: `$${x}\\in A$이므로 $\\{${x}\\}\\in A$라고 보았다.` },
    { tex: `$${x}\\notin A$`, truth: false, kind: 8, why: `$${x}$는 원 $B$ 안에 있으므로 $A$의 원소가 아니라고 보았다.` },
  ];
}
function choose(sa: string, sb: string, ask: number, kind: number) {
  const p = pool(nums(sa), nums(sb));
  const answer = p.find((s) => s.kind === kind);
  if (!answer || answer.truth !== (ask === 0)) return undefined;
  // 같은 생각에서 나온 두 문장(2 와 6, 0 과 8)은 함께 두지 않는다
  const twinOf: Record<number, number> = { 2: 6, 6: 2, 0: 8, 8: 0 };
  const others = p.filter((s) => s.truth !== answer.truth && s.kind !== twinOf[kind]);
  const wrong: St[] = [];
  for (const s of others)
    if (wrong.length < 4 && !wrong.some((w) => twinOf[w.kind] === s.kind)) wrong.push(s);
  return wrong.length === 4 ? { answer, wrong } : undefined;
}
const PLAN: readonly A[] = [
  ["5,7", "1,3", 0, 1],
  ["2,6,8", "4,9", 1, 5],
  ["3,9", "1,2,6", 0, 3],
  ["1,4", "5,7,8", 1, 4],
  ["6,7,9", "2,3", 0, 0],
  ["2,5", "3,4,7", 1, 7],
  ["8,9", "1,5,6", 0, 2],
  ["1,2,3", "4,6", 1, 8],
  ["4,7,8", "3,5,9", 0, 1],
  ["5,6", "2,8", 1, 6],
  ["3,5", "6,7,9", 0, 3],
  ["1,8", "2,4,5", 1, 5],
];
const elems = (sa: string, sb: string) => [...nums(sa), ...nums(sb)].sort((p, q) => p - q);

export const vennNested = spec<A>({
  key: "venn-nested",
  format: "객관식",
  difficulty: "기본",
  title: "안에 든 원의 벤다이어그램과 포함관계",
  ability: "understanding",
  plan: "그림에서 B 의 원소와 A 에만 있는 원소를 읽고, B 의 원은 A 의 원 안에 있으므로 B⊂A 임을 써서 문장을 판단한다.",
  why: "벤다이어그램의 자리에서 두 집합의 원소와 포함관계를 읽고, ∈ 와 ⊂ 를 구별해 판단한다.",
  concepts: [1, 4],
  pre: [],
  bundle: "V",
  figure: { only: "두 원의 각 칸에 적힌 원소" },
  prompt: [
    "그림과 같이 벤다이어그램으로 나타낸 두 집합 $A$, $B$에 대하여 다음 중 옳은 것은?",
    "그림과 같이 벤다이어그램으로 나타낸 두 집합 $A$, $B$에 대하여 다음 중 옳지 않은 것은?",
  ],
  args: [],
  more: {
    domain: "원소 1 ~ 9, B 에 둘 · 셋, A 에만 둘 · 셋",
    when: "정답 문장 하나와, 그와 참 · 거짓이 다른 꼴의 문장 넷(같은 생각에서 나온 두 문장은 함께 두지 않는다)",
    branch: "옳은 것 / 옳지 않은 것",
    load: "원소 여섯 이하",
    each: () => PLAN,
    test: (sa, sb, ask, kind) => !choose(sa, sb, ask, kind) && "문장이 모자람",
    count: 10,
    // 원소의 이름 · 수만 바꾼 그림은 같은 문항 — 정답 문장의 꼴 하나에 한 문항
    twin: (_sa, _sb, _ask, kind) => `${kind}`,
    same: (_sa, _sb, _ask, kind) => [`V:nested:${kind}`],
    // 묶음 V 의 바탕(그림의 원소 읽기)만 — 포함관계를 거꾸로(A⊂B) 읽은 풀이가 고르는 문장
    drop: (sa, sb, ask, kind) => {
      const c = choose(sa, sb, ask, kind)!;
      const flipped = [c.answer, ...c.wrong].filter((s) =>
        [2, 6, 4].includes(s.kind) ? !s.truth === (ask === 0) : s.truth === (ask === 0),
      );
      return flipped.length === 1 ? flipped[0].tex : `정답 ${flipped.length}개`;
    },
    audit: (sa, sb, ask, kind) => {
      const c = choose(sa, sb, ask, kind)!;
      return c.wrong.some((w) => w.truth === c.answer.truth) && "오답의 참 · 거짓이 정답과 같다";
    },
  },
  make(sa, sb, ask, kind) {
    const c = choose(sa, sb, ask, kind)!;
    const [onlyA, inB] = [nums(sa), nums(sb)];
    const list = (xs: number[]) => xs.map((v) => `$${v}$`).join(", ");
    return {
      branch: ask ? "옳지 않은 것" : "옳은 것",
      form: ask,
      slots: [],
      answer: c.answer.tex,
      wrong: c.wrong.map((w): Wrong => [w.tex, w.why]),
      steps: [
        `그림에서 $B$의 원소는 ${list(inB)}이고, $A$의 원소는 이것과 $A$에만 있는 ${list(onlyA)}를 합친 ${list(elems(sa, sb))}이다.`,
        "$B$의 원이 $A$의 원 안에 있으므로 $B$의 원소는 모두 $A$의 원소이고 $B\\subset A$이다.",
        [...c.wrong, c.answer]
          .map((s) => `${s.tex}${s.truth ? "는 옳다" : "는 옳지 않다"}.`)
          .join(" "),
        `따라서 ${ask ? "옳지 않은" : "옳은"} 것은 ${c.answer.tex}이다.`,
      ],
      figure: venn({
        sets: ["A", "B"],
        layout: "inside",
        cells: [
          { in: ["A"], items: onlyA.map(String) },
          { in: ["A", "B"], items: inB.map(String) },
        ],
      }),
    };
  },
  check(_slots, form, choices, graph) {
    const read = graph.venn;
    need(!!read && read.sets.join() === "A,B" && read.layout === "inside", "안에 든 두 원이 아니다");
    const cell = (k: string) => (read!.cells[k] ?? []).map(Number);
    const b = cell("A,B");
    const a = [...cell("A"), ...b];
    need(a.every(Number.isInteger) && b.length > 0);
    const sets: Record<string, number[]> = { A: a, B: b };
    const truth = (ch: string): boolean => {
      const t = ch.trim().replace(/^\$|\$$/g, "");
      let m = /^(-?\d+)\\(in|notin) ([AB])$/.exec(t);
      if (m) return sets[m[3]].includes(Number(m[1])) === (m[2] === "in");
      m = /^\\\{([\d, ]+)\\\}\\(subset|in) ([AB])$/.exec(t);
      if (m) {
        const xs = m[1].split(",").map(Number);
        return m[2] === "subset" ? xs.every((v) => sets[m![3]].includes(v)) : false;
      }
      m = /^([AB])\\subset ([AB])$/.exec(t);
      need(!!m, "보기를 읽을 수 없습니다.");
      return sets[m![1]].every((v) => sets[m![2]].includes(v));
    };
    const ok = choices.filter((ch) => truth(ch) === (form === 0));
    need(ok.length === 1);
    return withGraph(res(ok[0]), {
      venn: {
        sets: read!.sets,
        layout: "inside",
        cells: Object.entries(read!.cells).map(([k, items]) => ({ in: k ? k.split(",") : [], items })),
      },
    });
  },
});
