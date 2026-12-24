/**
 * HC20203 B1 — 집합을 원소로 갖는 집합 A 에 대해 «X∈A» · «X⊂A» 다섯 문장 가운데 옳은(옳지 않은) 것(기본 객관식 · 묶음 E).
 * 참 · 거짓은 자료구조로 계산하고(`statements.ts`), 오답 문장마다 그 참 · 거짓을 거꾸로 믿게 하는 생각을 적는다.
 *
 * 같은 문항: 수의 이름만 바꾼 집합, 옳은 것과 옳지 않은 것을 뒤집은 것은 한 문항이다 — 열쇠는 집합의 꼴(`shapeKey`).
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { elKey, isIn, isSub, readSet } from "./read";
import { elTex, setTex, type El } from "./sets";
import { SHAPES, shapeKey, spread, statementsOf } from "./statements";

/** [집합의 차례, 묻는 것(0 옳은 것 · 1 옳지 않은 것)] */
type A = [number, number];
// 5번(\{2, \{1\}, \{2, 3\}\}) · 1번 · 7번의 집합은 어려운 문장을 정답으로 하면 수 하나를 바꾸어도 정답이 같아 변조를
// 못 가린다 — 그래서 3번과 9번의 집합에 쓴다
const STRICT_SETS = ["\\{1, \\{2\\}, \\{1, 2\\}\\}", "\\{1, \\varnothing, \\{2\\}, \\{1, 2\\}\\}"];
/** 검토가 고른 두 집합에서 쓸 «어려운 문장»의 차례 — 수 하나를 바꾸어도 정답이 같은 문장은 건너뛴다 */
function strictPick(i: number, ask: number): number {
  for (let k = 0; k < 6; k += 1) {
    const c = choose(i, ask, k);
    if (!c) return 0;
    if (!fragile(i, ask, k)) return k;
  }
  return 0;
}
function choose(i: number, ask: number, k: number = ask === 0 && STRICT_SETS.includes(setTex(SHAPES[i])) ? strictPick(i, ask) : 0) {
  const all = statementsOf(SHAPES[i]);
  const want = ask === 0;
  const answers = all.filter((s) => s.truth === want);
  const others = all.filter((s) => s.truth !== want);
  if (!answers.length || others.length < 4) return undefined;
  // 옳은 것을 고르는 문항의 절반은 집합인 원소나 공집합이 든 문장을 정답으로 한다 — 가장 쉬운 문장(수 하나의 ∈)만
  // 고르면 맞는 일이 없게
  const hard = answers.find((s) => /\\\{|varnothing/.test(s.tex.replace(/\\subset A\$$|\\in A\$$/, "")));
  // 재검토 10: 앞의 규칙은 «\{1\}\subset A» 도 어려운 문장으로 쳐서, 옳은 것을 고르는 다섯 문항의 정답이 모두 수 하나의
  // ∈ · ⊂ 였다. 검토가 고른 두 집합(3번, 그리고 5번 대신 9번)은 집합이 원소인 ∈ 나 집합을 원소로 갖는 집합의 ⊂ 를 정답으로 한다.
  // 나머지 문항은 글자까지 그대로 두려고 두 집합에만 쓴다.
  const stricts = answers.filter((s) => {
    const m = /^\$(.+)\\(in|subset) A\$$/.exec(s.tex);
    if (!m) return false;
    return m[2] === "in" ? m[1].startsWith("\\{") : /^\\\{.*(\\\{|\\varnothing)/.test(m[1]);
  });
  const strict = stricts[k];
  const named = ask === 0 && STRICT_SETS.includes(setTex(SHAPES[i])) && strict;
  const answer = named ? strict : ask === 0 && i % 2 === 0 && hard ? hard : answers[0];
  return { answer, wrong: spread(others, 4) };
}
/** ⊂ 를 «원소인가»로 읽은 풀이(묶음 E 의 바탕 판단만)에서 묻는 쪽에 드는 문장 */
function naiveHits(i: number, ask: number) {
  const c = choose(i, ask)!;
  const a = readSet(setTex(SHAPES[i]));
  return [c.answer, ...c.wrong].filter((s) => {
    const m = /^\$(.+)\\(in|subset) A\$$/.exec(s.tex)!;
    return isIn(elKey(m[1]), a) === (ask === 0);
  });
}
const numsOf = (tex: string) => (tex.match(/\d+/g) ?? []).map(Number);
/**
 * 집합의 수 하나를 1 늘려도 같은 보기가 유일한 정답으로 남고, 바뀐 집합의 수가 모두 해설에 이미 있는가.
 * 그러면 해설이 그 발문을 가려내지 못한다 — 이런 집합은 쓰지 않는다.
 */
function fragile(i: number, ask: number, k?: number): boolean {
  const c = (k === undefined ? choose(i, ask) : choose(i, ask, k))!;
  const tex = setTex(SHAPES[i]);
  const all = [c.answer, ...c.wrong];
  const seen = new Set([...numsOf(tex), ...all.flatMap((s) => numsOf(s.tex))]);
  for (const m of tex.matchAll(/\d+/g)) {
    const t = tex.slice(0, m.index) + String(Number(m[0]) + 1) + tex.slice(m.index! + m[0].length);
    if ([...t.matchAll(/\\\{([^{}\\]*)\\\}/g)].some(([, x]) => new Set(x.split(",").map((y) => y.trim())).size !== x.split(",").length)) continue;
    const a = readSet(t);
    const hits = all.filter((s) => {
      const k = /^\$(.+)\\(in|subset) A\$$/.exec(s.tex)!;
      const truth = k[2] === "in" ? isIn(elKey(k[1]), a) : isSub(k[1], a);
      return truth === (ask === 0);
    });
    if (hits.length === 1 && hits[0].tex === c.answer.tex && numsOf(t).every((v) => seen.has(v))) return true;
  }
  return false;
}
/** 문장 하나의 판정(해설) — H6 도 쓴다 */
export function judge(tex: string, a: ReturnType<typeof readSet>): string {
  const m = /^\$(.+)\\(in|subset) A\$$/.exec(tex)!;
  const x = m[1];
  if (m[2] === "in")
    return isIn(elKey(x), a)
      ? `$A$의 원소로 $${x}$ 자체가 적혀 있으므로 ${tex}는 옳다.`
      : `$A$의 원소로 $${x}$ 자체는 적혀 있지 않으므로 ${tex}는 옳지 않다.`;
  if (!readSet(x).items.length)
    return `공집합은 모든 집합의 부분집합이므로 ${tex}는 옳다.`;
  return isSub(x, a)
    ? `$${x}$의 원소가 모두 $A$의 원소이므로 ${tex}는 옳다.`
    : `$${x}$의 원소 가운데 $A$의 원소가 아닌 것이 있으므로 ${tex}는 옳지 않다.`;
}

export const elementOrSubset = spec<A>({
  key: "element-or-subset",
  format: "객관식",
  difficulty: "기본",
  title: "원소와 부분집합의 구별",
  ability: "understanding",
  plan: "A 의 원소를 하나씩 확인하고, ∈ 는 원소인지, ⊂ 는 그 집합의 원소가 모두 A 의 원소인지로 판단한다.",
  why: "집합이 원소로 들어 있는 집합에서 원소와 부분집합을 구별해 다섯 문장을 판단한다.",
  concepts: [1, 4, 5],
  pre: [],
  bundle: "E",
  prompt: [
    "집합 $A=@$에 대하여 다음 중 옳은 것은?",
    "집합 $A=@$에 대하여 다음 중 옳지 않은 것은?",
  ],
  args: [],
  more: {
    domain: "원소가 셋 · 넷이고 수와 집합(공집합 포함)이 섞인 집합 열여덟",
    when: "묻는 쪽(옳은 · 옳지 않은)의 문장이 하나 이상, 다른 쪽이 넷 이상",
    branch: "옳은 것 / 옳지 않은 것",
    load: "문장 다섯",
    each: () => {
      const out: A[] = [];
      SHAPES.forEach((_, i) => out.push([i, i % 2], [i, 1 - (i % 2)]));
      return out;
    },
    test: (i, ask) => {
      const c = choose(i, ask);
      if (!c) return "문장이 모자람";
      const h = naiveHits(i, ask);
      if (h.length === 1 && h[0].tex === c.answer.tex) return "⊂ 를 원소로 읽어도 정답이 하나로 남음";
      return fragile(i, ask) && "수 하나를 바꾸어도 정답이 같음";
    },
    count: 10,
    twin: (i) => shapeKey(SHAPES[i]),
    same: (i) => [`E:${shapeKey(SHAPES[i])}`],
    // 묶음 E 의 바탕 판단(∈ 는 원소인지) — ⊂ 를 «원소이면 부분집합»으로 읽은 풀이의 답
    drop: (i, ask) => {
      const h = naiveHits(i, ask);
      return h.length === 1 ? h[0].tex : `정답 ${h.length}개`;
    },
    audit: (i, ask) => {
      const c = choose(i, ask)!;
      return (
        c.wrong.some((w) => w.truth === c.answer.truth) && "오답의 참 · 거짓이 정답과 같다"
      );
    },
  },
  make(i, ask) {
    const c = choose(i, ask)!;
    const a = readSet(setTex(SHAPES[i]));
    const all = [...c.wrong, c.answer];
    return {
      branch: ask ? "옳지 않은 것" : "옳은 것",
      form: ask,
      slots: [setTex(SHAPES[i])],
      answer: c.answer.tex,
      wrong: c.wrong.map((w): Wrong => [w.tex, w.why]),
      steps: [
        `$A$의 원소는 ${SHAPES[i].set.map((e) => `$${elTex(e)}$`).join(", ")}이다.${SHAPES[i].set
          .filter((e) => typeof e === "object" && e.set.length)
          .map((e) => ` 원소인 집합 $${elTex(e)}$의 원소는 ${(e as { set: El[] }).set.map((x) => `$${elTex(x)}$`).join(", ")}이다.`)
          .join("")}`,
        all.map((s) => judge(s.tex, a)).join(" "),
        `따라서 ${ask ? "옳지 않은" : "옳은"} 것은 ${c.answer.tex}이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    const a = readSet(slots[0]);
    need(a.s.length >= 3);
    // 한 집합 안에 같은 원소를 두 번 적지 않았다(«\{2, 2\}» 꼴)
    for (const [, inner] of slots[0].matchAll(/\\\{([^{}\\]*)\\\}/g)) {
      const xs = inner.split(",").map((t) => t.trim());
      need(new Set(xs).size === xs.length, "같은 원소를 두 번 적었다");
    }
    const numbers = [...new Set((slots[0].match(/-?\d+/g) ?? []).map(Number))];
    const ok = choices.filter((ch) => {
      const m = /^\$(.+)\\(in|subset) A\$$/.exec(ch.trim());
      need(!!m, "보기를 읽을 수 없습니다.");
      const truth =
        m![2] === "in" ? isIn(elKey(m![1]), a) : isSub(m![1], a);
      return form ? !truth : truth;
    });
    need(ok.length === 1);
    // 원소로 적힌 수는 모두 해설의 나열에 있어야 한다(원소를 바꾼 발문을 잡는다)
    return res(ok[0], numbers);
  },
});
