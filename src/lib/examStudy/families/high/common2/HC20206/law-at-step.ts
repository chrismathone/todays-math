/**
 * HC20206 B1 — 식을 정리하는 세 줄의 과정에서 줄마다 쓴 법칙을 차례대로 고르기(기본 객관식 · 묶음 L).
 *
 * 판단 하나: 앞줄과 뒷줄을 견주어 바뀐 자리를 찾고, 그 자리에 쓴 법칙(교환 · 결합 · 분배 · 드모르간 · 차집합의 성질 ·
 * 여집합의 성질 · 전체집합과 공집합의 성질)을 가린다. 줄마다 법칙은 한 번만 쓰고(`lawsBetween` 이 꼭 하나), 오답은 두 줄의
 * 법칙을 맞바꾸거나 한 줄의 법칙을 헷갈리기 쉬운 것(분배 ↔ 결합 · 차집합의 성질 ↔ 여집합의 성질 …)으로 바꾼 것이다.
 *
 * 검산은 발문의 네 식을 다시 읽어 줄마다 법칙을 한 번 써서 되는 법칙을 모두 찾고, 꼭 하나인지 본다.
 * 같은 문항: 첫 식의 꼴이 이름 맞바꿈 · 쌍대 · 교환법칙으로 같은 것.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  lawsBetween,
  names,
  parse,
  shapeKey,
  tex,
  type Ex,
  type Law,
} from "./alg";

type Args = [at: number];
/** 네 식(세 줄의 과정) */
const CHAINS: readonly (readonly [string, string, string, string])[] = [
  [
    "(A\\cup B)\\cap (A\\cup B^{C})",
    "A\\cup (B\\cap B^{C})",
    "A\\cup \\varnothing",
    "A",
  ],
  ["(A-B)^{C}", "(A\\cap B^{C})^{C}", "A^{C}\\cup (B^{C})^{C}", "A^{C}\\cup B"],
  [
    "A-(A\\cap B)",
    "A\\cap (A\\cap B)^{C}",
    "A\\cap (A^{C}\\cup B^{C})",
    "(A\\cap A^{C})\\cup (A\\cap B^{C})",
  ],
  [
    "A\\cap (B\\cup A^{C})",
    "(A\\cap B)\\cup (A\\cap A^{C})",
    "(A\\cap B)\\cup \\varnothing",
    "A\\cap B",
  ],
  ["(A^{C}\\cup B)^{C}", "(A^{C})^{C}\\cap B^{C}", "A\\cap B^{C}", "A-B"],
  [
    "(A-B)\\cup (A\\cap B)",
    "(A\\cap B^{C})\\cup (A\\cap B)",
    "A\\cap (B^{C}\\cup B)",
    "A\\cap U",
  ],
  [
    "(A\\cap B)^{C}\\cap B",
    "(A^{C}\\cup B^{C})\\cap B",
    "(A^{C}\\cap B)\\cup (B^{C}\\cap B)",
    "(A^{C}\\cap B)\\cup \\varnothing",
  ],
  [
    "(A^{C}\\cap B)^{C}",
    "(A^{C})^{C}\\cup B^{C}",
    "A\\cup B^{C}",
    "B^{C}\\cup A",
  ],
  [
    "(A\\cup B)-A",
    "(A\\cup B)\\cap A^{C}",
    "(A\\cap A^{C})\\cup (B\\cap A^{C})",
    "\\varnothing\\cup (B\\cap A^{C})",
  ],
  [
    "(A-B)^{C}\\cap A",
    "(A\\cap B^{C})^{C}\\cap A",
    "(A^{C}\\cup (B^{C})^{C})\\cap A",
    "(A^{C}\\cup B)\\cap A",
  ],
  [
    "(A\\cup B)-C",
    "(A\\cup B)\\cap C^{C}",
    "(A\\cap C^{C})\\cup (B\\cap C^{C})",
    "(A-C)\\cup (B\\cap C^{C})",
  ],
  [
    "A-(B\\cup C)",
    "A\\cap (B\\cup C)^{C}",
    "A\\cap (B^{C}\\cap C^{C})",
    "(A\\cap B^{C})\\cap C^{C}",
  ],
  [
    "(A-B)-C",
    "(A\\cap B^{C})-C",
    "(A\\cap B^{C})\\cap C^{C}",
    "A\\cap (B^{C}\\cap C^{C})",
  ],
  [
    "A\\cap (B-C)",
    "A\\cap (B\\cap C^{C})",
    "(A\\cap B)\\cap C^{C}",
    "(A\\cap B)-C",
  ],
  [
    "(A-B)\\cup (A-C)",
    "(A\\cap B^{C})\\cup (A-C)",
    "(A\\cap B^{C})\\cup (A\\cap C^{C})",
    "A\\cap (B^{C}\\cup C^{C})",
  ],
  [
    "C\\cup (A\\cup B)^{C}",
    "(A\\cup B)^{C}\\cup C",
    "(A^{C}\\cap B^{C})\\cup C",
    "(A^{C}\\cup C)\\cap (B^{C}\\cup C)",
  ],
];
const LABEL = ["(가)", "(나)", "(다)"] as const;
/** 헷갈리기 쉬운 법칙 */
const CONFUSE: Record<Law, Law> = {
  교환법칙: "결합법칙",
  결합법칙: "분배법칙",
  분배법칙: "결합법칙",
  "드모르간의 법칙": "분배법칙",
  "차집합의 성질": "여집합의 성질",
  "여집합의 성질": "차집합의 성질",
  "전체집합과 공집합의 성질": "여집합의 성질",
};
const ro = (law: string) => (law.endsWith("성질") ? "로" : "으로");
const triple = (ls: readonly string[]) =>
  ls.map((l, i) => `${LABEL[i]} ${l}`).join(", ");
