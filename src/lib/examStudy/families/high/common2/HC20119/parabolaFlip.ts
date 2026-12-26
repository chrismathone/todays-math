/**
 * 19-5 포물선의 대칭이동 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20119 지시 6.
 *
 * 판단: 포물선 y = f(x) 를 x축에 대하여 대칭이동하면 −y = f(x), y축은 y = f(−x), 원점은 −y = f(−x) — 대칭이동한 포물선 위의 점을 다시
 * 같은 대칭이동을 하면 처음 포물선 위에 있다. x축 · 원점 대칭은 볼록 방향이 바뀌고(x² 의 계수의 부호), y축 대칭은 그대로다.
 * 직선 y = x 대칭은 두지 않는다(x = ay² 꼴은 다루지 않는다 — 지시 6).
 * 갈래: 식에 넣기(처음 포물선 y = mx² + ax + b 를 대칭이동한 포물선이 두 점을 지난다 → a + b · ab) /
 *       꼭짓점으로(대칭이동한 포물선의 꼭짓점 꼴이 주어진다 → 처음 포물선 y = ax² + bx + c 의 a + b + c).
 * 핵심 실수(`test`): 대칭이동하지 않음 · 다른 대칭 · ③ −y 를 넣고 우변을 그대로(식에 넣기에서는 «대칭이동하지 않음» · «y축» 과 같은 값)
 *   · 꼭짓점만 옮기고 볼록 방향을 그대로(꼭짓점으로 · x축 · 원점) — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 처음 포물선(식에 넣기) · 대칭이동한 포물선(꼭짓점으로)의 계수의 절댓값과 대칭 — `h2f19:pb:…`.
 */
