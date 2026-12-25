/**
 * 12-5 원 위의 점과 정점을 잇는 선분의 중점 · 내분점의 자취 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «움직이는 점».
 *
 * 판단: 원 위의 점 P(s, t) · 정점 A(p, q) · 선분 AP 위의 점 Q(x, y) 가 AQ : QP = m : n →
 * x = (ms + np)/(m+n), y = (mt + nq)/(m+n) → s, t 를 x, y 로 나타내 원의 방정식에 넣는다 →
 * 중심 (nA + mC)/(m+n) · 반지름 mR/(m+n) 인 원.
 * 원은 일반형으로 준다(완전제곱식으로 중심과 반지름을 먼저 읽는다). 총괄 답 8: 내분점임을 발문에 밝힌다(AQ : QP) ·
 * 비를 거꾸로 본 값이 답과 달라야 한다 · 반지름은 무리수여도 된다(반지름의 제곱이 정수이면 된다).
 * 갈래: 중점 / m : n 내분점. 묻는 것: 원의 넓이 kπ 의 k / 일반형 x²+y²+ax+by+c=0 의 a+b+c.
 * 핵심 실수(`test`): ④ 반지름을 처음 원의 것 그대로 둠(중심만 옮김) · ⑤ 내분의 비를 거꾸로(중점은 해당 없음).
 * 같은 문항: 옮기기 · 돌리기 · 뒤집기 · 늘이기 — 열쇠는 비와 |AC|², R² 를 공약수로 나눈 것. 자취의 원은 차시 전체의 원 열쇠로.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  circleKey,
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readCircle,
  scrub,
  seg,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "inner-point-locus";
/** 원의 중심 (h, k) · 반지름의 제곱 R² · 정점 A(p, q) · 비 m : n · 묻는 것(0 넓이 · 1 a+b+c) */
type Args = [
  h: number,
  k: number,
  R2: number,
  p: number,
  q: number,
  m: number,
  n: number,
  ask: number,
];
const BRANCH = ["중점", "m : n 내분점"] as const;
const ASK = [
  "이 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값을 구하시오.",
  "이 원의 방정식을 $x^{2}+y^{2}+ax+by+c=0$이라 할 때, $a+b+c$의 값을 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
] as const;
const RATIOS: readonly [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];

const value = (X: number, Y: number, r2: number, ask: number) =>
  ask ? -2 * X - 2 * Y + X * X + Y * Y - r2 : r2;
/** A 와 C 를 잇는 선분을 m : n 으로 나눈 자리에 중심 · 반지름의 제곱 */
const locus = (
  h: number,
  k: number,
  R2: number,
  p: number,
  q: number,
  m: number,
  n: number,
) => ({
  X: (n * p + m * h) / (m + n),
  Y: (n * q + m * k) / (m + n),
  r2: (m * m * R2) / (m + n) ** 2,
});

function solve(...g: Args) {
  const [h, k, R2, p, q, m, n, ask] = g;
  const L = locus(h, k, R2, p, q, m, n);
  const answer = value(L.X, L.Y, L.r2, ask);
  const rev = locus(h, k, R2, p, q, n, m);
  // ④ 반지름을 그대로 · ⑤ 비를 거꾸로(중점이면 같아 빼고 본다)
  const slips = [
    value(L.X, L.Y, R2, ask),
    ...(m === n ? [] : [value(rev.X, rev.Y, rev.r2, ask)]),
  ];
  return { ...L, answer, slips, C: h * h + k * k - R2 };
}

