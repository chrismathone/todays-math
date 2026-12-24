/**
 * 응용 · 단답형 — 구간 X 에서 구간 Y 로의 일차함수 f(x)=ax+b 가 일대일대응일 때, 가능한 모든 ab 의 값의 합.
 * 결정적인 판단: a 의 부호가 주어지지 않았으므로 두 경우를 나눈다 — a>0 이면 f(p)=r, f(q)=s, a<0 이면 f(p)=s, f(q)=r.
 * 묶음 «일차함수의 일대일대응(구간)» 에 더하는 판단: a<0 인 경우. 빼면(a>0 만) 답이 그 경우의 ab 하나가 된다.
 * 흔한 오류: a<0 인데 b 를 f(p)=r 로 구한다(끝점의 짝을 바꾸지 않음).
 */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { steady, sumText } from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 정의역 [p, q], 기울기의 크기 d, 공역의 아래 끝 r(위 끝 s = r + d(q−p)) */
type A = [p: number, q: number, d: number, r: number];
function parts(p: number, q: number, d: number, r: number) {
  const s = r + d * (q - p);
  const up = { a: d, b: r - d * p };
  const down = { a: -d, b: s + d * p };
  return {
    s,
    up,
    down,
    answer: up.a * up.b + down.a * down.b,
    // 묶음의 «뺀 판단»: a>0 만
    drop: up.a * up.b,
    // a<0 인데 b 를 f(p)=r 로 구함: b=r+dp
    slip: up.a * up.b + -d * (r + d * p),
  };
}
const solveSlots = (t: readonly string[]) => {
  const [p, q, r, s] = t.map(Number);
  if (!(q > p && s > r)) throw Error("구간이 아님");
  const d = (s - r) / (q - p);
  return `${d * (r - d * p) + -d * (s + d * p)}`;
};

export const lineBoth = spec<A>({
  key: "linear-bijection-on-interval-both-signs",
  format: "단답형",
  difficulty: "응용",
  title: "기울기의 부호를 모르는 일차함수가 구간에서 일대일대응일 때",
  ability: "reasoning",
  plan: "a>0 이면 작은 끝은 작은 끝에, a<0 이면 작은 끝은 큰 끝에 대응한다. 두 경우의 a, b 를 각각 구해 ab 를 더한다.",
  why: "일차함수는 a 의 부호에 따라 증가하거나 감소하므로, 치역이 공역과 같아지는 끝점의 짝이 두 가지이다.",
  concepts: [2, 5],
  pre: [FUNC, RANGE],
  bundle: "일차함수의 일대일대응(구간)",
  prompt:
    "두 집합 $X=\\{x\\mid @\\le x\\le @\\}$, $Y=\\{y\\mid @\\le y\\le @\\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=ax+b$가 일대일대응이 되도록 하는 상수 $a$, $b$에 대하여 $ab$의 값을 모두 더한 것을 구하시오.",
  args: [],
  more: {
    domain:
      "정의역의 끝 −3 ~ 4(길이 1 ~ 4), 기울기의 크기 1 ~ 3, 공역의 아래 끝 −6 ~ 6",
    when: "두 경우의 ab 가 모두 0 이 아니고 답이 0 이 아니다. a>0 만 구한 답과 끝점의 짝을 바꾸지 않은 답이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: "정의역의 두 끝의 합이 양수 / 음수",
    load: "공역의 끝의 절댓값 12 이하, 답의 절댓값 80 이하",
    each: () =>
      spread(
        grid(span(-3, 4), span(-3, 4), [1, 2, 3], span(-6, 6)).filter(
          ([p, q]) => q - p >= 1 && q - p <= 4,
        ),
        "h2-0302-line-both",
      ) as A[],
    test: (p, q, d, r) => {
      const v = parts(p, q, d, r);
      const shown = [p, q, r, v.s].map(Math.abs);
      return (
        (!(p + q) && "두 끝의 합이 0") ||
        ((!v.up.b || !v.down.b) && "b 가 0") ||
        (!v.answer && "답이 0") ||
        (Math.abs(v.s) > 12 && "공역의 끝이 큼") ||
        (Math.abs(v.answer) > 80 && "답이 큼") ||
        (shown.includes(Math.abs(v.answer)) && "답이 발문에 보임") ||
        ([v.drop, v.slip].includes(v.answer) && "오류의 답이 같음") ||
        (d === 1 && q - p === 1 && "기울기와 길이가 모두 1") ||
        (steady([p, q, r, v.s].map(String), solveSlots) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    twin: (p, q, d, r) => `${p}|${q}|${d}|${r}`,
    // 정의역과 공역을 옮기면 기울기의 크기와 정의역의 길이만 남는다.
    same: (p, q, d) => [`h2f2:lin-both:${d}|${q - p}`],
    count: 10,
    drop: (p, q, d, r) => `$${parts(p, q, d, r).drop}$`,
  },
  make(p, q, d, r) {
    const v = parts(p, q, d, r);
    const { s, up, down } = v;
    const L = q - p;
    const w = (x: number) => (x < 0 ? `(${x})` : `${x}`);
    // 정의역의 길이가 1 이면 «두 식을 빼면 a=2이므로 a=2» 처럼 같은 말이 되풀이된다 — 그때는 한 번만 쓴다.
    const solved = (diff: number, a: number) =>
      L === 1
        ? `두 식을 빼면 $a=${a}$이고,`
        : `두 식을 빼면 $${L}a=${diff}$이므로 $a=${a}$이고,`;
    return {
      branch:
        p + q > 0 ? "정의역의 두 끝의 합이 양수" : "정의역의 두 끝의 합이 음수",
      slots: [p, q, r, s].map(String),
      answer: `$${v.answer}$`,
      steps: [
        `$a=0$이면 $f(x)=b$는 상수함수여서 치역의 원소가 하나뿐이므로 일대일대응이 아니다. 따라서 $a\\ne 0$이고, $f$는 $a$의 부호에 따라 증가하거나 감소한다. 일대일대응이면 치역이 $Y$와 같다.`,
        `$a>0$이면 $f(${p})=${r}$, $f(${q})=${s}$이다. ${solved(s - r, up.a)} $b=${r}-${w(up.a * p)}=${up.b}$이다. 이때 $ab=${up.a * up.b}$이다.`,
        `$a<0$이면 $f(${p})=${s}$, $f(${q})=${r}$이다. ${solved(r - s, down.a)} $b=${s}-${w(down.a * p)}=${down.b}$이다. 이때 $ab=${down.a * down.b}$이다.`,
        `따라서 $ab$의 값을 모두 더하면 $${sumText([up.a * up.b, down.a * down.b])}$이다.`,
      ],
    };
  },
  check([pt, qt, rt, st]) {
    // 인쇄된 두 구간의 끝을 읽어 두 경우의 a, b 를 다시 푼다.
    const [p, q, r, s] = [pt, qt, rt, st].map(Number);
    need(q > p && s > r, "구간이 아님");
    const d = (s - r) / (q - p);
    need(Number.isInteger(d), "기울기가 정수가 아님");
    const [b1, b2] = [r - d * p, s + d * p];
    return res(n(d * b1 - d * b2), [
      eq("a", d),
      eq("b", b1),
      eq("a", -d),
      eq("b", b2),
    ]);
  },
});
