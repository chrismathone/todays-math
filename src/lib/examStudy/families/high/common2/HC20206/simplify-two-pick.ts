/**
 * HC20206 B2 — 두 집합의 식을 법칙으로 간단히 한 것 고르기(기본 객관식 · 묶음 S).
 *
 * 판단 하나: 분배법칙 · 드모르간의 법칙 · 차집합의 성질 · 여집합의 성질로 식을 정리한다. 집합의 원소는 주지 않으므로
 * 나열해서 풀 수 없다.
 *
 * 보기는 두 집합의 칸 목록마다 정한 간단한 식(`SIMPLE2`)이고, 다섯의 칸 목록은 서로 다르다(같은 집합의 두 식을 함께 두지
 * 않는다). 오답은 풀이의 한 줄에 잘못된 법칙(드모르간을 반만 · 분배를 한쪽만 · 차집합을 거꾸로 · 여집합의 성질을
 * 거꾸로)을 한 번 쓴 식을 끝까지 정리한 것이다. 검산은 발문의 식과 보기를 글에서 다시 읽어 칸 목록으로 견준다.
 *
 * 같은 문항: 이름 맞바꿈 · 쌍대(∪ ↔ ∩, U ↔ ∅) · 교환법칙 · 차집합을 A∩Bᶜ 로 읽은 것으로 같아지는 식(`shapeKey`).
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  chainEnd,
  chainLines,
  chainOf,
  chainSteps,
  faults,
  isSymDiff,
  mask,
  names,
  parse,
  shapeKey,
  show,
  SIMPLE2,
  tex,
  type Chain,
} from "./alg";

type Args = [at: number];
const D = "드모르간의 법칙";
const DN = "드모르간의 법칙과 여집합의 성질";
const S = "차집합의 성질";
const P = "분배법칙";
const N = "여집합의 성질";
const O = "전체집합과 공집합의 성질";
const K = "교환법칙";
/** 문항마다 정리 사슬 — 줄마다 법칙을 검사한다(`chainOf`) */
const CHAINS: readonly Chain[] = [
  chainOf(
    "(A\\cup B)\\cap (A\\cup B^{C})",
    P,
    "A\\cup (B\\cap B^{C})",
    N,
    "A\\cup \\varnothing",
    O,
    "A",
  ),
  chainOf(
    "A\\cap (A-B)^{C}",
    S,
    "A\\cap (A\\cap B^{C})^{C}",
    DN,
    "A\\cap (A^{C}\\cup B)",
    P,
    "(A\\cap A^{C})\\cup (A\\cap B)",
    N,
    "\\varnothing \\cup (A\\cap B)",
    O,
    "A\\cap B",
  ),
  chainOf(
    "(A\\cup B)\\cap (A-B)^{C}",
    S,
    "(A\\cup B)\\cap (A\\cap B^{C})^{C}",
    DN,
    "(A\\cup B)\\cap (A^{C}\\cup B)",
    P,
    "(A\\cap A^{C})\\cup B",
    N,
    "\\varnothing \\cup B",
    O,
    "B",
  ),
  chainOf(
    "(A\\cap B)^{C}\\cap B",
    D,
    "(A^{C}\\cup B^{C})\\cap B",
    P,
    "(A^{C}\\cap B)\\cup (B^{C}\\cap B)",
    N,
    "(A^{C}\\cap B)\\cup \\varnothing",
    O,
    "A^{C}\\cap B",
    K,
    "B\\cap A^{C}",
    S,
    "B-A",
  ),
  chainOf(
    "A\\cap (A\\cup B)^{C}",
    D,
    "A\\cap (A^{C}\\cap B^{C})",
    "결합법칙",
    "(A\\cap A^{C})\\cap B^{C}",
    N,
    "\\varnothing \\cap B^{C}",
    O,
    "\\varnothing",
  ),
  chainOf(
    "A^{C}-B^{C}",
    S,
    "A^{C}\\cap (B^{C})^{C}",
    N,
    "A^{C}\\cap B",
    K,
    "B\\cap A^{C}",
    S,
    "B-A",
  ),
  chainOf(
    "(A\\cup B)-A",
    S,
    "(A\\cup B)\\cap A^{C}",
    P,
    "(A\\cap A^{C})\\cup (B\\cap A^{C})",
    N,
    "\\varnothing \\cup (B\\cap A^{C})",
    O,
    "B\\cap A^{C}",
    S,
    "B-A",
  ),
  chainOf(
    "A\\cup (B-A)",
    S,
    "A\\cup (B\\cap A^{C})",
    P,
    "(A\\cup B)\\cap (A\\cup A^{C})",
    N,
    "(A\\cup B)\\cap U",
    O,
    "A\\cup B",
  ),
  chainOf(
    "(A^{C}\\cap B)^{C}\\cap (A\\cup B)",
    DN,
    "(A\\cup B^{C})\\cap (A\\cup B)",
    P,
    "A\\cup (B^{C}\\cap B)",
    N,
    "A\\cup \\varnothing",
    O,
    "A",
  ),
  chainOf(
    "(A^{C}\\cup B^{C})^{C}\\cup (A-B)",
    DN,
    "(A\\cap B)\\cup (A-B)",
    S,
    "(A\\cap B)\\cup (A\\cap B^{C})",
    P,
    "A\\cap (B\\cup B^{C})",
    N,
    "A\\cap U",
    O,
    "A",
  ),
  chainOf(
    "(A\\cap B^{C})\\cup (A^{C}\\cap B^{C})",
    P,
    "(A\\cup A^{C})\\cap B^{C}",
    N,
    "U\\cap B^{C}",
    O,
    "B^{C}",
  ),
  chainOf(
    "A-(A\\cap B)",
    S,
    "A\\cap (A\\cap B)^{C}",
    D,
    "A\\cap (A^{C}\\cup B^{C})",
    P,
    "(A\\cap A^{C})\\cup (A\\cap B^{C})",
    N,
    "\\varnothing \\cup (A\\cap B^{C})",
    O,
    "A\\cap B^{C}",
    S,
    "A-B",
  ),
  chainOf(
    "(A\\cup B)^{C}\\cup (A^{C}\\cap B)",
    D,
    "(A^{C}\\cap B^{C})\\cup (A^{C}\\cap B)",
    P,
    "A^{C}\\cap (B^{C}\\cup B)",
    N,
    "A^{C}\\cap U",
    O,
    "A^{C}",
  ),
  chainOf(
    "A\\cap (A^{C}\\cup B)",
    P,
    "(A\\cap A^{C})\\cup (A\\cap B)",
    N,
    "\\varnothing \\cup (A\\cap B)",
    O,
    "A\\cap B",
  ),
  chainOf(
    "(A-B)^{C}\\cup A",
    S,
    "(A\\cap B^{C})^{C}\\cup A",
    DN,
    "(A^{C}\\cup B)\\cup A",
    K,
    "A\\cup (A^{C}\\cup B)",
    "결합법칙",
    "(A\\cup A^{C})\\cup B",
    N,
    "U\\cup B",
    O,
    "U",
  ),
  chainOf(
    "(A\\cup B^{C})^{C}\\cup (A\\cup B)^{C}",
    DN,
    "(A^{C}\\cap B)\\cup (A^{C}\\cap B^{C})",
    P,
    "A^{C}\\cap (B\\cup B^{C})",
    N,
    "A^{C}\\cap U",
    O,
    "A^{C}",
  ),
  chainOf("(A^{C}-B)^{C}", S, "(A^{C}\\cap B^{C})^{C}", DN, "A\\cup B"),
  chainOf("(A-B^{C})^{C}", S, "(A\\cap (B^{C})^{C})^{C}", N, "(A\\cap B)^{C}"),
];
const answerOf = (c: Chain) => {
  const m = mask(c[0], 2);
  const e = SIMPLE2.get(m);
  if (!e) throw Error(`간단한 식이 없는 칸 목록 ${m}`);
  return e;
};
/** 오답: 풀이의 한 줄에 잘못된 법칙을 한 번 쓴 식의 칸 목록 → 간단한 식 */
function wrongsOf(c: Chain) {
  const right = mask(c[0], 2);
  const seen = new Set<number>([right]);
  const out: { e: string; why: string; from: string }[] = [];
  const lines = chainLines(c).slice(0, -1);
  for (const [i, line] of lines.entries())
    for (const f of faults(line)) {
      const m = mask(f.to, 2);
      const e = SIMPLE2.get(m);
      if (!e || seen.has(m) || isSymDiff(m, 2)) continue;
      seen.add(m);
      out.push({
        e: show(e),
        why: `${i ? `식을 $${tex(line)}$로 바꾼 뒤 ` : ""}${f.why} 그대로 정리하면 ${show(e)}이다.`,
        from: tex(f.to),
      });
    }
  return out;
}