import { E, coef, int, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { about, minusText, par, pick, poly, pt, scrub, span } from "./kit";

const KEY = "reflect-parabola";
/**
 * 갈래(0 식에 넣기 · 1 꼭짓점으로) · 묻는 것(식에 넣기: 0 a + b · 1 ab) · 대칭(0 x축 · 1 y축 · 2 원점) ·
 * 식에 넣기: m · a · b · 두 점의 x좌표 s1 < s2 / 꼭짓점으로: M · 꼭짓점 (u, v) · 0
 */
type Args = [
  br: number,
  ask: number,
  k: number,
  f1: number,
  f2: number,
  f3: number,
  f4: number,
  f5: number,
];
const BRANCH = ["식에 넣기", "꼭짓점으로"] as const;
const STILL = 4;
/** 대칭 k 에서 (x² 의 계수 · x 의 계수 · 상수항)의 부호 — y = f(x) 를 옮긴 y = g(x) */
const SIGN: Record<number, [number, number, number]> = {
  0: [-1, -1, -1],
  1: [1, -1, 1],
  2: [-1, 1, -1],
  [STILL]: [1, 1, 1],
};

/** 식에 넣기: 대칭 mk 의 꼴로 두 점을 넣어 푼 (a, b) — 정수가 아니면 null */
function solveAB(g: Args, mk: number): [number, number] | null {
  const [, , k, m, a, b, s1, s2] = g;
  const [sm, sa, sb] = SIGN[k]!;
  const t = (s: number) => sm * m * s * s + sa * a * s + sb * b;
  const [t1, t2] = [t(s1), t(s2)];
  const [qm, qa, qb] = SIGN[mk]!;
  // qa · a · s + qb · b = t − qm · m · s²
  const [r1, r2] = [t1 - qm * m * s1 * s1, t2 - qm * m * s2 * s2];
  const det = qa * s1 * qb - qa * s2 * qb;
  const A = (r1 * qb - r2 * qb) / det;
  const B = (qa * s1 * r2 - qa * s2 * r1) / det;
  return Number.isInteger(A) && Number.isInteger(B) ? [A, B] : null;
}
/** 꼭짓점으로: 대칭 mk 를 되돌린 처음 포물선의 f(1) · flat 이면 볼록 방향을 그대로 둔 실수 */
function sumAt(g: Args, mk: number, flat = false) {
  const [, , , M, u, v] = g;
  const [sm, sa] = SIGN[mk]!;
  // 처음 포물선 f(x) = sm · g(sx · x) — 꼭짓점 꼴 g(x) = M(x − u)² + v · x 의 부호 sx 는 x 의 계수의 부호 / x² 의 계수의 부호
  const sx = sa * sm;
  const lead = flat ? 1 : sm;
  return lead * M * (sx * 1 - u) ** 2 + sm * v;
}

function valueAt(g: Args, mk: number): number {
  const [br, ask] = g;
  if (br === 1) return sumAt(g, mk);
  const ab = solveAB(g, mk);
  if (!ab) return NaN;
  return ask === 0 ? ab[0] + ab[1] : ab[0] * ab[1];
}

function solve(...g: Args) {
  const [br, , k] = g;
  const value = valueAt(g, k);
  const slips: [string, number][] = [["still", valueAt(g, STILL)]];
  for (const k2 of [0, 1, 2])
    if (k2 !== k) slips.push([`mirror${k2}`, valueAt(g, k2)]);
  if (br === 1 && k !== 1) slips.push(["flat", sumAt(g, k, true)]);
  return { value, slips };
}

/** 식에 넣기의 두 점 */
function pointsOf(g: Args): [number, number][] {
  const [, , k, m, a, b, s1, s2] = g;
  const [sm, sa, sb] = SIGN[k]!;
  return [s1, s2].map((s) => [s, sm * m * s * s + sa * a * s + sb * b]);
}

function bad(...g: Args): string | false {
  const [br, ask, k, f1, f2, f3, f4, f5] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k < 0 || k > 2) return "대칭";
  if (br === 0) {
    if (ask !== 0 && ask !== 1) return "묻는 것";
    if (!f1 || Math.abs(f1) > 2) return "x² 의 계수";
    if (!f2 || !f3) return "a, b 가 0";
    if (!(f4 < f5) || !f4 || !f5 || f4 === -f5) return "두 점의 x좌표";
    const [sm] = SIGN[k]!;
    for (const [s, t] of pointsOf(g)) {
      if (t === 0 || Math.abs(t) > 40) return "점의 y좌표";
      // 넣은 뒤 우변(t − mx²)이 0 이면 «0 을 더하는 식»
      if (t - sm * f1 * s * s === 0) return "0 을 더하는 식";
    }
  } else {
    if (ask !== 0 || f5 !== 0) return "쓰지 않는 칸";
    if (!f1 || Math.abs(f1) > 3) return "x² 의 계수";
    if (!f2 || !f3) return "꼭짓점이 축 위";
    if (Math.abs(f2) === 1) return "(1 − 1)² 꼴";
    if (f4 !== 0) return "쓰지 않는 칸";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 40) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed =
    br === 0
      ? [f1, ...pointsOf(g).flat()].map(Math.abs)
      : [f1, f2, f3].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const k of [0, 1, 2]) {
      for (const m of [-2, -1, 1, 2])
        for (const a of span(-5, 5))
          for (const b of span(-6, 6))
            for (const s1 of span(-3, 3))
              for (const s2 of span(s1 + 1, 3))
                for (const ask of [0, 1]) {
                  const g: Args = [0, ask, k, m, a, b, s1, s2];
                  if (!bad(...g)) list.push(g);
                }
      for (const M of [-3, -2, -1, 1, 2, 3])
        for (const u of span(-4, 4))
          for (const v of span(-6, 6)) {
            const g: Args = [1, 0, k, M, u, v, 0, 0];
            if (!bad(...g)) list.push(g);
          }
    }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    // 갈래마다 셋 — 대칭이 x축 · y축 · 원점 하나씩. 식에 넣기는 a + b 둘 · ab 하나
    const lanes = [
      lane((g) => g[0] === 0 && g[2] === 0 && g[1] === 0, "e0"),
      lane((g) => g[0] === 1 && g[2] === 2, "v2"),
      lane((g) => g[0] === 0 && g[2] === 1 && g[1] === 1, "e1"),
      lane((g) => g[0] === 1 && g[2] === 0, "v0"),
      lane((g) => g[0] === 0 && g[2] === 2 && g[1] === 0, "e2"),
      lane((g) => g[0] === 1 && g[2] === 1, "v1"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** y = mx² + ax + b 의 우변(글자 a, b) — 부호 sa, sb */
const letters = (m: number, sa: number, sb: number) =>
  `${poly([[m, "x^{2}"]])}${sa < 0 ? "-" : "+"}ax${sb < 0 ? "-" : "+"}b`;
/** 꼭짓점 꼴 M(x − u)² + v */
const vertexRhs = (M: number, u: number, v: number) =>
  `${M === 1 ? "" : M === -1 ? "-" : M}(${minusText("x", u)})^{2}${v < 0 ? "" : "+"}${v}`;
function slotsOf(...g: Args): string[] {
  const [br, , , f1, f2, f3] = g;
  if (br === 0)
    return [`y=${letters(f1, 1, 1)}`, ...pointsOf(g).map(([s, t]) => pt(s, t))];
  return [`y=${vertexRhs(f1, f2, f3)}`];
}
const formOf = (br: number, ask: number, k: number) => (br * 2 + ask) * 3 + k;
const FORMS = [0, 1, 2].flatMap((code) =>
  [0, 1, 2].map((k) =>
    code < 2
      ? `포물선 $@$를 ${about(k)} 대칭이동한 포물선이 두 점 $@$, $@$를 지날 때, 상수 $a$, $b$에 대하여 ${code === 0 ? "$a+b$" : "$ab$"}의 값을 구하시오.`
      : `포물선 $y=ax^{2}+bx+c$를 ${about(k)} 대칭이동한 포물선의 방정식이 $@$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.`,
  ),
);
const PUT = [
  "$y$ 대신 $-y$를",
  "$x$ 대신 $-x$를",
  "$x$ 대신 $-x$, $y$ 대신 $-y$를",
];

export const parabolaFlip = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "포물선의 대칭이동",
  ability: "calculation",
  plan: "대칭이동한 포물선 위의 점을 다시 같은 대칭이동을 하면 처음 포물선 위에 있다는 것으로 x 대신 · y 대신 넣어 대칭이동한 포물선의 식을 쓰거나, 꼭짓점을 되돌리고 볼록 방향을 정해 처음 포물선을 쓴다.",
  why: "x축 · 원점 대칭은 y 의 부호를 바꾸므로 x² 의 계수의 부호까지 바뀌어 볼록 방향이 뒤집히고, y축 대칭은 x 의 부호만 바꾸므로 x² 의 계수는 그대로다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "식에 넣기: y = mx² + ax + b(m = ±1, ±2 · a, b 는 0 이 아닌 −5 ~ 5 · −6 ~ 6) · 두 점의 x좌표 −3 ~ 3(0 · 서로 부호만 다른 것 없음 · y좌표 0 이 아니고 절댓값 40 이하) / 꼭짓점으로: y = M(x − u)² + v(M = ±1 ~ ±3 · u, v 는 0 이 아니고 |u| ≠ 1) · 답은 0 이 아니고 절댓값 40 이하",
    when: "대칭이동하지 않은 값 · 다른 대칭의 값 · 꼭짓점만 옮기고 볼록 방향을 그대로 둔 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 이차함수의 꼭짓점 · 연립일차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, ask, k, f1, f2, f3] = a;
      // 그림 전체를 y축에 대하여 뒤집으면 x 의 계수 · 꼭짓점의 x좌표의 부호만 바뀐다 — 절댓값으로 지운다
      return [
        `h2f19:pb:${br}|${ask}|${k === 1 ? 1 : "xo"}|${Math.abs(f1)}|${Math.abs(f2)}|${Math.abs(f3)}`,
      ];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[0], a[1], a[2]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 처음 포물선으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, k, f1, f2, f3] = g;
    const v = solve(...g);
    const [sm, sa, sb] = SIGN[k]!;
    const steps: string[] = [];
    if (br === 0) {
      const m = f1;
      const lhs = k === 1 ? "y" : "-y";
      const X = k === 0 ? "x" : "(-x)";
      const sub = `${lhs}=${m === 1 ? "" : m === -1 ? "-" : m}${X}^{2}+a${X}+b`;
      steps.push(
        `대칭이동한 포물선 위의 점을 다시 같은 대칭이동을 하면 처음 포물선 위의 점이므로, 처음 포물선의 방정식의 ${PUT[k]} 넣으면 $${sub}$, 곧 $y=${letters(sm * m, sa, sb)}$이다.`,
      );
      const [ra, rb] = solveAB(g, k)!;
      pointsOf(g).forEach(([s, t], i) =>
        steps.push(
          `${i === 0 ? "이 포물선이" : "또"} 점 $${pt(s, t)}$를 지나므로 $${t}=${poly([[sm * m * s * s, ""]])}${sa * s < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : Math.abs(s)}a${sb < 0 ? "-" : "+"}b$, 곧 $${poly(
            [
              [sa * s, "a"],
              [sb, "b"],
            ],
          )}=${t - sm * m * s * s}$이다.`,
        ),
      );
      steps.push(
        `두 식을 연립하여 풀면 $a=${ra}$, $b=${rb}$이고, 대칭이동한 포물선은 $y=${poly(
          [
            [sm * m, "x^{2}"],
            [sa * ra, "x"],
            [sb * rb, ""],
          ],
        )}$이다. 따라서 ${ask === 0 ? `$a+b=${ra}+${par(rb)}=${v.value}$` : `$ab=${par(ra)}\\times${par(rb)}=${v.value}$`}이다.`,
      );
    } else {
      const [M, u, w] = [f1, f2, f3];
      const [h, j] = [k === 0 ? u : -u, k === 1 ? w : -w];
      const lead = sm * M;
      const flips = k !== 1;
      steps.push(
        `대칭이동한 포물선을 다시 같은 대칭이동을 하면 처음 포물선이 된다. 대칭이동한 포물선의 꼭짓점 $${pt(u, w)}$를 다시 ${about(k)} 대칭이동하면 처음 포물선의 꼭짓점은 $${pt(h, j)}$이다.`,
        flips
          ? `${about(k)} 대칭이동하면 $y$의 부호가 바뀌어 볼록 방향이 뒤집히므로 처음 포물선의 $x^{2}$의 계수는 $${lead}$이다. 곧 처음 포물선은 $y=${vertexRhs(lead, h, j)}$이다.`
          : `$y$축에 대하여 대칭이동하면 $y$의 부호는 그대로여서 볼록 방향이 바뀌지 않으므로 처음 포물선의 $x^{2}$의 계수는 $${lead}$이다. 곧 처음 포물선은 $y=${vertexRhs(lead, h, j)}$이다.`,
        `$a+b+c$는 $x=1$일 때의 $y$의 값이므로 $a+b+c=${lead === 1 ? "" : lead === -1 ? "-" : `${lead}\\times`}${par(1 - h)}^{2}${j < 0 ? "" : "+"}${j}=${v.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, ask, k),
      slots: slotsOf(...g),
      answer: `$${v.value}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), [E(got.moved)]);
  },
});

