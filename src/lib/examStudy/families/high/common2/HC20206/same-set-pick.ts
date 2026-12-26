/**
 * HC20206 A2 — 주어진 집합의 식과 항상 같은 집합인 보기 고르기(응용 객관식 · 묶음 E).
 *
 * 판단 하나: 주어진 식을 법칙(차집합의 성질 · 드모르간 · 분배 · 결합)으로 정리하거나 칸으로 견주어, 같은 집합인 보기를 가린다.
 * 정답은 «한 줄로는 보이지 않는» 식이고(법칙을 둘 이상 이어 써야 같아진다), 오답은 그 식의 한 자리를 흔한 잘못
 * (연산을 바꿈 · 드모르간의 반 · 차집합의 차례 · 여집합을 빠뜨림)으로 바꾼 식이다 — 칸 목록이 다르다.
 *
 * 검산은 발문의 식과 보기를 다시 읽어 칸 목록으로 견주고, 같은 것이 꼭 하나인지 본다.
 * 같은 문항: 이름 맞바꿈 · 쌍대 · 교환법칙으로 같아지는 식(주어진 식과 정답 식의 꼴 열쇠).
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  chainOf,
  chainSteps,
  co,
  mask,
  parse,
  shapeKey,
  tex,
  type Chain,
  type Ex,
} from "./alg";
import { pickWrongs } from "./simplify-two-pick";

type Args = [at: number];
const D = "드모르간의 법칙";
const DN = "드모르간의 법칙과 여집합의 성질";
const S = "차집합의 성질";
const P = "분배법칙";
const N = "여집합의 성질";
const O = "전체집합과 공집합의 성질";
/** 참인 등식 — 좌변에서 우변까지의 정리 사슬 */
export const TRUE: readonly Chain[] = [
  chainOf(
    "A-(B\\cup C)",
    S,
    "A\\cap (B\\cup C)^{C}",
    D,
    "A\\cap (B^{C}\\cap C^{C})",
    "결합법칙",
    "(A\\cap B^{C})\\cap C^{C}",
    S,
    "(A-B)\\cap C^{C}",
    S,
    "(A-B)-C",
  ),
  chainOf(
    "A-(B\\cap C)",
    S,
    "A\\cap (B\\cap C)^{C}",
    D,
    "A\\cap (B^{C}\\cup C^{C})",
    P,
    "(A\\cap B^{C})\\cup (A\\cap C^{C})",
    S,
    "(A-B)\\cup (A\\cap C^{C})",
    S,
    "(A-B)\\cup (A-C)",
  ),
  chainOf(
    "(A\\cup B)-C",
    S,
    "(A\\cup B)\\cap C^{C}",
    P,
    "(A\\cap C^{C})\\cup (B\\cap C^{C})",
    S,
    "(A-C)\\cup (B\\cap C^{C})",
    S,
    "(A-C)\\cup (B-C)",
  ),
  chainOf(
    "(A\\cap B)-C",
    S,
    "(A\\cap B)\\cap C^{C}",
    "결합법칙",
    "A\\cap (B\\cap C^{C})",
    S,
    "A\\cap (B-C)",
  ),
  chainOf("(A-B)^{C}", S, "(A\\cap B^{C})^{C}", DN, "A^{C}\\cup B"),
  chainOf(
    "A-(A-B)",
    S,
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
    "(A\\cup B)^{C}\\cup C",
    D,
    "(A^{C}\\cap B^{C})\\cup C",
    P,
    "(A^{C}\\cup C)\\cap (B^{C}\\cup C)",
  ),
  chainOf(
    "A^{C}-B^{C}",
    S,
    "A^{C}\\cap (B^{C})^{C}",
    N,
    "A^{C}\\cap B",
    "교환법칙",
    "B\\cap A^{C}",
    S,
    "B-A",
  ),
  chainOf(
    "A\\cap (B-C)",
    S,
    "A\\cap (B\\cap C^{C})",
    "결합법칙",
    "(A\\cap B)\\cap C^{C}",
    S,
    "(A\\cap B)-C",
  ),
  chainOf(
    "(A\\cup B)^{C}-C",
    S,
    "(A\\cup B)^{C}\\cap C^{C}",
    D,
    "(A^{C}\\cap B^{C})\\cap C^{C}",
    "결합법칙",
    "A^{C}\\cap (B^{C}\\cap C^{C})",
    D,
    "A^{C}\\cap (B\\cup C)^{C}",
    D,
    "(A\\cup (B\\cup C))^{C}",
  ),
  chainOf(
    "(A\\cap B)\\cup (A-C)",
    S,
    "(A\\cap B)\\cup (A\\cap C^{C})",
    P,
    "A\\cap (B\\cup C^{C})",
  ),
  chainOf(
    "(A-B)\\cup (C-B)",
    S,
    "(A\\cap B^{C})\\cup (C-B)",
    S,
    "(A\\cap B^{C})\\cup (C\\cap B^{C})",
    P,
    "(A\\cup C)\\cap B^{C}",
    S,
    "(A\\cup C)-B",
  ),
  chainOf(
    "(A\\cup B)\\cap (A\\cup C)^{C}",
    D,
    "(A\\cup B)\\cap (A^{C}\\cap C^{C})",
    "결합법칙",
    "((A\\cup B)\\cap A^{C})\\cap C^{C}",
    P,
    "((A\\cap A^{C})\\cup (B\\cap A^{C}))\\cap C^{C}",
    N,
    "(\\varnothing \\cup (B\\cap A^{C}))\\cap C^{C}",
    O,
    "(B\\cap A^{C})\\cap C^{C}",
    S,
    "(B-A)\\cap C^{C}",
    S,
    "(B-A)-C",
  ),
];
export const left = (c: Chain) => c[0];
export const right = (c: Chain) =>
  c.length > 1 ? (c[c.length - 1] as [string, Ex])[1] : c[0];

