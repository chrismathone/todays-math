/**
 * 5-8 기울기가 없는 경우가 답에 드는 세 점 (심화하 · 단답형 · 그림 없음: 그리면 일직선이 보인다). 설계 §2.
 *
 * 묶음 «세 점이 한 직선 위»(5-6 · 5-7 과 같은 판단: 두 점씩 잡은 기울기가 같다). 판단 둘:
 * ① 기울기의 등식을 분모를 곱한 꼴 (y_B − y_A)(x_C − x_A) = (y_C − y_A)(x_B − x_A) 로 쓴다 — 분모를 0 으로 두지 않는다.
 * ② 세 점의 x좌표가 모두 같아지는 a 를 따로 본다 — 그때 세 점은 세로 직선 위에 있고(세 y좌표가 서로 다르면) 답에 든다.
 *    기울기의 등식에서 공통인수 (a − c) 를 지우면 이 값이 빠진다(`drop`).
 * 세 x좌표의 차가 모두 (a − c) 의 배수라 a ≠ c 인 근에서는 세 점의 x좌표가 서로 다르다 — 두 점이 겹치는 값은 이 짜임에서
 * 생기지 않는다. 설계의 갈래 «겹치는 값을 버림»은 뺐다: 겹치는 값 d 는 곱셈 꼴의 공통인수 (a − d) 로 나오는데, 이 유형이
 * 거르는 잘못(공통인수를 지움)을 하면 그 값이 저절로 빠져 답이 맞는다. 겹치는 값을 버리는 판단은 5-9(서술형)가 맡는다.
 *
 * 점: A(a + α, λa + p), B(ka + β, μa + q), C(x₀, t), β = x₀ − kc, c = x₀ − α.
 * 갈래: 세로 직선 값과 다른 값(λ, μ 가운데 하나가 1) / 세로 직선 값만(두 y좌표가 상수 — 분모를 지우면 «없다»).
 * 같은 수: 답에 드는 a 마다 세 점의 배치 열쇠(5-6 · 5-7 · 5-9 와 함께) · 세 점의 식(같은 식이면 같은 문항).
 */
import { n, product, total, E, type Sum } from "../../check";
import { spec } from "../../spec";
import { P, close, ft, lin, linText, pick, sg, whole, wr } from "./kit";
import { collinearKey } from "./collinear-one";

const KEY = "collinear-vertical";
/** B 의 x 계수 k, A 의 x 의 상수 α, C 의 x 좌표 x₀, 꼴(0: 두 y 상수 · 1: B 의 y 가 a + q · 2: A 의 y 가 a + p), p, q, t */
type Args = [k: number, alpha: number, x0: number, mode: number, p: number, q: number, t: number];
const K = [-2, -1, 2, 3];
const R = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const MODE = ["세로 직선 값만", "세로 직선 값과 다른 값", "세로 직선 값과 다른 값"] as const;

type Pt = readonly [number, number];
/** 세 점의 좌표를 a 의 일차식 [계수, 상수] 로 */
function coordsOf(...[k, alpha, x0, mode, p, q, t]: Args) {
  const c = x0 - alpha;
  const beta = x0 - k * c;
  const [lam, mu] = [mode === 2 ? 1 : 0, mode === 1 ? 1 : 0];
  return {
    c,
    beta,
    A: [
      [1, alpha],
      [lam, p],
    ],
    B: [
      [k, beta],
      [mu, q],
    ],
    C: [
      [0, x0],
      [0, t],
    ],
  } as const;
}
const at = (f: readonly number[], a: number) => f[0]! * a + f[1]!;
const pointsAt = (...args: Args) => (a: number) => {
  const { A, B, C } = coordsOf(...args);
  return [A, B, C].map((P0) => [at(P0[0], a), at(P0[1], a)] as const);
};
/** 두 번째 인수 G(a) = (μ − kλ)a + (k − 1)(t − p) + q − p 의 [계수, 상수] */
function second(...args: Args) {
  const [k, , , mode, p, q, t] = args;
  const [lam, mu] = [mode === 2 ? 1 : 0, mode === 1 ? 1 : 0];
  return [mu - k * lam, (k - 1) * (t - p) + q - p] as const;
}
const distinct3 = (pts: readonly Pt[]) =>
  pts.every((u, i) => pts.every((v, j) => i === j || !(close(u[0], v[0]) && close(u[1], v[1]))));
/** 답에 드는 a(세로 직선 값 c 와, 있으면 G 의 근) */
function valid(...args: Args): number[] {
  const { c } = coordsOf(...args);
  const [g1, g0] = second(...args);
  const out = distinct3(pointsAt(...args)(c)) ? [c] : [];
  if (!close(g1, 0)) {
    const r = -g0 / g1;
    if (!close(r, c) && distinct3(pointsAt(...args)(r))) out.push(r);
  }
  return out;
}
const answerOf = (...args: Args) => valid(...args).reduce((s, v) => s + v, 0);
const cell = (f: readonly number[]) => linText(f[0]!, f[1]!);

