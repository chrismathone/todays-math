/**
 * 17-4 접선의 길이가 주어질 때의 상수 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «길이» · 총괄 HC20117 지시 3.
 *
 * 판단: 반지름 CT 와 접선 PT 가 수직이므로 CP² = PT² + CT².
 * 갈래 «점의 상수»: 점 P 의 한 좌표가 미지수 a — (a − m)² = PT² + r² − (나머지 좌표의 차)² 에서 a 가 두 값이다. 무엇을 묻는지 발문에서
 *   정한다(모든 a 의 값의 곱 · 양수 a · 음수 a). 양수 a 는 «m + √S» 한쪽만 풀어도 맞으므로 음수 a 와 반씩 둔다(지시 3).
 * 갈래 «원의 상수»: 일반형의 상수항 a — 고쳐 쓰면 r² = h² + k² − a 이고 CP² = PT² + r² 에서 a. 해설은 r² > 0(원이 됨)과 점이 원 밖에
 *   있음(CP² > r²)을 확인한다.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 길이를 제곱하지 않음 · 피타고라스를 거꾸로(CP² = PT² − r²) · 중심의 부호를 반대로 ·
 * 곱의 부호 · 두 값의 합(점의 상수) / x, y 의 일차항을 빠뜨림 · 부호를 반대로(원의 상수).
 * 같은 문항 열쇠: 17-2 · 17-3 과 같은 `h2f17:len:…`(같은 원 · 같은 점) · 17-3 과 같은 (r², l²) 짝 `h2f17:rl:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { general, tail } from "../HC20115/kit";
import {
  circleText,
  pick,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-length-const";
/** 갈래(0 점의 상수 · 1 원의 상수) · 묻는 것(0 곱 · 1 양수 · 2 음수 · 3 원의 상수) · 미지수 자리(0 y · 1 x) · 중심 · 실제 점 · r² */
type Args = [
  br: number,
  ask: number,
  side: number,
  h: number,
  k: number,
  a: number,
  b: number,
  R: number,
];
const BRANCH = ["점의 상수", "원의 상수"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isSq = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));

/** 점의 상수: 미지수 자리의 중심 좌표 m, 고정 좌표의 차 f, 실제 미지수 t0 */
function pointParts(side: number, h: number, k: number, a: number, b: number) {
  return side === 0
    ? { m: k, f: a - h, t0: b, fixed: a }
    : { m: h, f: b - k, t0: a, fixed: b };
}
/** (t − m)² = S 의 두 근에서 묻는 값 */
function askValue(ask: number, m: number, S: number) {
  if (!(S > 0)) return NaN;
  const [p, q] = [m + Math.sqrt(S), m - Math.sqrt(S)];
  if (ask === 0) return p * q;
  const pos = [p, q].filter((t) => t > EPS);
  const neg = [p, q].filter((t) => t < -EPS);
  if (ask === 1) return pos.length === 1 ? pos[0]! : NaN;
  return neg.length === 1 ? neg[0]! : NaN;
}

function solve(...g: Args) {
  const [br, ask, side, h, k, a, b, R] = g;
  const d2 = (a - h) ** 2 + (b - k) ** 2;
  const L2 = d2 - R;
  const l = Math.sqrt(L2);
  if (br === 0) {
    const { m, f, t0, fixed } = pointParts(side, h, k, a, b);
    const S = L2 + R - f * f;
    const t1 = 2 * m - t0;
    const answer = ask === 0 ? t0 * t1 : t0;
    const slips: Record<string, number> = {
      noSq: askValue(ask, m, l + R - f * f),
      pyth: askValue(ask, m, L2 - R - f * f),
      centre: askValue(ask, -m, L2 + R - (fixed + (side ? k : h)) ** 2),
      sign: -answer,
      sum: ask === 0 ? t0 + t1 : NaN,
    };
    // 한쪽(m + √S)만 풀어도 맞는가
    const oneSide = ask !== 0 && close(answer, m + Math.sqrt(S));
    return { d2, L2, S, m, t0, t1, answer, slips, oneSide };
  }
  // 원의 상수: x² + y² − 2hx − 2ky + a = 0 의 a = h² + k² − r²
  const answer = h * h + k * k - R;
  const slips: Record<string, number> = {
    noSq: h * h + k * k - (d2 - l),
    pyth: h * h + k * k - (d2 + L2),
    noAB: L2 - (a * a + b * b),
    sign: -answer,
  };
  return {
    d2,
    L2,
    S: NaN,
    m: NaN,
    t0: NaN,
    t1: NaN,
    answer,
    slips,
    oneSide: false,
  };
}