/**
 * 집합 하나를 공집합이나 전체집합으로 놓았을 때 남는 칸(두 집합 — 비트 0 이 A, 비트 1 이 B).
 * A=∅ 이면 A 에 드는 칸이 없으니 A 밖의 칸만 견준다.
 */
const FIXES2: readonly number[] = [
  0b0101, // A=∅: 칸 0 · 2
  0b1010, // A=U: 칸 1 · 3
  0b0011, // B=∅: 칸 0 · 1
  0b1100, // B=U: 칸 2 · 3
];
/**
 * 보기 넷: 앞에서부터 넷을 쓰되, 어느 집합을 ∅ 이나 U 로 놓아도 정답과 같아지는 오답이 하나는 있게 고른다
 * (fix206a 5 — 집합 하나를 지워 보기가 하나만 남으면 법칙을 안 쓰고 답이 나온다). 그런 넷이 없으면 null.
 */
export function pickWrongs<W extends { e: string }>(
  right: number,
  ws: readonly W[],
  fixes: readonly number[],
  maskOf: (w: W) => number,
): W[] | null {
  const ok = (four: readonly W[]) =>
    fixes.every((f) => four.some((w) => ((maskOf(w) ^ right) & f) === 0));
  const n = ws.length;
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let c = b + 1; c < n; c += 1)
        for (let d = c + 1; d < n; d += 1) {
          const four = [ws[a]!, ws[b]!, ws[c]!, ws[d]!];
          if (ok(four)) return four;
        }
  return null;
}
const fourOf = (c: Chain) =>
  pickWrongs(mask(c[0], 2), wrongsOf(c), FIXES2, (w) => mask(parse(w.e), 2));

