/**
 * 17-2 원 밖의 점에서 그은 두 접선의 접점 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «접선» · 총괄 HC20117 지시 1(기단 → 응단).
 *
 * 판단: 접점을 (x₁, y₁) 로 두면 접선 x₁x + y₁y = r² 이 점 P(a, b) 를 지나므로 ax₁ + by₁ = r² — 두 접점이 모두 이 식을 만족하므로
 * 두 접점은 직선 ax + by = r² 위에 있다 → 원과 연립한 이차방정식의 두 근이 두 접점의 x좌표(또는 y좌표) → 근과 계수의 관계.
 * 갈래: 일반 점(a, b ≠ 0) / 축 위의 점(축에 수직인 좌표의 곱만 묻는다 — 축과 나란한 좌표는 두 접점이 같다).
 * 묻는 것: x좌표의 합 · y좌표의 합 · x좌표의 곱 · y좌표의 곱(한쪽 접점만 구해서는 맞지 않는다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 직선의 우변에 r 을 씀 · 이차항의 계수로 나누지 않음 · 합의 부호 · 곱의 부호 ·
 * 다른 좌표의 값을 셈함.
 * 같은 문항 열쇠: 17-1 의 `h2f17:out:…`(같은 원 · 같은 점은 묻는 것이 달라도 같은 문항 — HC20116 첫 검토 2-3) · 17-3 의 `h2f17:len:…`.
 * 원은 원점 중심만(중심이 원점이 아니면 접선의 식이 이 차시의 공식 밖이다).
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { canon } from "./slopeSum";
import {
  circleText,
  gcd2,
  pick,
  poly,
  pt,
  readEq,
  scrub,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-out-contacts";
/** 갈래(0 축 위의 점 · 1 일반 점) · 묻는 것 · 점 (a, b) · 반지름의 제곱 */
type Args = [br: number, ask: number, a: number, b: number, R: number];
const ASK = [
  "$x$좌표의 합",
  "$y$좌표의 합",
  "$x$좌표의 곱",
  "$y$좌표의 곱",
] as const;
const BRANCH = ["축 위의 점", "축 위에 있지 않은 점"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;

/** 묻는 좌표 z 의 이차방정식 T z² − 2cK z + (K² − R d²) = 0 의 합 · 곱(K 는 직선의 우변, c 는 z 쪽 계수, d 는 다른 쪽 계수) */
function vieta(ask: number, a: number, b: number, R: number, K = R) {
  const [c, d] = ask % 2 === 0 ? [a, b] : [b, a];
  const T = a * a + b * b;
  return ask < 2
    ? ([2 * c * K, T] as [number, number])
    : ([K * K - R * d * d, T] as [number, number]);
}
const val = ([p, q]: [number, number]) => p / q;

function solve(...g: Args) {
  const [, ask, a, b, R] = g;
  const ans = vieta(ask, a, b, R);
  const r = Math.sqrt(R);
  const T = a * a + b * b;
  const slips: Record<string, number> = {
    // 직선의 우변에 r² 대신 r
    root: Number.isInteger(r) ? val(vieta(ask, a, b, R, r)) : NaN,
    // 이차항의 계수 T 로 나누지 않음
    noDiv: ans[0],
    // 합의 부호 · 곱의 부호
    sign: -val(ans),
    // 다른 좌표의 값(x 를 물었는데 y 를)
    other: val(vieta(ask ^ 1, a, b, R)),
    // 합을 물었는데 곱을 · 곱을 물었는데 합을
    kind: val(vieta(ask ^ 2, a, b, R)),
  };
  return { ans, value: val(ans), slips, T };
}

function bad(...g: Args): string | false {
  const [br, ask, a, b, R] = g;
  if (ask < 0 || ask > 3) return "묻는 것";
  if (br === 0) {
    if ((a === 0) === (b === 0)) return "축 위의 점이 아님";
    // x축 위의 점이면 두 접점의 x좌표가 같다 — y좌표의 곱만, y축 위의 점이면 x좌표의 곱만
    if (ask !== (b === 0 ? 3 : 2)) return "축과 나란한 좌표를 묻는다";
  } else if (a === 0 || b === 0) return "축 위의 점";
  if (a * a + b * b <= R) return "점이 원 밖에 있지 않음";
  if (a * a + b * b > 80) return "점이 멂";
  if (usedBefore(0, 0, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.value === 0) return "답이 0";
  const g0 = gcd2(Math.abs(s.ans[0]), Math.abs(s.ans[1])) || 1;
  const den = Math.abs(s.ans[1]) / g0;
  if (den > 9) return "답의 분모가 큼";
  if (Math.abs(s.value) > 20) return "답이 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.value))
      return `실수(${key})의 값이 정답과 같다`;
  if (den === 1) {
    const printed = [a, b, R].map(Math.abs);
    if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  }
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 40))
      for (const a of span(-8, 8))
        for (const b of span(-8, 8))
          for (const ask of [0, 1, 2, 3])
            for (const br of [0, 1]) {
              const g: Args = [br, ask, a, b, R];
              if (!bad(...g)) list.push(g);
            }
    const lane = (br: number, ask: number, tag: string, n = 30) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === ask),
        `${KEY}:${tag}`,
        n,
      );
    // 묻는 것 넷을 고르게 · 축 위의 점은 x축 · y축 하나씩(셈이 짧아 응용의 무게가 덜하다)
    const lanes = [
      lane(1, 0, "x+"),
      lane(1, 3, "y*"),
      lane(0, 3, "ax", 3),
      lane(1, 1, "y+"),
      lane(1, 2, "x*"),
      lane(0, 2, "ay", 3),
      lane(1, 0, "x+b"),
      lane(1, 3, "y*b"),
      lane(1, 1, "y+b"),
      lane(1, 2, "x*b"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    // 첫 검토(총괄 msg_14fe587ccf6c 2): 곱을 묻는 문항이 점의 부호를 바꿔도 답이 같아 여덟 가운데 다섯 — 54번 하나를 합으로.
    // 물음을 바꾸면 갈래가 바뀌어 고르는 차례가 흔들리므로, 검토를 지난 일곱 문항과 바꾼 한 문항으로 모음을 묶는다.
    return out
      .map((g) => REPLACED.get(g.join(",")) ?? g)
      .filter((g) => KEEP.has(g.join(",")));
  })());
