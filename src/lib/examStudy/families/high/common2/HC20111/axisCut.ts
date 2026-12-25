/**
 * 11-9 한 축에 접하고 다른 축과 두 점에서 만나는 원 (심화하 · 단답형 · 그림 없음). 설계 §3 · 묶음 «축과 만나는 점».
 *
 * 판단: 일반형 x² + y² − 2hx − 2cy + k = 0 (k 를 모른다)을 표준형으로 바꾸면 중심 (h, c) · r² = h² + c² − k.
 * x축에 접하므로 r = |c| → k = h². 이어 x = 0 을 넣은 y² − 2cy + h² = 0 의 두 근이 y축과 만나는 두 점이다
 * (총괄 답 ①: x = 0 · y = 0 을 넣는 풀이 · 중심에서 축에 내린 수선으로 현의 반을 구하는 풀이를 모두 받는다 — 해설은 «반지름 = 좌표»로).
 * 두 점 사이의 거리 2√(c² − h²) 가 정수가 되도록 (|h|, √(c² − h²), |c|) 를 서로소인 피타고라스 세 수로 잡는다(배수는 같은 문항).
 * 묻는 것(갈래): 두 점 사이의 거리 / 두 점과 접점이 만드는 삼각형의 넓이(밑변이 축 위, 높이 |h|).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 접하는 축과 좌표를 바꿈(r = |h| → k = c² → 두 점이 겹친다)
 * · 현의 반을 두 점 사이의 거리로 봄. y축에 접하는 꼴은 x · y 를 맞바꾼 같은 문항이라 인쇄만 바꾼다.
 * HC20110 이 쓴 원(3|5|25 등)은 뺀다.
 */
import { E, coefOf, eq, n, need, res, same } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, pick, poly, pt, scrub, usedBefore } from "./kit";

const KEY = "axis-tangent-cut-other-axis";
/** 접하는 축(0 x축 · 1 y축) · 중심의 «접하는 축 방향» 좌표 h · 다른 좌표 c · 묻는 것(0 거리 · 1 넓이) */
type Args = [axis: number, h: number, c: number, ask: number];
const BRANCH = ["두 점 사이의 거리", "삼각형의 넓이"] as const;
const AX = ["x", "y"] as const;

/** 서로소인 피타고라스 세 수 (|h|, 현의 반, |c|) — 큰 수가 나오지 않는 것 */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [15, 8, 17],
  [7, 24, 25],
  [20, 21, 29],
  [21, 20, 29],
];

function solve(...[, h, c, ask]: Args) {
  const half = Math.sqrt(c * c - h * h);
  const k = h * h;
  const AB = 2 * half;
  const answer = ask ? half * Math.abs(h) : AB;
  // ① r = |h| → k = c² → 두 근이 겹쳐 0 · 현의 반을 거리로
  const slips = ask ? [0, (half * Math.abs(h)) / 2] : [0, half];
  const roots = [c - half, c + half];
  return { half, k, AB, answer, slips, roots };
}

