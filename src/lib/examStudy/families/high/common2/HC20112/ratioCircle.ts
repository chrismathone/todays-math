/**
 * 12-1 두 점에서의 거리의 비가 일정한 점의 자취 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 «거리의 비».
 *
 * 판단: P(x, y) 로 놓고 PA : PB = m : n 을 n·PA = m·PB 로 바꿔 양변을 제곱 → 정리하면 x², y² 의 계수가 같은 식 → 그 계수로 나눠
 * 완전제곱식 → 중심 C = (m²B − n²A)/(m² − n²) · 반지름 r = mn·AB/(m² − n²).
 * 묻는 것: 원의 넓이 kπ 의 k / 중심의 좌표의 합.
 * 핵심 실수(설계 §2 ① ② — 실수대로 끝까지 셈한 값이 보기 · `audit` 이 인쇄된 수로 다시 셈해 견준다): ① 거리의 비를 제곱의 비로
 * (n·PA² = m·PB²) — 늘 보기에 든다 ② 비를 거꾸로(m·PA = n·PB) ③ x², y² 의 계수로 나누지 않고 완전제곱식 ④ 선분 AB 를 지름으로
 * ⑤ 중심과 A(B) 사이의 거리를 반지름으로 ⑥ 내분점을 중심으로 · 중심의 부호.
 * 같은 문항: 옮기기 · 돌리기 · 뒤집기 · 배수 — 열쇠는 비와 B − A 의 꼴(공약수를 지운 것).
 */
import { n, need, res, E } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  P,
  circleKey,
  dihedral,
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
  tail,
  usedBefore,
} from "./kit";

const KEY = "ratio-circle";
/** A(a1, a2) · B(b1, b2) · PA : PB = m : n · 묻는 것(0 넓이 · 1 중심의 좌표의 합) · 정답의 자리 */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  m: number,
  nn: number,
  ask: number,
  pos: number,
];
const BRANCH = ["거리의 비 2 : 1", "그 밖의 비"] as const;
const RATIOS = [
  [2, 1],
  [3, 1],
  [3, 2],
] as const;
const ASK = [
  "이 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값은?",
  "이 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값은?",
] as const;

/** 거리의 비 PA : PB = m : n 인 점의 자취(유리수가 아니면 NaN 이 섞인다) */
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

type Slip = { v: number; why: string };
function slips(...[a1, a2, b1, b2, m, k, ask]: Args): Slip[] {
  const c = circleOf(a1, a2, b1, b2, m, k);
  // ① 제곱의 비: k·PA² = m·PB² → 중심 (mB − kA)/(m − k) · 반지름의 제곱 mk·AB²/(m − k)²
  const sq = {
    cx: (m * b1 - k * a1) / (m - k),
    cy: (m * b2 - k * a2) / (m - k),
    r2: (m * k * c.L) / (m - k) ** 2,
  };
  const rev = circleOf(a1, a2, b1, b2, k, m); // ② 거꾸로
  // ③ 계수로 나누지 않음: x²+y²−2Px−2Qy+K=0 으로 보고 완전제곱식
  const [Px, Py] = [m * m * b1 - k * k * a1, m * m * b2 - k * k * a2];
  const K = m * m * (b1 * b1 + b2 * b2) - k * k * (a1 * a1 + a2 * a2);
  const ratio = `${m} : ${k}`;
  if (!ask)
    return [
      {
        v: sq.r2,
        why: `거리의 비 $${ratio}$를 거리의 제곱의 비로 보아 $${k === 1 ? "" : k}${seg("PA")}^{2}=${m}${seg("PB")}^{2}$에서 원을 구했다.`,
      },
      {
        v: Px * Px + Py * Py - K,
        why: `정리한 식을 $x^{2}$, $y^{2}$의 계수 $${c.g}$로 나누지 않고 완전제곱식을 만들었다.`,
      },
      { v: c.L / 4, why: `선분 $${P("AB")}$를 지름으로 하는 원으로 보았다.` },
      {
        v: (c.cx - a1) ** 2 + (c.cy - a2) ** 2,
        why: `중심과 점 $${P("A")}$ 사이의 거리를 반지름의 길이로 보았다.`,
      },
      {
        v: (c.cx - b1) ** 2 + (c.cy - b2) ** 2,
        why: `중심과 점 $${P("B")}$ 사이의 거리를 반지름의 길이로 보았다.`,
      },
      {
        v: c.L,
        why: `선분 $${P("AB")}$의 길이를 반지름의 길이로 보았다.`,
      },
    ];
  const ix = (k * a1 + m * b1) / (m + k);
  const iy = (k * a2 + m * b2) / (m + k);
  return [
    {
      v: sq.cx + sq.cy,
      why: `거리의 비 $${ratio}$를 거리의 제곱의 비로 보아 $${k === 1 ? "" : k}${seg("PA")}^{2}=${m}${seg("PB")}^{2}$에서 원을 구했다.`,
    },
    {
      v: rev.cx + rev.cy,
      why: `비를 거꾸로 써서 $${m}${seg("PA")}=${k === 1 ? "" : k}${seg("PB")}$로 놓았다.`,
    },
    {
      v: Px + Py,
      why: `정리한 식을 $x^{2}$, $y^{2}$의 계수 $${c.g}$로 나누지 않고 중심을 읽었다.`,
    },
    {
      v: ix + iy,
      why: `선분 $${P("AB")}$를 $${ratio}$로 내분하는 점을 중심으로 보았다.`,
    },
    {
      v: -(c.cx + c.cy),
      why: `완전제곱식에서 중심의 좌표의 부호를 바꾸어 읽었다.`,
    },
    {
      v: (a1 + b1 + a2 + b2) / 2,
      why: `선분 $${P("AB")}$의 중점을 중심으로 보았다.`,
    },
    {
      v: (k * k * (a1 + a2) + m * m * (b1 + b2)) / (m * m + k * k),
      why: `양변을 빼지 않고 더해 $x^{2}$, $y^{2}$의 계수를 $${m * m + k * k}$로 보고 중심을 읽었다.`,
    },
  ];
}

