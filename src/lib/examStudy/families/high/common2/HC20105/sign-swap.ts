/**
 * 5-16 ax+by+c=0 이 지나지 않는 사분면이 주어질 때 계수를 바꾼 직선이 지나지 않는 사분면 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «계수의 부호와 사분면»(5-15 와 같은 판단: 기울기 −a/b · y절편 −c/b 의 부호). 더해지는 판단: 주어진 사분면에서 거꾸로
 * a/b · c/b 의 부호를 읽고, 계수를 바꾼 직선의 기울기 · y절편을 그 둘의 곱 · 몫으로 나타내 부호를 정한다.
 * 막을 오해: 기울기를 A/B 로 읽음(5-15 와 같음) · «계수만 바꿨으니 같은 사분면» — 답이 주어진 사분면과 같은 조건은 고르지
 * 않는다(`test` · `drop`).
 *
 * 설계에서 바꾼 것: 객관식(응객) → 단답형. 보기가 사분면 이름이면 5-15 처럼 차례가 흐트러진다.
 * 갈래: 계수의 차례만 바꿈 / 한 계수의 부호도 바꿈. 같은 수: 바꾼 직선의 꼴 하나는 이 유형에서 한 번만 쓴다.
 */
import { spec } from "../../spec";
import { pick } from "./kit";

const KEY = "sign-swap";
/** 주어진 직선이 지나지 않는 사분면 q, 바꾼 직선의 꼴(`FORMS` 의 차례) */
type Args = [q: number, f: number];
const SYM = ["a", "b", "c"] as const;
/** 바꾼 직선 Ax+By+C 의 세 자리: [글자의 차례, 부호] */
type Form = readonly (readonly [number, number])[];
const FORMS: readonly Form[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
].flatMap((perm) =>
  [
    [1, 1, 1],
    [-1, 1, 1],
    [1, -1, 1],
    [1, 1, -1],
  ]
    .map((sg) => perm.map((p, i): readonly [number, number] => [p, sg[i]!]))
    .filter((f) => !(f.every(([p, s], i) => p === i && s === 1))),
);
const rel = (s: number) => (s > 0 ? ">" : "<");
const QUAD = [1, 2, 3, 4].map((q) => `제$${q}$사분면`);
const missed = (slope: number, cut: number) => (slope > 0 ? (cut > 0 ? 4 : 2) : cut > 0 ? 3 : 1);
/** 지나지 않는 사분면 q 에서 기울기 · y절편의 부호 */
const signsOf = (q: number) => ({ slope: q === 2 || q === 4 ? 1 : -1, cut: q === 3 || q === 4 ? 1 : -1 });
/** 글자의 부호를 b 로 나눈 값의 부호로: a/b · b/b · c/b */
const ratios = (q: number) => {
  const { slope, cut } = signsOf(q);
  return [-slope, 1, -cut];
};
const formText = (f: Form) =>
  f
    .map(([p, s], i) => {
      const body = `${SYM[p]}${["x", "y", ""][i]}`;
      return s < 0 ? `-${body}` : i === 0 ? body : `+${body}`;
    })
    .join("");
/** 바꾼 직선의 기울기 · y절편의 부호 */
function after(q: number, f: Form) {
  const r = ratios(q);
  const [[pa, sa], [pb, sb], [pc, sc]] = f as [[number, number], [number, number], [number, number]];
  // X/Y 의 부호 = (X/b 의 부호) × (Y/b 의 부호)
  const ab = sa * sb * r[pa]! * r[pb]!;
  const cb = sc * sb * r[pc]! * r[pb]!;
  return { slope: -ab, cut: -cb };
}
const answerOf = (q: number, f: Form) => {
  const { slope, cut } = after(q, f);
  return missed(slope, cut);
};
/** X/Y 의 부호를 a/b · c/b 로 말하는 글 */
function ratioText(x: number, y: number, r: readonly number[]): string {
  const v = r[x]! * r[y]!;
  const name = `\\dfrac{${SYM[x]}}{${SYM[y]}}`;
  if (y === 1) return `$${name}${rel(v)}0$`;
  if (x === 1) return `$${name}=1\\div \\dfrac{${SYM[y]}}{b}${rel(v)}0$`;
  return `$${name}=\\dfrac{${SYM[x]}}{b}\\div \\dfrac{${SYM[y]}}{b}${rel(v)}0$`;
}