/** 인쇄된 포물선 · 점과 발문의 꼴(대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const code = Math.floor(form / 3);
  const k = form % 3;
  // 대칭이동한 y = g(x) 와 처음 y = f(x): f(x) = σy · g(σx · x)
  const [sy, sx] = k === 0 ? [-1, 1] : k === 1 ? [1, -1] : [-1, -1];
  if (code < 2) {
    const m0 = /^y=(-?\d*)x\^\{2\}\+ax\+b$/.exec(slots[0]!.trim());
    need(!!m0, "포물선을 읽을 수 없습니다.");
    const m = m0![1] === "" ? 1 : m0![1] === "-" ? -1 : Number(m0![1]);
    const P = slots.slice(1).map((s) => {
      const r = /^\((-?\d+), (-?\d+)\)$/.exec(s.trim());
      need(!!r, "점을 읽을 수 없습니다.");
      return [Number(r![1]), Number(r![2])] as const;
    });
    // 대칭이동한 포물선 y = sy(m (sx x)² + a sx x + b) — a, b 의 연립
    const rows = P.map(([s, t]) => [sy * sx * s, sy, t - sy * m * s * s]);
    const [p1, p2] = rows as [number[], number[]];
    const det = p1[0]! * p2[1]! - p2[0]! * p1[1]!;
    const a = (p1[2]! * p2[1]! - p2[2]! * p1[1]!) / det;
    const b = (p1[0]! * p2[2]! - p2[0]! * p1[2]!) / det;
    return {
      answer: code === 0 ? a + b : a * b,
      moved: poly([
        [sy * m, "x^{2}"],
        [sy * sx * a, "x"],
        [sy * b, ""],
      ]),
    };
  }
  const [l, r, ...rest] = slots[0]!.trim().split("=");
  need(l === "y" && !!r && !rest.length, "포물선을 읽을 수 없습니다.");
  const S = E(r!);
  const G = [0, 1, 2].map((d) => int(coef(S, "x", d)));
  // f(x) = sy · g(sx · x) 의 계수: x^d 의 계수 sy · sx^d · G[d]
  const F = G.map((c, d) => sy * sx ** d * c);
  return {
    answer: F[0]! + F[1]! + F[2]!,
    moved: poly([
      [F[2]!, "x^{2}"],
      [F[1]!, "x"],
      [F[0]!, ""],
    ]),
  };
}
