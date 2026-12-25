/**
 * 15-2 서로 다른 두 점에서 만나도록 하는 상수의 개수 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «거리».
 *
 * 판단: 원의 중심과 반지름을 읽고, 중심과 직선 사이의 거리 d 를 상수의 식으로 쓴 뒤 d < r 을 푼다.
 * 갈래: 상수가 직선의 상수항(|k + n| < √(r²(a² + b²)) → 정수 k 의 개수) / 상수가 원의 상수항(d² < r² = h² + k² − k → 자연수 k 의 개수).
 * 범위의 끝이 정수인 것과 아닌 것을 섞는다 — 끝이 정수가 아닌 것은 유형의 절반까지(총괄 HC20115 지시 2). 끝이 정수이면 등호를 넣은
 * 실수(≤)의 개수가 정답과 다르다.
 * 핵심 실수(`test` — 끝까지 센 값이 정답과 다름): 등호를 넣음 · 거리에서 √(a² + b²) 로 나누지 않음 · 중심의 부호를 반대로(원의 상수항 갈래).
 * 변조: 개수는 거칠어 찍힌 수 하나를 바꿔도 그대로이기 쉽다 — 그래서 중간값(r² 과 (k + n)² < Q · d² 과 r² = h² + k² − k)을 사실로 두어
 * 차시 검사의 변조가 중간값에서 갈리게 한다.
 * 같은 문항 열쇠: 직선의 상수항 갈래는 15-3 · 15-10 과 함께 `rangeKey(r², a² + b²)`(총괄 지시 1) · 원의 상수항 갈래는 (h² + k², d²).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pick,
  poly,
  pt,
  rangeKey,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-range-count";
/** 갈래(0 직선의 상수항 · 1 원의 상수항) · 원의 중심 · 반지름의 제곱(갈래 1 은 0) · 직선 ax + by + c(갈래 0 은 c = 0, 그 자리가 k) */
type Args = [
  br: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
];
const BRANCH = ["상수가 직선의 상수항", "상수가 원의 상수항"] as const;
const EPS = 1e-9;
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < EPS;

type Rule = "" | "eq" | "nodiv" | "sign";
/**
 * 중심 (h, k) · 반지름의 제곱 R(갈래 0) · 직선으로 센 개수와 범위의 끝.
 * 갈래 0: 정수 u = k + n 이 u² < R(a² + b²) — 개수는 끝 √Q 가 정수이면 2√Q − 1, 아니면 2⌊√Q⌋ + 1.
 * 갈래 1: 자연수 k 가 k < M = h² + k² − d² — 개수는 M 이 정수이면 M − 1, 아니면 ⌊M⌋.
 */
function core(
  br: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  rule: Rule = "",
) {
  const s = a * a + b * b;
  const sg = rule === "sign" ? -1 : 1;
  const n0 = a * sg * h + b * sg * k + (br ? c : 0);
  const div = rule === "nodiv" ? 1 : s;
  if (br === 0) {
    const Q = R * div;
    if (!(Q > 0)) return { s, n0, Q, M: NaN, count: 0, whole: false };
    const f = Math.floor(Math.sqrt(Q) + EPS);
    const whole = isInt(Q) && f * f === Math.round(Q);
    const count = whole ? (rule === "eq" ? 2 * f + 1 : 2 * f - 1) : 2 * f + 1;
    return { s, n0, Q, M: NaN, count, whole };
  }
  const M = h * h + k * k - (n0 * n0) / div;
  if (!(M > 0)) return { s, n0, Q: NaN, M, count: 0, whole: false };
  const whole = isInt(M);
  const count = whole
    ? rule === "eq"
      ? Math.round(M)
      : Math.round(M) - 1
    : Math.floor(M);
  return { s, n0, Q: NaN, M, count, whole };
}
/** 일반형 계수(원 x² + y² + Ax + By + C)로 */
const coreG = (
  br: number,
  A: number,
  B: number,
  C: number,
  a: number,
  b: number,
  c: number,
  rule: Rule = "",
) => {
  const [h, k] = [-A / 2, -B / 2];
  return core(br, h, k, h * h + k * k - C, a, b, c, rule);
};
const solve = (...g: Args) => core(...g);