/** 우변 한 자리를 흔한 잘못으로 바꾼 식과 그 까닭 */
function bends(e: Ex, drop: boolean): { to: Ex; why: string }[] {
  const out: { to: Ex; why: string }[] = [];
  const walk = (x: Ex, put: (y: Ex) => Ex) => {
    if (x.k === "cup" || x.k === "cap") {
      const other = x.k === "cup" ? "cap" : "cup";
      out.push({
        to: put({ k: other, a: x.a, b: x.b }),
        why: `정리하는 도중 $${tex(x)}$를 $${tex({ k: other, a: x.a, b: x.b })}$로 써서 ${x.k === "cup" ? "합집합을 교집합" : "교집합을 합집합"}으로 바꾸었다.`,
      });
    }
    if (x.k === "minus")
      out.push({
        to: put({ k: "minus", a: x.b, b: x.a }),
        why: `정리하는 도중 차집합 $${tex(x)}$의 두 집합의 차례를 바꾸었다.`,
      });
    if (x.k === "c" && x.a.k === "v")
      out.push({
        to: put(x.a),
        why: `정리하는 도중 여집합 $${tex(x)}$를 $${tex(x.a)}$로 써서 여집합을 빠뜨렸다.`,
      });
    // 차집합을 여집합 없이 교집합으로 읽음: X−Y → X∩Y
    if (x.k === "minus")
      out.push({
        to: put({ k: "cap", a: x.a, b: x.b }),
        why: `차집합의 성질에서 여집합을 빠뜨려 $${tex(x)}$를 $${tex({ k: "cap", a: x.a, b: x.b })}$로 보았다.`,
      });
    // 드모르간의 법칙을 반만 씀: Xᶜ∪Yᶜ → (X∪Y)ᶜ
    if ((x.k === "cup" || x.k === "cap") && x.a.k === "c" && x.b.k === "c")
      out.push({
        to: put(co({ k: x.k, a: x.a.a, b: x.b.a })),
        why: `드모르간의 법칙에서 연산을 바꾸지 않아 $${tex(x)}$를 $${tex(co({ k: x.k, a: x.a.a, b: x.b.a }))}$로 보았다.`,
      });
    // 집합 하나를 빠뜨림: X∘Y → X (차집합은 빼는 쪽만 빠뜨린다) — fix206a 5 의 «집합 하나를 지워도 보기가 남게»에 쓴다
    if (drop && (x.k === "cup" || x.k === "cap" || x.k === "minus"))
      out.push({
        to: put(x.a),
        why: `정리하는 도중 $${tex(x)}$에서 $${tex(x.b)}$를 빠뜨려 $${tex(x.a)}$로 보았다.`,
      });
    if (drop && (x.k === "cup" || x.k === "cap"))
      out.push({
        to: put(x.b),
        why: `정리하는 도중 $${tex(x)}$에서 $${tex(x.a)}$를 빠뜨려 $${tex(x.b)}$로 보았다.`,
      });
    if (x.k === "c") walk(x.a, (y) => put(co(y)));
    if (x.k === "cup" || x.k === "cap" || x.k === "minus") {
      walk(x.a, (y) => put({ k: x.k, a: y, b: x.b }));
      walk(x.b, (y) => put({ k: x.k, a: x.a, b: y }));
    }
  };
  walk(e, (y) => y);
  return out;
}
/**
 * 거짓인 등식 넷 — 칸 목록이 좌변과 다르고, 서로의 우변 칸 목록도 다르다. `drop` 이면 «집합 하나를 빠뜨림»도 뒤에 더한다
 * (이 유형의 보기만 — identity-statements 는 더하지 않은 목록을 쓴다).
 */