function bad(...a: Args): string | false {
  const [, h, c] = a;
  if (!h || !c) return "중심이 축 위";
  if (Math.abs(c) <= Math.abs(h)) return "다른 축과 만나지 않음";
  const s = solve(...a);
  if (!Number.isInteger(s.half)) return "현의 반이 정수가 아님";
  if (usedBefore(h, c, c * c)) return "HC20110 이 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if ([2 * Math.abs(h), 2 * Math.abs(c)].includes(s.answer))
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((br) => list.filter((a) => a[3] === br));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [0, -20, 29, 0],
  [1, 21, 29, 1],
  [1, -15, 17, 0],
  [1, -5, 13, 1],
  [1, -12, 13, 0],
  [0, 8, 17, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      TRIPLES.flatMap(([h, , c]) =>
        [0, 1].flatMap((axis) =>
          [1, -1].flatMap((sh) =>
            [1, -1].flatMap((sc) =>
              [0, 1].map((ask): Args => [axis, sh * h, sc * c, ask]),
            ),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      200,
    ),
  ));

/** 인쇄 좌표로 — y축에 접하는 꼴은 x · y 를 맞바꾼다 */
const toXY = (axis: number, u: number, v: number) =>
  axis ? ([v, u] as const) : ([u, v] as const);

/** 인쇄할 원의 좌변(상수항 k) */
function lhsText(axis: number, h: number, c: number) {
  const [cx, cy] = toXY(axis, h, c);
  return `x^{2}+y^{2}${poly([
    [-2 * cx, "x"],
    [-2 * cy, "y"],
  ]).replace(/^(?!-)/, "+")}+k`;
}

export const axisCut = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "한 축에 접하고 다른 축과 두 점에서 만나는 원",
  ability: "calculation",
  plan: "일반형을 표준형으로 바꾸어 중심과 반지름의 제곱을 k 로 나타내고, 접하는 축에서 «반지름 = 중심의 좌표»로 k 를 정한다. 이어 다른 축의 방정식(x = 0 또는 y = 0)을 넣어 만나는 두 점을 구한다.",
  why: "x축에 접하는 원은 반지름이 중심의 y좌표의 절댓값이다 — 그것으로 k 가 정해지고, y축 위의 점은 x = 0 을 넣은 이차방정식의 두 근이다.",
  concepts: [1],
  pre: [],
  bundle: "축과 만나는 점",
  prompt: AX.flatMap((ax, i) => {
    const other = AX[1 - i]!;
    return [
      `원 $@=0$이 $${ax}$축에 접할 때, 이 원이 $${other}$축과 만나는 두 점 사이의 거리를 구하시오. (단, $k$는 상수이다.)`,
      `원 $@=0$이 $${ax}$축에 접할 때, 이 원이 $${ax}$축과 접하는 점을 $\\mathrm{T}$, $${other}$축과 만나는 두 점을 $\\mathrm{A}$, $\\mathrm{B}$라 하자. 삼각형 $\\mathrm{TAB}$의 넓이를 구하시오. (단, $k$는 상수이다.)`,
    ];
  }),
  args: [],
  more: {
    domain:
      "(|h|, 현의 반, |c|) 는 서로소인 피타고라스 세 수 아홉(|c| ≤ 29) × 부호 넷 × 접하는 축 둘 × 물음 둘 · HC20110 이 쓴 원은 뺀다",
    when: "접하는 축과 좌표를 바꾼 값(두 점이 겹친다) · 현의 반을 거리로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "표준형 · 접할 조건으로 k · 축 위의 점(이차방정식) · 거리 · 넓이",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h, c] = a;
      return [
        `h2f11:axcut:${Math.abs(h)}|${Math.abs(c)}`,
        circleKey(h, c, c * c),
      ];
    },
    count: 6,
    audit(...a) {
      const [axis, h, c, ask] = a;
      return (
        byText(lhsText(axis, h, c), axis, ask).value !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(반지름 = 접하는 축 쪽 좌표)을 바꾸면 두 점이 겹친다
    drop: () => "$0$",
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [axis, h, c, ask] = a;
    const s = solve(...a);
    const ax = AX[axis]!;
    const other = AX[1 - axis]!;
    const [cx, cy] = toXY(axis, h, c);
    const sq = (v: string, w: number) =>
      `(${v}${w > 0 ? "-" : "+"}${Math.abs(w)})^{2}`;
    const sum = h * h + c * c;
    const tq = poly([
      [1, `${other}^{2}`],
      [-2 * c, other],
      [s.k, ""],
    ]);
    const [y1, y2] = s.roots;
    const [A, B] = [y1!, y2!].map((y) => pt(...toXY(axis, 0, y)));
    const T = pt(...toXY(axis, h, 0));
    const steps = [
      `주어진 식을 변형하면 $${sq("x", cx)}+${sq("y", cy)}=${sum}-k$이므로 중심은 $${pt(cx, cy)}$이고 반지름의 길이의 제곱은 $${sum}-k$이다.`,
      `원이 $${ax}$축에 접하므로 반지름의 길이는 중심의 $${other}$좌표의 절댓값 $${Math.abs(c)}$이다. 곧 $${sum}-k=${c * c}$에서 $k=${s.k}$이다.`,
      `원의 방정식에 $${ax}=0$을 넣으면 $${tq}=0$이고, $(${other}-${ft(y1!)})(${other}-${ft(y2!)})=0$에서 $${other}=${ft(y1!)}$ 또는 $${other}=${ft(y2!)}$이다. 곧 $${other}$축과 만나는 두 점은 $${A}$, $${B}$이다.`,
    ];
    if (ask)
      steps.push(
        `$\\overline{\\mathrm{AB}}=${ft(y2!)}-${y1! < 0 ? `(${ft(y1!)})` : ft(y1!)}=${s.AB}$이고, 접점 $\\mathrm{T}${T}$에서 $${other}$축까지의 거리는 $${Math.abs(h)}$이다.`,
        `따라서 삼각형 $\\mathrm{TAB}$의 넓이는 $\\dfrac{1}{2}\\times${s.AB}\\times${Math.abs(h)}=${ft(s.answer)}$이다.`,
      );
    else
      steps.push(
        `따라서 두 점 사이의 거리는 $${ft(y2!)}-${y1! < 0 ? `(${ft(y1!)})` : ft(y1!)}=${ft(s.answer)}$이다.`,
      );
    return scrub({
      branch: BRANCH[ask]!,
      form: axis * 2 + ask,
      slots: [lhsText(axis, h, c)],
      answer: `$${ft(s.answer)}$`,
      steps,
    });
  },
  check([lhs], form) {
    const axis = Math.floor(form / 2);
    const ask = form % 2;
    const got = byText(String(lhs), axis, ask);
    // 사실: 접할 조건으로 정한 k
    return res(n(got.value), [eq("k", got.k), got.std]);
  },
});

/**
 * 인쇄된 좌변을 읽어 중심 (−A/2, −B/2) 를 구하고, 접하는 축으로 k 를 정한 뒤(반지름 = 다른 좌표의 절댓값),
 * 다른 축의 방정식을 넣은 이차방정식의 두 근으로 묻는 값을 셈한다.
 */
function byText(lhs: string, axis: number, ask: number) {
  const s = E(lhs);
  const num = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  const [P, Q] = [num(coefOf(s, "x")), num(coefOf(s, "y"))];
  need(
    same(s, E(`x^{2}+y^{2}+(${P})x+(${Q})y+k`)),
    "x²+y²+Ax+By+k 꼴이 아닙니다.",
  );
  const [cx, cy] = [-P / 2, -Q / 2];
  // 접하는 축: x축이면 r = |cy|, y축이면 r = |cx|
  const r = axis ? Math.abs(cx) : Math.abs(cy);
  const k = cx * cx + cy * cy - r * r;
  // 다른 축 위: x축에 접하면 x = 0 → y² + Qy + k = 0
  const lin = axis ? P : Q;
  const disc = lin * lin - 4 * k;
  need(disc > 0, "다른 축과 두 점에서 만나지 않습니다.");
  const AB = Math.sqrt(disc);
  const height = axis ? Math.abs(cy) : Math.abs(cx);
  const v = ask ? (AB * height) / 2 : AB;
  const value = Math.round(v);
  need(Math.abs(value - v) < 1e-9, "정수가 아닙니다.");
  // 표준형의 좌변 — 중심의 부호까지 사실로 묶는다
  const std = E(`(x-(${cx}))^{2}+(y-(${cy}))^{2}`);
  return { value, k: Math.round(k), std };
}
