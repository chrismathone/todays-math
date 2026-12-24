/**
 * HC20206 H2 — ㄱ · ㄴ · ㄷ 의 세 등식 가운데 세 집합에 대하여 항상 성립하는 것만 고르기(심화하 객관식 · 묶음 E).
 *
 * 판단 셋: 등식마다 좌변을 법칙 둘 이상(차집합의 성질 · 드모르간 · 분배 · 결합)으로 정리해 우변과 견주어야 한다. 성립하지
 * 않는 등식은 참인 등식의 우변 한 자리를 흔한 잘못(연산을 바꿈 · 차집합의 차례 · 여집합을 빠뜨림 · 드모르간의 반)으로 바꾼
 * 것이어서 꼴이 비슷하다. 오답의 설명은 보기마다 정답과 달리 판단한 진술의 잘못을 적는다 — 성립하는 것을 버린 진술은 정리
 * 도중 잘못 하나를 쓰면 우변과 달라지는 자리를, 성립하지 않는 것을 고른 진술은 바꾼 자리를 적는다.
 *
 * 검산은 세 등식을 다시 읽어 칸 여덟마다 양변을 견주고, 성립하는 것만의 묶음이 보기에 꼭 하나인지 본다.
 * 같은 문항: 세 등식의 좌변 꼴과 참 · 거짓의 묶음이 같은 것.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  chainLines,
  faults,
  mask,
  parse,
  shapeKey,
  tex,
  type Chain,
} from "./alg";
import { TRUE, falsesOf, left, right } from "./same-set-pick";

/** [세 등식의 사슬 차례, 참 · 거짓의 묶음(비트 0 = ㄱ), 보기 틀] */
type Args = [i: number, j: number, k: number, truth: number, tpl: number];
const LABEL = ["ㄱ", "ㄴ", "ㄷ"] as const;
const subset = (t: number) => LABEL.filter((_, i) => (t >> i) & 1).join(", ");
/** 보기 틀 셋 — 참 · 거짓의 묶음(비트) 다섯 */
const TEMPLATES: readonly (readonly number[])[] = [
  [0b001, 0b010, 0b011, 0b110, 0b111],
  [0b001, 0b100, 0b011, 0b101, 0b111],
  [0b010, 0b100, 0b011, 0b110, 0b111],
];
/** 등식 하나의 글과, 그 등식을 반대로 판단한 까닭 */
function statement(at: number, truthy: boolean, label: string) {
  const c: Chain = TRUE[at]!;
  const l = left(c);
  if (truthy) {
    // 성립하는 것을 버린 판단: 정리 도중 잘못 하나로 우변과 다른 집합이 된 자리
    const r = right(c);
    const f = chainLines(c)
      .flatMap((x) => faults(x))
      .find((g) => mask(g.to, 3) !== mask(r, 3))!;
    return {
      text: `$${tex(l)}=${tex(r)}$`,
      flip: `${label}에서 ${f.why} 그래서 좌변이 우변과 다르다고 보아 성립하지 않는다고 판단했다.`,
    };
  }
  const fs = falsesOf(c);
  const bad = fs[at % 2] ?? fs[0];
  if (!bad) return null;
  return {
    text: `$${tex(l)}=${tex(bad.r)}$`,
    flip: `${label}에서 ${bad.why.replace(/[.]$/, "")} — 그래서 좌변을 정리한 식과 우변이 같다고 보아 성립한다고 판단했다.`,
  };
}
const statementsOrNull = (i: number, j: number, k: number, t: number) =>
  [i, j, k].map((at, n) => statement(at, Boolean((t >> n) & 1), LABEL[n]!));
const statementsOf = (i: number, j: number, k: number, t: number) =>
  statementsOrNull(i, j, k, t).map((s) => s!);

