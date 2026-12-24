/**
 * 1-26 ★ PA² = PB² + PC² 를 만족하는 x축 위의 점이 없도록 하는 정수의 개수 (심화중 · 객관식 · 그림 없음). 설계 §1 #26.
 *
 * 판단 셋: ① P(t, 0) 으로 놓고 PA²=PB²+PC² 를 t 의 이차방정식으로 정리한다(t² 의 계수 1 — 우변의 t² 둘에서 좌변의 하나를 뺀다).
 * ② 점 P 가 없다 ⇔ 이 이차방정식이 실근을 갖지 않는다 ⇔ D/4 < 0 ⇔ k² < M. ③ k² < M 인 정수(음수 · 0 포함)를 센다 —
 * M 이 제곱수이면 경계는 들지 않는다.
 * 갈래: M 이 제곱수(경계 제외가 답을 바꾼다) / 제곱수가 아님 · 근호의 정수 부분이 짝수 / 홀수.
 *
 * 같은 수: x축을 따른 평행이동 · y축 대칭 · B ↔ C · B, C 의 y좌표의 부호를 지운 열쇠(머리 `np:`).
 * 보기(흔한 오류): 경계를 넣음 · k ≥ 0 만 · k > 0 만 · 판별식에서 4 를 한쪽만(D=(2S)²−(Q−k²)) · A 의 x좌표의 부호.
 */
import { eq, int, need, res } from "../../check";
import { aim } from "../../more";
import { sgn } from "../../mp";
import { spec, type Wrong } from "../../spec";
import { P, isSquare, pick, wr } from "./kit";

const KEY = "no-point-count";
/** A(a, k) · B(b, p) · C(c, q) · at: 정답 번호(1 ~ 5) */
type Args = [a: number, b: number, p: number, c: number, q: number, at: number];
const R = [-4, -3, -2, -1, 1, 2, 3, 4];
const BRANCH = ["M 이 제곱수", "M 이 제곱수가 아님 · √M 의 정수 부분이 짝수", "M 이 제곱수가 아님 · √M 의 정수 부분이 홀수"];

/** k² < M 인 정수 k 의 개수 */
const below = (M: number) => {
  let n = 0;
  for (let k = -30; k <= 30; k++) if (k * k < M) n++;
  return n;
};
function partsOf(...x: Args) {
  const [a, b, p, c, q] = x;
  const S = b + c - a;
  const Q = b * b + c * c + p * p + q * q - a * a;
  const M = Q - S * S;
  return { S, Q, M, n: below(M) };
}
function slips(...x: Args) {
  const [a, b, , c] = x;
  const { S, Q, M } = partsOf(...x);
  const f = Math.floor(Math.sqrt(M - 1e-9));
  const out: { v: number; why: string }[] = [];
  if (isSquare(M))
    out.push({ v: below(M) + 2, why: `$k^2\\le ${M}$로 보아 경계 $k=\\pm${Math.sqrt(M)}$까지 셌다.` });
  out.push({ v: f + 1, why: `$k\\ge 0$인 정수만 셌다.` });
  out.push({ v: f, why: `양의 정수 $k$만 셌다.` });
  const M2 = Q - 4 * S * S;
  if (M2 > 0)
    out.push({ v: below(M2), why: `판별식을 $${wr(-2 * S)}^2-(${Q}-k^2)$으로 계산하여 $k^2<${M2}$를 얻었다.` });
  const S3 = b + c + a;
  const M3 = Q - S3 * S3;
  if (M3 > 0)
    out.push({
      v: below(M3),
      why: `$(t${sgn(-a)})^2$을 전개할 때 $t$의 계수의 부호를 바꾸어 $k^2<${M3}$를 얻었다.`,
    });
  return out;
}
const distinct = (...x: Args) => {
  const { n } = partsOf(...x);
  const seen = new Set<number>([n]);
  return slips(...x).filter((w) => w.v > 0 && !seen.has(w.v) && !!seen.add(w.v));
};
const branchOf = (...x: Args) => {
  const { M } = partsOf(...x);
  if (isSquare(M)) return 0;
  return Math.floor(Math.sqrt(M)) % 2 === 0 ? 1 : 2;
};
const keyOf = (...x: Args) => {
  const [a, b, p, c, q] = x;
  const opts = [1, -1].flatMap((s) => {
    const pts = [
      [s * (b - a), Math.abs(p)],
      [s * (c - a), Math.abs(q)],
    ].sort((u, v) => u[0]! - v[0]! || u[1]! - v[1]!);
    return [pts.map((t) => t.join(",")).join(";")];
  });
  return `np:${opts.sort()[0]}`;
};

