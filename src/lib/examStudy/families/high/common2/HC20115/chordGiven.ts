/**
 * 15-6 현의 길이가 주어질 때 상수 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «현».
 *
 * 판단: 현의 길이 l → 중심에서 현에 내린 수선이 현을 이등분하므로 (중심과 직선 사이의 거리)² = r² − (l/2)² → 거리의 식으로 상수의 두 값 →
 * 묻는 쪽을 고른다.
 * 갈래: 직선의 상수항이 미지수(|ah + bk + c| = d√(a² + b²)) / 직선 y = mx + n 의 기울기가 미지수((hm + n − k)² = d²(m² + 1)).
 * 총괄 HC20115 지시 3: 큰 값 · 작은 값을 고르게(꼴 넷을 둘씩) · 절댓값의 양수 쪽만 풀어도 맞는 문항(상수항 · 큰 값)은 절반까지 ·
 * 기울기 갈래는 h² ≠ d²(m 이 하나만 나오거나 세로선을 잃지 않게) · 점 (0, n) 과 중심 사이의 거리가 d 보다 크다(m 이 둘).
 * 핵심 실수(`test` — 정답과 다름): 현의 절반 대신 현의 길이를 씀 · √(a² + b²) 를 곱하지 않음 · 중심의 부호 반대 · (기울기) m² + 1 을 곱하지 않음.
 * 같은 문항 열쇠: triangleKey(r², d²) — 15-5 · 15-11 과 함께(총괄 지시 4). HC20113 이 쓴 삼각형과 3 : 4 : 5 닮음꼴은 뺀다.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chordBefore,
  ft,
  general,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  triangleKey,
  usedBefore,
} from "./kit";

const KEY = "circle-line-chord-given";
/** 꼴(0 상수항 · 큰 값, 1 상수항 · 작은 값, 2 기울기 · 큰 값, 3 기울기 · 작은 값) · 원 · 현의 길이의 제곱 · 직선(a, b 또는 y절편 n) */
type Args = [
  form: number,
  h: number,
  k: number,
  R: number,
  L2: number,
  a: number,
  b: number,
  n: number,
];
const BRANCH = ["직선의 상수항이 미지수", "직선의 기울기가 미지수"] as const;
const EPS = 1e-9;
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < EPS;
const isSq = (v: number) =>
  v >= 0 && isInt(v) && Math.round(Math.sqrt(v)) ** 2 === Math.round(v);

type Rule = "" | "full" | "nomul" | "sign" | "nofac";
/** 두 값(작은 값, 큰 값) */
function core(
  form: number,
  h0: number,
  k0: number,
  R: number,
  L2: number,
  a: number,
  b: number,
  n: number,
  rule: Rule = "",
) {
  const [h, k] = rule === "sign" ? [-h0, -k0] : [h0, k0];
  const D2 = R - (rule === "full" ? L2 : L2 / 4);
  const none = {
    lo: NaN,
    hi: NaN,
    D2,
    s: NaN,
    n0: NaN,
    q: NaN,
    p: NaN,
    qq: NaN,
    ss: NaN,
  };
  if (!(D2 > 0)) return none;
  if (form < 2) {
    const s = a * a + b * b;
    const n0 = a * h + b * k;
    const q = rule === "nomul" ? Math.sqrt(D2) : Math.sqrt(D2 * s);
    return { ...none, lo: -q - n0, hi: q - n0, s, n0, q };
  }
  const u = n - k;
  const [p, qq, ss] =
    rule === "nofac"
      ? [h * h, 2 * h * u, u * u - D2]
      : [h * h - D2, 2 * h * u, u * u - D2];
  const disc = qq * qq - 4 * p * ss;
  if (p === 0 || !(disc > 0)) return { ...none, p, qq, ss };
  const r1 = (-qq - Math.sqrt(disc)) / (2 * p);
  const r2 = (-qq + Math.sqrt(disc)) / (2 * p);
  return { ...none, lo: Math.min(r1, r2), hi: Math.max(r1, r2), p, qq, ss };
}
const valueOf = (form: number, t: { lo: number; hi: number }) =>
  form % 2 === 0 ? t.hi : t.lo;