function bad(...g: Args): string | false {
  const [h, k, R2, p, q, m, n] = g;
  const s = solve(...g);
  if (
    !Number.isInteger(s.X) ||
    !Number.isInteger(s.Y) ||
    !Number.isInteger(s.r2)
  )
    return "자취의 원이 정수가 아님";
  const d2 = (p - h) ** 2 + (q - k) ** 2;
  if (d2 === R2) return "정점이 원 위";
  if (d2 === 0) return "정점이 원의 중심";
  if (Math.abs(s.C) > 60) return "상수항이 큼";
  if (usedBefore(h, k, R2) || usedBefore(s.X, s.Y, s.r2))
    return "앞 차시가 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if (s.answer === 0) return "답이 0";
  const printed = [2 * h, 2 * k, s.C, p, q, m, n].map(Math.abs);
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((b) =>
    [0, 1].map((ask) =>
      list.filter((a) => +(a[5] !== a[6]) === b && a[7] === ask),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [3, -1, 60, 1, -5, 1, 1, 0],
  [-2, -3, 18, -2, 0, 2, 1, 0],
  [1, 3, 12, -3, 5, 1, 1, 1],
  [-1, 0, 27, -4, 3, 1, 2, 1],
  [1, -2, 56, 1, 0, 1, 1, 0],
  [-3, -1, 64, 1, -5, 3, 1, 0],
  [-3, 3, 76, 1, -3, 1, 1, 1],
  [-3, 3, 75, -3, -2, 3, 2, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      RATIOS.flatMap(([m, n]) =>
        span(1, 100)
          .filter((R2) => Number.isInteger((m * m * R2) / (m + n) ** 2))
          .flatMap((R2) =>
            span(-3, 3).flatMap((h) =>
              span(-3, 3).flatMap((k) =>
                span(-5, 5).flatMap((p) =>
                  span(-5, 5).flatMap((q) =>
                    [0, 1].map((ask): Args => [h, k, R2, p, q, m, n, ask]),
                  ),
                ),
              ),
            ),
          ),
      ).filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

/** 일반형 원의 좌변 글 */
const circleText = (h: number, k: number, R2: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R2))}`;
/** 분수 꼴 글: 분모가 1 이면 분자만 */
const over = (top: string, d: number) =>
  d === 1 ? top : `\\dfrac{${top}}{${d}}`;

export const innerLocus = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원 위의 점과 정점을 잇는 선분의 중점 · 내분점의 자취",
  ability: "calculation",
  plan: "원 위의 점을 P(s, t), 구하는 점을 Q(x, y) 로 놓고 내분점의 공식으로 x, y 를 s, t 로 쓴 뒤, 거꾸로 s, t 를 x, y 로 나타내 원의 방정식에 넣는다.",
  why: "Q 는 A 를 중심으로 P 를 m/(m+n) 배로 줄인 자리에 있다 — 그래서 자취도 원이고 반지름은 m/(m+n) 배, 중심은 A 와 처음 원의 중심을 m : n 으로 내분한 점이다.",
  concepts: [1, 4],
  pre: [],
  bundle: "움직이는 점",
  prompt: [
    ...ASK.map(
      (q) =>
        `원 $@=0$ 위를 움직이는 점 $${P("P")}$와 점 $${P("A")}@$에 대하여, 선분 $${seg("AP")}$의 중점 $${P("Q")}$가 그리는 도형은 원이다. ${q}`,
    ),
    ...ASK.map(
      (q) =>
        `원 $@=0$ 위를 움직이는 점 $${P("P")}$와 점 $${P("A")}@$에 대하여, 선분 $${seg("AP")}$ 위의 점 $${P("Q")}$가 $${seg("AQ")}:${seg("QP")}=@:@$일 때 점 $${P("Q")}$가 그리는 도형은 원이다. ${q}`,
    ),
  ],
  args: [],
  more: {
    domain:
      "처음 원의 중심은 -3 ~ 3 의 정수 좌표 · 반지름의 제곱 100 이하(자취의 반지름의 제곱이 정수) · 정점은 -5 ~ 5 의 정수 좌표(원 위 · 중심은 아님) · 비는 1 : 1, 1 : 2, 2 : 1, 1 : 3, 3 : 1, 2 : 3, 3 : 2 · 앞 차시가 쓴 원은 뺀다",
    when: "반지름을 처음 원의 것으로 둔 값 · (내분점이면) 비를 거꾸로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식으로 처음 원 · 내분점의 좌표 · 거꾸로 풀어 원에 넣음",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [h, k, R2, p, q, m, n] = a;
      const s = solve(...a);
      const d2 = (p - h) ** 2 + (q - k) ** 2;
      const g = gcd(d2, R2);
      // 내분점은 비마다 한 문항(1 : 2 가 몰리지 않게)
      const ratio = m === n ? [] : [`h2f12:innerratio:${m}:${n}`];
      return [
        `h2f12:inner:${m}:${n}|${d2 / g}|${R2 / g}`,
        circleKey(s.X, s.Y, s.r2),
        ...ratio,
      ];
    },
    count: 8,
    audit(...a) {
      const s = solve(...a);
      const got = byText(
        circleText(a[0], a[1], a[2]),
        pt(a[3], a[4]),
        a[5],
        a[6],
        a[7],
      );
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름도 m/(m+n) 배)을 빼면 반지름을 그대로 둔 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [h, k, R2, p, q, m, n, ask] = g;
    const s = solve(...g);
    const d = m + n;
    const mid = m === n;
    const coord = (v: string, w: number) =>
      over(
        poly([
          [m, v],
          [n * w, ""],
        ]),
        d,
      );
    const back = (v: string, w: number) =>
      over(
        poly([
          [d, v],
          [-n * w, ""],
        ]),
        m,
      );
    const how = mid
      ? `점 $${P("Q")}$는 선분 $${seg("AP")}$의 중점이므로`
      : `점 $${P("Q")}$는 선분 $${seg("AP")}$를 $${m}:${n}$${n === 3 ? "으로" : "로"} 내분하므로`;
    const last = ask
      ? `따라서 $a=${ft(-2 * s.X)}$, $b=${ft(-2 * s.Y)}$, $c=${ft(s.X * s.X + s.Y * s.Y - s.r2)}$이므로 $a+b+c=${ft(s.answer)}$이다.`
      : `따라서 반지름의 길이의 제곱이 $${ft(s.r2)}$이므로 원의 넓이는 $${ft(s.r2)}\\pi$이고 $k=${ft(s.r2)}$이다.`;
    return scrub({
      branch: BRANCH[mid ? 0 : 1]!,
      form: (mid ? 0 : 2) + ask,
      slots: mid
        ? [circleText(h, k, R2), pt(p, q)]
        : [circleText(h, k, R2), pt(p, q), m, n],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `주어진 원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R2)}$이다.`,
        `점 $${P("P")}$의 좌표를 $(s, t)$, 점 $${P("Q")}$의 좌표를 $(x, y)$라 하면, ${how} $x=${coord("s", p)}$, $y=${coord("t", q)}$이다.`,
        `곧 $s=${back("x", p)}$, $t=${back("y", q)}$이고, 점 $${P("P")}$는 원 위의 점이므로 $${standard(h, k, R2).replace(/x/g, "s").replace(/y/g, "t")}$에 넣어 정리하면 $${standard(s.X, s.Y, s.r2)}$이다.`,
        last,
      ],
    });
  },
  check(slots, form) {
    const [m, n] = form >= 2 ? [Number(slots[2]), Number(slots[3])] : [1, 1];
    const got = byText(String(slots[0]), String(slots[1]), m, n, form % 2);
    return res(num(got.value), [E(`(x-(${got.X}))^{2}+(y-(${got.Y}))^{2}`)]);
  },
});

/** 인쇄된 원 · 정점 · 비로(저작 쪽 셈을 부르지 않는다): 처음 원의 중심 C 에서 Q 의 자취는 중심 (nA + mC)/(m+n), 반지름의 제곱 m²R²/(m+n)² */
function byText(circle: string, A: string, m: number, n: number, ask: number) {
  const c = readCircle(circle);
  const toN = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  const [h, k, R2] = [toN(c.a), toN(c.b), toN(c.r2)];
  const r = /^\((-?\d+), (-?\d+)\)$/.exec(A);
  need(!!r, "점을 읽을 수 없습니다.");
  need(m > 0 && n > 0, "비가 맞지 않습니다.");
  const [p, q] = [Number(r![1]), Number(r![2])];
  need((p - h) ** 2 + (q - k) ** 2 !== R2, "정점이 원 위에 있습니다.");
  const X = (n * p + m * h) / (m + n);
  const Y = (n * q + m * k) / (m + n);
  const r2 = (m * m * R2) / (m + n) ** 2;
  return { X, Y, value: ask ? -2 * X - 2 * Y + X * X + Y * Y - r2 : r2 };
}
