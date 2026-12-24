/**
 * HC20203 H6 — 집합을 원소로 갖는 집합 A 에 대한 «X∈A» · «X⊂A» 문장 여섯 가운데 옳은 것의 개수(심화하 단답형 ·
 * 묶음 E). 다섯 가운데 하나를 고르는 B1 과 달리 문장마다 참 · 거짓을 모두 가려야 한다 — 하나라도 틀리면 개수가 틀린다.
 *
 * 같은 문항: B1 과 같은 열쇠(집합의 꼴 `E:…`)를 써서, B1 에 쓴 집합은 다시 쓰지 않는다.
 * 묶음 E 의 바탕 판단(∈ 는 원소인지)만 쓴 풀이 — ⊂ 를 «원소인가»로 읽은 개수 — 는 정답과 다르다(`test`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { judge } from "./element-or-subset";
import { elKey, isIn, isSub, readSet } from "./read";
import { EMPTY, elTex, setOf, setTex, type El, type SetV } from "./sets";
import { SHAPES as BASE, shapeKey, spread, statementsOf, type Statement } from "./statements";

/** [집합의 차례] */
type A = [number];
const S = (...xs: El[]): SetV => setOf(xs);
/**
 * B1 의 열여덟 뒤에 이 유형만 쓰는 꼴을 더한다(B1 의 목록은 그대로 — 이미 낸 문항이 바뀌지 않게). 같은 꼴은
 * 열쇠 `E:` 로 B1 과 함께 견주므로 겹쳐 쓰이지 않는다.
 */
const SHAPES: readonly SetV[] = [
  ...BASE,
  S(EMPTY, 1, S(1), S(1, 2)),
  S(EMPTY, S(1), S(1, 2)),
  S(1, S(EMPTY), S(1)),
  S(1, 2, S(1, 2), EMPTY),
  S(EMPTY, 2, S(1, 2), 3),
  S(1, 3, S(1), S(2, 3)),
  S(2, S(2), S(1, 2), 4),
  S(EMPTY, S(EMPTY), S(1), 1),
  S(1, 2, S(2), S(EMPTY)),
  S(3, S(1, 3), S(2), EMPTY),
  S(1, S(1, 2), S(2, 3), 3),
  S(S(EMPTY), S(1), 1, 2),
  S(EMPTY, 1, 2, S(1)),
  S(2, S(EMPTY), S(2)),
  S(1, S(1), EMPTY, 3),
  S(S(1, 2), 1, EMPTY),
  S(3, S(3), S(1, 3), 1),
];
const MARKS = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ"];
const strip = (tex: string) => tex.replace(/^\$|\$$/g, "");
/** 문장 여섯 — 꼴이 고르게 고른 뒤, 참과 거짓이 몰리지 않게 섞는다 */
function pick(i: number): Statement[] | undefined {
  const all = statementsOf(SHAPES[i]);
  if (all.length < 6) return undefined;
  const yes = spread(all.filter((s) => s.truth), 6);
  const no = spread(all.filter((s) => !s.truth), 6);
  // 옳은 것의 수를 집합마다 둘 · 셋 · 넷으로 돌려 가며 맞춘다(되지 않으면 다음 수)
  const want = [2, 3, 4].map((_, k) => 2 + ((i + k) % 3)).find((n) => yes.length >= n && no.length >= 6 - n);
  if (want === undefined) return undefined;
  const t = yes.slice(0, want);
  const f = no.slice(0, 6 - want);
  const out: Statement[] = [];
  while (t.length || f.length) {
    const a = (out.length + i) % 2 ? f.shift() : t.shift();
    out.push(a ?? (t.shift() ?? f.shift())!);
  }
  return out;
}
/** ⊂ 를 «원소인가»로 읽은 풀이의 개수 */
function naive(i: number): number {
  const a = readSet(setTex(SHAPES[i]));
  return pick(i)!.filter((s) => {
    const m = /^\$(.+)\\(in|subset) A\$$/.exec(s.tex)!;
    return isIn(elKey(m[1]), a);
  }).length;
}
const numsOf = (tex: string) => (tex.match(/\d+/g) ?? []).map(Number);
/** 집합의 수 하나를 1 늘려도 문장마다의 참 · 거짓이 그대로이고 바뀐 수가 해설에 이미 있는가 */
function fragile(i: number): boolean {
  const six = pick(i)!;
  const tex = setTex(SHAPES[i]);
  // 해설에 적히는 수: 집합 · 문장의 수와, 끝줄의 개수(∈ 꼴 · ⊂ 꼴 · 모두)
  const t = six.filter((s) => s.truth);
  const inT = t.filter((s) => s.tex.includes("\\in")).length;
  const seen = new Set([...numsOf(tex), ...six.flatMap((s) => numsOf(s.tex)), inT, t.length - inT, t.length]);
  for (const m of tex.matchAll(/\d+/g)) {
    const t = tex.slice(0, m.index) + String(Number(m[0]) + 1) + tex.slice(m.index! + m[0].length);
    if ([...t.matchAll(/\\\{([^{}\\]*)\\\}/g)].some(([, x]) => new Set(x.split(",").map((y) => y.trim())).size !== x.split(",").length)) continue;
    const a = readSet(t);
    const same = six.every((s) => {
      const k = /^\$(.+)\\(in|subset) A\$$/.exec(s.tex)!;
      return (k[2] === "in" ? isIn(elKey(k[1]), a) : isSub(k[1], a)) === s.truth;
    });
    if (same && numsOf(t).every((v) => seen.has(v))) return true;
  }
  return false;
}