export const noPointCount = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "x축 위의 점이 없도록 하는 정수의 개수",
  ability: "reasoning",
  plan: "P(t, 0) 으로 놓고 PA²=PB²+PC² 를 t 의 이차방정식으로 정리한 뒤, 실근이 없을 조건(판별식이 음수)에서 k² 의 범위를 구하고 그 범위의 정수를 센다.",
  why: "거리의 제곱의 관계를 이차방정식으로 옮기는 판단, 점이 없다는 조건을 판별식으로 옮기는 판단, k² 의 범위에서 음수와 0 을 포함한 정수를 경계에 주의해 세는 판단이 이어진다.",
  concepts: [2],
  pre: ["HC10208", "HC10226"],
  prompt: `좌표평면 위의 세 점 $${P("A")}(@, k)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$에 대하여 $\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2+\\overline{${P("PC")}}^2$을 만족하는 $x$축 위의 점 $${P("P")}$가 존재하지 않도록 하는 정수 $k$의 개수는?`,
  args: [],
  more: {
    domain: "A, B, C 의 x좌표와 B, C 의 y좌표는 0 이 아닌 -4 ~ 4 의 정수",
    when: "M 이 2 이상 40 이하. t 의 계수 S 가 0 이 아니다. 서로 다른 오답 넷.",
    branch: BRANCH.join(" / "),
    load: "개수 3 ~ 13",
    each: () => {
      const out: Args[] = [];
      for (const a of R)
        for (const b of R)
          for (const p of R)
            for (const c of R)
              for (const q of R) if (b < c || (b === c && p < q)) out.push([a, b, p, c, q, 1 + ((a + 2 * b + 3 * p + 5 * c + 7 * q + 40) % 5)]);
      return pick(out, KEY, 9000);
    },
    test: (...x) => {
      const { S, M, n } = partsOf(...x);
      return (
        ((M < 2 || M > 40) && "M 이 맞지 않다") ||
        (S === 0 && "t 의 일차항이 없다") ||
        ((n < 3 || n > 13) && "개수가 맞지 않다") ||
        (distinct(...x).length < 4 && "서로 다른 오답이 넷이 안 된다")
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      // 다른 길: 정수 k 마다 t 를 촘촘히 넣지 않고 판별식의 부호를 직접 본다(D/4 = S² − Q + k²)
      const { S, Q, n } = partsOf(...x);
      let m = 0;
      for (let k = -30; k <= 30; k++) if (S * S - Q + k * k < 0) m++;
      return m === n ? false : "다른 길로 센 개수가 다르다";
    },
  },
  make(...x) {
    const [a, b, p, c, q, at] = x;
    const { S, Q, M, n } = partsOf(...x);
    const vsq = (v: string, h: number) => `(${v}${sgn(-h)})^2`;
    const lin = S === 0 ? "" : `${-2 * S < 0 ? "-" : "+"}${Math.abs(2 * S)}t`;
    const quad = `t^2${lin}+${Q}-k^2=0`;
    const f = Math.floor(Math.sqrt(M - 1e-9));
    const wrong: Wrong[] = distinct(...x).map((w) => [`$${w.v}$`, w.why]);
    return aim(
      {
        branch: BRANCH[branchOf(...x)]!,
        slots: [a, b, p, c, q],
        answer: `$${n}$`,
        steps: [
          `$x$축 위의 점 $${P("P")}$의 좌표를 $(t, 0)$이라 하면 $\\overline{${P("PA")}}^2=${vsq("t", a)}+k^2$, $\\overline{${P("PB")}}^2=${vsq("t", b)}+${wr(p)}^2$, $\\overline{${P("PC")}}^2=${vsq("t", c)}+${wr(q)}^2$이다.`,
          `$\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2+\\overline{${P("PC")}}^2$에 넣어 정리하면 $${quad}$이다.`,
          `점 $${P("P")}$가 존재하지 않으려면 이 $t$의 이차방정식이 실근을 갖지 않아야 하므로 $\\dfrac{D}{4}=${wr(-S)}^2-(${Q}-k^2)<0$이다. $${wr(-S)}^2-${Q}=${-M}$이므로 $k^2<${M}$이다.`,
          isSquare(M)
            ? `$k^2<${M}$에서 $-${Math.sqrt(M)}<k<${Math.sqrt(M)}$이므로 정수 $k$는 $-${f}$부터 $${f}$까지 $${n}$개이다.`
            : `$${f}^2<${M}<${f + 1}^2$이므로 $k^2<${M}$인 정수 $k$는 $-${f}$부터 $${f}$까지 $${n}$개이다.`,
          `따라서 정수 $k$의 개수는 $${n}$이다.`,
        ],
        wrong,
      },
      at - 1,
    );
  },
  check(slots) {
    const [a, b, p, c, q] = slots.map(int);
    // 다른 길: k 를 정수로 차례로 넣고, t 의 이차식 (t−b)²+p²+(t−c)²+q²−(t−a)²−k² 의 최솟값이 0 보다 큰지 본다
    let n = 0;
    for (let k = -30; k <= 30; k++) {
      const S = b! + c! - a!;
      const Q = b! * b! + c! * c! + p! * p! + q! * q! - a! * a!;
      // t² − 2St + Q − k² 의 최솟값 = Q − k² − S²
      if (Q - k * k - S * S > 0) n++;
    }
    need(n > 0, "그런 정수가 없습니다.");
    const S = b! + c! - a!;
    const Q = b! * b! + c! * c! + p! * p! + q! * q! - a! * a!;
    const b2 = -S < 0 ? `(${-S})` : `${-S}`;
    return res(n, [Q - S * S], [eq(`${b2}^2-${Q}`, S * S - Q)]);
  },
});