/** 줄마다 한 번 쓴 법칙 — 꼭 하나가 아니면 null */
function lawsOf(xs: readonly Ex[]): Law[] | null {
  const out: Law[] = [];
  for (let i = 0; i + 1 < xs.length; i += 1) {
    const ls = lawsBetween(xs[i]!, xs[i + 1]!);
    if (ls.size !== 1) return null;
    out.push([...ls][0]!);
  }
  return out;
}
const exprs = (at: number) => CHAINS[at]!.map(parse);
function wrongsOf(ls: readonly Law[]): Wrong[] {
  const ans = triple(ls);
  const seen = new Set<string>([ans]);
  const out: Wrong[] = [];
  const push = (t: string[], why: string) => {
    const s = triple(t);
    if (seen.has(s)) return;
    seen.add(s);
    out.push([s, why]);
  };
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ] as const) {
    const t = [...ls];
    [t[i], t[j]] = [t[j]!, t[i]!];
    push(t, `${LABEL[i]}와 ${LABEL[j]}에서 쓴 법칙을 맞바꾸어 읽었다.`);
  }
  for (let i = 0; i < 3; i += 1) {
    const t = [...ls];
    t[i] = CONFUSE[ls[i]!];
    push(t, `${LABEL[i]}에서 쓴 ${ls[i]}을 ${t[i]}${ro(t[i]!)} 보았다.`);
  }
  return out;
}