function bad(...g: Args): string | false {
  const [br, ask, side, h, k, a, b, R] = g;
  if (br === 0 && (ask < 0 || ask > 2)) return "묻는 것";
  if (br === 1 && (ask !== 3 || side !== 0)) return "원의 상수의 물음";
  if (br === 1 && h === 0 && k === 0) return "일반형인데 원점 중심";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.L2 < 2) return "점이 원 밖에 있지 않거나 접선의 길이가 1";
  if (s.d2 > 90) return "점이 멂";
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  if (br === 0) {
    if (s.t0 === s.t1) return "미지수가 한 값";
    if (ask === 0 && s.t0 < s.t1) return "같은 문항(두 근의 차례)";
    if (ask === 1 && !(s.t0 > 0 && s.t1 <= 0)) return "양수가 하나가 아님";
    if (ask === 2 && !(s.t0 < 0 && s.t1 >= 0)) return "음수가 하나가 아님";
    // 고정 좌표가 중심과 같으면 미지수가 거리만으로 정해져 «점의 상수»가 단순하다
    if (pointParts(side, h, k, a, b).f === 0) return "고정 좌표가 중심과 같음";
  } else {
    if (general(h, k, R)[2] === 0) return "상수항이 0";
    if (a === h || b === k)
      return "점이 중심과 가로 · 세로로 나란함(0 을 더하는 식)";
  }
  if (s.answer === 0) return "답이 0";
  if (Math.abs(s.answer) > 30) return "답이 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.answer))
      return `실수(${key})의 값이 정답과 같다`;
  const printed =
    br === 0
      ? [pointParts(side, h, k, a, b).fixed, h, k, R, s.L2]
      : [a, b, ...general(h, k, R).slice(0, 2), s.L2];
  if (isSq(s.L2)) printed.push(Math.sqrt(s.L2));
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

const shapeKey = (u: number, v: number, R: number) => {
  const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
  return `${R}|${p}|${q}`;
};

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 30))
      for (const h of span(-3, 3))
        for (const k of span(-3, 3))
          for (const a of span(-9, 9))
            for (const b of span(-9, 9)) {
              for (const ask of [0, 1, 2])
                for (const side of [0, 1]) {
                  const g: Args = [0, ask, side, h, k, a, b, R];
                  if (!bad(...g)) list.push(g);
                }
              const c: Args = [1, 3, 0, h, k, a, b, R];
              if (!bad(...c)) list.push(c);
            }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const whole = (g: Args) => isSq(solve(...g).L2);
    // 곱 · 양수 · 음수 · 원의 상수를 돌리고, 길이가 정수인 것은 절반 아래(근호를 섞는다 — 설계 §5-2)
    const lanes = [
      lane((g) => g[1] === 0 && !whole(g), "p"),
      lane((g) => g[0] === 1 && !whole(g), "c"),
      lane((g) => g[1] === 2, "n"),
      lane((g) => g[1] === 1, "y"),
      lane((g) => g[1] === 0 && whole(g), "pw"),
      lane((g) => g[0] === 1 && whole(g), "cw"),
      lane((g) => g[1] === 2 && !whole(g), "n2"),
      lane((g) => g[0] === 1 && !whole(g), "c2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    // 첫 검토(총괄 msg_14fe587ccf6c 3): 48번 «모든 a 의 곱»은 중심의 부호를 반대로 보아도 곱이 같아 실수가 가려진다 — 한 문항만 바꾼다.
    // 물음을 바꾸면 갈래가 바뀌어 고르는 차례가 흔들리므로, 검토를 지난 일곱 문항과 바꾼 한 문항으로 모음을 묶는다.
    return out
      .map((g) => REPLACED.get(g.join(",")) ?? g)
      .filter((g) => KEEP.has(g.join(",")));
  })());
