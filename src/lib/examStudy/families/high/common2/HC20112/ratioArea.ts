/**
 * 12-8 거리의 비가 일정한 점과 두 점이 만드는 삼각형의 넓이의 최댓값 (심화하 · 단답형 · 그림 없음). 설계 §3 · 묶음 «거리의 비».
 *
 * 판단: PA : PB = m : k → 제곱해 정리 → 자취는 원 → 그 중심이 직선 AB 위에 있다(직선의 방정식에 넣어 확인) → 원 위의 점과 직선 AB
 * 사이의 거리는 반지름일 때 가장 크다 → 넓이의 최댓값 ½ · AB · r (총괄 답 8 — 왜 높이의 최댓값이 반지름인지 해설과 검산에 쓴다).
 * 갈래: AB 가 좌표축에 평행 / 기울기가 양수 / 기울기가 음수 — 셋으로 나눠 AB 가 축에 평행하지 않은 문항이 절반을 넘는다(총괄 답 8).
 * 핵심 실수(`test`): 높이의 최댓값을 지름으로 봄(두 배).
 * 같은 문항 열쇠: «비와 AB²»는 12-1 · 12-10 과 함께(총괄 답 5) · 자취의 원.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { rootText } from "../HC20110/kit";
import {
  P,
  circleKey,
  dirRatioKey,
  ft,
  gcd,
  pick,
  poly,
  pt,
  scrub,
  seg,
  span,
  sqText,
  standard,
  usedBefore,
} from "./kit";

const KEY = "ratio-triangle-max";
/** A(a₁, a₂) · B(b₁, b₂) · PA : PB = m : k */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  m: number,
  k: number,
];
const BRANCH = [
  "AB 가 좌표축에 평행",
  "AB 의 기울기가 양수",
  "AB 의 기울기가 음수",
] as const;
const RATIOS = [
  [2, 1],
  [3, 1],
  [3, 2],
  [4, 3],
] as const;

const branchOf = (a1: number, a2: number, b1: number, b2: number) =>
  a1 === b1 || a2 === b2 ? 0 : (b2 - a2) * (b1 - a1) > 0 ? 1 : 2;

function solve(...[a1, a2, b1, b2, m, k]: Args) {
  const g = m * m - k * k;
  const cx = (m * m * b1 - k * k * a1) / g;
  const cy = (m * m * b2 - k * k * a2) / g;
  const L = (b1 - a1) ** 2 + (b2 - a2) ** 2;
  const r2 = (m * m * k * k * L) / (g * g);
  const answer = (m * k * L) / (2 * g);
  return { g, cx, cy, L, r2, answer };
}

