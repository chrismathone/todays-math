/**
 * 12-2 거리의 제곱의 합이 일정한 점의 자취 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «제곱의 합 · 차».
 *
 * 판단: P(x, y) 로 놓고 PA² + PB² (+ PC²) = k 를 전개 → x², y² 의 계수가 점의 개수 n → n 으로 나눠 완전제곱식 →
 * 중심은 두 점의 중점(세 점이면 무게중심) · r² = (k − Σ(중심까지의 거리의 제곱))/n.
 * 묻는 것(총괄 답 6 — «중심은 중점»만 외워도 맞는 물음은 두지 않는다): 원의 넓이 kπ 의 k / 일반형 x²+y²+ax+by+c=0 의 a+b+c
 * / a−b+c(첫 검토 fix-112a 3 — 중심의 두 좌표의 합이 0 이면 a+b+c 는 중심의 부호를 반대로 보아도 같다. 발문은 끝에 붙여 옛 판 번호를 지킨다).
 * 반지름의 제곱이 양수인 것만 싣는다(r² 를 먼저 정하고 k 를 거꾸로 셈한다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ③ 상수항을 n 으로 나누지 않음 · 반지름의 제곱을 k/n 으로 ·
 * (계수 물음) 중심의 부호를 반대로 봄.
 * 같은 문항: 옮기기 · 돌리기 · 뒤집기 · 늘이기 — 열쇠는 점들 사이의 거리의 제곱과 r² 를 공약수로 나눈 것.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  circleKey,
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

const KEY = "sum-squares-locus";
/** 점의 개수 n(2 · 3) · 세 점의 좌표(두 점이면 셋째는 0, 0) · 반지름의 제곱 · 묻는 것(0 넓이 · 1 a+b+c · 2 a−b+c) */
type Args = [
  cnt: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  r2: number,
  ask: number,
];
const BRANCH = ["두 점", "세 점"] as const;
const NAMES = ["A", "B", "C"] as const;
const ASK = [
  "이 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값을 구하시오.",
  "이 원의 방정식을 $x^{2}+y^{2}+ax+by+c=0$이라 할 때, $a+b+c$의 값을 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
  "이 원의 방정식을 $x^{2}+y^{2}+ax+by+c=0$이라 할 때, $a-b+c$의 값을 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
] as const;
/** 일반형의 계수로 묻는 값 */
const coefAsk = (ask: number, A: number, B: number, C: number) =>
  ask === 2 ? A - B + C : A + B + C;
/** 발문의 차례: 두 점 넓이 · 두 점 a+b+c · 세 점 넓이 · 세 점 a+b+c(옛 판) · 두 점 a−b+c · 세 점 a−b+c(첫 검토 뒤) */
const formOf = (cnt: number, ask: number) =>
  ask === 2 ? 4 + (cnt - 2) : (cnt - 2) * 2 + ask;
const askOf = (form: number) => (form >= 4 ? 2 : form % 2);

const ptsOf = (a: Args) =>
  [
    [a[1], a[2]],
    [a[3], a[4]],
    [a[5], a[6]],
  ].slice(0, a[0]) as [number, number][];

function solve(...a: Args) {
  const [cnt, , , , , , , r2, ask] = a;
  const ps = ptsOf(a);
  const gx = ps.reduce((t, p) => t + p[0], 0) / cnt;
  const gy = ps.reduce((t, p) => t + p[1], 0) / cnt;
  const spread = ps.reduce(
    (t, p) => t + (p[0] - gx) ** 2 + (p[1] - gy) ** 2,
    0,
  );
  const total = ps.reduce((t, p) => t + p[0] ** 2 + p[1] ** 2, 0);
  const k = cnt * r2 + spread;
  const C = gx * gx + gy * gy - r2;
  const value = (rr: number, cc: number, sx = 1) =>
    ask ? coefAsk(ask, -2 * gx * sx, -2 * gy * sx, cc) : rr;
  const answer = value(r2, C);
  // ③ 상수항을 n 으로 나누지 않음 · 반지름의 제곱을 k/n 으로 · (계수 물음) 중심의 부호를 반대로 봄(첫 검토 fix-112a 3)
  const slips = [
    value(gx * gx + gy * gy - (total - k), total - k),
    value(k / cnt, gx * gx + gy * gy - k / cnt),
    ...(ask ? [value(r2, C, -1)] : []),
  ];
  return { ps, gx, gy, spread, total, k, C, answer, slips };
}