/**
 * 48번(점 (a, 5) · 원 (x − 2)² + (y + 2)² = 28 · PT = √37): 곱 −12 → 양수 a = 6. 검토가 권한 «음수 a» 는 답 −2 가
 * 발문의 수(y + 2 의 2)와 같아 뺐다. 중심의 부호를 반대로 보면 a = 2, −6 이라 양수는 2 로 정답과 다르다.
 */
const REPLACED = new Map<string, Args>([
  ["0,0,1,2,-2,6,5,28", [0, 1, 1, 2, -2, 6, 5, 28]],
]);
/** 첫 검토를 지난 일곱 문항과 바꾼 48번 */
const KEEP = new Set(
  [
    [0, 1, 0, -3, 3, 2, 7, 10],
    [0, 0, 1, 0, -3, 5, -8, 14],
    [1, 3, 0, 2, 3, 5, -2, 30],
    [0, 2, 0, -3, 0, 1, -7, 15],
    [0, 1, 1, 2, -3, 8, 1, 19],
    [0, 1, 1, 2, -2, 6, 5, 28],
    [1, 3, 0, 2, -2, 1, 6, 21],
    [0, 2, 0, -3, 0, -9, -5, 17],
  ].map((g) => g.join(",")),
);

const sq = (n: number) => (n < 0 ? `(${n})^{2}` : `${n}^{2}`);
/** «a − m» 의 글 */
const minusText = (v: string, m: number) =>
  m === 0 ? v : m > 0 ? `${v}-${m}` : `${v}+${-m}`;

function slotsOf(...g: Args): [string, string, string] {
  const [br, , side, h, k, a, b, R] = g;
  const L2 = (a - h) ** 2 + (b - k) ** 2 - R;
  if (br === 0) {
    const P = side === 0 ? `(${a}, a)` : `(a, ${b})`;
    return [P, circleText(h, k, R), rootText(L2)];
  }
  const [A, B] = general(h, k, R);
  return [pt(a, b), `x^{2}+y^{2}${tail(A, B, 0)}+a=0`, rootText(L2)];
}

const ASK_TEXT = [
  "모든 실수 $a$의 값의 곱을 구하시오.",
  "양수 $a$의 값을 구하시오.",
  "음수 $a$의 값을 구하시오.",
  "상수 $a$의 값을 구하시오.",
] as const;