export const elementSubsetCount = spec<A>({
  key: "element-subset-count",
  format: "단답형",
  difficulty: "심화하",
  title: "원소와 부분집합 — 옳은 문장의 개수",
  ability: "understanding",
  plan: "A 의 원소를 하나씩 적고, 문장마다 ∈ 는 그것 자체가 원소로 적혀 있는지, ⊂ 는 그 집합의 원소가 모두 A 의 원소인지로 가린다.",
  why: "집합이 원소로 든 집합에서 원소와 부분집합을 여섯 번 모두 바르게 가려야 개수가 맞는다 — 하나를 고르는 것과 달리 지울 수 있는 보기가 없다.",
  concepts: [1, 4, 5],
  pre: [],
  bundle: "E",
  idle: {
    slots: [1, 2, 3, 4, 5, 6],
    why: "문장의 수를 바꾸면 다른 문장이 되고, 참 · 거짓이 같은 문장으로 바뀌면 개수도 같다. 문장마다의 판정은 해설에 적혀 있다.",
  },
  prompt:
    "집합 $A=@$에 대하여 <보기>에서 옳은 것의 개수를 구하시오.\n\n<보기>\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$\nㄹ. $@$\nㅁ. $@$\nㅂ. $@$",
  args: [],
  more: {
    domain: "원소가 셋 · 넷이고 수와 집합(공집합 포함)이 섞인 집합(B1 과 같은 열여덟 — B1 이 쓰지 않은 것)",
    when: "문장이 여섯 이상이고 옳은 것이 둘 ~ 넷. ⊂ 를 «원소인가»로 읽은 개수가 정답과 다르다. 집합의 수 하나를 바꾸면 어느 문장의 참 · 거짓이 바뀐다.",
    branch: "옳은 것이 둘 / 셋 / 넷",
    load: "문장 여섯",
    each: () => SHAPES.map((_, i) => [i] as A),
    test: (i) => {
      const six = pick(i);
      if (!six) return "문장이 모자람";
      const t = six.filter((s) => s.truth).length;
      if (t < 2 || t > 4) return "옳은 것의 수";
      if (naive(i) === t) return "⊂ 를 원소로 읽어도 개수가 같음";
      return fragile(i) && "수 하나를 바꾸어도 참 · 거짓이 같음";
    },
    // 옳은 것의 수가 셋뿐이라(같은 답은 셋에 하나까지) 여섯이 넘으면 같은 답이 몰린다
    count: 6,
    twin: (i) => shapeKey(SHAPES[i]),
    same: (i) => [`E:${shapeKey(SHAPES[i])}`],
    // 묶음 E 의 바탕 판단(∈ 는 원소인지)만 — ⊂ 를 «원소인가»로 읽은 개수
    drop: (i) => naive(i),
  },
  make(i) {
    const six = pick(i)!;
    const a = readSet(setTex(SHAPES[i]));
    const ok = six.map((s, k) => [s, MARKS[k]] as const).filter(([s]) => s.truth);
    const inT = ok.filter(([s]) => s.tex.includes("\\in")).length;
    const subT = ok.length - inT;
    return {
      branch: ["옳은 것이 둘", "옳은 것이 셋", "옳은 것이 넷"][ok.length - 2],
      slots: [setTex(SHAPES[i]), ...six.map((s) => strip(s.tex))],
      answer: `$${ok.length}$`,
      steps: [
        `$A$의 원소는 ${SHAPES[i].set.map((e) => `$${elTex(e)}$`).join(", ")}이다.${SHAPES[i].set
          .filter((e) => typeof e === "object" && e.set.length)
          .map((e) => ` 원소인 집합 $${elTex(e)}$의 원소는 ${(e as { set: El[] }).set.map((x) => `$${elTex(x)}$`).join(", ")}이다.`)
          .join("")}`,
        six.map((s, k) => `${MARKS[k]}. ${judge(s.tex, a)}`).join(" "),
        `따라서 옳은 것은 ${ok.map(([, m]) => m).join(", ")}이고, $\\in$ 꼴에서 $${inT}$개, $\\subset$ 꼴에서 $${subT}$개로 모두 $${ok.length}$개이다.`,
      ],
    };
  },
  check(slots) {
    const a = readSet(slots[0]);
    need(a.s.length >= 3);
    for (const [, inner] of slots[0].matchAll(/\\\{([^{}\\]*)\\\}/g)) {
      const xs = inner.split(",").map((t) => t.trim());
      need(new Set(xs).size === xs.length, "같은 원소를 두 번 적었다");
    }
    const st = slots.slice(1);
    need(st.length === 6 && new Set(st).size === 6);
    let inT = 0;
    let subT = 0;
    for (const s of st) {
      const m = /^(.+)\\(in|subset) A$/.exec(s.trim());
      need(!!m, "문장을 읽을 수 없습니다.");
      if (m![2] === "in") inT += isIn(elKey(m![1]), a) ? 1 : 0;
      else subT += isSub(m![1], a) ? 1 : 0;
    }
    const numbers = [...new Set((slots[0].match(/\d+/g) ?? []).map(Number))];
    return res(inT + subT, numbers, [inT, subT]);
  },
});