function chosen(answer: number, list: Slip[], pos: number) {
  const seen = new Set([answer]);
  const uniq = list.filter(
    (w) => Number.isInteger(w.v) && !seen.has(w.v) && (seen.add(w.v), true),
  );
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function solve(...a: Args) {
  const [a1, a2, b1, b2, m, k, ask, pos] = a;
  const c = circleOf(a1, a2, b1, b2, m, k);
  const answer = ask ? c.cx + c.cy : c.r2;
  const list = slips(...a);
  return { ...c, answer, list, wrongs: chosen(answer, list, pos) };
}

function bad(...a: Args): string | false {
  const [a1, a2, b1, b2, m, k] = a;
  const s = solve(...a);
  if (![s.cx, s.cy, s.r2].every(Number.isInteger))
    return "중심 · 반지름의 제곱이 정수가 아님";
  if ([s.cx, s.cy].some((v) => Math.abs(v) > 12)) return "중심이 멂";
  if (s.r2 > 200) return "원이 큼";
  if (usedBefore(s.cx, s.cy, s.r2)) return "앞 차시가 쓴 원";
  if ([a1, a2, b1, b2, m, k].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (s.list[0]!.v === s.answer) return "제곱의 비로 본 값이 정답과 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  // 넓이는 ① 이, 중심은 ① 또는 ② 가 보기에 든다(② 의 넓이는 정답과 같다)
  const core = a[6] ? [s.list[0]!.why, s.list[1]!.why] : [s.list[0]!.why];
  if (!s.wrongs.some((w) => core.includes(w.why)))
    return "거리의 비를 잘못 쓴 실수가 보기에 없다";
  return false;
}

/** B − A 를 공약수로 나눈 꼴 */
const unit = (dx: number, dy: number) => {
  const g = gcd(Math.abs(dx), Math.abs(dy)) || 1;
  return dihedral(dx / g, dy / g);
};
const branchOf = (m: number) => (m === 2 ? 0 : 1);

function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [0, 1].flatMap((br) =>
      [0, 1].map((ask) =>
        list.filter((a) => a[7] === p && branchOf(a[4]) === br && a[6] === ask),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건 */
const REVIEWED: Args[] = [
  [6, -6, 9, 3, 2, 1, 1, 4],
  [6, -6, 6, 4, 3, 2, 0, 3],
  [-1, 1, -7, 7, 2, 1, 0, 2],
  [1, 6, -4, 1, 3, 2, 0, 1],
  [1, -4, -2, 8, 2, 1, 1, 3],
  [1, 5, 9, -3, 3, 1, 0, 0],
  [1, -2, -8, -2, 2, 1, 1, 2],
  [-6, 0, 4, 5, 3, 2, 0, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= byPlace(
    pick(
      RATIOS.flatMap(([m, k]) =>
        span(-6, 6).flatMap((a1) =>
          span(-6, 6).flatMap((a2) =>
            span(-9, 9).flatMap((b1) =>
              span(-9, 9).flatMap((b2) =>
                ((a1 === b1 && a2 === b2) ||
                (m * m * (b1 - a1)) % (m * m - k * k) !== 0 ||
                (m * m * (b2 - a2)) % (m * m - k * k) !== 0
                  ? []
                  : [0, 1].flatMap((ask) =>
                      span(0, 4).map((pos): Args => [
                        a1,
                        a2,
                        b1,
                        b2,
                        m,
                        k,
                        ask,
                        pos,
                      ]),
                    )
                ).filter((x) => !bad(...x)),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      4000,
    ),
  ));

export const ratioCircle = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "두 점에서의 거리의 비가 일정한 점의 자취",
  ability: "calculation",
  plan: "점 P 의 좌표를 (x, y) 로 놓고 거리의 비를 거리의 등식으로 바꿔 양변을 제곱한다. 정리한 식을 x², y² 의 계수로 나눠 완전제곱식으로 고치면 중심과 반지름이 나온다.",
  why: "거리의 비가 일정한 점은 거리의 등식을 제곱해 정리하면 x², y² 의 계수가 같은 이차식을 만족시킨다 — 그 식은 원을 나타낸다.",
  concepts: [1, 2],
  pre: [],
  bundle: "거리의 비",
  prompt: ASK.map(
    (q) =>
      `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}:${seg("PB")}=@:@$를 만족시키는 점 $${P("P")}$의 자취는 원이다. ${q}`,
  ),
  args: [],
  more: {
    domain:
      "A 는 -6 ~ 6 · B 는 -9 ~ 9 의 정수 좌표 · 비 2 : 1 · 3 : 1 · 3 : 2 · 중심은 정수(-12 ~ 12) · 반지름의 제곱은 200 이하의 정수 · 앞 차시가 쓴 원은 뺀다",
    when: "거리의 비를 제곱의 비로 본 값이 정답과 다르고 보기에 들며, 핵심 실수 넷의 값이 서로 다른 정수이고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "거리의 등식 · 제곱 · 정리 · 계수로 나눔 · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => `${solve(...a).answer}|${a[6]}`,
    same: (...a) => {
      const [a1, a2, b1, b2, m, k] = a;
      const s = solve(...a);
      return [
        `h2f12:ratio:${m}:${k}|${unit(b1 - a1, b2 - a2)}`,
        // 총괄 답 5 — «두 점 사이의 거리와 비»는 12-1 · 12-8 · 12-10 에서 한 번씩
        `h2f12:ratiodist:${m}:${k}|${s.L}`,
        circleKey(s.cx, s.cy, s.r2),
        dirRatioKey(b1 - a1, b2 - a2, m, k, a[6] ? "centre" : "area"),
      ];
    },
    count: 8,
    audit(...a) {
      const [a1, a2, b1, b2, m, k, ask] = a;
      const s = solve(...a);
      const got = byText(pt(a1, a2), pt(b1, b2), m, k);
      if ((ask ? got.cx + got.cy : got.r2) !== s.answer)
        return "정답을 다른 길로 구한 값과 다르다";
      // 오답을 인쇄된 수로 다시 셈한다
      const L = (b1 - a1) ** 2 + (b2 - a2) ** 2;
      const g = m * m - k * k;
      const C = [(m * m * b1 - k * k * a1) / g, (m * m * b2 - k * k * a2) / g];
      const sqg = m - k;
      const sqC = [(m * b1 - k * a1) / sqg, (m * b2 - k * a2) / sqg];
      const Px = m * m * b1 - k * k * a1;
      const Py = m * m * b2 - k * k * a2;
      const K = m * m * (b1 * b1 + b2 * b2) - k * k * (a1 * a1 + a2 * a2);
      const redo = new Map<string, number>(
        ask
          ? [
              ["제곱의 비로", sqC[0]! + sqC[1]!],
              [
                "거꾸로",
                (k * k * b1 - m * m * a1) / (k * k - m * m) +
                  (k * k * b2 - m * m * a2) / (k * k - m * m),
              ],
              ["나누지 않고", Px + Py],
              [
                "내분하는 점",
                (k * a1 + m * b1) / (m + k) + (k * a2 + m * b2) / (m + k),
              ],
              ["부호를 바꾸어", -(C[0]! + C[1]!)],
              ["중점을", (a1 + b1 + a2 + b2) / 2],
              [
                "로 보고 중심을",
                (k * k * (a1 + a2) + m * m * (b1 + b2)) / (m * m + k * k),
              ],
            ]
          : [
              ["제곱의 비로", (m * k * L) / (sqg * sqg)],
              ["나누지 않고", Px * Px + Py * Py - K],
              ["지름으로", L / 4],
              ["점 $\\mathrm{A}$ 사이", (C[0]! - a1) ** 2 + (C[1]! - a2) ** 2],
              ["점 $\\mathrm{B}$ 사이", (C[0]! - b1) ** 2 + (C[1]! - b2) ** 2],
              ["길이를 반지름", L],
            ],
      );
      for (const w of s.wrongs ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, m, k, ask] = a;
    const s = solve(...a);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const kk = k * k;
    const mm = m * m;
    const lhsK = k === 1 ? "" : `${k}`;
    const dist = (x: number, y: number) =>
      `${sqText("x", x)}+${sqText("y", y)}`;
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
      : `따라서 반지름의 길이의 제곱이 $${s.r2}$이므로 원의 넓이는 $${s.r2}\\pi$이고 $k=${s.r2}$이다.`;
    return scrub({
      branch: BRANCH[branchOf(m)]!,
      form: ask,
      slots: [pt(a1, a2), pt(b1, b2), m, k],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $${seg("PA")}:${seg("PB")}=${m}:${k}$이므로 $${lhsK}${seg("PA")}=${m}${seg("PB")}$이고, 양변을 제곱하면 $${kk === 1 ? "" : kk}${seg("PA")}^{2}=${mm}${seg("PB")}^{2}$이다.`,
        `곧 $${kk === 1 ? dist(a1, a2) : `${kk}\\{${dist(a1, a2)}\\}`}=${mm}\\{${dist(b1, b2)}\\}$이고, 정리하면 $${raw}$이다.`,
        `양변을 $${s.g}$로 나누면 $x^{2}+y^{2}${tail(A, B, C)}=0$이고, 완전제곱식으로 고치면 $${standard(s.cx, s.cy, s.r2)}$이다.`,
        last,
      ],
    });
  },
  check([A, B, m, k], form) {
    const got = byText(String(A), String(B), Number(m), Number(k));
    const v = form ? got.cx + got.cy : got.r2;
    return res(n(v), [
      E(
        `x^{2}+y^{2}+(${-2 * got.cx})x+(${-2 * got.cy})y+(${got.cx ** 2 + got.cy ** 2 - got.r2})`,
      ),
    ]);
  },
});

/**
 * 인쇄된 두 점과 비로(저작 쪽 셈을 부르지 않는다): 자취인 원은 직선 AB 위의 두 점 — 선분 AB 를 m : n 으로 내분하는 점과
 * A 에서 B 쪽으로 뻗어 PA = (m/n)·PB 가 되는 다른 한 점 — 을 지름의 양 끝으로 한다.
 */
function byText(A: string, B: string, m: number, k: number) {
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [a1, a2] = read(A);
  const [b1, b2] = read(B);
  need(m > 0 && k > 0 && m !== k, "비가 원을 만들지 않습니다.");
  need(a1 !== b1 || a2 !== b2, "두 점이 같습니다.");
  // 직선 AB 위의 점 A + t(B − A): PA = |t|·AB · PB = |t − 1|·AB → k|t| = m|t − 1|
  const t1 = m / (m + k);
  const t2 = m / (m - k);
  const at = (t: number) => [a1 + t * (b1 - a1), a2 + t * (b2 - a2)] as const;
  const [p, q] = [at(t1), at(t2)];
  const cx = (p[0] + q[0]) / 2;
  const cy = (p[1] + q[1]) / 2;
  const r2 = ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) / 4;
  const round = (v: number) => Math.round(v * 1e9) / 1e9;
  return { cx: round(cx), cy: round(cy), r2: round(r2) };
}
