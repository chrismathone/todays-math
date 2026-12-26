/**
 * 12-10 거리의 비가 일정한 점의 자취(과정) (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 «거리의 비».
 *
 * 판단: P(x, y) → PA : PB = m : k 에서 k·PA = m·PB → 양변을 제곱 → 전개해 정리 → x², y² 의 계수 m² − k² 로 나눔 → 완전제곱식 →
 * 중심 (m²B − k²A)/(m² − k²) · 반지름의 제곱 m²k²·AB²/(m² − k²)².
 * 묻는 것: 원의 넓이 Sπ 의 S / 원의 중심 (a, b) 의 a + b.
 * 채점(첫 검토 HC20111 의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다(0 점은 실수 칸) · 앞 기준의 틀린 식을 바르게
 * 이어 간 답은 뒤 기준에서 다시 깎지 않는다 · 직선 AB 위에서 비가 m : k 인 두 점을 지름의 양 끝으로 잡는 풂도 받는다(총괄 답 12 —
 * 쓰는 낱말은 이 단원의 것으로: «외분» · «아폴로니오스»는 쓰지 않는다).
 * 핵심 실수(`test`): ① 거리의 비를 제곱의 비로(k·PA² = m·PB²) · ② 비를 거꾸로(중심을 묻는 문항만 — 넓이는 같다).
 * 같은 문항 열쇠는 12-1 과 함께: 비와 AB² (총괄 답 5 — «두 점 사이의 거리와 비»는 12-1 · 12-8 · 12-10 에서 한 번씩) · 자취의 원.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  circleKey,
  dirRatioKey,
  ft,
  pick,
  poly,
  pt,
  scrub,
  seg,
  span,
  sqText,
  standard,
  tail,
  usedBefore,
} from "./kit";
import { rootText } from "../HC20110/kit";

const KEY = "ratio-locus-written";
/** A(a₁, a₂) · B(b₁, b₂) · PA : PB = m : k · 묻는 것(0 넓이 · 1 중심) */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  m: number,
  k: number,
  ask: number,
];
const BRANCH = ["넓이", "중심"] as const;
const RATIOS = [
  [2, 1],
  [3, 1],
  [3, 2],
] as const;
const ASK = [
  "그 자취가 나타내는 도형의 넓이를 $S\\pi$라 할 때 $S$의 값을 구하는 과정을 서술하시오.",
  "그 자취가 나타내는 원의 중심의 좌표를 $(a, b)$라 할 때 $a+b$의 값을 구하는 과정을 서술하시오.",
] as const;

function circleOf(
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  m: number,
  k: number,
) {
  const g = m * m - k * k;
  const cx = (m * m * b1 - k * k * a1) / g;
  const cy = (m * m * b2 - k * k * a2) / g;
  const L = (b1 - a1) ** 2 + (b2 - a2) ** 2;
  const r2 = (m * m * k * k * L) / (g * g);
  return { g, cx, cy, L, r2 };
}

function solve(...a: Args) {
  const [a1, a2, b1, b2, m, k, ask] = a;
  const c = circleOf(a1, a2, b1, b2, m, k);
  const value = (cx: number, cy: number, r2: number) => (ask ? cx + cy : r2);
  const answer = value(c.cx, c.cy, c.r2);
  // ① 제곱의 비 · ② 비를 거꾸로(중심만)
  const sq = {
    cx: (m * b1 - k * a1) / (m - k),
    cy: (m * b2 - k * a2) / (m - k),
    r2: (m * k * c.L) / (m - k) ** 2,
  };
  const rev = circleOf(b1, b2, a1, a2, m, k);
  const slips = [
    value(sq.cx, sq.cy, sq.r2),
    ...(ask ? [value(rev.cx, rev.cy, rev.r2)] : []),
  ];
  return { ...c, answer, slips };
}