export const collinearVertical = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "기울기가 없는 경우가 답에 드는 세 점",
  ability: "reasoning",
  plan: "두 기울기가 같다는 식을 분모를 곱한 꼴로 세워 인수분해하고, 세 점의 x좌표가 같아지는 값(세로 직선)과 다른 인수의 근을 모두 확인한다.",
  why: "기울기가 같다는 판단에, 분모가 0인 경우(세 점의 x좌표가 같아 기울기가 없는 경우)를 따로 보는 판단이 더해진다. 분모를 지우면 세로 직선의 값이 빠진다.",
  concepts: [5],
  pre: [],
  bundle: "세 점이 한 직선 위",
  prompt: `서로 다른 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$가 한 직선 위에 있도록 하는 모든 실수 $a$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "k 는 -2 · -1 · 2 · 3, α · p · q · t 는 0 이 아닌 -5 ~ 5 의 정수, x₀ 는 0 이 아닌 -5 ~ 5 의 정수",
    when: "세로 직선 값 c 는 0 이 아니고 그때 세 y좌표가 서로 다르다. 꼴 0 은 두 번째 인수가 0 이 아닌 상수, 꼴 1 · 2 는 그 근 r 이 0 도 c 도 아닌 정수. B 의 x 의 상수 β 는 절댓값 9 이하.",
    branch: "세로 직선 값만 / 세로 직선 값과 다른 값",
    load: "답의 절댓값 12 이하",
    each: () =>
      pick(
        K.flatMap((k) =>
          R.flatMap((al) =>
            R.flatMap((x0) =>
              [0, 1, 2].flatMap((mode) =>
                R.flatMap((p) => R.flatMap((q) => R.map((t): Args => [k, al, x0, mode, p, q, t]))),
              ),
            ),
          ),
        ),
        KEY,
        6000,
      ),
    test: (...args) => {
      const { c, beta } = coordsOf(...args);
      const mode = args[3];
      if (c === 0) return "세로 직선 값이 0";
      if (Math.abs(beta) > 9) return "B 의 상수가 크다";
      if (!distinct3(pointsAt(...args)(c))) return "세로 직선 값에서 두 점이 겹친다";
      const [g1, g0] = second(...args);
      if (mode === 0) {
        if (close(g0, 0)) return "두 번째 인수가 0";
      } else {
        const r = -g0 / g1;
        if (!whole(r) || close(r, 0) || close(r, c)) return "다른 근이 0 · c 이거나 정수가 아니다";
      }
      if (valid(...args).length !== (mode === 0 ? 1 : 2)) return "답에 드는 값의 수가 꼴과 다르다";
      const v = answerOf(...args);
      if (close(v, 0) || Math.abs(v) > 12) return "답이 0 이거나 크다";
      return false;
    },
    twin: (...args) => `C8:${JSON.stringify(valid(...args).map((a) => collinearKey(pointsAt(...args)(a))).sort())}`,
    same: (...args) => valid(...args).map((a) => collinearKey(pointsAt(...args)(a))),
    count: 8,
    // 더해지는 판단(세로 직선)을 빼면: 분모를 지운 식의 근만 — 꼴 0 은 «없다».
    drop: (...args) => {
      const [g1, g0] = second(...args);
      return close(g1, 0) ? "없다" : `$${ft(-g0 / g1)}$`;
    },
  },
  make(...args) {
    const [k, alpha, x0, mode, p, q, t] = args;
    const { c, beta, A, B, C } = coordsOf(...args);
    const [g1, g0] = second(...args);
    const vals = valid(...args);
    const v = answerOf(...args);
    const lam = A[1][0];
    const mu = B[1][0];
    // 차의 글
    const dxB = linText(k - 1, beta - alpha);
    const dyB = linText(mu - lam, q - p);
    const dyC = linText(-lam, t - p);
    const fac = `(a${sg(-c)})`;
    const kf = k - 1 === 1 ? "" : k - 1 === -1 ? "-" : `${k - 1}`;
    const G = linText(g1, g0);
    const atC = pointsAt(...args)(c);
    /** w × fac × (일차식 e) 의 글: e 가 상수이면 수를 앞에 모은다 */
    const prod = (w: number, e: readonly [number, number]) => {
      if (close(e[0], 0)) {
        const v0 = w * e[1];
        return `${v0 === 1 ? "" : v0 === -1 ? "-" : ft(v0)}${fac}`;
      }
      return `${w === 1 ? "" : w === -1 ? "-" : ft(w)}${fac}(${linText(e[0], e[1])})`;
    };
    const dx = `$x_{${P("B")}}-x_{${P("A")}}=${dxB}${kf === "" ? "" : `=${kf}${fac}`}$`;
    const head = [
      `기울기는 분모가 $0$이면 없으므로, 두 점 $${P("A")}$, $${P("B")}$를 지나는 직선과 두 점 $${P("A")}$, $${P("C")}$를 지나는 직선의 기울기가 같다는 식을 분모를 곱한 꼴 $(y_{${P("B")}}-y_{${P("A")}})(x_{${P("C")}}-x_{${P("A")}})=(y_{${P("C")}}-y_{${P("A")}})(x_{${P("B")}}-x_{${P("A")}})$로 쓴다. 이 꼴은 세 점의 $x$좌표가 같아 기울기가 없는 경우도 담는다.`,
      `${dx}, $x_{${P("C")}}-x_{${P("A")}}=${linText(-1, c)}=-${fac}$, $y_{${P("B")}}-y_{${P("A")}}=${dyB}$, $y_{${P("C")}}-y_{${P("A")}}=${dyC}$이므로 식은 $${prod(-1, [mu - lam, q - p])}=${prod(k - 1, [-lam, t - p])}$이고, 정리하면 $${close(g1, 0) ? `${ft(g0)}${fac}` : `${fac}(${G})`}=0$이다.`,
      `$a=${ft(c)}$이면 세 점의 $x$좌표가 모두 $${ft(x0)}$이고 $y$좌표 $${ft(atC[0]![1])}$, $${ft(atC[1]![1])}$, $${ft(atC[2]![1])}$이 서로 다르므로, 세 점은 직선 $x=${ft(x0)}$ 위에 있다.`,
    ];
    const tail =
      mode === 0
        ? [`다른 인수 $${ft(g0)}$은 $0$이 아니므로 다른 값은 없다. 따라서 모든 $a$의 값의 합은 $${ft(v)}$이다.`]
        : (() => {
            const r = vals[1]!;
            const pts = pointsAt(...args)(r);
            return [
              `$a=${ft(r)}$이면 세 점은 $${P("A")}(${ft(pts[0]![0])}, ${ft(pts[0]![1])})$, $${P("B")}(${ft(pts[1]![0])}, ${ft(pts[1]![1])})$, $${P("C")}(${ft(pts[2]![0])}, ${ft(pts[2]![1])})$로 $x$좌표가 서로 달라 서로 다른 세 점이다.`,
              `따라서 모든 $a$의 값의 합은 $${ft(c)}+${wr(r)}=${ft(v)}$이다.`,
            ];
          })();
    return {
      branch: MODE[mode]!,
      form: 0,
      slots: [A, B, C].flatMap((P0) => [cell(P0[0]), cell(P0[1])]),
      answer: `$${ft(v)}$`,
      steps: [...head, ...tail],
    };
  },
  check(slots) {
    const f = slots.map((s) => lin(String(s))) as [number, number][];
    const [xA, yA, xB, yB, xC, yC] = f;
    // 다른 길: F(a) = (x_B − x_A)(y_C − y_A) − (y_B − y_A)(x_C − x_A) 를 전개해 근을 구하고, 근마다 세 점이 서로 다른지 본다.
    const sub = (u: [number, number], w: [number, number]) => [u[0] - w[0], u[1] - w[1]] as [number, number];
    const mul = (u: [number, number], w: [number, number]) => [u[0] * w[0], u[0] * w[1] + u[1] * w[0], u[1] * w[1]];
    const L = mul(sub(xB!, xA!), sub(yC!, yA!));
    const Rr = mul(sub(yB!, yA!), sub(xC!, xA!));
    const [f2, f1, f0] = [L[0]! - Rr[0]!, L[1]! - Rr[1]!, L[2]! - Rr[2]!];
    let roots: number[];
    if (!close(f2, 0)) {
      const D = f1 * f1 - 4 * f2 * f0;
      if (D < 0) roots = [];
      else roots = [...new Set([(-f1 - Math.sqrt(D)) / (2 * f2), (-f1 + Math.sqrt(D)) / (2 * f2)].map((r) => Math.round(r * 1e9) / 1e9))];
    } else if (!close(f1, 0)) roots = [-f0 / f1];
    else throw Error("a 의 방정식이 아닙니다.");
    const point = (a: number) => [f[0]!, f[1]!, f[2]!, f[3]!, f[4]!, f[5]!].map((u) => u[0] * a + u[1]);
    const ok = roots.filter((a) => {
      const [p1, p2, p3, p4, p5, p6] = point(a);
      return distinct3([
        [p1!, p2!],
        [p3!, p4!],
        [p5!, p6!],
      ]);
    });
    if (!ok.length) throw Error("조건을 만족시키는 a 가 없습니다.");
    const a = E("a");
    const poly: Sum = total(product(n(f2), a, a), product(n(f1), a), n(f0));
    return { answer: `$${ft(ok.reduce((s, x) => s + x, 0))}$`, facts: [[poly]] };
  },
});