export const lengthConst = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "접선의 길이가 주어질 때의 상수",
  ability: "understanding",
  plan: "반지름과 접선이 수직이므로 중심 · 접점 · 원 밖의 점이 이루는 직각삼각형에서 (중심과 점 사이의 거리)² = (접선의 길이)² + (반지름)² 을 세우고, 모르는 상수에 대하여 푼다.",
  why: "접선의 길이 · 반지름 · 중심과 점 사이의 거리는 한 직각삼각형의 세 변이다 — 둘을 알면 나머지가 정해진다.",
  concepts: [2],
  pre: [],
  bundle: "길이",
  prompt: ASK_TEXT.map(
    (w) =>
      `점 $\\mathrm{P}@$에서 원 $@$에 그은 접선의 접점을 $\\mathrm{T}$라 할 때, $\\overline{\\mathrm{PT}}=@$이다. ${w}`,
  ),
  args: [],
  more: {
    domain:
      "점의 상수: 점의 한 좌표가 a(표준형의 원 · 중심 −3 ~ 3) · 원의 상수: 일반형의 상수항이 a(중심이 원점이 아님) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 점의 좌표 −9 ~ 9 · 중심과 점 사이 거리의 제곱 90 이하 · 접선의 길이의 제곱 2 이상 · 답은 0 이 아니고 절댓값 30 이하",
    when: "길이를 제곱하지 않은 값 · 피타고라스를 거꾸로 쓴 값 · 중심의 부호를 반대로 본 값 · 부호를 바꾼 값 · 두 값의 합(점의 상수) · x, y 의 일차항을 빠뜨린 값(원의 상수)이 정답과 다르다. 양수 a 를 묻는 문항은 한쪽만 풀어도 맞으므로 음수 a 를 묻는 문항과 반씩 둔다.",
    branch: [
      `${BRANCH[0]} · 곱`,
      `${BRANCH[0]} · 양수`,
      `${BRANCH[0]} · 음수`,
      BRANCH[1],
    ].join(" / "),
    load: "두 점 사이의 거리 · 원의 방정식의 일반형과 표준형 · 피타고라스 정리 · 이차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, ask, side, h, k, x, y, R] = a;
      const s = solve(...a);
      const keys = [
        `h2f17:len:${shapeKey(x - h, y - k, R)}`,
        `h2f17:rl:${R}|${s.L2}`,
      ];
      // 곱을 묻는 문항은 두 근 가운데 어느 쪽을 실제 점으로 두어도 같은 문항
      if (br === 0) {
        const other =
          side === 0
            ? shapeKey(x - h, s.t1 - k, R)
            : shapeKey(s.t1 - h, y - k, R);
        keys.push(`h2f17:len:${other}`);
        keys.push(`h2f17:lc:${ask}|${side}|${h}|${k}|${R}|${s.L2}`);
      }
      // 두 근이 중심에 대하여 대칭이면 두 꼴이 같다 — 한 번만
      return [...new Set(keys)];
    },
    count: 8,
    audit(...a) {
      const [P0, C0, L0] = slotsOf(...a);
      const got = byText(a[1], P0, C0, L0);
      return !close(got.value, solve(...a).answer) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(제곱)을 빼면 길이를 제곱하지 않은 값
    drop: (...a) => {
      const v = solve(...a).slips.noSq!;
      return Number.isFinite(v) ? `$${Math.round(v * 1000) / 1000}$` : "$0$";
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, side, h, k, a, b, R] = g;
    const s = solve(...g);
    const slots = slotsOf(...g);
    const C = `$\\mathrm{C}${pt(h, k)}$`;
    const right = `반지름 $\\mathrm{CT}$와 접선 $\\mathrm{PT}$는 서로 수직이므로 $\\overline{\\mathrm{CP}}^{2}=\\overline{\\mathrm{PT}}^{2}+\\overline{\\mathrm{CT}}^{2}$이다.`;
    if (br === 0) {
      const { m, f } = pointParts(side, h, k, a, b);
      const fixedSq = sq(f);
      const aSq = m === 0 ? "a^{2}" : `(${minusText("a", m)})^{2}`;
      const cp = side === 0 ? `${fixedSq}+${aSq}` : `${aSq}+${fixedSq}`;
      const roots = [m + Math.sqrt(s.S), m - Math.sqrt(s.S)];
      const last =
        ask === 0
          ? `따라서 모든 실수 $a$의 값의 곱은 $${roots[0]}\\times ${roots[1]! < 0 ? `(${roots[1]})` : roots[1]}=${s.answer}$이다.`
          : `이 가운데 ${ask === 1 ? "양수" : "음수"}는 $a=${s.answer}$이다.`;
      return scrub({
        branch: `${BRANCH[0]} · ${["곱", "양수", "음수"][ask]}`,
        form: ask,
        slots,
        answer: `$${s.answer}$`,
        steps: [
          `원의 중심은 ${C}, 반지름의 길이는 $${rootText(R)}$이다. ${right}`,
          `$\\overline{\\mathrm{CP}}^{2}=${s.L2}+${R}=${s.L2 + R}$이고, 두 점 사이의 거리로 쓰면 $\\overline{\\mathrm{CP}}^{2}=${cp}$이다.`,
          `$${fixedSq}=${f * f}$이므로 $${aSq}=${s.L2 + R}-${f * f}=${s.S}$이고, $${minusText("a", m)}=\\pm ${Math.sqrt(s.S)}$에서 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          last,
        ],
      });
    }
    const hk = h * h + k * k;
    return scrub({
      branch: BRANCH[1],
      form: 3,
      slots,
      answer: `$${s.answer}$`,
      steps: [
        `원의 방정식을 고쳐 쓰면 $${circleText(h, k, 0).replace(/=0$/, "")}=${hk}-a$이므로 중심은 ${C}이고, 반지름의 길이의 제곱은 $${hk}-a$이다.`,
        `${right} $\\overline{\\mathrm{CP}}^{2}=${sq(a - h)}+${sq(b - k)}=${s.d2}$이므로 $${s.d2}=${s.L2}+(${hk}-a)$이다.`,
        `이를 풀면 $a=${s.L2}+${hk}-${s.d2}=${s.answer}$이다. 이때 반지름의 길이의 제곱은 $${hk}-(${s.answer})=${R}$로 양수이므로 원이고, $\\overline{\\mathrm{CP}}^{2}=${s.d2}>${R}$이므로 점 $\\mathrm{P}$는 원 밖에 있다.`,
        `따라서 $a=${s.answer}$이다.`,
      ],
    });
  },
  check([P0, C0, L0], form) {
    const got = byText(form, String(P0), String(C0), String(L0));
    // 점의 상수는 두 근도 사실로 — 곱은 중심 좌표의 부호를 바꿔도 같아 그것만으로는 발문의 변조를 못 잡는다
    return res(
      num(got.value),
      [eq("\\overline{\\mathrm{CP}}^{2}", got.cp2)],
      ...got.roots.map((r) => [eq("a", r)]),
    );
  },
});

/** 인쇄된 점 · 원 · 길이로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string, L0: string) {
  const lm = /^(\d*)\\sqrt\{(\d+)\}$/.exec(L0.trim());
  const L2 = lm
    ? (lm[1] ? Number(lm[1]) : 1) ** 2 * Number(lm[2])
    : Number(L0.trim()) ** 2;
  need(Number.isFinite(L2) && L2 > 0, "접선의 길이를 읽을 수 없습니다.");
  if (ask === 3) {
    const c = readEq(C0.trim().replace(/\+a=0$/, "=0"));
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    const [a, b] = [Number(m![1]), Number(m![2])];
    // 점을 좌변에 넣은 값이 접선의 길이의 제곱: a² + b² + Aa + Bb + 상수 = L²
    const value = L2 - (a * a + b * b + c.A * a + c.B * b);
    return {
      value,
      cp2: (a - c.h) ** 2 + (b - c.k) ** 2,
      roots: [] as number[],
    };
  }
  const c = readEq(C0.trim());
  const my = /^\((-?\d+), a\)$/.exec(P0.trim());
  const mx = /^\(a, (-?\d+)\)$/.exec(P0.trim());
  need(!!my || !!mx, "점을 읽을 수 없습니다.");
  const [fixed, centreFixed, m] = my
    ? [Number(my[1]), c.h, c.k]
    : [Number(mx![1]), c.k, c.h];
  const S = L2 + c.r2 - (fixed - centreFixed) ** 2;
  need(S > 0, "점의 상수가 실수가 아닙니다.");
  const s = Math.sqrt(S);
  return {
    value: askValue(ask, m, S),
    cp2: L2 + c.r2,
    roots: [m + s, m - s],
  };
}