function bad(...a: Args): string | false {
  const [a1, a2, b1, b2] = a;
  const s = solve(...a);
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if (![s.cx, s.cy, s.r2].every(Number.isInteger))
    return "중심 · 반지름의 제곱이 정수가 아님";
  if ([s.cx, s.cy].some((v) => Math.abs(v) > 13)) return "중심이 멂";
  if (s.r2 > 110) return "원이 큼";
  if (usedBefore(s.cx, s.cy, s.r2)) return "앞 차시가 쓴 원";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if (s.answer === 0) return "답이 0";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((ask) =>
    [0, 1, 2].map((r) =>
      list.filter(
        (a) => a[6] === ask && RATIOS[r]![0] === a[4] && RATIOS[r]![1] === a[5],
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/**
 * 첫 검토(fix-112a)를 지난 조건. 검토의 34(A(−1, 0) · B(4, 0) · 3 : 2 · 넓이)는 12-1 의 4 와 돌리기 · 배수로 같아 A(−5, −6) · B(3, 10) · 3 : 1 로,
 * 37(A(3, 3) · B(−6, −6) · 2 : 1 · 중심)은 35 와 같아 A(2, −7) · B(−1, 8) · 2 : 1 로 바꿨다(검토의 새 수).
 */
const REVIEWED: Args[] = [
  [1, 5, -2, -1, 2, 1, 0],
  [-4, -3, -4, 5, 3, 1, 1],
  [-5, -6, 3, 10, 3, 1, 0],
  [2, -3, 5, 0, 2, 1, 1],
  [5, -5, -1, 4, 2, 1, 0],
  [2, -7, -1, 8, 2, 1, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      RATIOS.flatMap(([m, k]) =>
        span(-5, 5).flatMap((a1) =>
          span(-5, 5).flatMap((a2) =>
            span(-6, 6).flatMap((b1) =>
              span(-6, 6).flatMap((b2) =>
                [0, 1].map((ask): Args => [a1, a2, b1, b2, m, k, ask]),
              ),
            ),
          ),
        ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

const dist = (x: number, y: number) => `${sqText("x", x)}+${sqText("y", y)}`;

export const ratioWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "거리의 비가 일정한 점의 자취(과정)",
  ability: "calculation",
  plan: "점 P 의 좌표를 (x, y) 로 놓고 거리의 비를 거리의 등식으로 바꿔 양변을 제곱한다. 전개해 정리하고 x², y² 의 계수로 나눈 뒤 완전제곱식으로 고쳐 중심과 반지름을 읽는다.",
  why: "거리의 비가 일정한 점은 거리의 등식을 제곱해 정리하면 x², y² 의 계수가 같은 이차식을 만족시킨다 — 그 계수로 나누면 원의 방정식이 된다.",
  concepts: [1, 2],
  pre: [],
  bundle: "거리의 비",
  prompt: ASK.map(
    (q) =>
      `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}:${seg("PB")}=@:@$를 만족시키는 점 $${P("P")}$의 자취의 방정식을 구하고, ${q}`,
  ),
  args: [],
  more: {
    domain:
      "A 는 -5 ~ 5 · B 는 -6 ~ 6 의 정수 좌표(검토의 새 수 34 · 37 은 B 가 이 밖이다) · 비 2 : 1 · 3 : 1 · 3 : 2 · 중심은 정수(-13 ~ 13) · 반지름의 제곱은 110 이하의 정수 · 앞 차시가 쓴 원은 뺀다",
    when: "거리의 비를 제곱의 비로 본 값 · (중심이면) 비를 거꾸로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "거리의 등식 · 제곱 · 정리 · 계수로 나눔 · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , , m, k] = a;
      const s = solve(...a);
      return [
        `h2f12:ratiodist:${m}:${k}|${s.L}`,
        circleKey(s.cx, s.cy, s.r2),
        dirRatioKey(a[2] - a[0], a[3] - a[1], m, k, a[6] ? "centre" : "area"),
      ];
    },
    count: 6,
    audit(...a) {
      const s = solve(...a);
      const got = byText(pt(a[0], a[1]), pt(a[2], a[3]), a[4], a[5]);
      return (
        (a[6] ? got.cx + got.cy : got.r2) !== s.answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(거리의 비를 거리의 등식으로)을 빼면 제곱의 비로 본 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, m, k, ask] = a;
    const s = solve(...a);
    const kk = k * k;
    const mm = m * m;
    const raw = `${poly([
      [s.g, "x^{2}"],
      [s.g, "y^{2}"],
      [-2 * (mm * b1 - kk * a1), "x"],
      [-2 * (mm * b2 - kk * a2), "y"],
      [mm * (b1 * b1 + b2 * b2) - kk * (a1 * a1 + a2 * a2), ""],
    ])}=0`;
    const [A, B, C] = [-2 * s.cx, -2 * s.cy, s.cx * s.cx + s.cy * s.cy - s.r2];
    const last = ask
      ? `따라서 중심의 좌표는 $${pt(s.cx, s.cy)}$이므로 $a+b=${ft(s.answer)}$이다.`
      : `따라서 반지름의 길이의 제곱이 $${s.r2}$이므로 넓이는 $${s.r2}\\pi$이고 $S=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[ask]!,
      form: ask,
      slots: [pt(a1, a2), pt(b1, b2), m, k],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$로 놓고, 거리의 비를 거리의 등식으로 바꾸어 양변을 제곱한 뒤 정리한다.`,
        [
          `$${seg("PA")}:${seg("PB")}=${m}:${k}$이므로 $${k === 1 ? "" : k}${seg("PA")}=${m}${seg("PB")}$이고, 양변을 제곱하면 $${kk === 1 ? "" : kk}${seg("PA")}^{2}=${mm}${seg("PB")}^{2}$이다. 곧 $${kk === 1 ? dist(a1, a2) : `${kk}\\{${dist(a1, a2)}\\}`}=${mm}\\{${dist(b1, b2)}\\}$이다.`,
          `거리의 등식을 세웠으나 제곱한 식에서 한쪽 변의 계수나 괄호를 잘못 썼다.`,
          `$${seg("PA")}^{2}:${seg("PB")}^{2}=${mm}:${kk}$로 바로 써도 된다. 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에서 거리의 비가 $${m}:${k}$인 두 점을 구하는 식을 바르게 세웠으면 이 기준의 점수를 준다.`,
          `거리의 비를 그대로 제곱의 비로 보아 $${k === 1 ? "" : k}${seg("PA")}^{2}=${m}${seg("PB")}^{2}$으로 세웠다.`,
          undefined,
          { evidence: "거리의 비를 제곱한 등식" },
        ],
        [
          `전개해 정리하면 $${raw}$이고, 양변을 $${s.g}$로 나누면 $x^{2}+y^{2}${tail(A, B, C)}=0$이다.`,
          `전개해 정리했으나 $x^{2}$, $y^{2}$의 계수로 나누는 과정에서 일차항이나 상수항의 값을 잘못 구했다. 앞 기준의 식이 틀렸어도 그 식을 바르게 정리했으면 여기서 다시 깎지 않는다.`,
          `계수로 나누지 않고 바로 완전제곱식으로 고쳐도 된다. 두 점을 지름의 양 끝으로 하는 원의 방정식을 바르게 썼으면 이 기준의 점수를 준다. 표준형으로 써도 된다.`,
          `상수항을 $x^{2}$, $y^{2}$의 계수로 나누지 않았다.`,
          undefined,
          { evidence: "정리한 원의 방정식" },
        ],
        [
          `완전제곱식으로 고치면 $${standard(s.cx, s.cy, s.r2)}$이므로, 점 $${P("P")}$의 자취는 중심이 $${pt(s.cx, s.cy)}$이고 반지름의 길이가 $${rootText(s.r2)}$인 원이다.`,
          `완전제곱식으로 고쳤으나 중심의 부호나 반지름의 길이를 잘못 읽었다. 앞 기준의 식이 틀렸어도 그 식에서 바르게 읽었으면 여기서 다시 깎지 않는다.`,
          `직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에서 두 점까지의 거리의 비가 $${m}:${k}$인 두 점을 구해 그 두 점을 지름의 양 끝으로 하는 원으로 구해도 된다. 중심은 직선 $\\overleftrightarrow{\\mathrm{AB}}$ 위에 있다. ${ask ? "반지름의 길이를 따로 적지 않아도 만점이다." : "중심의 좌표를 따로 적지 않거나 반지름의 길이의 제곱만 적어도 만점이다."}`,
          `반지름의 길이의 제곱을 반지름의 길이로 보았다.`,
          undefined,
          { evidence: "원의 중심과 반지름의 길이" },
        ],
        last,
      ],
    });
  },
  check([A, B, m, k], form) {
    const got = byText(String(A), String(B), Number(m), Number(k));
    const v = form ? got.cx + got.cy : got.r2;
    // 채점 줄마다의 사실: 제곱한 등식의 오른쪽(m²·PB²) · 나눈 일반형 · 표준형의 좌변
    return res(
      n(v),
      [E(`${Number(m) ** 2}((x-(${got.q[0]}))^{2}+(y-(${got.q[1]}))^{2})`)],
      [
        E(
          `x^{2}+y^{2}+(${-2 * got.cx})x+(${-2 * got.cy})y+(${got.cx ** 2 + got.cy ** 2 - got.r2})`,
        ),
      ],
      [E(`(x-(${got.cx}))^{2}+(y-(${got.cy}))^{2}`)],
    );
  },
});

/** 인쇄된 두 점과 비로(저작 쪽 셈을 부르지 않는다): k²·PA² = m²·PB² 를 전개해 계수 m² − k² 로 나눈 원 */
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
  return { cx, cy, r2, q };
}
