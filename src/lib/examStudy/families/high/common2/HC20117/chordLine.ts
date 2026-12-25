/**
 * 17-6 두 접점을 지나는 직선 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «두 접점» · 총괄 HC20117 지시 5.
 *
 * 판단(까닭을 해설에 — 결론만 적지 않는다):
 *   원점 중심: 접점 (x₁, y₁) 에서의 접선 x₁x + y₁y = r² 이 점 P(a, b) 를 지나므로 ax₁ + by₁ = r². 두 접점의 좌표가 모두 이 식을
 *     만족하므로 두 접점은 직선 ax + by = r² 위에 있다.
 *   중심 이동: 반지름과 접선이 수직이므로 ∠CAP = ∠CBP = 90° — 두 접점은 선분 CP 를 지름으로 하는 원 위에도 있다. 두 원의 방정식을
 *     빼면 두 교점(두 접점)을 지나는 직선이 나온다(HC20113). «평행이동»은 쓰지 않는다.
 * 묻는 것: 그 직선의 y절편 / x절편(기울기는 CP 에 수직이라는 것만으로 나오므로 묻지 않는다).
 * 핵심 실수(`test`): 우변에 r 을 씀 · (중심 이동) 원점 중심의 식을 중심에서 본 좌표로 그대로(u x + v y = r²) · 점의 좌표 그대로
 *   (ax + by = r²) · 중심의 부호를 반대로 · 부호를 반대로 · x절편과 y절편을 바꿈.
 * 같은 문항 열쇠: 17-1 의 `h2f17:out:…` · 17-2 ~ 17-5 의 `h2f17:len:…`.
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

const KEY = "circle-tangent-chord-line";
/** 묻는 것(0 y절편 · 1 x절편) · 중심 · 중심에서 점까지 (u, v) · 반지름의 제곱 */
type Args = [
  ask: number,
  h: number,
  k: number,
  u: number,
  v: number,
  R: number,
];
const ASK = ["$y$절편", "$x$절편"] as const;
const BRANCH = ["원점 중심", "중심이 원점이 아님"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;

/** 직선 ux + vy = c 의 절편 [분자, 분모] */
const cut = (ask: number, u: number, v: number, c: number): [number, number] =>
  ask === 0 ? [c, v] : [c, u];
const val = ([p, q]: [number, number]) => p / q;

function solve(...g: Args) {
  const [ask, h, k, u, v, R] = g;
  const c = h * u + k * v + R;
  const ans = cut(ask, u, v, c);
  const r = Math.sqrt(R);
  const moved = h !== 0 || k !== 0;
  const slips: Record<string, number> = {
    root: Number.isInteger(r) ? val(cut(ask, u, v, h * u + k * v + r)) : NaN,
    originForm: moved ? val(cut(ask, u, v, R)) : NaN,
    pointForm: moved ? val(cut(ask, h + u, k + v, R)) : NaN,
    centre: moved ? val(cut(ask, u, v, -h * u - k * v + R)) : NaN,
    sign: -val(ans),
    swap: val(cut(1 - ask, u, v, c)),
  };
  return { c, ans, value: val(ans), slips, moved };
}

function bad(...g: Args): string | false {
  const [ask, h, k, u, v, R] = g;
  if (ask !== 0 && ask !== 1) return "묻는 것";
  if (u === 0 || v === 0) return "점이 중심과 가로 · 세로로 나란함";
  if (u * u + v * v <= R) return "점이 원 밖에 있지 않음";
  if (u * u + v * v > 80) return "점이 멂";
  if (Math.abs(h + u) > 9 || Math.abs(k + v) > 9) return "점의 좌표가 큼";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.c === 0) return "직선이 원점을 지남";
  const g0 = gcd2(Math.abs(s.ans[0]), Math.abs(s.ans[1])) || 1;
  const den = Math.abs(s.ans[1]) / g0;
  if (den > 9) return "답의 분모가 큼";
  if (Math.abs(s.value) > 30) return "답이 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.value))
      return `실수(${key})의 값이 정답과 같다`;
  if (den === 1) {
    const printed = [h, k, h + u, k + v, R].map(Math.abs);
    if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  }
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 30))
      for (const u of span(-8, 8))
        for (const v of span(-8, 8))
          for (const ask of [0, 1]) {
            const o: Args = [ask, 0, 0, u, v, R];
            if (!bad(...o)) list.push(o);
            for (const h of span(-3, 3))
              for (const k of span(-3, 3)) {
                if (h === 0 && k === 0) continue;
                const m: Args = [ask, h, k, u, v, R];
                if (!bad(...m)) list.push(m);
              }
          }
    const moved = (g: Args) => g[1] !== 0 || g[2] !== 0;
    const lane = (ask: number, mv: boolean, tag: string) =>
      pick(
        list.filter((g) => g[0] === ask && moved(g) === mv),
        `${KEY}:${tag}`,
        30,
      );
    const lanes = [
      lane(0, false, "yo"),
      lane(1, true, "xm"),
      lane(1, false, "xo"),
      lane(0, true, "ym"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const half = (n: number) => surd(n, 2, 1).text;
/** (x − m) 꼴의 글(분수 중점) */
const minusHalf = (v: string, twice: number) =>
  twice === 0 ? v : twice > 0 ? `${v}-${half(twice)}` : `${v}+${half(-twice)}`;
const lineLhs = (u: number, v: number) =>
  poly([
    [u, "x"],
    [v, "y"],
  ]);

export const chordLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 접점을 지나는 직선",
  ability: "understanding",
  plan: "두 접점의 좌표가 모두 만족하는 일차식을 찾아 두 접점을 지나는 직선의 방정식을 세운다 — 원점 중심이면 접선의 공식에 원 밖의 점을 넣은 식, 중심이 원점이 아니면 선분 CP 를 지름으로 하는 원과 주어진 원의 방정식을 뺀 식 — 그리고 절편을 구한다.",
  why: "두 접점은 두 조건(원 위 · 접선이 원 밖의 점을 지남)을 함께 만족한다 — 그 가운데 일차식으로 쓰이는 조건이 두 접점을 지나는 직선이다.",
  concepts: [3],
  pre: [],
  bundle: "두 접점",
  prompt: ASK.map(
    (w) =>
      `점 $\\mathrm{P}@$에서 원 $@$에 그은 두 접선의 접점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, 두 점 $\\mathrm{A}$, $\\mathrm{B}$를 지나는 직선의 ${w}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 중심에서 점까지 가로 · 세로가 0 이 아님 · 점의 좌표 −9 ~ 9 · 거리의 제곱 80 이하 · 직선이 원점을 지나지 않음 · 답의 분모 9 이하 · 절댓값 30 이하",
    when: "우변에 r 을 쓴 값 · 원점 중심의 식을 그대로 쓴 값 · 점의 좌표를 그대로 넣은 값 · 중심의 부호를 반대로 본 값 · 부호를 바꾼 값 · 다른 절편이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "원 위의 점에서의 접선의 방정식 · 반지름과 접선의 수직 · 지름에 대한 원주각 · 두 원의 교점을 지나는 직선",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , u, v, R] = a;
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      return [`h2f17:out:${canon(u, v, R)}`, `h2f17:len:${R}|${p}|${q}`];
    },
    count: 8,
    audit(...a) {
      const [ask, h, k, u, v, R] = a;
      const got = byText(ask, pt(h + u, k + v), circleText(h, k, R));
      return !close(got.value, solve(...a).value) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(두 접점이 함께 만족하는 식)을 빼면 원점 중심의 식 그대로
    //   원점 중심은 접점의 식 대신 점 P 를 지나고 OP 에 수직인 직선(ax + by = a² + b²)
    drop: (...a) => {
      const [ask, h, k, u, v, R] = a;
      const c = h === 0 && k === 0 ? u * u + v * v : R;
      return `$${surd(...cut(ask, u, v, c), 1).text}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, h, k, u, v, R] = g;
    const s = solve(...g);
    const [a, b] = [h + u, k + v];
    const P = pt(a, b);
    const ans = surd(s.ans[0], s.ans[1], 1).text;
    const line = `${lineLhs(u, v)}=${s.c}`;
    const cutStep =
      ask === 0
        ? `$x=0$을 넣으면 $${poly([[v, "y"]])}=${s.c}$이므로 두 접점을 지나는 직선의 $y$절편은 $${ans}$이다.`
        : `$y=0$을 넣으면 $${poly([[u, "x"]])}=${s.c}$이므로 두 접점을 지나는 직선의 $x$절편은 $${ans}$이다.`;
    if (!s.moved) {
      return scrub({
        branch: BRANCH[0],
        form: ask,
        slots: [P, circleText(0, 0, R)],
        answer: `$${ans}$`,
        steps: [
          `접점을 $(x_{1}, y_{1})$이라 하면 그 점에서의 접선은 $x_{1}x+y_{1}y=${R}$이고, 이 접선이 점 $\\mathrm{P}${P}$를 지나므로 $${poly(
            [
              [a, "x_{1}"],
              [b, "y_{1}"],
            ],
          )}=${R}$이다.`,
          `두 접점 $\\mathrm{A}$, $\\mathrm{B}$의 좌표가 모두 이 식을 만족하므로 두 점은 직선 $${line}$ 위에 있고, 서로 다른 두 점을 지나는 직선은 하나뿐이므로 두 접점을 지나는 직선은 $${line}$이다.`,
          cutStep,
        ],
      });
    }
    // 중심 이동: 선분 CP 를 지름으로 하는 원
    const C = pt(h, k);
    const d2 = u * u + v * v;
    const D =
      `(${minusHalf("x", h + a)})^{2}+(${minusHalf("y", k + b)})^{2}=${surd(d2, 4, 1).text}`
        .replace("(x)^{2}", "x^{2}")
        .replace("(y)^{2}", "y^{2}");
    const genD = `x^{2}+y^{2}${tailOf(-(h + a), -(k + b), h * a + k * b)}=0`;
    const genC = `x^{2}+y^{2}${tailOf(-2 * h, -2 * k, h * h + k * k - R)}=0`;
    return scrub({
      branch: BRANCH[1],
      form: ask,
      slots: [P, circleText(h, k, R)],
      answer: `$${ans}$`,
      steps: [
        `원의 중심을 $\\mathrm{C}${C}$라 하면 반지름과 접선은 서로 수직이므로 $\\angle \\mathrm{CAP}=\\angle \\mathrm{CBP}=90^{\\circ}$이다. 따라서 두 접점 $\\mathrm{A}$, $\\mathrm{B}$는 $\\overline{\\mathrm{CP}}$를 지름으로 하는 원 위에 있다.`,
        `이 원의 중심은 $\\overline{\\mathrm{CP}}$의 중점이고 반지름의 길이의 제곱은 $\\dfrac{\\overline{\\mathrm{CP}}^{2}}{4}=\\dfrac{${d2}}{4}$이므로 그 방정식은 $${D}$, 곧 $${genD}$이다.`,
        `주어진 원의 방정식은 $${genC}$이다. 두 접점은 두 원의 교점이므로 두 방정식을 빼면 두 접점을 지나는 직선 $${line}$을 얻는다.`,
        cutStep,
      ],
    });
  },
  check([P0, C0], form) {
    const got = byText(form, String(P0), String(C0));
    // 사실: 직선 AB 의 좌변
    return res(num(got.ans[0], got.ans[1]), [E(got.lhs)]);
  },
});

/** «x²+y²» 뒤의 나머지 */
function tailOf(A: number, B: number, C: number) {
  const t = poly([
    [A, "x"],
    [B, "y"],
    [C, ""],
  ]);
  return t === "0" ? "" : t.startsWith("-") ? t : `+${t}`;
}

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  const [u, v] = [a - c.h, b - c.k];
  need(u * u + v * v > c.r2, "점이 원 밖에 있지 않습니다.");
  // 두 원 x² + y² − 2hx − 2ky + … 와 x² + y² − (h + a)x − (k + b)y + (ha + kb) 를 뺀 직선
  const cc = c.h * u + c.k * v + c.r2;
  const ans = cut(ask, u, v, cc);
  const g = gcd2(Math.abs(ans[0]), Math.abs(ans[1])) || 1;
  const sg = ans[1] < 0 ? -1 : 1;
  return {
    ans: [(sg * ans[0]) / g, (sg * ans[1]) / g] as [number, number],
    value: val(ans),
    lhs: lineLhs(u, v),
  };
}
