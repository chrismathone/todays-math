/**
 * 12-3 거리의 제곱의 차가 일정한 점의 자취 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «제곱의 합 · 차».
 *
 * 판단: P(x, y) 로 놓고 PA² − PB² = k 를 전개하면 x², y² 이 지워진다 → 자취는 직선 2(b₁−a₁)x + 2(b₂−a₂)y + (|A|² − |B|² − k) = 0.
 * 묻는 것: 기울기 m 과 y절편 n 의 합 / 이 직선과 두 좌표축으로 둘러싸인 부분의 넓이(총괄 답 7 — 원점을 지나거나 축에 평행한 직선은 싣지 않는다).
 * k ≠ 0 (k = 0 이면 수직이등분선 — 총괄 답 1 로 넣지 않는다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): 상수 k 를 옮기며 부호를 그대로 둠 · 일차항의 2를 빠뜨림.
 * 같은 문항: 옮기기 · 돌리기 · 뒤집기 · 늘이기 · A, B 맞바꿈(k 의 부호) — 열쇠는 |AB|² 와 |k| 를 공약수로 나눈 것.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, gcd, pick, poly, pt, scrub, seg, span, sqText } from "./kit";

const KEY = "diff-squares-locus";
/** 점 A · B 의 좌표 · 상수 k · 묻는 것(0 기울기와 y절편의 합 · 1 넓이) */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  k: number,
  ask: number,
];
const BRANCH = ["기울기와 절편", "좌표축과 만드는 삼각형의 넓이"] as const;
const ASK = [
  "이 직선의 기울기를 $m$, $y$절편을 $n$이라 할 때, $m+n$의 값을 구하시오.",
  "이 직선과 $x$축 및 $y$축으로 둘러싸인 부분의 넓이를 구하시오.",
] as const;

/** 직선 ax + by + c = 0 에서 묻는 값 */
function value(a: number, b: number, c: number, ask: number) {
  if (ask === 0) return (-a - c) / b;
  return Math.abs((c / a) * (c / b)) / 2;
}
const den = (v: number) =>
  [1, 2, 3, 4, 6].find((d) =>
    Number.isInteger(Math.round(v * d * 1e9) / 1e9),
  ) ?? 0;

function solve(...g: Args) {
  const [a1, a2, b1, b2, k, ask] = g;
  const a = 2 * (b1 - a1);
  const b = 2 * (b2 - a2);
  const c = a1 * a1 + a2 * a2 - b1 * b1 - b2 * b2 - k;
  // 나누는 수: 공약수에 x 의 계수의 부호를 붙여 x 의 계수가 양수가 되게 한다
  const d =
    (gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c)) || 1) * Math.sign(a || 1);
  const answer = value(a, b, c, ask);
  // 상수 k 의 부호를 그대로 둠 · 일차항의 2를 빠뜨림
  const slips = [value(a, b, c + 2 * k, ask), value(a / 2, b / 2, c, ask)];
  return { a, b, c, d, answer, slips };
}

