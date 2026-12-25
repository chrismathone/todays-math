/**
 * 15-4 접하도록 하는 상수 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «거리».
 *
 * 판단: 원과 직선이 접한다 ⇔ 중심과 직선 사이의 거리 = 반지름(또는 연립한 이차방정식의 판별식 = 0) → 상수의 값이 둘 → 묻는 쪽을 고른다.
 * 갈래: 직선의 상수항이 미지수(|ah + bk + c| = r√(a² + b²) 의 두 값) / 직선 y = mx + n 의 기울기가 미지수(D/4 = 0 인 m 의 두 값).
 * 총괄 HC20115 지시 3: 큰 값 · 작은 값을 고르게(꼴 넷을 둘씩). 절댓값의 한쪽(양수 쪽)만 풀어도 맞는 문항(상수항 갈래의 큰 값)은 절반까지.
 * 기울기 갈래는 점 (0, n) 을 지나는 세로선이 접선이 되지 않게(h² ≠ r² — m 이 하나만 나오거나 세로 접선을 잃는다) · 점은 원 밖.
 * 핵심 실수(`test` — 정답과 다름): 거리에서 √(a² + b²) 를 곱하지 않음 · r² 을 r 로 · 중심의 부호 반대 · 상수항에 (1 + m²) 을 곱하지 않음.
 * 변조: 다른 하나의 값(상수항 갈래) · D/4 의 식(기울기 갈래)을 사실로 둔다.
 * 같은 문항 열쇠: 상수항 갈래는 (r², a² + b²) · 기울기 갈래는 (r², |h|, |n − k|) — 큰 값과 작은 값은 뒤집으면 서로 바뀌어 같은 열쇠.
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

const KEY = "circle-line-tangent-value";
/** 꼴(0 상수항 · 큰 값, 1 상수항 · 작은 값, 2 기울기 · 큰 값, 3 기울기 · 작은 값) · 중심 · 반지름의 제곱 · 직선(a, b 는 상수항 꼴의 방향, n 은 기울기 꼴의 y절편) */
type Args = [
  form: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  n: number,
];
const BRANCH = ["직선의 상수항이 미지수", "직선의 기울기가 미지수"] as const;
const EPS = 1e-9;
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < EPS;
const isSq = (v: number) => v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;

type Rule = "" | "nomul" | "root" | "sign" | "nofac";
/** 두 값(작은 값, 큰 값) */
function core(
  form: number,
  h0: number,
  k0: number,
  R0: number,
  a: number,
  b: number,
  n: number,
  rule: Rule = "",
) {
  const [h, k] = rule === "sign" ? [-h0, -k0] : [h0, k0];
  const R = rule === "root" ? Math.sqrt(R0) : R0;
  if (form < 2) {
    const s = a * a + b * b;
    const n0 = a * h + b * k;
    const q = rule === "nomul" ? Math.sqrt(R) : Math.sqrt(R * s);
    return { lo: -q - n0, hi: q - n0, s, n0, q, p: NaN, qq: NaN, ss: NaN };
  }
  const u = n - k;
  const W = u * u + h * h - R;
  const [p, qq, ss] =
    rule === "nofac"
      ? [u * u, -2 * u * h, h * h - W]
      : [R - h * h, -2 * u * h, R - u * u];
  const disc = qq * qq - 4 * p * ss;
  if (p === 0 || !(disc > 0))
    return { lo: NaN, hi: NaN, s: NaN, n0: NaN, q: NaN, p, qq, ss };
  const r1 = (-qq - Math.sqrt(disc)) / (2 * p);
  const r2 = (-qq + Math.sqrt(disc)) / (2 * p);
  return {
    lo: Math.min(r1, r2),
    hi: Math.max(r1, r2),
    s: NaN,
    n0: NaN,
    q: NaN,
    p,
    qq,
    ss,
  };
}
const valueOf = (form: number, t: { lo: number; hi: number }) =>
  form % 2 === 0 ? t.hi : t.lo;