const solve = (...g: Args) => {
  const t = core(...g);
  return { ...t, answer: valueOf(g[0], t), other: valueOf(g[0] + 1, t) };
};

/** 3 : 4 : 5 와 닮은 직각삼각형 */
const like345 = (R: number, d2: number) =>
  Math.abs((d2 * 25) / R - 9) < EPS || Math.abs((d2 * 25) / R - 16) < EPS;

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
  const [form, h, k, R, L2, a, b, n] = g;
  if (h === 0 && k === 0) return "중심이 원점";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  if (!(L2 > 0 && L2 < 4 * R)) return "현이 지름보다 길거나 없음";
  if (!isInt(L2 / 4)) return "현의 절반의 제곱이 정수가 아님";
  const D2 = R - L2 / 4;
  if (chordBefore(R, D2)) return "HC20113 이 쓴 삼각형";
  if (like345(R, D2)) return "3 : 4 : 5 와 닮은 삼각형";
  if (form < 2) {
    if (n !== 0) return "상수항 갈래에 y절편이 있음";
    if (a * a + b * b === 1) return "나누는 수가 1";
    if (!isSq(D2 * (a * a + b * b))) return "d√(a² + b²) 가 정수가 아님";
    if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  } else {
    if (a !== 0 || b !== 0) return "기울기 갈래에 방향이 있음";
    if (h === 0) return "중심이 y축 위";
    if (n === k) return "직선이 중심의 높이를 지남";
    if (h * h === D2) return "세로선도 그 현을 만듦(m 이 하나만 나옴)";
    const u = n - k;
    if (!(h * h + u * u > D2)) return "점 (0, n) 이 중심에서 d 안";
    if (!isSq(D2 * (h * h + u * u - D2))) return "기울기가 유리수가 아님";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.answer) || s.answer === 0) return "답이 0 이거나 없음";
  if (Math.abs(s.answer) > 40) return "답이 큼";
  if (form >= 2 && [s.p, s.qq, s.ss].some((v) => Math.abs(v) > 60))
    return "식의 계수가 큼";
  if (form >= 2 && !isInt(s.answer * 12)) return "답의 분모가 큼";
  const rules: Rule[] =
    form < 2 ? ["full", "nomul", "sign"] : ["full", "nofac", "sign"];
  for (const rule of rules) {
    const v = valueOf(form, core(form, h, k, R, L2, a, b, n, rule));
    if (Number.isFinite(v) && Math.abs(v - s.answer) < EPS)
      return `실수(${rule})의 값이 정답과 같다`;
  }
  const printed = form < 2 ? [A, B, C, a, b, L2] : [A, B, C, n, L2];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (isSq(L2) && Math.abs(s.answer) === Math.round(Math.sqrt(L2)))
    return "답이 현의 길이와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], [], []];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(2, 30)) {
          if (usedBefore(h, k, R) || (h === 0 && k === 0)) continue;
          for (const half2 of span(1, R - 1)) {
            const L2 = 4 * half2;
            for (const [a, b] of DIRS)
              for (const form of [0, 1]) {
                const g: Args = [form, h, k, R, L2, a, b, 0];
                if (!bad(...g)) lanes[form]!.push(g);
              }
            for (const n of span(-6, 6))
              for (const form of [2, 3]) {
                const g: Args = [form, h, k, R, L2, 0, 0, n];
                if (!bad(...g)) lanes[form]!.push(g);
              }
          }
        }
    // 중심을 뒤집으면 기울기의 큰 값 · 작은 값이 바뀐다 — 기울기 꼴 둘은 d² 의 홀짝으로 열쇠를 갈라 서로 다투지 않게 한다
    const slopeSide = (g: Args) => (g[3] - g[4] / 4) % 2;
    lanes[2] = lanes[2]!.filter((g) => slopeSide(g) === 0);
    lanes[3] = lanes[3]!.filter((g) => slopeSide(g) === 1);
    const picked = [1, 2, 3, 0].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 60));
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
const denOfQ = (v: number) =>
  [...Array(61).keys()].find((t) => t > 0 && isInt(v * t)) ?? 1;
const factorOf = (v: number) =>
  poly([
    [denOfQ(v), "m"],
    [-Math.round(v * denOfQ(v)), ""],
  ]);