/** 발문에 찍히는 수(갈래 0: 원의 A, B, C · 직선의 a, b / 갈래 1: 원의 A, B · 직선의 a, b, c) */
const printed = (g: Args) => {
  const [br, h, k, R, a, b, c] = g;
  const [A, B, C] = general(h, k, br ? h * h + k * k : R);
  return br ? [A, B, 0, a, b, c] : [A, B, C, a, b, 0];
};

function bad(...g: Args): string | false {
  const [br, h, k, R, a, b, c] = g;
  // 중심의 한 좌표가 0 이면 직선의 그 계수의 부호가 답 · 중간값에 쓰이지 않는다(변조)
  if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  if (br === 0 && c !== 0) return "직선의 상수항 갈래에 상수가 있음";
  if (br === 1 && R !== 0) return "원의 상수항 갈래에 반지름이 있음";
  if (br === 0 && usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.s === 1)
    return "거리에서 나누는 수가 1(나누지 않은 실수가 갈리지 않음)";
  if (s.count < 2 || s.count > 30) return "개수가 2 ~ 30 이 아님";
  const P = printed(g);
  if (P.some((v) => Math.abs(v) > 30)) return "계수가 큼";
  for (const rule of ["eq", "nodiv", "sign"] as const) {
    if (br === 0 && rule === "sign") continue;
    if (rule === "eq" && !s.whole) continue;
    if (solve(...g).count === core(br, h, k, R, a, b, c, rule).count)
      return `실수(${rule})의 개수가 정답과 같다`;
  }
  if (P.map(Math.abs).includes(s.count)) return "답이 발문의 수와 같다";
  return false;
}

/** 방향(a, b) — 나누는 수 a² + b² 가 1 이 아닌 것 */
const DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, 1],
  [1, -2],
  [2, -1],
  [1, 3],
  [3, 1],
  [1, -3],
  [3, -1],
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    const centres = span(-4, 4)
      .flatMap((h) => span(-4, 4).map((k) => [h, k] as const))
      .filter(([h, k]) => h !== 0 && k !== 0);
    // 직선의 상수항 갈래의 답은 (r², 방향)으로 정해진다 — 짝마다 중심을 몇 개 대어 처음 지나는 하나만(같은 열쇠를 여럿 두지 않는다)
    for (const R of span(2, 30))
      for (const [a, b] of DIRS)
        for (const [h, k] of pick(centres, `${KEY}:c:${R}|${a}|${b}`, 6)) {
          const g: Args = [0, h, k, R, a, b, 0];
          if (!bad(...g)) {
            list.push(g);
            break;
          }
        }
    for (const [h, k] of pick(centres, `${KEY}:centre`, 40))
      for (const [a, b] of DIRS)
        for (const c of span(-6, 6)) {
          const g: Args = [1, h, k, 0, a, b, c];
          if (!bad(...g)) list.push(g);
        }
    // 갈래마다 끝이 정수인 것과 아닌 것을 번갈아(공용 고르기는 갈래 안에서 목록의 차례로 고른다 — 정수가 아닌 끝은 절반까지)
    const lanes = [0, 1].flatMap((br) =>
      [true, false].map((w) =>
        pick(
          list.filter((g) => g[0] === br && solve(...g).whole === w),
          `${KEY}:${br}|${w}`,
          60,
        ),
      ),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
/** 원의 상수항이 k 인 원의 글 */
const circleK = (h: number, k: number) =>
  `x^{2}+y^{2}${tail(-2 * h, -2 * k, 0)}+k=0`;
/** 직선의 상수항이 k 인 직선의 글 */
const lineK = (a: number, b: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
  ])}+k=0`;
const lineText = (a: number, b: number, c: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}=0`;
const rootS = (s: number) => {
  const r = Math.round(Math.sqrt(s));
  return r * r === s ? `${r}` : `\\sqrt{${s}}`;
};
/** 1 부터 n 까지(셋 넘으면 ⋯) */
const runText = (lo: number, hi: number) =>
  hi - lo <= 2
    ? span(lo, hi)
        .map((v) => `${v}`)
        .join(", ")
    : `${lo}, ${lo + 1}, \\cdots, ${hi}`;