const solve = (...g: Args) => {
  const t = core(...g);
  return { ...t, answer: valueOf(g[0], t), other: valueOf(g[0] + 1, t) };
};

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

function bad(...g: Args): string | false {
  const [form, h, k, R, a, b, n] = g;
  if (h === 0 && k === 0) return "중심이 원점";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  if (form < 2) {
    if (n !== 0) return "상수항 갈래에 y절편이 있음";
    if (a * a + b * b === 1) return "나누는 수가 1";
    if (!isSq(R * (a * a + b * b))) return "r√(a² + b²) 가 정수가 아님";
    // 두 중심 좌표가 모두 쓰이도록
    if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  } else {
    if (a !== 0 || b !== 0) return "기울기 갈래에 방향이 있음";
    if (h === 0) return "중심이 y축 위";
    if (n === k) return "직선이 중심의 높이를 지남";
    if (h * h === R) return "세로선이 접선(m 이 하나만 나옴)";
    const u = n - k;
    if (!(h * h + u * u > R)) return "점 (0, n) 이 원의 안이거나 위";
    if (!isSq(R * (h * h + u * u - R))) return "기울기가 유리수가 아님";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.answer) || s.answer === 0) return "답이 0 이거나 없음";
  if (Math.abs(s.answer) > 40) return "답이 큼";
  if (form >= 2 && [s.p, s.qq, s.ss].some((v) => Math.abs(v) > 60))
    return "D/4 의 계수가 큼";
  if (form >= 2 && !isInt(s.answer * 12)) return "답의 분모가 큼";
  const rules: Rule[] =
    form < 2 ? ["nomul", "root", "sign"] : ["nofac", "root", "sign"];
  for (const rule of rules) {
    if (rule === "root" && !isSq(R)) continue;
    const t = core(form, h, k, R, a, b, n, rule);
    const v = valueOf(form, t);
    if (Number.isFinite(v) && Math.abs(v - s.answer) < EPS)
      return `실수(${rule})의 값이 정답과 같다`;
  }
  const printed = form < 2 ? [A, B, C, a, b] : [A, B, C, n];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], [], []];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(2, 30)) {
          for (const [a, b] of DIRS)
            for (const form of [0, 1]) {
              const g: Args = [form, h, k, R, a, b, 0];
              if (!bad(...g)) lanes[form]!.push(g);
            }
          for (const n of span(-6, 6))
            for (const form of [2, 3]) {
              const g: Args = [form, h, k, R, 0, 0, n];
              if (!bad(...g)) lanes[form]!.push(g);
            }
        }
    // 기울기 갈래는 15-3 과 열쇠를 함께 써서 앞쪽 후보가 막히기 쉽다 — 기울기 · 큰 값을 먼저 둔다
    const picked = [2, 0, 3, 1].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 60));
    // 공용 고르기는 갈래 안에서 목록의 차례로 고른다 — 갈래마다 큰 값 · 작은 값을 번갈아
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const lineK = (a: number, b: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
  ])}+k=0`;
const lineM = (n: number) => `y=mx${n === 0 ? "" : n > 0 ? `+${n}` : n}`;
const mPoly = (p: number, q: number, s: number) =>
  poly([
    [p, "m^{2}"],
    [q, "m"],
    [s, ""],
  ]);
const rootS = (s: number) =>
  isSq(s) ? `${Math.round(Math.sqrt(s))}` : `\\sqrt{${s}}`;
const factorOf = (v: number) => {
  for (let d = 1; d <= 60; d++)
    if (isInt(v * d))
      return poly([
        [d, "m"],
        [-Math.round(v * d), ""],
      ]);
  throw Error("유리수가 아닌 근");
};
const WHICH = ["큰", "작은"] as const;
/** 유리수를 분자 · 분모로 */
const qn = (v: number) => {
  const d = [...Array(61).keys()].find((t) => t > 0 && isInt(v * t)) ?? 1;
  return num(Math.round(v * d), d);
};

export const tangentValue = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원과 직선이 접하도록 하는 상수",
  ability: "calculation",
  plan: "원과 직선이 접할 조건(중심과 직선 사이의 거리 = 반지름, 또는 연립한 이차방정식의 판별식 = 0)으로 상수에 대한 방정식을 세워 두 값을 구하고, 묻는 쪽을 고른다.",
  why: "원과 직선이 한 점에서 만나는 것은 중심과 직선 사이의 거리가 반지름의 길이와 같을 때다. 거리에 절댓값이 들어 있어(또는 판별식이 이차식이어서) 상수의 값은 둘이다.",
  concepts: [1, 2, 3],
  pre: [],
  bundle: "거리",
  prompt: [0, 1, 2, 3].map((f) =>
    f < 2
      ? `원 $@$와 직선 $@$가 접하도록 하는 상수 $k$의 값 가운데 ${WHICH[f % 2]} 값을 구하시오.`
      : `원 $@$와 직선 $@$가 접하도록 하는 상수 $m$의 값 가운데 ${WHICH[f % 2]} 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "중심 -4 ~ 4 의 정수 좌표(상수항 갈래는 두 좌표 모두 0 아님 · 기울기 갈래는 y축 위가 아님) · 반지름의 제곱 2 ~ 30 · 상수항 갈래는 r√(a² + b²) 가 정수(a² + b² ≠ 1) · 기울기 갈래는 y절편 -6 ~ 6, 점 (0, n) 은 원 밖, 세로선은 접선이 아님, 기울기는 분모 12 이하의 유리수 · 원의 계수 30 이하 · 답 40 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "√(a² + b²) 를 곱하지 않은 값 · r² 을 r 로 쓴 값(r 가 정수일 때) · 중심의 부호를 반대로 한 값 · 상수항에 (1 + m²) 을 곱하지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · 절댓값 방정식 · 판별식 · 이차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [form, h, k, R, aa, bb, n] = a;
      // 범위 유형(15-2 · 15-3 · 15-10)과 같은 원과 직선의 묶음은 쓰지 않는다(첫 검토 25 ~ 32) — x 와 y 를 맞바꾼 꼴까지
      return form < 2
        ? [
            `h2f15:tangent-const:${R}|${aa * aa + bb * bb}`,
            rangeKey(R, aa * aa + bb * bb),
          ]
        : [
            `h2f15:range-slope:${R}|${Math.abs(h)}|${Math.abs(n - k)}`,
            `h2f15:range-slope:${R}|${Math.abs(n - k)}|${Math.abs(h)}`,
          ];
    },
    count: 8,
    audit(...a) {
      const [form, h, k, R, aa, bb, n] = a;
      const got =
        form < 2
          ? byText(form, circleText(h, k, R), lineK(aa, bb))
          : byText(form, circleText(h, k, R), lineM(n));
      return (
        Math.abs(got.answer - solve(...a).answer) > EPS &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(거리 · 판별식을 바르게 세움)을 빼면 √(a² + b²) 를 곱하지 않은 값 · (1 + m²) 을 곱하지 않은 값
    drop: (...a) => {
      const t = core(...a, a[0] < 2 ? "nomul" : "nofac");
      const v = valueOf(a[0], t);
      if (Number.isFinite(v) && isInt(v * 3600)) return `$${ft(v)}$`;
      // 근호가 남는 값: 상수항 갈래는 ±r − n₀ 의 글, 기울기 갈래는 다른 하나의 값
      if (a[0] < 2) {
        const c = -t.n0;
        return `$${a[0] % 2 ? "-" : ""}${rootText(a[3])}${c === 0 ? "" : c > 0 ? `+${c}` : c}$`;
      }
      return `$${ft(solve(...a).other)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h, k, R, a, b, n] = g;
    const s = solve(...g);
    const which = WHICH[form % 2]!;
    if (form < 2) {
      const u = poly([
        [1, "k"],
        [s.n0, ""],
      ]);
      return scrub({
        branch: BRANCH[0],
        form,
        slots: [circleText(h, k, R), lineK(a, b)],
        answer: `$${ft(s.answer)}$`,
        steps: [
          `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이고 $r^{2}=${R}$이다.`,
          `중심과 직선 사이의 거리를 $d$라 하면 $d=\\dfrac{|${u}|}{${rootS(s.s)}}$이다. 원과 직선이 접하려면 $d=r$이어야 하므로 $\\dfrac{|${u}|}{${rootS(s.s)}}=${rootText(R)}$, 곧 $|${u}|=${s.q}$이다.`,
          `따라서 $${u}=${s.q}$ 또는 $${u}=${-s.q}$이므로 $k=${ft(s.hi)}$ 또는 $k=${ft(s.lo)}$이다.`,
          `구하는 ${which} 값은 $${ft(s.answer)}$이다.`,
        ],
      });
    }
    const u = n - k;
    const W = u * u + h * h - R;
    const xCoef = poly([
      [u, "m"],
      [-h, ""],
    ]);
    const D4 = mPoly(s.p, s.qq, s.ss);
    const sg = s.p > 0 ? 1 : -1;
    const P = mPoly(sg * s.p, sg * s.qq, sg * s.ss);
    const g0 = Math.round(Math.abs(s.p));
    const [f1, f2] = [factorOf(s.lo), factorOf(s.hi)];
    const d1 = [...Array(61).keys()].find((d) => d > 0 && isInt(s.lo * d))!;
    const d2 = [...Array(61).keys()].find((d) => d > 0 && isInt(s.hi * d))!;
    const lead = g0 / (d1 * d2);
    return scrub({
      branch: BRANCH[1],
      form,
      slots: [circleText(h, k, R), lineM(n)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `원의 방정식 $${circleText(h, k, R)}$에 $${lineM(n)}$을 넣어 정리하면 $x$에 대한 이차방정식 $(1+m^{2})x^{2}+2(${xCoef})x${W === 0 ? "" : W > 0 ? `+${W}` : W}=0$을 얻는다.`,
        `원과 직선이 접하려면 이 이차방정식이 중근을 가져야 하므로 판별식을 $D$라 하면 $\\dfrac{D}{4}=(${xCoef})^{2}-(1+m^{2})\\times${W < 0 ? `(${W})` : W}=${D4}=0$이다.${sg === 1 ? "" : ` 양변에 $-1$을 곱하면 $${P}=0$이다.`}`,
        `좌변을 인수분해하면 $${lead === 1 ? "" : lead}(${f1})(${f2})=0$이므로 $m=${ft(s.lo)}$ 또는 $m=${ft(s.hi)}$이다.`,
        `구하는 ${which} 값은 $${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const got = byText(form, String(c1), String(c2));
    need(Number.isFinite(got.answer), "값을 구할 수 없습니다.");
    // 사실: 다른 하나의 값(상수항 갈래) · D/4 의 식(기울기 갈래)
    return res(
      qn(got.answer),
      form < 2
        ? [eq("r^{2}", num(Math.round(got.R))), qn(got.other)]
        : [E(mPoly(got.p, got.qq, got.ss))],
    );
  },
});

/** 인쇄된 원과 직선으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, circle: string, line: string) {
  const p = readEq(circle);
  if (form < 2) {
    need(/\+k=0$/.test(line), "직선의 상수항을 읽을 수 없습니다.");
    const [a, b, c0] = readLine(line.replace("k", "0"));
    need(c0 === 0, "직선의 상수항을 읽을 수 없습니다.");
    const t = core(form, p.h, p.k, p.r2, a, b, 0);
    return {
      ...t,
      R: p.r2,
      answer: valueOf(form, t),
      other: valueOf(form + 1, t),
    };
  }
  const hit = /^y=mx([+-]\d+)?$/.exec(line.replace(/\s/g, ""));
  need(!!hit, "직선의 y절편을 읽을 수 없습니다.");
  const t = core(form, p.h, p.k, p.r2, 0, 0, hit![1] ? Number(hit![1]) : 0);
  return {
    ...t,
    R: p.r2,
    answer: valueOf(form, t),
    other: valueOf(form + 1, t),
  };
}