/**
 * 54번(점 (−4, 6) · 원 x² + y² = 39): x좌표의 곱 9/4 → y좌표의 합 9. 검토가 권한 x좌표의 합(−6)은 답이 발문의 수(6)와
 * 같아 뺐다. 점의 부호를 함께 바꾸면 −9, 한 접점의 y좌표는 (9 ± 2√3)/2 라 둘 다 정답과 다르다.
 */
const REPLACED = new Map<string, Args>([["1,2,-4,6,39", [1, 1, -4, 6, 39]]]);
/** 첫 검토를 지난 일곱 문항과 바꾼 54번 */
const KEEP = new Set(
  [
    [1, 3, -6, -2, 24],
    [0, 3, 7, 0, 28],
    [1, 1, -6, 6, 7],
    [1, 1, -4, 6, 39],
    [1, 0, -7, -1, 35],
    [1, 3, 3, -4, 14],
    [1, 2, 8, 2, 34],
    [1, 0, 8, 4, 19],
  ].map((g) => g.join(",")),
);

/** 이차방정식(약분한 것)의 좌변 */
function quadText(ask: number, a: number, b: number, R: number) {
  const [c, d] = ask % 2 === 0 ? [a, b] : [b, a];
  const z = ask % 2 === 0 ? "x" : "y";
  const co = [a * a + b * b, -2 * c * R, R * R - R * d * d];
  const g = co.reduce((x, y) => gcd2(Math.abs(x), Math.abs(y)) || 1);
  return poly([
    [co[0]! / g, `${z}^{2}`],
    [co[1]! / g, z],
    [co[2]! / g, ""],
  ]);
}