function bad(...a: Args): string | false {
  const [cnt, , , , , , , r2] = a;
  const s = solve(...a);
  if (!Number.isInteger(s.gx) || !Number.isInteger(s.gy))
    return "중심이 정수가 아님";
  if (cnt === 3) {
    const [p, q, r] = s.ps as [
      [number, number],
      [number, number],
      [number, number],
    ];
    if ((q[0] - p[0]) * (r[1] - p[1]) === (q[1] - p[1]) * (r[0] - p[0]))
      return "세 점이 한 직선 위";
  } else if (s.ps[0]![0] === s.ps[1]![0] && s.ps[0]![1] === s.ps[1]![1])
    return "두 점이 같음";
  if (r2 <= 0) return "원이 아님";
  if (s.k > 120) return "상수가 큼";
  // 첫 검토(fix-112a 4): 상수가 두 점 사이의 거리의 제곱과 같으면 자취가 선분 AB 를 지름으로 하는 원이다(12-7 과 같은 원 · 지름으로 보아도 맞음)
  if (cnt === 2) {
    const [[x1, y1], [x2, y2]] = s.ps as [[number, number], [number, number]];
    if ((x1 - x2) ** 2 + (y1 - y2) ** 2 === s.k)
      return "자취가 선분 AB 를 지름으로 하는 원";
  }
  if (usedBefore(s.gx, s.gy, r2)) return "앞 차시가 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  const printed = [...s.ps.flat(), s.k].map(Math.abs);
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  return false;
}

/** 닮음을 지운 꼴: 점 사이의 거리의 제곱들과 r² 를 공약수로 나눈 것 */
function shape(...a: Args): string {
  const s = solve(...a);
  const d = (i: number, j: number) =>
    (s.ps[i]![0] - s.ps[j]![0]) ** 2 + (s.ps[i]![1] - s.ps[j]![1]) ** 2;
  const sides =
    a[0] === 2 ? [d(0, 1)] : [d(0, 1), d(1, 2), d(0, 2)].sort((x, y) => x - y);
  const g = [...sides, a[7]].reduce((x, y) => gcd(x, y));
  return `${a[0]}|${sides.map((v) => v / g).join(",")}|${a[7] / g}`;
}