export const identityStatements = spec<Args>({
  key: "identity-statements",
  format: "객관식",
  difficulty: "심화하",
  title: "세 집합의 등식 ㄱ · ㄴ · ㄷ 가운데 항상 성립하는 것 고르기",
  ability: "reasoning",
  plan: "등식마다 좌변을 차집합의 성질 · 드모르간의 법칙 · 분배법칙 · 결합법칙으로 정리해 우변과 견준다. 같아지지 않으면 칸 하나를 골라 그 칸이 양변에 드는지 보아 성립하지 않음을 확인한다.",
  why: "조건 해석이 셋이다 — 세 등식을 하나씩 법칙 둘 이상으로 정리해야 하고, 성립하지 않는 등식은 우변 한 자리만 다르게 꾸며져 있어 칸으로 반례를 찾아야 가려진다.",
  concepts: [2, 3, 4, 5],
  pre: [],
  bundle: "E",
  prompt:
    "전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 <보기>에서 항상 성립하는 것만을 있는 대로 고른 것은?\n\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  args: [],
  more: {
    domain: "참인 등식 사슬 셋(서로 다른 좌변) × 참 · 거짓의 묶음 × 보기 틀 셋",
    when: "성립하는 등식이 하나 이상, 성립하지 않는 등식도 하나 이상이고 묶음이 보기 틀 안에 있다. 세 등식의 좌변은 서로 다르다.",
    branch: "성립하는 것이 하나 / 둘",
    load: "등식마다 정리는 여덟 줄 이하",
    each: () => {
      const out: Args[] = [];
      const n = TRUE.length;
      for (let s = 0; s < 60; s += 1) {
        const i = s % n;
        const j = (i + 1 + (s % 3)) % n;
        const k = (j + 2 + (s % 4)) % n;
        const tpl = s % 3;
        const truth = TEMPLATES[tpl]![(s >> 1) % 4]!;
        out.push([i, j, k, truth, tpl]);
      }
      return out;
    },
    test: (i, j, k, truth, tpl) => {
      if (new Set([i, j, k]).size < 3) return "좌변이 겹친다";
      if (!TEMPLATES[tpl]!.includes(truth) || truth === 0b111)
        return "묶음이 틀 밖이거나 모두 참";
      if (statementsOrNull(i, j, k, truth).some((s) => !s))
        return "성립하지 않는 등식을 만들 수 없다";
      const ss = statementsOf(i, j, k, truth);
      const ls = [i, j, k].map((a) => shapeKey(left(TRUE[a]!)));
      if (new Set(ls).size < 3) return "좌변의 꼴이 겹친다";
      return new Set(ss.map((s) => s.text)).size < 3 && "등식이 겹친다";
    },
    count: 10,
    twin: (i, j, k, truth) =>
      `ids:${[i, j, k]
        .map((a, n) => `${shapeKey(left(TRUE[a]!))}${(truth >> n) & 1}`)
        .sort()
        .join("|")}`,
    same: (i, j, k, truth) => [
      `ids:${[i, j, k]
        .map((a, n) => `${shapeKey(left(TRUE[a]!))}${(truth >> n) & 1}`)
        .sort()
        .join("|")}`,
    ],
    // 묶음 E 의 바탕(양변을 견줌)을 빼고 «꼴이 비슷하면 성립»으로 본 답 — 모두 고름
    drop: () => subset(0b111),
    audit: (i, j, k, truth, tpl) => {
      const ss = statementsOf(i, j, k, truth);
      // 다른 길: 등식 글을 다시 읽어 칸으로 참 · 거짓을 매기고, 만든 참 · 거짓과 같은지 본다.
      for (const [n, s] of ss.entries()) {
        const [l, r] = s.text.replace(/\$/g, "").split("=");
        const ok = mask(parse(l!), 3) === mask(parse(r!), 3);
        if (ok !== Boolean((truth >> n) & 1))
          return `${LABEL[n]}의 참 · 거짓이 어긋난다`;
      }
      return !TEMPLATES[tpl]!.includes(truth) && "정답이 보기 틀 밖";
    },
  },
  make(i, j, k, truth, tpl) {
    const ss = statementsOf(i, j, k, truth);
    const wrong: Wrong[] = TEMPLATES[tpl]!.filter((t) => t !== truth).map(
      (t) => {
        const diff = [0, 1, 2].filter((n) => ((t ^ truth) >> n) & 1);
        return [subset(t), diff.map((n) => ss[n]!.flip).join(" ")];
      },
    );
    const count = [0, 1, 2].filter((n) => (truth >> n) & 1).length;
    return {
      branch: count === 1 ? "성립하는 것이 하나" : "성립하는 것이 둘",
      slots: ss.map((s) => s.text.replace(/\$/g, "")),
      answer: subset(truth),
      steps: [
        ...[i, j, k].map((a, n) => {
          const c = TRUE[a]!;
          const ok = (truth >> n) & 1;
          const lines = chainLines(c).map(tex).join("=");
          return ok
            ? `${LABEL[n]}. $${lines}$이므로 항상 성립한다.`
            : `${LABEL[n]}. 좌변은 $${lines}$이고, 이것은 우변 $${ss[n]!.text.replace(/\$/g, "").split("=")[1]}$와 같은 집합이 아니므로 항상 성립하지는 않는다.`;
        }),
        `따라서 항상 성립하는 것은 ${subset(truth)}이다.`,
      ],
      wrong,
    };
  },
  check(slots, _form, choices) {
    need(slots.length === 3);
    // 다른 길: 등식마다 칸 여덟에서 양변을 견주어 참 · 거짓을 매긴다.
    let t = 0;
    slots.forEach((s, n) => {
      const [l, r] = String(s).split("=");
      need(l !== undefined && r !== undefined, "등식이 아닙니다.");
      if (mask(parse(l!), 3) === mask(parse(r!), 3)) t |= 1 << n;
    });
    need(t !== 0, "성립하는 것이 없습니다.");
    const ans = subset(t);
    need(
      choices.filter((c) => c === ans).length === 1,
      "바른 보기가 하나가 아닙니다.",
    );
    return res(ans);
  },
});