export const signSwap = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "지나지 않는 사분면이 주어진 직선의 계수를 바꾼 직선",
  ability: "reasoning",
  plan: "주어진 사분면에서 기울기 -a/b와 y절편 -c/b의 부호를 거꾸로 읽어 a/b, c/b의 부호를 정하고, 바꾼 직선의 기울기와 y절편을 그 둘로 나타내 부호를 정한다.",
  why: "기울기와 y절편의 부호로 사분면을 정하는 판단을 거꾸로 쓰고, 계수를 바꾼 직선의 두 값을 a/b, c/b의 곱과 몫으로 옮기는 판단이 더해진다.",
  concepts: [4],
  pre: [],
  bundle: "계수의 부호와 사분면",
  prompt: `세 상수 $a$, $b$, $c$에 대하여 직선 $ax+by+c=0$이 제$@$사분면을 지나지 않을 때, 직선 $@=0$이 지나지 않는 사분면을 구하시오. (단, $abc\\neq 0$)`,
  args: [],
  more: {
    domain: "주어진 사분면 넷 × 바꾼 직선의 꼴 23(세 글자의 차례 여섯 × 부호를 바꾼 자리 없음 · 하나, 그대로인 꼴은 뺀다)",
    when: "답이 주어진 사분면과 다르다(«같은 사분면»으로 맞히지 못하게).",
    branch: "계수의 차례만 바꿈 / 한 계수의 부호도 바꿈",
    load: "—",
    // 부호를 바꾸지 않은 꼴은 답이 제1사분면이 될 수 없다(세 비의 부호가 모두 같아야 하는데, 그러면 주어진 사분면도 1 이다).
    // 섞기만 하면 답 1 을 두 번 채울 자리가 남지 않으므로, 답이 1 인 후보를 앞에 둔다.
    each: () => {
      const all = pick([1, 2, 3, 4].flatMap((q) => FORMS.map((_, f): Args => [q, f])), KEY);
      return [...all.filter(([q, f]) => answerOf(q, FORMS[f]!) === 1), ...all.filter(([q, f]) => answerOf(q, FORMS[f]!) !== 1)];
    },
    test: (q, f) => answerOf(q, FORMS[f]!) === q && "답이 주어진 사분면과 같다",
    twin: (_q, f) => `E16:${f}`,
    same: (_q, f) => [`E16:${f}`],
    count: 8,
    // 더해지는 판단(계수를 바꾼 직선으로 부호를 옮김)을 빼면: 주어진 직선과 같은 사분면을 답한다.
    drop: (q) => QUAD[q - 1]!,
  },
  make(q, fi) {
    const f = FORMS[fi]!;
    const { slope, cut } = signsOf(q);
    const r = ratios(q);
    const t = formText(f);
    const [[pa, sa], [pb, sb], [pc, sc]] = f as [[number, number], [number, number], [number, number]];
    const now = after(q, f);
    const m = answerOf(q, f);
    // 기울기 −A/B = −(sa·sb)·X/Y, y절편 −C/B = −(sc·sb)·Z/Y
    const lead = (s: number) => (-s > 0 ? "" : "-");
    const slopeText = `${lead(sa * sb)}\\dfrac{${SYM[pa]}}{${SYM[pb]}}`;
    const cutText = `${lead(sc * sb)}\\dfrac{${SYM[pc]}}{${SYM[pb]}}`;
    const sl = (s: number) => (s > 0 ? "양수" : "음수");
    return {
      branch: f.some(([, s]) => s < 0) ? "한 계수의 부호도 바꿈" : "계수의 차례만 바꿈",
      slots: [q, t],
      answer: QUAD[m - 1]!,
      steps: [
        `$b\\neq 0$이므로 $ax+by+c=0$은 $y=-\\dfrac{a}{b}x-\\dfrac{c}{b}$이다. 이 직선이 ${QUAD[q - 1]}을 지나지 않으므로 기울기 $-\\dfrac{a}{b}${rel(slope)}0$, $y$절편 $-\\dfrac{c}{b}${rel(cut)}0$이고, $\\dfrac{a}{b}${rel(r[0]!)}0$, $\\dfrac{c}{b}${rel(r[2]!)}0$이다.`,
        `직선 $${t}=0$을 $y$에 대하여 풀면 $y=${slopeText}x${cutText.startsWith("-") ? cutText : `+${cutText}`}$이다.`,
        `${ratioText(pa, pb, r)}이므로 기울기 $${slopeText}${rel(now.slope)}0$이고, ${ratioText(pc, pb, r)}이므로 $y$절편 $${cutText}${rel(now.cut)}0$이다.`,
        `기울기가 ${sl(now.slope)}이고 $y$절편이 ${sl(now.cut)}인 직선은 ${QUAD[m - 1]}을 지나지 않는다.`,
      ],
    };
  },
  check([sq, text]) {
    const q = Number(String(sq).replace(/\D/g, ""));
    // 다른 길: 부호가 맞는 수를 골라 넣고 두 절편의 부호로 정한다. 주어진 직선의 두 절편 −c/a · −c/b 의 부호는
    // 지나지 않는 사분면이 3 이면 (+, +) · 2 이면 (+, −) · 4 이면 (−, +) · 1 이면 (−, −).
    const X0 = q === 2 || q === 3 ? 1 : -1;
    const Y0 = q === 3 || q === 4 ? 1 : -1;
    const val: Record<string, number> = { a: 2 * X0, b: 3 * Y0, c: -1 };
    // c = −1 이면 x절편 −c/a = 1/a, y절편 −c/b = 1/b 의 부호가 a, b 의 부호이다.
    const terms = [...String(text).matchAll(/([+-]?)([abc])([xy]?)/g)];
    if (terms.length !== 3) throw Error("직선의 꼴을 읽을 수 없습니다.");
    const co: Record<string, number> = {};
    for (const [, s, l, v] of terms) co[v || "1"] = (s === "-" ? -1 : 1) * val[l!]!;
    const [A, B, C] = [co.x!, co.y!, co["1"]!];
    const X = -C / A;
    const Y = -C / B;
    const m = X > 0 ? (Y > 0 ? 3 : 2) : Y > 0 ? 4 : 1;
    return { answer: QUAD[m - 1]!, facts: [] };
  },
});