export const simplifyTwoPick = spec<Args>({
  key: "simplify-two-pick",
  format: "객관식",
  difficulty: "기본",
  title: "두 집합의 식을 연산 법칙으로 간단히 하기",
  ability: "calculation",
  plan: "차집합은 여집합과의 교집합으로, 여집합 안의 합집합 · 교집합은 드모르간의 법칙으로 바꾼 뒤 분배법칙으로 묶어 A∩Aᶜ=∅, A∪Aᶜ=U 를 쓴다.",
  why: "집합의 원소가 주어지지 않으므로 연산 법칙으로만 식을 정리한다. 법칙을 차례로 쓰는 한 줄기의 정리이다.",
  concepts: [3, 4, 5, 6],
  pre: [],
  bundle: "S",
  prompt:
    "전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 집합 $@$를 간단히 한 것은?",
  args: [],
  more: {
    domain:
      "두 집합의 식 열셋(분배 · 드모르간 · 차집합 · 여집합의 성질이 섞인 것)",
    when: "정리한 결과와 오답 넷의 칸 목록이 서로 다르고, 어느 것도 대칭차 꼴이 아니다. 집합 하나를 ∅ 이나 U 로 놓아도 보기가 둘 이상 남는다.",
    branch: "정리하면 한 집합이 지워지는 식 / 두 집합이 남는 식",
    load: "정리는 여섯 줄 이하",
    each: () => CHAINS.map((_, i): Args => [i]),
    test: (at) => {
      const c = CHAINS[at]!;
      if (mask(chainEnd(c), 2) !== mask(c[0], 2))
        return "사슬의 끝이 처음 식과 다른 집합";
      if (wrongsOf(c).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return !fourOf(c) && "집합 하나를 ∅ · U 로 놓으면 보기가 하나만 남는다";
    },
    count: 10,
    twin: (at) => `simp:${shapeKey(CHAINS[at]![0])}`,
    same: (at) => [`simp:${shapeKey(CHAINS[at]![0])}`],
    // 묶음 S 의 바탕 판단(법칙을 차례로 씀)을 뺀 풀이 — 첫 잘못을 그대로 정리한 답
    drop: (at) => fourOf(CHAINS[at]!)![0]!.e,
    audit: (at) => {
      const c = CHAINS[at]!;
      const right = mask(c[0], 2);
      if (mask(parse(show(answerOf(c))), 2) !== right)
        return "정답을 다시 읽은 칸이 다르다";
      for (const w of wrongsOf(c)) {
        // 다른 길: 오답 설명의 잘못된 식을 다시 읽어 칸을 만들면 그 보기와 같고 정답과 다르다.
        const m = mask(parse(w.from), 2);
        if (m !== mask(parse(w.e), 2))
          return `오답 설명대로 정리한 집합이 보기와 다르다: ${w.why}`;
        if (m === right) return `오답이 정답과 같은 집합이다: ${w.why}`;
      }
      return false;
    },
  },
  make(at) {
    const c = CHAINS[at]!;
    const ans = answerOf(c);
    const wrong: Wrong[] = fourOf(c)!.map((w) => [w.e, w.why]);
    const one = names(ans).size < 2;
    return {
      branch: one
        ? "정리하면 한 집합이 지워지는 식"
        : "정리하면 두 집합이 남는 식",
      slots: [tex(c[0])],
      answer: show(ans),
      steps: [
        ...chainSteps(c),
        `따라서 집합 ${show(c[0])}를 간단히 하면 ${show(ans)}이다.`,
      ],
      wrong,
    };
  },
  check([expr], _form, choices) {
    const want = mask(parse(expr!), 2);
    // 다른 길: 보기의 식을 하나씩 다시 읽어 칸 목록을 만들고, 발문의 식과 같은 것을 찾는다.
    const hit = choices.filter((t) => mask(parse(t), 2) === want);
    need(hit.length === 1, "발문의 식과 같은 집합인 보기가 하나가 아니다");
    return res(hit[0]!);
  },
});