function interleave(list: Args[]): Args[] {
  const lanes = [2, 3].flatMap((c) =>
    [0, 1, 2].map((ask) => list.filter((a) => a[0] === c && a[8] === ask)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
const R2 = [2, 3, 5, 8, 10, 13, 17, 20];
/**
 * 첫 검토(fix-112a)를 지난 조건. 검토의 25 · 29(중심 (−1, 1) · (2, −2) — a+b+c 는 중심의 부호를 반대로 보아도 같다)는 물음을 a − b + c 로,
 * 28(A(1, 5) · B(3, 3) · 합 8 = AB² — 선분 AB 를 지름으로 하는 원)은 합을 24 로 바꿨다(답 −2) — 검토가 준 12 의 원
 * (x − 2)² + (y − 4)² = 4 는 검토를 지난 12-11 의 78 의 자취 (x + 4)² + (y − 2)² = 4 와 같은 원이다. 25 의 답은 −14. 29 는 물음만 바꾸면
 * 답 −2 가 발문의 C(1, 2) 의 2 와 같아(풀지 않고 고를 수 있음) 반지름의 제곱을 2 → 3 으로 바꿨다(상수 44 → 47 · 답 −3).
 */
const REVIEWED: Args[] = [
  [2, -3, -2, 1, -4, 0, 0, 8, 0],
  [3, 0, -3, 0, -2, 3, -1, 8, 0],
  [2, 1, 5, 3, 3, 0, 0, 10, 1],
  [3, 5, -4, 0, -4, 1, 2, 3, 2],
  [2, -5, 2, 3, 0, 0, 0, 10, 0],
  [3, 2, 2, -3, 5, -2, -1, 17, 0],
  [2, -4, 3, -4, -5, 0, 0, 13, 1],
  [3, -2, 2, 1, 4, -2, -3, 20, 2],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      [
        ...span(-5, 5).flatMap((x1) =>
          span(-5, 5).flatMap((y1) =>
            span(-5, 5).flatMap((x2) =>
              span(-5, 5).flatMap((y2) =>
                R2.flatMap((r2) =>
                  [0, 1].map((ask): Args => [2, x1, y1, x2, y2, 0, 0, r2, ask]),
                ),
              ),
            ),
          ),
        ),
        ...span(-2, 2).flatMap((gx) =>
          span(-2, 2).flatMap((gy) =>
            span(-3, 3).flatMap((u1) =>
              span(-3, 3).flatMap((v1) =>
                span(-3, 3).flatMap((u2) =>
                  span(-3, 3).flatMap((v2) =>
                    R2.flatMap((r2) =>
                      [0, 1].map((ask): Args => [
                        3,
                        gx + u1,
                        gy + v1,
                        gx + u2,
                        gy + v2,
                        gx - u1 - u2,
                        gy - v1 - v2,
                        r2,
                        ask,
                      ]),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ].filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

const dist = (p: readonly [number, number]) =>
  `${sqText("x", p[0])}+${sqText("y", p[1])}`;

export const sumSquares = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "거리의 제곱의 합이 일정한 점의 자취",
  ability: "calculation",
  plan: "점 P 의 좌표를 (x, y) 로 놓고 거리의 제곱을 각각 x, y 의 식으로 써서 더한다. x², y² 의 계수로 양변을 나누고 완전제곱식으로 고쳐 원을 읽는다.",
  why: "거리의 제곱의 합은 x², y² 의 계수가 같은 이차식이다 — 그 계수로 나누면 원의 방정식이 되고, 중심은 점들의 중점이나 무게중심이다.",
  concepts: [1, 3],
  pre: [],
  bundle: "제곱의 합 · 차",
  prompt: [
    ...ASK.slice(0, 2).map(
      (q) =>
        `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}^{2}+${seg("PB")}^{2}=@$를 만족시키는 점 $${P("P")}$의 자취는 원이다. ${q}`,
    ),
    ...ASK.slice(0, 2).map(
      (q) =>
        `세 점 $${P("A")}@$, $${P("B")}@$, $${P("C")}@$에 대하여 $${seg("PA")}^{2}+${seg("PB")}^{2}+${seg("PC")}^{2}=@$를 만족시키는 점 $${P("P")}$의 자취는 원이다. ${q}`,
    ),
    `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 $${seg("PA")}^{2}+${seg("PB")}^{2}=@$를 만족시키는 점 $${P("P")}$의 자취는 원이다. ${ASK[2]}`,
    `세 점 $${P("A")}@$, $${P("B")}@$, $${P("C")}@$에 대하여 $${seg("PA")}^{2}+${seg("PB")}^{2}+${seg("PC")}^{2}=@$를 만족시키는 점 $${P("P")}$의 자취는 원이다. ${ASK[2]}`,
  ],
  args: [],
  more: {
    domain:
      "두 점은 -5 ~ 5 의 정수 좌표(중점이 정수) · 세 점은 무게중심이 -2 ~ 2 이고 무게중심에서 -3 ~ 3 떨어진 정수 좌표(한 직선 위가 아님) · 반지름의 제곱 2 ~ 20 · 상수 120 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "상수항을 점의 개수로 나누지 않은 값 · 반지름의 제곱을 상수 ÷ 점의 개수로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "거리의 제곱 둘 · 셋을 더해 정리 · 계수로 나눔 · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      return [`h2f12:sumsq:${shape(...a)}`, circleKey(s.gx, s.gy, a[7])];
    },
    count: 8,
    audit(...a) {
      const s = solve(...a);
      const got = byText(
        s.ps.map((p) => pt(p[0], p[1])),
        s.k,
        a[8],
      );
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(계수로 나눠 원을 읽음)을 빼면 상수항을 나누지 않은 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [cnt, , , , , , , r2, ask] = a;
    const s = solve(...a);
    const names = NAMES.slice(0, cnt);
    const sum = names.map((nm) => `${seg(`P${nm}`)}^{2}`).join("+");
    const each = s.ps
      .map((p, i) => `${seg(`P${names[i]}`)}^{2}=${dist(p)}`)
      .join(", ");
    const sx = s.ps.reduce((t, p) => t + p[0], 0);
    const sy = s.ps.reduce((t, p) => t + p[1], 0);
    const raw = `${poly([
      [cnt, "x^{2}"],
      [cnt, "y^{2}"],
      [-2 * sx, "x"],
      [-2 * sy, "y"],
      [s.total - s.k, ""],
    ])}=0`;
    const [A, B] = [-2 * s.gx, -2 * s.gy];
    const where =
      cnt === 2
        ? `선분 $${P("AB")}$의 중점`
        : `삼각형 $${P("ABC")}$의 무게중심`;
    const last = ask
      ? `따라서 $a=${ft(A)}$, $b=${ft(B)}$, $c=${ft(s.C)}$이므로 $${ask === 2 ? "a-b+c" : "a+b+c"}=${ft(s.answer)}$이다.`
      : `따라서 반지름의 길이의 제곱이 $${r2}$이므로 원의 넓이는 $${r2}\\pi$이고 $k=${r2}$이다.`;
    return scrub({
      branch: BRANCH[cnt - 2]!,
      form: formOf(cnt, ask),
      slots: [...s.ps.map((p) => pt(p[0], p[1])), s.k],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면 $${each}$이다.`,
        `$${sum}=${s.k}$에 넣어 정리하면 $${raw}$이다.`,
        `양변을 $${cnt}$로 나누면 $x^{2}+y^{2}${tail(A, B, s.C)}=0$이고, 완전제곱식으로 고치면 $${standard(s.gx, s.gy, r2)}$이다. 이 원의 중심 $${pt(s.gx, s.gy)}$는 ${where}이다.`,
        last,
      ],
    });
  },
  check(slots, form) {
    const pts = slots.slice(0, -1).map(String);
    const k = Number(slots[slots.length - 1]);
    const got = byText(pts, k, askOf(form));
    return res(num(got.value), [
      E(`x^{2}+y^{2}+(${-2 * got.gx})x+(${-2 * got.gy})y+(${got.C})`),
    ]);
  },
});

/** 인쇄된 점과 상수로(저작 쪽 셈을 부르지 않는다): 무게중심 G 에서 Σ PX² = n·PG² + Σ GX² → PG² = (k − Σ GX²)/n */
function byText(pts: readonly string[], k: number, ask: number) {
  const ps = pts.map((s) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  });
  const c = ps.length;
  need(c === 2 || c === 3, "점의 개수가 맞지 않습니다.");
  const gx = ps.reduce((t, p) => t + p[0], 0) / c;
  const gy = ps.reduce((t, p) => t + p[1], 0) / c;
  const r2 =
    (k - ps.reduce((t, p) => t + (p[0] - gx) ** 2 + (p[1] - gy) ** 2, 0)) / c;
  need(r2 > 0, "원이 아닙니다.");
  const C = gx * gx + gy * gy - r2;
  return { gx, gy, C, value: ask ? coefAsk(ask, -2 * gx, -2 * gy, C) : r2 };
}