export const lawAtStep = spec<Args>({
  key: "law-at-step",
  format: "객관식",
  difficulty: "기본",
  title: "식을 정리하는 과정에서 줄마다 쓴 법칙 고르기",
  ability: "understanding",
  plan: "앞줄과 뒷줄을 견주어 바뀐 자리를 찾고, 그 자리에서 쓴 법칙의 꼴(괄호를 펼침 · 여집합을 나눔 · 차집합을 교집합으로 바꿈 …)을 가린다.",
  why: "줄마다 바뀐 자리를 찾아 그 꼴이 어느 법칙인지 가려야 하고, 결합법칙과 분배법칙처럼 괄호가 움직이는 꼴을 구별해야 한다.",
  concepts: [1, 2, 3, 4, 5],
  pre: [],
  bundle: "L",
  prompt: [
    "다음은 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 집합 $@$를 정리하는 과정이다.\n\n$@$\n$=@$ ⋯ (가)\n$=@$ ⋯ (나)\n$=@$ ⋯ (다)\n\n(가), (나), (다)에서 쓴 법칙을 차례대로 바르게 나열한 것은?",
    "다음은 전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 집합 $@$를 정리하는 과정이다.\n\n$@$\n$=@$ ⋯ (가)\n$=@$ ⋯ (나)\n$=@$ ⋯ (다)\n\n(가), (나), (다)에서 쓴 법칙을 차례대로 바르게 나열한 것은?",
  ],
  args: [],
  more: {
    domain:
      "두 집합 · 세 집합의 식을 세 줄로 정리하는 과정 열여섯(줄마다 법칙을 한 번 씀)",
    when: "줄마다 한 번 써서 되는 법칙이 꼭 하나이고, 오답 넷이 서로 다르다.",
    branch: "두 집합의 식 / 세 집합의 식",
    load: "세 줄",
    each: () => CHAINS.map((_, i): Args => [i]),
    test: (at) => {
      const ls = lawsOf(exprs(at));
      if (!ls) return "한 줄에 법칙이 꼭 하나가 아니다";
      return wrongsOf(ls).length < 4 && "오답이 넷이 안 된다";
    },
    count: 10,
    twin: (at) => `law:${shapeKey(exprs(at)[0]!)}`,
    same: (at) => [`law:${shapeKey(exprs(at)[0]!)}`],
    // 묶음 L 의 바탕(바뀐 자리를 찾기)을 빼고 두 줄의 법칙을 맞바꾸어 읽은 답
    drop: (at) => wrongsOf(lawsOf(exprs(at))!)[0]![0],
    audit: (at) => {
      const xs = exprs(at);
      for (const [text] of wrongsOf(lawsOf(xs)!).slice(0, 4)) {
        // 다른 길: 오답 글을 다시 읽어 줄마다 적힌 법칙을 꺼내고, 그 줄이 그 법칙 한 번으로 되지 않는 자리가 있는지 본다.
        const said = String(text)
          .split(", ")
          .map((p) => p.replace(/^\([가-다]\) /, ""));
        const wrongLine = said.some(
          (l, i) => !lawsBetween(xs[i]!, xs[i + 1]!).has(l as Law),
        );
        if (!wrongLine) return `오답이 맞는 과정이다: ${text}`;
      }
      return false;
    },
  },
  make(at) {
    const xs = exprs(at);
    const ls = lawsOf(xs)!;
    const three = names(xs[0]!).size === 3;
    return {
      branch: three ? "세 집합의 식" : "두 집합의 식",
      form: three ? 1 : 0,
      slots: [tex(xs[0]!), ...xs.map(tex)],
      answer: triple(ls),
      steps: [
        ...ls.map(
          (l, i) =>
            `${LABEL[i]}에서는 $${tex(xs[i]!)}=${tex(xs[i + 1]!)}$이므로 ${l}을 썼다.`,
        ),
        `따라서 차례대로 ${triple(ls)}이다.`,
      ],
      wrong: wrongsOf(ls).slice(0, 4),
    };
  },
  check(slots, form, choices) {
    need(
      slots.length === 5 && slots[0] === slots[1],
      "처음 식이 맞지 않습니다.",
    );
    const xs = slots.slice(1).map((s) => parse(String(s)));
    need(names(xs[0]!).size === (form === 1 ? 3 : 2));
    // 다른 길: 줄마다 법칙을 한 번 써서 되는 법칙을 모두 모으고, 꼭 하나인지 본다.
    const ls = lawsOf(xs);
    need(ls !== null, "한 줄에 쓴 법칙이 꼭 하나가 아닙니다.");
    const ans = triple(ls!);
    need(
      choices.filter((c) => c === ans).length === 1,
      "바른 보기가 하나가 아닙니다.",
    );
    return res(ans);
  },
});