const qn = (v: number) => num(Math.round(v * denOfQ(v)), denOfQ(v));
const WHICH = ["큰", "작은"] as const;

export const chordGiven = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "현의 길이가 주어질 때 상수",
  ability: "calculation",
  plan: "중심에서 현에 내린 수선이 현을 이등분함을 써서 중심과 직선 사이의 거리의 제곱을 r² − (현의 절반)² 으로 구하고, 거리의 식에 넣어 상수의 두 값을 구한 뒤 묻는 쪽을 고른다.",
  why: "반지름 · 중심과 직선 사이의 거리 · 현의 절반이 직각삼각형을 이루므로 현의 길이가 정해지면 거리가 정해진다 — 거리에 절댓값이 들어 있어(기울기는 제곱해 이차방정식이 되어) 상수의 값은 둘이다.",
  concepts: [2, 4],
  pre: [],
  bundle: "현",
  prompt: [0, 1, 2, 3].map(
    (f) =>
      `원 $@$와 직선 $@$가 만나는 두 점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, $\\overline{\\mathrm{AB}}=@$가 되도록 하는 상수 $${f < 2 ? "k" : "m"}$의 값 가운데 ${WHICH[f % 2]} 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "중심 -4 ~ 4 의 정수 좌표(상수항 갈래는 두 좌표 모두 0 아님 · 기울기 갈래는 y축 위가 아님) · 반지름의 제곱 2 ~ 30 · 현의 절반의 제곱은 정수 · 상수항 갈래는 d√(a² + b²) 가 정수(a² + b² ≠ 1) · 기울기 갈래는 y절편 -6 ~ 6 이고 h² ≠ d², 기울기는 분모 12 이하의 유리수 · 원의 계수 30 이하 · 답 40 이하 · 앞 차시가 쓴 원 · HC20113 이 쓴 삼각형 · 3 : 4 : 5 닮음꼴은 뺀다",
    when: "현의 길이를 절반으로 나누지 않은 값 · √(a² + b²) 를 곱하지 않은 값 · 중심의 부호를 반대로 한 값 · m² + 1 을 곱하지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 현의 수직이등분 · 피타고라스 정리 · 점과 직선 사이의 거리 · 절댓값 방정식 · 이차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , R, L2] = a;
      // 기울기 갈래는 중심 · y절편을 뒤집거나 옮겨도 같은 m 의 식(15-3 과 같은 열쇠 꼴)
      const [form, h, k, , , , , n] = a;
      return form < 2
        ? [triangleKey(R, R - L2 / 4)]
        : [
            triangleKey(R, R - L2 / 4),
            `h2f15:chord-slope:${R - L2 / 4}|${Math.abs(h)}|${Math.abs(n - k)}`,
            `h2f15:chord-slope-line:${Math.abs(h)}|${Math.abs(n - k)}`,
          ];
    },
    count: 8,
    audit(...a) {
      const [form, h, k, R, L2, aa, bb, n] = a;
      const got = byText(
        form,
        circleText(h, k, R),
        form < 2 ? lineK(aa, bb) : lineM(n),
        rootText(L2),
      );
      return (
        Math.abs(got.answer - solve(...a).answer) > EPS &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 현의 길이를 절반으로 나누지 않은 값, 없으면 다른 하나의 값
    drop: (...a) => {
      const v = valueOf(a[0], core(...a, "full"));
      if (Number.isFinite(v) && isInt(v * 3600)) return `$${ft(v)}$`;
      return `$${ft(solve(...a).other)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h, k, R, L2, a, b, n] = g;
    const s = solve(...g);
    const which = WHICH[form % 2]!;
    const half2 = L2 / 4;
    const head = [
      `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이고 $r^{2}=${R}$이다.`,
      `중심에서 현 $\\overline{\\mathrm{AB}}$에 내린 수선은 현을 이등분하므로 현의 길이의 절반의 제곱은 $${half2}$이다. 중심과 직선 사이의 거리를 $d$라 하면 피타고라스 정리에 의해 $d^{2}=r^{2}-${half2}=${R}-${half2}=${s.D2}$이다.`,
    ];
    if (form < 2) {
      const u = poly([
        [1, "k"],
        [s.n0, ""],
      ]);
      return scrub({
        branch: BRANCH[0],
        form,
        slots: [circleText(h, k, R), lineK(a, b), rootText(L2)],
        answer: `$${ft(s.answer)}$`,
        steps: [
          ...head,
          `$d=\\dfrac{|${u}|}{${rootS(s.s)}}$이므로 $\\dfrac{|${u}|}{${rootS(s.s)}}=${rootText(s.D2)}$, 곧 $|${u}|=${s.q}$이다.`,
          `따라서 $${u}=${s.q}$ 또는 $${u}=${-s.q}$이므로 $k=${ft(s.hi)}$ 또는 $k=${ft(s.lo)}$이다.`,
          `구하는 ${which} 값은 $${ft(s.answer)}$이다.`,
        ],
      });
    }
    const hm = poly([
      [h, "m"],
      [n - k, ""],
    ]);
    const sg = s.p > 0 ? 1 : -1;
    const P = mPoly(sg * s.p, sg * s.qq, sg * s.ss);
    const lead = Math.abs(s.p) / (denOfQ(s.lo) * denOfQ(s.hi));
    return scrub({
      branch: BRANCH[1],
      form,
      slots: [circleText(h, k, R), lineM(n), rootText(L2)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        ...head,
        `직선 $mx-y${n === 0 ? "" : n > 0 ? `+${n}` : n}=0$과 중심 사이의 거리는 $d=\\dfrac{|${hm}|}{\\sqrt{m^{2}+1}}$이므로 양변을 제곱하면 $\\dfrac{(${hm})^{2}}{m^{2}+1}=${s.D2}$, 곧 $(${hm})^{2}=${s.D2 === 1 ? "m^{2}+1" : `${s.D2}(m^{2}+1)`}$이다.`,
        `정리하면 $${mPoly(s.p, s.qq, s.ss)}=0$이다.${sg === 1 ? "" : ` 양변에 $-1$을 곱하면 $${P}=0$이다.`} 좌변을 인수분해하면 $${lead === 1 ? "" : lead}(${factorOf(s.lo)})(${factorOf(s.hi)})=0$이므로 $m=${ft(s.lo)}$ 또는 $m=${ft(s.hi)}$이다.`,
        `구하는 ${which} 값은 $${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2, c3], form) {
    const got = byText(form, String(c1), String(c2), String(c3));
    need(Number.isFinite(got.answer), "값을 구할 수 없습니다.");
    // 사실: 거리의 제곱 · 다른 하나의 값(상수항 갈래) · m 의 이차방정식(기울기 갈래)
    return res(
      qn(got.answer),
      form < 2
        ? [eq("d^{2}", num(got.D2)), qn(got.other)]
        : [eq("d^{2}", num(got.D2)), E(mPoly(got.p, got.qq, got.ss))],
    );
  },
});

/** 인쇄된 원 · 직선 · 현의 길이로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, circle: string, line: string, length: string) {
  const p = readEq(circle);
  const m = /^(\d*)\\sqrt\{(\d+)\}$|^(\d+)$/.exec(length.trim());
  need(!!m, "현의 길이를 읽을 수 없습니다.");
  const L2 = m![3]
    ? Number(m![3]) ** 2
    : (m![1] ? Number(m![1]) : 1) ** 2 * Number(m![2]);
  if (form < 2) {
    need(/\+k=0$/.test(line), "직선의 상수항을 읽을 수 없습니다.");
    const [a, b, c0] = readLine(line.replace("k", "0"));
    need(c0 === 0, "직선의 상수항을 읽을 수 없습니다.");
    const t = core(form, p.h, p.k, p.r2, L2, a, b, 0);
    return { ...t, answer: valueOf(form, t), other: valueOf(form + 1, t) };
  }
  const hit = /^y=mx([+-]\d+)?$/.exec(line.replace(/\s/g, ""));
  need(!!hit, "직선의 y절편을 읽을 수 없습니다.");
  const t = core(form, p.h, p.k, p.r2, L2, 0, 0, hit![1] ? Number(hit![1]) : 0);
  return { ...t, answer: valueOf(form, t), other: valueOf(form + 1, t) };
}