export function falsesOf(c: Chain, drop = false) {
  const l = left(c);
  const lm = mask(l, 3);
  const seen = new Set<number>([lm]);
  const out: { text: string; why: string; r: Ex }[] = [];
  for (const b of [
    ...bends(right(c), false),
    ...(drop ? bends(right(c), true) : []),
  ]) {
    const m = mask(b.to, 3);
    if (seen.has(m)) continue;
    seen.add(m);
    out.push({ text: `$${tex(b.to)}$`, why: b.why, r: b.to });
  }
  return out;
}
/** 문항 at 의 열쇠(문항마다 하나라 이 유형 안에서는 겹치지 않는다). «법칙 고르기»가 이 문항의 두 식을 보이지 않게 쓴다 */
export const sspKey = (at: number) => `ssp#${at}`;
/** 같은 문항 열쇠 — 주어진 식과 정답 식의 꼴(차례 없이) */
const keyOf = (c: Chain) =>
  [shapeKey(left(c)), shapeKey(right(c))].sort().join("=");

/** 집합 하나를 ∅ · U 로 놓았을 때 남는 칸(세 집합 — 비트 0 이 A, 비트 1 이 B, 비트 2 가 C) */
const FIXES3: readonly number[] = [
  0x55, // A=∅
  0xaa, // A=U
  0x33, // B=∅
  0xcc, // B=U
  0x0f, // C=∅
  0xf0, // C=U
];
/** 오답 넷 — 집합 하나를 ∅ 이나 U 로 놓아도 정답과 같아지는 오답이 하나는 있게 고른다(fix206a 5). 없으면 null */
const fourOf = (c: Chain) =>
  pickWrongs(
    mask(left(c), 3),
    falsesOf(c, true).map((f) => ({ ...f, e: f.text })),
    FIXES3,
    (f) => mask(f.r, 3),
  );