export const rangeCount = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "서로 다른 두 점에서 만나도록 하는 상수의 개수",
  ability: "calculation",
  plan: "원의 중심과 반지름을 읽고, 중심과 직선 사이의 거리 d 를 상수 k 의 식으로 나타낸 뒤 d < r 을 풀어 k 의 범위를 구하고 그 안의 정수 · 자연수를 센다.",
  why: "원과 직선이 서로 다른 두 점에서 만나는 것은 중심과 직선 사이의 거리가 반지름의 길이보다 작을 때다 — 그 부등식이 상수의 범위가 된다. 끝에서는 접하므로 등호는 들지 않는다.",
  concepts: [1, 2],
  pre: [],
  bundle: "거리",
  prompt: [
    "원 $@$와 직선 $@$가 서로 다른 두 점에서 만나도록 하는 정수 $k$의 개수를 구하시오.",
    "원 $@$와 직선 $@$가 서로 다른 두 점에서 만나도록 하는 자연수 $k$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심 -4 ~ 4 의 정수 좌표(두 좌표 모두 0 아님) · 반지름의 제곱 2 ~ 30(직선의 상수항 갈래) · 직선의 방향은 a² + b² 가 1 이 아닌 열넷 · 상수항 -6 ~ 6(원의 상수항 갈래) · 개수 2 ~ 30 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "등호를 넣은 실수(끝이 정수일 때) · √(a² + b²) 로 나누지 않은 실수 · 중심의 부호를 반대로 한 실수(원의 상수항 갈래)의 개수가 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · 절댓값 부등식 · 정수 세기",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, h, k, R, aa, bb] = a;
      if (br === 0) return [rangeKey(R, aa * aa + bb * bb)];
      const s = solve(...a);
      return [
        `h2f15:range-circle:${h * h + k * k}|${+((s.n0 * s.n0) / s.s).toFixed(6)}`,
      ];
    },
    count: 8,
    audit(...a) {
      const [br, h, k, R, aa, bb, c] = a;
      const got = br
        ? byText(1, circleK(h, k), lineText(aa, bb, c))
        : byText(0, circleText(h, k, R), lineK(aa, bb));
      return got.count !== solve(...a).count && "다시 센 개수와 다르다";
    },
    // 묶음의 바탕(거리를 바르게 구해 견줌)을 빼면 √(a² + b²) 로 나누지 않은 개수
    drop: (...a) => {
      const [br, h, k, R, aa, bb, c] = a;
      return `$${core(br, h, k, R, aa, bb, c, "nodiv").count}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, a, b, c] = g;
    const s = solve(...g);
    if (br === 0) {
      const u = poly([
        [1, "k"],
        [s.n0, ""],
      ]);
      const q = Math.round(Math.sqrt(s.Q));
      const f = Math.floor(Math.sqrt(s.Q) + EPS);
      const bound = rootText(s.Q);
      const last = s.whole
        ? `$${-q}<${u}<${q}$에서 $${-s.n0 - q}<k<${-s.n0 + q}$이므로 정수 $k$는 $${runText(-s.n0 - q + 1, -s.n0 + q - 1)}$의 $${s.count}$개이다.`
        : `$${f}<${bound}<${f + 1}$이므로 정수 $${u}$의 값은 $${-f}$부터 $${f}$까지이고, 정수 $k$는 $${runText(-s.n0 - f, -s.n0 + f)}$의 $${s.count}$개이다.`;
      return scrub({
        branch: BRANCH[0],
        form: 0,
        slots: [circleText(h, k, R), lineK(a, b)],
        answer: `$${s.count}$`,
        steps: [
          `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이고 $r^{2}=${R}$이다.`,
          `중심과 직선 사이의 거리를 $d$라 하면 $d=\\dfrac{|${u}|}{${rootS(s.s)}}$이다. 서로 다른 두 점에서 만나려면 $d<r$이어야 하므로 $\\dfrac{|${u}|}{${rootS(s.s)}}<${rootText(R)}$, 곧 $|${u}|<${bound}$이다. 양변을 제곱하면 $(${u})^{2}<${s.Q}$이다.`,
          `끝에서는 $d=r$이 되어 원과 직선이 접하므로 등호는 들지 않는다.`,
          last,
          `따라서 구하는 정수 $k$의 개수는 $${s.count}$이다.`,
        ],
      });
    }
    const hk = h * h + k * k;
    const d2 = (s.n0 * s.n0) / s.s;
    const fl = Math.floor(s.M + EPS);
    const last = s.whole
      ? `곧 자연수 $k$는 $${runText(1, Math.round(s.M) - 1)}$의 $${s.count}$개이다.`
      : `$${fl}<${ft(s.M)}<${fl + 1}$이므로 자연수 $k$는 $${runText(1, fl)}$의 $${s.count}$개이다.`;
    return scrub({
      branch: BRANCH[1],
      form: 1,
      slots: [circleK(h, k), lineText(a, b, c)],
      answer: `$${s.count}$`,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, 999).replace("=999", `=${hk}-k`)}$이므로 중심은 $${pt(h, k)}$이고, 반지름의 길이를 $r$라 하면 $r^{2}=${hk}-k$이다. 원이 되려면 $k<${hk}$이어야 한다.`,
        `중심과 직선 사이의 거리를 $d$라 하면 $d=\\dfrac{${Math.abs(s.n0)}}{${rootS(s.s)}}$이므로 $d^{2}=${ft(d2)}$이다.`,
        `서로 다른 두 점에서 만나려면 $d<r$, 곧 $d^{2}<r^{2}$이어야 하므로 $${ft(d2)}<${hk}-k$에서 $k<${ft(s.M)}$이다. 이때 $k<${hk}$도 성립하므로 원이 된다. 끝에서는 원과 직선이 접하므로 등호는 들지 않는다.`,
        last,
        `따라서 구하는 자연수 $k$의 개수는 $${s.count}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const got = byText(form, String(c1), String(c2));
    need(got.count > 0, "개수를 셀 수 없습니다.");
    // 사실: 반지름의 제곱 · (k + n)² · 그 상한(직선의 상수항 갈래) / 거리의 제곱 · 반지름의 제곱의 식(원의 상수항 갈래)
    return res(
      num(got.count),
      form
        ? [eq("d^{2}", num(got.n0 * got.n0, got.s)), E(`${got.hk}-k`)]
        : [
            eq("r^{2}", num(Math.round(got.R))),
            E(`(k+(${got.n0}))^{2}`),
            num(Math.round(got.Q)),
          ],
    );
  },
});

/** 인쇄된 원과 직선으로(저작 쪽 셈을 부르지 않는다). 상수 k 는 0 으로 읽고 그 자리를 갈래로 안다. */
function byText(form: number, circle: string, line: string) {
  if (form === 0) {
    need(/\+k=0$/.test(line), "직선의 상수항을 읽을 수 없습니다.");
    const p = readEq(circle);
    const [a, b, c0] = readLine(line.replace("k", "0"));
    need(c0 === 0, "직선의 상수항을 읽을 수 없습니다.");
    const t = core(0, p.h, p.k, p.r2, a, b, 0);
    return { ...t, R: p.r2, hk: NaN };
  }
  need(/\+k=0$/.test(circle), "원의 상수항을 읽을 수 없습니다.");
  const p = readEq(circle.replace("+k", ""));
  need(
    Math.abs(p.r2 - (p.h * p.h + p.k * p.k)) < EPS,
    "원의 상수항을 읽을 수 없습니다.",
  );
  const [a, b, c] = readLine(line);
  const t = core(1, p.h, p.k, 0, a, b, c);
  return { ...t, R: NaN, hk: Math.round(p.h * p.h + p.k * p.k) };
}