function bad(...a: Args): string | false {
  const [a1, a2, b1, b2] = a;
  const s = solve(...a);
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if (![s.cx, s.cy, s.r2, s.answer].every(Number.isInteger))
    return "중심 · 반지름의 제곱 · 답이 정수가 아님";
  if ([s.cx, s.cy].some((v) => Math.abs(v) > 10)) return "중심이 멂";
  if (s.r2 > 300) return "원이 큼";
  if (usedBefore(s.cx, s.cy, s.r2)) return "앞 차시가 쓴 원";
  if (s.answer > 99) return "답이 큼";
  if (a.map(Math.abs).includes(s.answer)) return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  // 비스듬한 갈래를 앞에 — AB 가 축에 평행하지 않은 문항이 절반을 넘게(총괄 답 8)
  const lanes = [1, 2, 0].map((br) =>
    list.filter((a) => branchOf(a[0], a[1], a[2], a[3]) === br),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건 */
const REVIEWED: Args[] = [
  [6, -1, -6, -7, 2, 1],
  [-4, 6, 5, -6, 2, 1],
  [-3, -6, -3, 1, 4, 3],
  [-6, -6, 1, 1, 4, 3],
  [6, -6, -6, 6, 2, 1],
  [-1, 6, -1, -6, 2, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      RATIOS.flatMap(([m, k]) =>
        span(-6, 6).flatMap((a1) =>
          span(-6, 6).flatMap((a2) =>
            span(-9, 9).flatMap((b1) =>
              span(-9, 9).map((b2): Args => [a1, a2, b1, b2, m, k]),
            ),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** 두 점을 지나는 직선의 방정식(정수 계수 · x 의 계수가 양수, 없으면 y 의 계수가 양수) */
function lineAB(a1: number, a2: number, b1: number, b2: number) {
  let [p, q] = [b2 - a2, -(b1 - a1)];
  const d = gcd(Math.abs(p), Math.abs(q)) || 1;
  [p, q] = [p / d, q / d];
  if (p < 0 || (p === 0 && q < 0)) [p, q] = [-p, -q];
  const c = -(p * a1 + q * a2);
  const text =
    p === 0
      ? `y=${ft(a2)}`
      : q === 0
        ? `x=${ft(a1)}`
        : `${poly([
            [p, "x"],
            [q, "y"],
            [c, ""],
          ])}=0`;
  return { p, q, c, text };
}

/** 계수 c 와 값 v 의 곱 «c×(v)» (첫 항이 아니면 부호를 앞에) */
const put = (c: number, v: number, first: boolean) => {
  const a = Math.abs(c);
  const sign = c < 0 ? "-" : first ? "" : "+";
  return `${sign}${a === 1 ? "" : `${a}\\times`}${v < 0 && !(first && c === 1) ? `(${ft(v)})` : ft(v)}`;
};

const dist = (x: number, y: number) => `${sqText("x", x)}+${sqText("y", y)}`;

export const ratioArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "거리의 비가 일정한 점과 두 점이 만드는 삼각형의 넓이의 최댓값",
  ability: "reasoning",
  plan: "거리의 비를 제곱해 정리해 점 P 가 그리는 원을 구한다. 그 중심이 직선 AB 위에 있음을 확인하면, 직선 AB 에서 가장 먼 원 위의 점까지의 거리는 반지름이다. 밑변 AB 와 높이 r 로 넓이의 최댓값을 구한다.",
  why: "거리의 비가 일정한 점이 그리는 원은 중심이 직선 AB 위에 있다 — 그래서 원 위의 점에서 직선 AB 까지의 거리는 반지름보다 클 수 없고, 중심에서 AB 에 수직인 방향의 점에서 반지름과 같아진다.",
  concepts: [1, 2],
  pre: [],
  bundle: "거리의 비",
  prompt: [
    `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}:${seg("PB")}=@:@$를 만족시키는 점 $${P("P")}$가 있다. 삼각형 $\\mathrm{PAB}$의 넓이의 최댓값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "A 는 -6 ~ 6 · B 는 -9 ~ 9 의 정수 좌표 · 비 2 : 1 · 3 : 1 · 3 : 2 · 4 : 3 · 중심은 정수(-10 ~ 10) · 반지름의 제곱은 300 이하의 정수 · 답은 99 이하의 정수 · 앞 차시가 쓴 원은 뺀다",
    when: "높이의 최댓값을 지름으로 본 값이 정답과 다르다(언제나 두 배).",
    branch: BRANCH.join(" / "),
    load: "거리의 비의 자취 · 중심이 직선 AB 위에 있음 · 높이의 최댓값 = 반지름 · 넓이",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , , m, k] = a;
      const s = solve(...a);
      return [
        `h2f12:ratiodist:${m}:${k}|${s.L}`,
        circleKey(s.cx, s.cy, s.r2),
        dirRatioKey(a[2] - a[0], a[3] - a[1], m, k, "tri"),
      ];
    },
    count: 6,
    audit(...a) {
      const got = byText(pt(a[0], a[1]), pt(a[2], a[3]), a[4], a[5]);
      return got.value !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(자취가 원이고 중심이 AB 위)을 빼고 높이를 지름으로 본 값
    drop: (...a) => `$${ft(2 * solve(...a).answer)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, m, k] = a;
    const s = solve(...a);
    const [kk, mm] = [k * k, m * m];
    const raw = `${poly([
      [s.g, "x^{2}"],
      [s.g, "y^{2}"],
      [-2 * (mm * b1 - kk * a1), "x"],
      [-2 * (mm * b2 - kk * a2), "y"],
      [mm * (b1 * b1 + b2 * b2) - kk * (a1 * a1 + a2 * a2), ""],
    ])}=0`;
    const line = lineAB(a1, a2, b1, b2);
    const on =
      line.p === 0
        ? `중심의 $y$좌표가 $${ft(s.cy)}$이므로`
        : line.q === 0
          ? `중심의 $x$좌표가 $${ft(s.cx)}$이므로`
          : `$${put(line.p, s.cx, true)}${put(line.q, s.cy, false)}${line.c === 0 ? "" : line.c < 0 ? `-${-line.c}` : `+${line.c}`}=0$이므로`;
    return scrub({
      branch: BRANCH[branchOf(a1, a2, b1, b2)]!,
      form: 0,
      slots: [pt(a1, a2), pt(b1, b2), m, k],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $${k === 1 ? "" : k}${seg("PA")}=${m}${seg("PB")}$이므로 $${kk === 1 ? dist(a1, a2) : `${kk}\\{${dist(a1, a2)}\\}`}=${mm}\\{${dist(b1, b2)}\\}$이다. 정리하면 $${raw}$이다.`,
        `양변을 $${s.g}$로 나누어 완전제곱식으로 고치면 $${standard(s.cx, s.cy, s.r2)}$이므로, 점 $${P("P")}$는 중심이 $${pt(s.cx, s.cy)}$이고 반지름의 길이가 $${rootText(s.r2)}$인 원 위에 있다.`,
        `직선 $\\overleftrightarrow{\\mathrm{AB}}$의 방정식은 $${line.text}$이고, ${on} 원의 중심은 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있다.`,
        `중심이 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있으므로 원 위의 점과 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 사이의 거리는 반지름의 길이 $${rootText(s.r2)}$보다 클 수 없고, 중심을 지나고 직선 $\\overleftrightarrow{\\mathrm{AB}}$에 수직인 직선이 원과 만나는 점에서 그 값이 된다.`,
        `$${seg("AB")}=${rootText(s.L)}$이므로 삼각형 $\\mathrm{PAB}$의 넓이의 최댓값은 $\\dfrac{1}{2}\\times ${rootText(s.L)}\\times ${rootText(s.r2)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([A, B, m, k]) {
    const got = byText(String(A), String(B), Number(m), Number(k));
    // 사실: 자취의 원(좌변)
    return res(n(got.value), [E(`(x-(${got.cx}))^{2}+(y-(${got.cy}))^{2}`)]);
  },
});

/**
 * 인쇄된 두 점과 비로(저작 쪽 셈을 부르지 않는다): 자취의 원을 구하고 그 중심이 직선 AB 위에 있는지 따져,
 * 원 위의 점에서 직선 AB 까지의 거리의 최댓값(중심까지의 거리 + 반지름)으로 넓이의 최댓값을 셈한다.
 */
function byText(A: string, B: string, m: number, k: number) {
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [p, q] = [read(A), read(B)];
  need(m > 0 && k > 0 && m !== k, "비가 맞지 않습니다.");
  const g = m * m - k * k;
  const cx = (m * m * q[0] - k * k * p[0]) / g;
  const cy = (m * m * q[1] - k * k * p[1]) / g;
  const C =
    (m * m * (q[0] ** 2 + q[1] ** 2) - k * k * (p[0] ** 2 + p[1] ** 2)) / g;
  const r2 = cx * cx + cy * cy - C;
  need(r2 > 0, "원이 아닙니다.");
  const L = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
  // 중심에서 직선 AB 까지의 거리 |(B − A) × (C − A)| / AB — 0 이어야 높이의 최댓값이 반지름이다
  const cross = (q[0] - p[0]) * (cy - p[1]) - (q[1] - p[1]) * (cx - p[0]);
  const h = Math.abs(cross) / Math.sqrt(L) + Math.sqrt(r2);
  const v = (Math.sqrt(L) * h) / 2;
  const value = Math.round(v);
  need(Math.abs(v - value) < 1e-9, "정수가 아닙니다.");
  return { cx, cy, r2, L, value };
}