export const contactOut = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원 밖의 점에서 그은 두 접선의 접점",
  ability: "understanding",
  plan: "접점을 (x₁, y₁) 로 두고 그 점에서의 접선이 원 밖의 점을 지난다는 식을 세우면 두 접점이 모두 한 직선 위에 있음을 보이고, 그 직선과 원을 연립한 이차방정식의 두 근이 두 접점의 좌표이므로 근과 계수의 관계로 합 · 곱을 구한다.",
  why: "원 위의 점에서의 접선의 공식에 원 밖의 점을 넣은 식은 두 접점 모두에서 성립한다 — 두 접점은 그 직선과 원의 두 교점이다.",
  concepts: [1, 3],
  pre: [],
  bundle: "접선",
  prompt: ASK.map(
    (w) => `점 $@$에서 원 $@$에 두 접선을 그을 때, 두 접점의 ${w}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "원점 중심 · 반지름의 제곱 2 ~ 40(앞 차시가 쓴 원은 뺀다 · 유형 안에서 같은 원은 하나) · 원 밖의 점(좌표 −8 ~ 8 · 원점까지 거리의 제곱 80 이하) · 축 위의 점은 축에 수직인 좌표의 곱만 · 답은 0 이 아니고 분모 9 이하 · 절댓값 20 이하",
    when: "직선의 우변에 r 을 쓴 값 · 이차항의 계수로 나누지 않은 값 · 부호를 바꾼 값 · 다른 좌표의 값 · 합과 곱을 바꾼 값이 정답과 다르다.",
    branch: [
      ...ASK.map((w) => `${w.replace(/\$/g, "")} · ${BRANCH[1]}`),
      BRANCH[0],
    ].join(" / "),
    load: "원 위의 점에서의 접선의 방정식 · 직선과 원의 연립 · 이차방정식의 근과 계수의 관계",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , x, y, R] = a;
      const [p, q] = [Math.abs(x), Math.abs(y)].sort((m, n) => m - n);
      const g0 = gcd2(p, q) || 1;
      // 이 유형 안: 같은 원 하나 · 같은 방향의 점 하나 · 축 위의 점은 축마다 하나
      return [
        `h2f17:out:${canon(x, y, R)}`,
        `h2f17:len:${R}|${p}|${q}`,
        `h2f17:oc-circle:${R}`,
        `h2f17:oc-dir:${p / g0}|${q / g0}`,
        ...(a[0] === 0 ? [`h2f17:oc-axis:${y === 0 ? "x" : "y"}`] : []),
      ];
    },
    count: 8,
    audit(...a) {
      const [, ask, x, y, R] = a;
      const got = byText(ask, pt(x, y), circleText(0, 0, R));
      return !close(got.value, solve(...a).value) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(두 접점이 한 직선 위)을 빼면 이차항의 계수로 나누지 않은 값
    drop: (...a) => `$${solve(...a).slips.noDiv}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, a, b, R] = g;
    const s = solve(...g);
    const ans = surd(s.ans[0], s.ans[1], 1).text;
    const P = pt(a, b);
    const chord = `${poly([
      [a, "x"],
      [b, "y"],
    ])}=${R}`;
    const fact = `$${poly([
      [a, "x_{1}"],
      [b, "y_{1}"],
    ])}=${R}$`;
    const first = `접점을 $(x_{1}, y_{1})$이라 하면 그 점에서의 접선은 $x_{1}x+y_{1}y=${R}$이고, 이 접선이 점 $${P}$를 지나므로 ${fact}이다. 두 접점이 모두 이 식을 만족하므로 두 접점은 직선 $${chord}$ 위에 있다.`;
    const z = ask % 2 === 0 ? "x" : "y";
    let middle: string;
    if (br === 0) {
      // 축 위의 점: 직선이 축에 수직 — 그 좌표를 원에 넣는다
      const w = ask === 3 ? "x" : "y";
      const t = ask === 3 ? a : b;
      const fixed = surd(R, t, 1).text;
      const sq = surd(R * t * t - R * R, t * t, 1).text;
      const fx = fixed.includes("dfrac") ? `\\left(${fixed}\\right)` : fixed;
      middle = `이 직선은 $${w}=${fixed}$이므로 원의 방정식에 넣으면 $${z}^{2}=${R}-${fx}^{2}=${sq}$, 곧 $${quadText(ask, a, b, R)}=0$이다. 두 접점의 $${z}$좌표는 이 이차방정식의 두 근이고 부호만 다르다.`;
    } else {
      const other = ask % 2 === 0 ? "y" : "x";
      const [c, d] = ask % 2 === 0 ? [a, b] : [b, a];
      // 직선의 계수를 공약수로 나눈 뒤 다른 문자에 대하여 푼다
      const gl = gcd2(gcd2(Math.abs(c), Math.abs(d)), R) || 1;
      const [cc, dd, RR] = [c / gl, d / gl, R / gl];
      const top = poly([
        [-cc * Math.sign(dd), z],
        [RR * Math.sign(dd), ""],
      ]);
      const expr =
        Math.abs(dd) === 1 ? top : `\\dfrac{${top}}{${Math.abs(dd)}}`;
      middle = `직선의 식에서 $${other}=${expr}$을 원의 방정식에 넣어 정리하면 $${quadText(ask, a, b, R)}=0$이고, 두 접점의 $${z}$좌표는 이 이차방정식의 두 근이다.`;
    }
    const last =
      br === 0
        ? `따라서 두 접점의 ${ASK[ask]}은 $${ans}$이다.`
        : `근과 계수의 관계에서 두 접점의 ${ASK[ask]}은 $${ans}$이다.`;
    return scrub({
      // 갈래는 «묻는 것»으로 나눈다 — 고르기가 한 갈래를 절반까지 두므로, 점의 갈래 둘로는 일반 점이 넷에서 멈춘다
      branch: br ? `${ASK[ask].replace(/\$/g, "")} · ${BRANCH[1]}` : BRANCH[0],
      form: ask,
      slots: [P, circleText(0, 0, R)],
      answer: `$${ans}$`,
      steps: [first, middle, last],
    });
  },
  check([P0, C0], form) {
    const got = byText(form, String(P0), String(C0));
    // 사실: 묻는 좌표의 이차방정식(약분한 꼴)의 좌변
    return res(num(got.ans[0], got.ans[1]), [E(got.quad)]);
  },
});

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string) {
  const c = readEq(C0.trim());
  need(c.h === 0 && c.k === 0, "원점 중심이 아닙니다.");
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  need(a * a + b * b > c.r2, "점이 원 밖에 있지 않습니다.");
  // 두 접점을 직접 구한다: 원점에서 점 방향의 단위벡터 e, 수직 방향 f — 접점 = (r²/d²)P ± (r·l/d²)P⊥
  const d2 = a * a + b * b;
  const l = Math.sqrt(d2 - c.r2);
  const base = [(c.r2 / d2) * a, (c.r2 / d2) * b];
  const off = [(-b * Math.sqrt(c.r2) * l) / d2, (a * Math.sqrt(c.r2) * l) / d2];
  const T1 = [base[0]! + off[0]!, base[1]! + off[1]!];
  const T2 = [base[0]! - off[0]!, base[1]! - off[1]!];
  const i = ask % 2;
  const value = ask < 2 ? T1[i]! + T2[i]! : T1[i]! * T2[i]!;
  // 분수 꼴로(분모는 d² 의 약수)
  const top = Math.round(value * d2);
  const g0 = gcd2(Math.abs(top), d2) || 1;
  const ans: [number, number] = [top / g0, d2 / g0];
  return {
    ans,
    value: Math.round(value * 1e9) / 1e9,
    quad: quadText(ask, a, b, c.r2),
  };
}