export const sameSetPick = spec<Args>({
  key: "same-set-pick",
  format: "객관식",
  difficulty: "응용",
  title: "주어진 집합과 항상 같은 집합 고르기",
  ability: "reasoning",
  plan: "주어진 식을 차집합의 성질 · 드모르간의 법칙 · 분배법칙 · 결합법칙으로 정리해 보기의 식과 견준다. 정리해도 같아지지 않는 보기는 칸 하나를 골라 그 칸이 양쪽에 드는지 본다.",
  why: "주어진 식을 법칙 둘 이상으로 이어 정리해야 같은 집합인 보기가 드러나고, 꼴이 비슷한 보기와 가려진다.",
  concepts: [2, 3, 4],
  pre: [],
  bundle: "E",
  prompt:
    "전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 다음 중 집합 $@$와 항상 같은 집합인 것은?",
  args: [],
  more: {
    domain:
      "참인 등식 열(차집합 · 드모르간 · 분배 · 결합을 둘 이상 이어 쓴 것)의 좌변",
    when: "오답 넷은 정답 식의 한 자리를 흔한 잘못으로 바꾼 것이고, 주어진 식과 칸 목록이 다르며 넷도 서로 다르다. 집합 하나를 ∅ 이나 U 로 놓아도 보기가 둘 이상 남는다.",
    branch: "주어진 식에 차집합이 듦 / 주어진 식에 여집합만 듦",
    load: "정리는 여덟 줄 이하",
    each: () => TRUE.map((_, i): Args => [i]),
    test: (at) => {
      const c = TRUE[at]!;
      if (mask(left(c), 3) !== mask(right(c), 3)) return "참인 등식이 아니다";
      if (falsesOf(c, true).length < 4) return "오답이 넷이 안 된다";
      return !fourOf(c) && "집합 하나를 ∅ · U 로 놓으면 보기가 하나만 남는다";
    },
    count: 10,
    twin: (at) => `ssp:${keyOf(TRUE[at]!)}`,
    same: (at) => [
      `ssp:${keyOf(TRUE[at]!)}`,
      `simp:${shapeKey(left(TRUE[at]!))}`,
      // «법칙 고르기»가 이 문항의 묻는 식 · 정답 식을 과정에 보이지 않게 한다(fix206a 10)
      sspKey(at),
    ],
    // 묶음 E 의 바탕(칸으로 견줌)을 빼고 «꼴이 비슷한 첫 식»을 고른 답
    drop: (at) => fourOf(TRUE[at]!)![0]!.text,
    audit: (at) => {
      const c = TRUE[at]!;
      const want = mask(left(c), 3);
      for (const f of fourOf(c)!)
        // 다른 길: 보기 글을 다시 읽어 칸을 만든다 — 주어진 식과 달라야 한다.
        if (mask(parse(f.text), 3) === want)
          return `오답이 주어진 집합과 같다: ${f.text}`;
      return false;
    },
  },
  make(at) {
    const c = TRUE[at]!;
    const fs = fourOf(c)!;
    const wrong: Wrong[] = fs.map((f) => [f.text, f.why]);
    return {
      branch: /-/.test(tex(left(c)))
        ? "주어진 식에 차집합이 듦"
        : "주어진 식에 여집합만 듦",
      slots: [tex(left(c))],
      answer: `$${tex(right(c))}$`,
      steps: [
        ...chainSteps(c),
        `따라서 집합 $${tex(left(c))}$와 항상 같은 집합은 $${tex(right(c))}$이다.`,
        `나머지 보기는 정리한 식 $${tex(right(c))}$와 벤다이어그램에서 나타내는 부분이 다르므로 항상 같지는 않다.`,
      ],
      wrong,
    };
  },
  check([given], _form, choices) {
    const want = mask(parse(given!), 3);
    // 다른 길: 보기의 식을 하나씩 다시 읽어 칸 목록을 만들고, 주어진 식과 같은 것을 찾는다.
    const hit = choices.filter((t) => mask(parse(t), 3) === want);
    need(hit.length === 1, "주어진 집합과 같은 보기가 하나가 아닙니다.");
    return res(hit[0]!);
  },
});
