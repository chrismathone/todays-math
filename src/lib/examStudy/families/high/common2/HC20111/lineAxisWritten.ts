/**
 * 11-12 한 축에 접하고 중심이 직선 위에 있으며 한 점을 지나는 원(과정) (심화중 · 서술형 · 그림 없음). 설계 §3 · 묶음 «한 축과 두 점».
 *
 * 판단: 중심이 직선 y = mx + n 위에 있으므로 중심 (t, mt + n). x축에 접하므로 반지름 = |mt + n|.
 * 점 P(p, q) 를 지나므로 (p − t)² + (q − mt − n)² = (mt + n)² → t² − 2(p + mq)t + p² + q² − 2nq = 0 → 근이 둘이라 원이 둘.
 * 그 식에서 2q(mt + n) = (p − t)² + q² 이라 중심의 y좌표는 늘 q 와 부호가 같다 — 두 원 모두 점 쪽에 있다(해설에 쓴다).
 * 묻는 것: 두 원의 넓이의 합 Sπ 의 S / 두 원의 반지름의 길이의 합. 반지름은 r = mt + n (q > 0 일 때) 이라 근과 계수의 관계로도 구한다.
 * 채점(총괄 답 ⑪): 원 하나만 구하면 근의 기준 절반 · 구한 원에 점을 넣어 맞는지만 본 답안은 그 기준의 점수가 없다.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 접하는 축과 좌표를 바꿈(반지름 = |t|) ④ 원을 하나만.
 * 같은 문항: 축 방향으로 옮기기 · 뒤집기 · 배수 — 바뀌지 않는 것은 |m| 과 (|q|, 점의 x좌표에서 직선의 높이 w = mp + n) 의 비.
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  gcd,
  pick,
  poly,
  pt,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "axis-tangent-line-center-written";
/** 직선 y = mx + n · 점 (p, q) · 묻는 것(0 넓이의 합 · 1 반지름의 합) */
type Args = [m: number, b: number, p: number, q: number, ask: number];
const BRANCH = ["두 원의 넓이의 합", "두 원의 반지름의 길이의 합"] as const;

function solve(...[m, b, p, q, ask]: Args) {
  // t² − 2(p + mq)t + p² + q² − 2bq = 0
  const B = p + m * q;
  const C = p * p + q * q - 2 * b * q;
  const disc = B * B - C;
  const s = Math.sqrt(Math.max(disc, 0));
  const ts = [B - s, B + s];
  const rs = ts.map((t) => Math.abs(m * t + b));
  const value = (r: number[]) =>
    ask ? r.reduce((x, y) => x + y, 0) : r.reduce((x, y) => x + y * y, 0);
  const answer = value(rs);
  // ① 반지름을 |t| 로: (p − t)² + (q − mt − b)² = t² → (m² )t² − 2(p + m(q − b))t + p² + (q − b)² = 0
  const A1 = m * m;
  const B1 = p + m * (q - b);
  const C1 = p * p + (q - b) ** 2;
  const d1 = B1 * B1 - A1 * C1;
  const swap =
    d1 < 0
      ? NaN
      : value(
          [(B1 - Math.sqrt(d1)) / A1, (B1 + Math.sqrt(d1)) / A1].map(Math.abs),
        );
  // ④ 원을 하나만
  const one = rs.map((r) => value([r]));
  return { B, C, disc, ts, rs, answer, swap, one };
}