function bad(...g: Args): string | false {
  const [a1, a2, b1, b2, k, ask] = g;
  const s = solve(...g);
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if (k === 0) return "수직이등분선";
  if (s.a === 0 || s.b === 0) return "좌표축에 평행한 직선";
  if (s.c === 0) return "원점을 지나는 직선";
  if (ask === 0) {
    if (!den(-s.a / s.b) || !den(-s.c / s.b) || den(s.answer) > 2)
      return "기울기 · 절편이 번거롭다";
  } else {
    if (!Number.isInteger(s.c / s.a) || !Number.isInteger(s.c / s.b))
      return "절편이 정수가 아님";
    if (s.answer > 60) return "넓이가 큼";
  }
  if (s.slips.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  const printed = [a1, a2, b1, b2, k].map(Math.abs);
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  if (s.answer === 0) return "답이 0";
  return false;
}

/** 닮음 · 맞바꿈을 지운 꼴 */
function shape(...g: Args): string {
  const [a1, a2, b1, b2, k] = g;
  const d2 = (a1 - b1) ** 2 + (a2 - b2) ** 2;
  const h = gcd(d2, Math.abs(k));
  return `${d2 / h}|${Math.abs(k) / h}`;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((ask) => list.filter((a) => a[5] === ask));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [-2, 0, -4, -1, 7, 0],
  [4, 1, 2, -1, -12, 1],
  [-3, -2, 0, -3, 18, 0],
  [0, 0, -4, 1, -25, 1],
  [-3, 0, 0, 2, 27, 0],
  [4, 3, -2, 4, -19, 1],
  [-4, -1, 3, -2, -8, 0],
  [-4, -3, -1, 1, -25, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-4, 4)
        .flatMap((a1) =>
          span(-4, 4).flatMap((a2) =>
            span(-4, 4).flatMap((b1) =>
              span(-4, 4).flatMap((b2) =>
                span(-30, 30).flatMap((k) =>
                  [0, 1].map((ask): Args => [a1, a2, b1, b2, k, ask]),
                ),
              ),
            ),
          ),
        )
        .filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

const dist = (x: number, y: number) => `${sqText("x", x)}+${sqText("y", y)}`;
/** y = mx + n 의 글 */
const slopeForm = (m: number, n: number) =>
  `y=${m === 1 ? "" : m === -1 ? "-" : ft(m)}x${n === 0 ? "" : n < 0 ? ft(n) : `+${ft(n)}`}`;

export const diffSquares = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "거리의 제곱의 차가 일정한 점의 자취",
  ability: "calculation",
  plan: "점 P 의 좌표를 (x, y) 로 놓고 두 거리의 제곱을 x, y 의 식으로 써서 뺀다. x², y² 이 지워져 일차식이 남으므로 자취는 직선이다.",
  why: "두 거리의 제곱은 x², y² 의 계수가 모두 1 이라 빼면 이차항이 지워진다 — 남는 것은 일차방정식, 곧 직선이다.",
  concepts: [1, 3],
  pre: [],
  bundle: "제곱의 합 · 차",
  prompt: ASK.map(
    (q) =>
      `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}^{2}-${seg("PB")}^{2}=@$를 만족시키는 점 $${P("P")}$의 자취는 직선이다. ${q}`,
  ),
  args: [],
  more: {
    domain:
      "두 점은 -4 ~ 4 의 정수 좌표 · 상수 k 는 -30 ~ 30 (0 은 뺀다) · 좌표축에 평행하거나 원점을 지나는 직선은 뺀다 · 기울기와 y절편은 분모 6 이하, 답은 분모 2 이하 · 넓이는 절편이 정수이고 60 이하",
    when: "상수 k 를 옮길 때 부호를 그대로 둔 값 · 일차항의 2 를 빠뜨린 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "거리의 제곱 둘을 빼서 정리 · 직선의 기울기와 절편",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // 닮음 꼴 · 직선의 방향(같은 방향이 몰리지 않게) · 두 점의 짝(맞바꿈 포함)
    same: (...a) => {
      const s = solve(...a);
      const h = gcd(Math.abs(s.a), Math.abs(s.b));
      const dir = [Math.abs(s.a) / h, Math.abs(s.b) / h]
        .sort((x, y) => x - y)
        .join(",");
      const pair = [pt(a[0], a[1]), pt(a[2], a[3])].sort().join("");
      return [
        `h2f12:sqdiff:${shape(...a)}`,
        `h2f12:sqdiffdir:${dir}`,
        `h2f12:sqdiffpair:${pair}`,
      ];
    },
    count: 8,
    audit(...a) {
      const s = solve(...a);
      const got = byText(pt(a[0], a[1]), pt(a[2], a[3]), a[4], a[5]);
      return Math.abs(got.value - s.answer) > 1e-9 && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(전개해 정리)에서 상수의 부호를 놓치면
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, k, ask] = g;
    const s = solve(...g);
    const line = (d: number) =>
      `${poly([
        [s.a / d, "x"],
        [s.b / d, "y"],
        [s.c / d, ""],
      ])}=0`;
    const reduce =
      s.d !== 1 ? ` 양변을 $${s.d}$로 나누면 $${line(s.d)}$이다.` : "";
    const last =
      ask === 0
        ? `$${slopeForm(-s.a / s.b, -s.c / s.b)}$이므로 $m=${ft(-s.a / s.b)}$, $n=${ft(-s.c / s.b)}$이고 $m+n=${ft(s.answer)}$이다.`
        : `이 직선의 $x$절편은 $${ft(-s.c / s.a)}$, $y$절편은 $${ft(-s.c / s.b)}$이므로 구하는 넓이는 $\\dfrac{1}{2}\\times${Math.abs(s.c / s.a)}\\times${Math.abs(s.c / s.b)}=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[ask]!,
      form: ask,
      slots: [pt(a1, a2), pt(b1, b2), k],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $${seg("PA")}^{2}=${dist(a1, a2)}$, $${seg("PB")}^{2}=${dist(b1, b2)}$이다.`,
        `$${seg("PA")}^{2}-${seg("PB")}^{2}=${k}$에 넣으면 $x^{2}$과 $y^{2}$이 지워지고, 정리하면 $${line(1)}$이다.${reduce} 따라서 점 $${P("P")}$의 자취는 직선이다.`,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      String(slots[0]),
      String(slots[1]),
      Number(slots[2]),
      form,
    );
    return res(num(got.value), [E(`(${got.a})x+(${got.b})y+(${got.c})`)]);
  },
});

/** 인쇄된 두 점과 상수로(저작 쪽 셈을 부르지 않는다): |PA|² − |PB|² 를 전개한 직선 */
function byText(A: string, B: string, k: number, ask: number) {
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [p, q] = [read(A), read(B)];
  const a = -2 * p[0] + 2 * q[0];
  const b = -2 * p[1] + 2 * q[1];
  const c = p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2 - k;
  need(
    b !== 0 && (ask === 0 || (a !== 0 && c !== 0)),
    "직선의 꼴이 맞지 않습니다.",
  );
  const v = ask === 0 ? (-a - c) / b : Math.abs((c / a) * (c / b)) / 2;
  return { a, b, c, value: v };
}
