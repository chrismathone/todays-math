/**
 * 17-7 두 접점 사이의 거리 · 사각형 CAPB 의 넓이 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «두 접점».
 *
 * 판단: 반지름 CA · CB 와 접선 PA · PB 가 수직이고 CA = CB, CP 는 공통이므로 두 직각삼각형 CAP · CBP 는 합동(RHS)이다.
 *   넓이: 사각형 CAPB = 2 × ½ × r × l = r·l (l = PA = √(CP² − r²)).
 *   거리: CA = CB · PA = PB 이므로 직선 CP 는 선분 AB 의 수직이등분선이고, 사각형의 넓이 = ½ × CP × AB → AB = 2rl / CP.
 * 핵심 실수(`test`): 삼각형 하나의 넓이(½rl) · ½ 을 빠뜨림(2rl) · 빗변을 다리로(r·CP) · (거리) AB 를 접선의 길이로 · 2 를 빠뜨림(rl/CP) ·
 *   CP 로 나누지 않음(2rl).
 * 같은 문항 열쇠: `h2f17:len:…`(17-2 ~ 17-6 과 같은 꼴) · `h2f17:rl:…`(17-3 · 17-4 와 같은 (r², l²) 짝을 쓰지 않는다).
 */
import { E, eq, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  pick,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-area-chord";
/** 묻는 것(0 넓이 · 1 거리) · 중심 · 중심에서 점까지 (u, v) · 반지름의 제곱 */
type Args = [
  ask: number,
  h: number,
  k: number,
  u: number,
  v: number,
  R: number,
];
const BRANCH = ["사각형의 넓이", "두 접점 사이의 거리"] as const;
const EPS = 1e-9;

/** 답의 글과 값 */
function answerOf(ask: number, d2: number, R: number) {
  const L2 = d2 - R;
  return ask === 0 ? surd(1, 1, R * L2) : surd(2, d2, R * L2 * d2);
}

function solve(...g: Args) {
  const [ask, , , u, v, R] = g;
  const d2 = u * u + v * v;
  const L2 = d2 - R;
  const rl = Math.sqrt(R * L2);
  const d = Math.sqrt(d2);
  const ans = answerOf(ask, d2, R);
  const slips: Record<string, number> =
    ask === 0
      ? { half: rl / 2, double: 2 * rl, hyp: Math.sqrt(R) * d }
      : {
          tangent: Math.sqrt(L2),
          noTwo: rl / d,
          noDiv: 2 * rl,
          half: rl / 2,
        };
  return { d2, L2, ans, slips };
}

/** √N 을 a√t 로 풀었을 때의 t */
function radicand(N: number) {
  let t = N;
  for (let s = Math.floor(Math.sqrt(N)); s > 1; s--)
    if (N % (s * s) === 0) {
      t = N / (s * s);
      break;
    }
  return t;
}

function bad(...g: Args): string | false {
  const [ask, h, k, u, v, R] = g;
  if (ask !== 0 && ask !== 1) return "묻는 것";
  if (u === 0 || v === 0)
    return "점이 중심과 가로 · 세로로 나란함(0 을 더하는 식)";
  const s = solve(...g);
  if (s.L2 < 2) return "점이 원 밖에 있지 않거나 접선의 길이가 1";
  if (s.d2 > 80) return "점이 멂";
  const [a, b] = [h + u, k + v];
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const t = radicand(ask === 0 ? R * s.L2 : R * s.L2 * s.d2);
  if (t > 30) return "답의 근호 안이 큼";
  if (ask === 1) {
    const m = /\\dfrac\{[^}]*\}\{(\d+)\}/.exec(s.ans.text);
    if (m && Number(m[1]) > 13) return "답의 분모가 큼";
  }
  for (const [key, w] of Object.entries(s.slips))
    if (Math.abs(w - s.ans.value) < EPS)
      return `실수(${key})의 값이 정답과 같다`;
  if (s.ans.rational) {
    const printed = [h, k, a, b, R].map(Math.abs);
    if (printed.includes(Math.abs(s.ans.value))) return "답이 발문의 수와 같다";
  }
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
      lane(0, false, "ao"),
      lane(1, true, "cm"),
      lane(1, false, "co"),
      lane(0, true, "am"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const sq = (n: number) => (n < 0 ? `(${n})^{2}` : `${n}^{2}`);
const HEAD =
  "점 $\\mathrm{P}@$에서 원 $@$에 그은 두 접선의 접점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 하고 원의 중심을 $\\mathrm{C}$라 할 때,";

export const areaChord = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 접점 사이의 거리와 사각형의 넓이",
  ability: "understanding",
  plan: "접선의 길이 l 을 구한 뒤, 합동인 두 직각삼각형 CAP · CBP 로 사각형 CAPB 의 넓이 r·l 을 얻고, 두 접점 사이의 거리는 넓이를 ½ × CP × AB 로 한 번 더 써서 구한다.",
  why: "사각형 CAPB 는 빗변을 공유하는 합동인 두 직각삼각형으로 나뉘고, 그 대각선 CP 와 AB 는 서로 수직이다 — 넓이를 두 가지로 쓰면 두 접점 사이의 거리가 나온다.",
  concepts: [3],
  pre: [],
  bundle: "두 접점",
  prompt: [
    `${HEAD} 사각형 $\\mathrm{CAPB}$의 넓이를 구하시오.`,
    `${HEAD} $\\overline{\\mathrm{AB}}$의 길이를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3, 표준형) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 점의 좌표 −9 ~ 9 · 중심까지 거리의 제곱 80 이하 · 접선의 길이의 제곱 2 이상 · 답의 근호 안 30 이하 · 거리의 분모 13 이하",
    when: "삼각형 하나의 넓이 · ½ 을 빠뜨린 값 · r × CP · (거리) 접선의 길이 · 2 를 빠뜨린 값 · CP 로 나누지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 점 사이의 거리 · 접선과 반지름의 수직 · 직각삼각형의 합동 · 사각형의 넓이 · 근호의 계산",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , u, v, R] = a;
      const s = solve(...a);
      return [`h2f17:len:${shapeKey(u, v, R)}`, `h2f17:rl:${R}|${s.L2}`];
    },
    count: 6,
    audit(...a) {
      const [ask, h, k, u, v, R] = a;
      const got = byText(ask, pt(h + u, k + v), circleText(h, k, R));
      return got.text !== solve(...a).ans.text && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(두 직각삼각형 · 두 대각선)을 빼면 삼각형 하나 · 접선의 길이
    drop: (...a) => {
      const s = solve(...a);
      return a[0] === 0
        ? `$${surd(1, 2, a[5] * s.L2).text}$`
        : `$${rootText(s.L2)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, h, k, u, v, R] = g;
    const s = solve(...g);
    const [a, b] = [h + u, k + v];
    const r = rootText(R);
    const l = rootText(s.L2);
    const area = surd(1, 1, R * s.L2).text;
    const steps = [
      `원의 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이는 $${r}$이고, $\\overline{\\mathrm{CP}}^{2}=${sq(a - h)}+${sq(b - k)}=${s.d2}$이다.`,
      `반지름 $\\mathrm{CA}$와 접선 $\\mathrm{PA}$는 서로 수직이므로 $\\overline{\\mathrm{PA}}^{2}=\\overline{\\mathrm{CP}}^{2}-\\overline{\\mathrm{CA}}^{2}=${s.d2}-${R}=${s.L2}$이고 $\\overline{\\mathrm{PA}}=${l}$이다.`,
      `두 직각삼각형 $\\mathrm{CAP}$, $\\mathrm{CBP}$는 $\\overline{\\mathrm{CA}}=\\overline{\\mathrm{CB}}$이고 빗변 $\\mathrm{CP}$가 공통이므로 합동이다. 따라서 사각형 $\\mathrm{CAPB}$의 넓이는 $2\\times \\dfrac{1}{2}\\times ${r}\\times ${l}=${area}$이다.`,
    ];
    if (ask === 1)
      steps.push(
        `$\\overline{\\mathrm{CA}}=\\overline{\\mathrm{CB}}$, $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{PB}}$이므로 두 점 $\\mathrm{C}$, $\\mathrm{P}$를 지나는 직선은 $\\overline{\\mathrm{AB}}$의 수직이등분선이고, 사각형의 넓이는 $\\dfrac{1}{2}\\times \\overline{\\mathrm{CP}}\\times \\overline{\\mathrm{AB}}$이다.`,
        `$\\dfrac{1}{2}\\times ${rootText(s.d2)}\\times \\overline{\\mathrm{AB}}=${area}$에서 $\\overline{\\mathrm{AB}}=${s.ans.text}$이다.`,
      );
    return scrub({
      branch: BRANCH[ask]!,
      form: ask,
      slots: [pt(a, b), circleText(h, k, R)],
      answer: `$${s.ans.text}$`,
      steps,
    });
  },
  check([P0, C0], form) {
    const got = byText(form, String(P0), String(C0));
    return res(E(got.text), [eq("\\overline{\\mathrm{PA}}^{2}", got.L2)]);
  },
});

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  const d2 = (a - c.h) ** 2 + (b - c.k) ** 2;
  need(d2 > c.r2, "점이 원 밖에 있지 않습니다.");
  return { text: answerOf(ask, d2, c.r2).text, L2: d2 - c.r2 };
}