function bad(...a: Args): string | false {
  const [m, b, p, q] = a;
  if (!m || !q) return "기울기 0 · 점이 축 위";
  const s = solve(...a);
  if (s.disc <= 0) return "원이 둘이 아님";
  if (!s.ts.every(Number.isInteger)) return "중심이 정수가 아님";
  if (s.ts.some((t) => t === 0)) return "중심이 다른 축 위";
  if (s.rs.some((r) => r > 25)) return "원이 큼";
  if (s.rs[0] === s.rs[1]) return "두 원의 반지름이 같음";
  if (p === 0) return "점이 다른 축 위";
  if (s.ts.some((t) => t === p)) return "점이 중심 바로 위 · 아래";
  for (let i = 0; i < 2; i++)
    if (usedBefore(s.ts[i]!, m * s.ts[i]! + b, s.rs[i]! ** 2))
      return "HC20110 이 쓴 원";
  if (s.one.includes(s.answer)) return "원을 하나만 본 값이 정답과 같다";
  if (s.swap === s.answer) return "축과 좌표를 바꾼 값이 정답과 같다";
  if ([m, b, p, q].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((ask) => list.filter((a) => a[4] === ask));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건 */
const REVIEWED: Args[] = [
  [-1, -3, 7, -5, 0],
  [2, 9, -6, -1, 1],
  [-4, 7, 1, -1, 0],
  [1, -6, 7, 8, 1],
  [-1, 11, -7, 1, 0],
  [-2, -11, -3, 5, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-4, 4).flatMap((m) =>
        span(-15, 15).flatMap((b) =>
          span(-8, 8).flatMap((p) =>
            span(-8, 8).flatMap((q) =>
              [0, 1]
                .map((ask): Args => [m, b, p, q, ask])
                .filter((a) => !bad(...a)),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

/** 직선 y = mx + b 의 글 */
const lineText = (m: number, b: number) =>
  `y=${poly([
    [m, "x"],
    [b, ""],
  ])}`;
/** 중심 (t, mt + b) 인 원의 좌변 */
const lhs = (t: number, k: number) =>
  `${t ? `(x${t > 0 ? "-" : "+"}${Math.abs(t)})^{2}` : "x^{2}"}+(y${k > 0 ? "-" : "+"}${Math.abs(k)})^{2}`;

export const lineAxisWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "한 축에 접하고 중심이 직선 위에 있으며 한 점을 지나는 원(과정)",
  ability: "reasoning",
  plan: "중심을 직선 위의 점 (t, mt + n) 으로 놓고, x축에 접하므로 반지름을 |mt + n| 으로 나타낸다. 점을 지나는 조건에서 t 의 이차방정식을 세워 풀고, 두 원의 방정식을 구해 묻는 값을 셈한다.",
  why: "x축에 접하는 원의 반지름은 중심의 y좌표의 절댓값이다 — 중심이 직선 위에 있으면 미지수가 t 하나뿐이고, 점을 지나는 조건이 t 의 이차방정식이 되어 원이 둘이다.",
  concepts: [1, 4],
  pre: [],
  bundle: "한 축과 두 점",
  prompt: [
    "중심이 직선 $@$ 위에 있고 $x$축에 접하며 점 $@$를 지나는 두 원의 방정식을 구하고, 두 원의 넓이의 합을 $S\\pi$라 할 때 $S$의 값을 구하는 과정을 서술하시오.",
    "중심이 직선 $@$ 위에 있고 $x$축에 접하며 점 $@$를 지나는 두 원의 방정식을 구하고, 두 원의 반지름의 길이의 합을 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "직선 y = mx + n (m 은 0 이 아닌 -3 ~ 3 · n 은 -9 ~ 9) · 점 (p, q) 는 축 위가 아닌 -6 ~ 6 · 두 중심이 정수 · 반지름 20 이하 · HC20110 이 쓴 원은 뺀다 · 물음 둘",
    when: "원을 하나만 본 값 · 반지름을 중심의 x좌표의 절댓값으로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "중심 놓기 · 반지름 = 좌표 · 이차방정식 · 두 원의 방정식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [m, b, p, q] = a;
      const w = m * p + b;
      const g = gcd(Math.abs(q), Math.abs(w)) || 1;
      const s = solve(...a);
      return [
        `h2f11:linetan:${Math.abs(m)}|${Math.abs(q) / g}|${(Math.sign(q) * w) / g}`,
        ...s.ts.map((t, i) => circleKey(t, m * t + b, s.rs[i]! ** 2)),
      ];
    },
    count: 6,
    audit(...a) {
      const [m, b, p, q, ask] = a;
      return (
        byText(lineText(m, b), pt(p, q), ask).value !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(축에 접하면 반지름 = 다른 좌표)을 빼면 반지름을 |t| 로 본 값
    drop: (...a) => {
      const v = solve(...a).swap;
      return Number.isNaN(v) ? "$0$" : `$${ft(Math.round(v * 1000) / 1000)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [m, b, p, q, ask] = a;
    const s = solve(...a);
    const P = pt(p, q);
    const line = lineText(m, b);
    const mt = poly([
      [m, "t"],
      [b, ""],
    ]);
    const eq = `${poly([
      [1, "t^{2}"],
      [-2 * s.B, "t"],
      [s.C, ""],
    ])}=0`;
    const [t1, t2] = s.ts as [number, number];
    const [r1, r2] = s.rs as [number, number];
    const [k1, k2] = [m * t1 + b, m * t2 + b];
    const fac = `(t${t1 > 0 ? "-" : "+"}${Math.abs(t1)})(t${t2 > 0 ? "-" : "+"}${Math.abs(t2)})`;
    const last = ask
      ? `따라서 두 원의 반지름의 길이의 합은 $${r1}+${r2}=${ft(s.answer)}$이다.`
      : `따라서 두 원의 넓이의 합은 $${r1 === 1 ? "" : r1 * r1}\\pi+${r2 === 1 ? "" : r2 * r2}\\pi=${s.answer}\\pi$이므로 $S=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[ask]!,
      form: ask,
      slots: [line, P],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심을 직선 위의 점으로 놓아 미지수를 하나로 줄이고, $x$축에 접하는 조건으로 반지름을 나타낸 뒤 점을 지나는 조건을 쓴다.`,
        [
          `중심이 직선 $${line}$ 위에 있으므로 중심을 $(t, ${mt})$로 놓을 수 있다. 원이 $x$축에 접하므로 반지름의 길이는 $|${mt}|$이고, 원의 방정식은 $(x-t)^{2}+(y-(${mt}))^{2}=(${mt})^{2}$이다. 점 $${P}$를 지나므로 $(${ft(p)}-t)^{2}+(${ft(q)}-(${mt}))^{2}=(${mt})^{2}$이고, 정리하면 $${eq}$이다.`,
          `중심을 직선 위의 점으로 놓았으나 점을 넣어 정리한 이차방정식이 틀렸다.`,
          `중심을 $(a, b)$로 놓고 $b=${poly([
            [m, "a"],
            [b, ""],
          ])}$와 $|b|=r$를 함께 써도 된다. 원의 방정식을 일반형으로 놓고 $y=0$을 넣은 이차방정식이 중근을 가질 조건을 써도 되고, 접점의 $x$좌표나 중심의 $y$좌표를 미지수로 한 이차방정식이어도 된다.`,
          `반지름의 길이를 중심의 $x$좌표의 절댓값 $|t|$로 보았다.`,
          undefined,
          { evidence: "중심이나 접점을 나타내는 미지수에 대한 이차방정식" },
        ],
        [
          `$${eq}$에서 $${fac}=0$이므로 $t=${ft(t1)}$ 또는 $t=${ft(t2)}$이다. 이때 중심의 $y$좌표는 각각 $${ft(k1)}$, $${ft(k2)}$이고 $0$이 아니므로 반지름의 길이가 양수이고, 조건을 만족하는 원은 두 개이다.`,
          `근 하나만 구해 원을 하나만 구했다. 이 기준의 점수를 반만 준다.`,
          `근의 공식으로 풀어도 된다.`,
          `구한 원에 점을 넣어 맞는지만 확인하고 근을 구하지 않았다. 이 경우는 이 기준의 점수를 주지 않는다.`,
          undefined,
          { evidence: "두 근과 그때의 중심" },
        ],
        [
          `반지름의 길이는 각각 $${r1}$, $${r2}$이므로 구하는 두 원의 방정식은 $${lhs(t1, k1)}=${r1 * r1}$, $${lhs(t2, k2)}=${r2 * r2}$이다.`,
          `앞 기준과 관계없이 두 원 가운데 하나의 방정식을 틀리게 썼다. 앞 기준에서 원을 하나만 구했거나 중심의 부호를 잘못 잡은 답은, 그 결과로 쓴 방정식이 바르면 여기서 다시 깎지 않는다.`,
          `원의 방정식을 일반형으로 써도 된다.`,
          `반지름의 길이를 우변에 그대로 써서 제곱을 빠뜨렸다.`,
          undefined,
          { evidence: "두 원의 방정식" },
        ],
        last,
      ],
    });
  },
  check([line, P], form) {
    const got = byText(String(line), String(P), form);
    return res(
      n(got.value),
      // 사실: t 의 이차방정식(좌변) · 두 근 · 두 원의 방정식(좌변)
      [E(got.quad)],
      got.ts.map((t) => ({ name: "t", value: n(t) })),
      got.circles.map((c) => E(c)),
    );
  },
});

/** 인쇄된 직선 · 점으로: 중심 (t, mt + n) 을 직선을 따라 훑어 반지름(|y좌표|)과 점까지의 거리가 같은 t 를 이분법으로 찾는다 */
function byText(line: string, P: string, ask: number) {
  const L = /^y=(-?\d*)x(?:([+-])(\d+))?$/.exec(line);
  need(!!L, "직선을 읽을 수 없습니다.");
  const m = L![1] === "" ? 1 : L![1] === "-" ? -1 : Number(L![1]);
  const b = L![2] ? (L![2] === "-" ? -1 : 1) * Number(L![3]) : 0;
  const Q = /^\((-?\d+), (-?\d+)\)$/.exec(P);
  need(!!Q, "점을 읽을 수 없습니다.");
  const [p, q] = [Number(Q![1]), Number(Q![2])];
  const g = (t: number) =>
    Math.hypot(p - t, q - (m * t + b)) - Math.abs(m * t + b);
  const ts: number[] = [];
  const step = 0.01;
  for (let t = -100; t < 100; t += step) {
    const [x, y] = [g(t), g(t + step)];
    if (x * y < 0) {
      let [lo, hi] = [t, t + step];
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (g(lo) * g(mid) <= 0) hi = mid;
        else lo = mid;
      }
      ts.push(Math.round(((lo + hi) / 2) * 1e6) / 1e6);
    }
  }
  need(ts.length === 2, "원이 둘이 아닙니다.");
  need(ts.every(Number.isInteger), "중심이 정수가 아닙니다.");
  const rs = ts.map((t) => Math.abs(m * t + b));
  const v = ask ? rs[0]! + rs[1]! : rs[0]! ** 2 + rs[1]! ** 2;
  const quad = `t^{2}-2(${p + m * q})t+${p * p + q * q - 2 * b * q}`;
  const circles = ts.map((t) => `(x-(${t}))^{2}+(y-(${m * t + b}))^{2}`);
  return { value: v, ts, quad, circles };
}
