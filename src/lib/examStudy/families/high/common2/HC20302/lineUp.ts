/**
 * 기본 · 서술형 — 구간 X 에서 구간 Y 로의 일차함수 f(x)=ax+b 가 일대일대응이고 a>0 일 때 a+b.
 * 결정적인 판단: a>0 이면 f 는 증가하므로 치역은 [f(p), f(q)] 이고, 일대일대응이면 치역이 Y 와 같아 끝점끼리
 * f(p)=r, f(q)=s 로 대응한다. 흔한 오류: 끝점을 거꾸로 대응시킨다(a<0 의 경우) · b 를 구할 때 부호를 바꾼다.
 */
import { minus, n, plus, res, eq, scale } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { closed, linText, steady, wrap } from "./kit";

const FUNC = "h2-03-01-c1";
const RANGE = "h2-03-01-c2";

/** 정의역 [p, q], 기울기 a(>0), 절편 b */
type A = [p: number, q: number, a: number, b: number];
const ends = (p: number, q: number, a: number, b: number) =>
  [a * p + b, a * q + b] as const;
/** 칸(p, q, r, s)에서 a+b 를 다시 구한다(a>0 — f(p)=r, f(q)=s). */
function solveSlots(s: readonly string[]) {
  const [p, q, r, t] = s.map(Number);
  if (q <= p || t <= r) throw Error("구간이 아님");
  const a = (t - r) / (q - p);
  const b = r - a * p;
  return `${a + b}`;
}
/** b 를 구하지 않고 a+b=f(1) 을 끝점의 값에서 바로 구하는 글 — 1 에 가까운 끝점을 쓴다 */
/**
 * b 를 구하지 않고 a+b 를 바로 구하는 허용 풀이의 문장. 1 이 X 의 원소가 아니면 f(1) 은 없으므로 «직선 y=ax+b 의
 * x=1 에서의 y 의 값» 으로 쓰고, f(1) 로 적어도 점수를 준다는 뜻을 남긴다(HC20302 재검토 6).
 */
function viaF1(p: number, q: number, r: number, s: number, a: number) {
  const [x, v] = Math.abs(q - 1) <= Math.abs(p - 1) ? [q, s] : [p, r];
  const d = x - 1;
  const tail = `${v}${d > 0 ? "-" : "+"}${Math.abs(d)}\\times ${a}=${v - d * a}`;
  if (p <= 1 && 1 <= q)
    return x === 1
      ? `$b$를 구하지 않고 $a+b=f(1)=${v}$로 구해도 된다.`
      : `$b$를 구하지 않고 $a+b=f(1)=f(${x})${d > 0 ? "-" : "+"}${Math.abs(d)}\\times ${a}=${tail}$로 구해도 된다.`;
  return `«$a+b$는 직선 $y=ax+b$의 $x=1$에서의 $y$의 값이므로 $a+b=${tail}$»로 구해도 된다($f(1)$로 적어도 된다).`;
}
/** 셋째 기준의 허용 풀이 — 1 이 X 의 원소일 때만 f(1) 로 쓴다. */
function viaOne(p: number, q: number, sum: number) {
  return p <= 1 && 1 <= q
    ? `$a+b=f(1)=${sum}$로 구해도 된다.`
    : `직선의 $x=1$에서의 $y$의 값 $${sum}$으로 구해도 된다($f(1)$도 된다).`;
}
/** 흔한 오류 셋의 답 */
function mistakes(p: number, q: number, a: number, b: number) {
  const [r, s] = ends(p, q, a, b);
  return {
    // 끝점을 거꾸로: f(p)=s, f(q)=r → 기울기 −a, 절편 s+ap
    swap: -a + (s + a * p),
    // b 를 구할 때 부호를 바꿈: b=r+ap
    sign: a + (r + a * p),
    // 마지막에 b 의 부호를 바꿈
    last: a - b,
    r,
    s,
  };
}

export const lineUp = spec<A>({
  key: "linear-bijection-on-interval-increasing",
  format: "서술형",
  difficulty: "기본",
  title: "구간에서 증가하는 일차함수가 일대일대응일 때의 계수",
  ability: "calculation",
  plan: "a>0 이므로 f 는 증가한다. 일대일대응이면 치역이 Y 와 같으므로 f(p)=r, f(q)=s 를 세워 a, b 를 구한다.",
  why: "증가하는 일차함수의 치역은 두 끝점의 함숫값 사이이고, 일대일대응이면 치역이 공역과 같아 작은 끝은 작은 끝에, 큰 끝은 큰 끝에 대응한다.",
  concepts: [2, 5],
  pre: [FUNC, RANGE],
  bundle: "일차함수의 일대일대응(구간)",
  prompt:
    "두 집합 $X=\\{x\\mid @\\le x\\le @\\}$, $Y=\\{y\\mid @\\le y\\le @\\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=ax+b$가 일대일대응이다. $a>0$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "정의역의 끝은 −4 ~ 5(길이 2 ~ 6), a 는 1 ~ 4, b 는 −6 ~ 6",
    when: "정의역의 왼쪽 끝이 0 이 아니고 b 가 0 이 아니다. 흔한 오류 셋의 답이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: "정의역의 왼쪽 끝이 음수 / 양수",
    load: "공역의 끝의 절댓값 20 이하",
    each: () =>
      spread(
        grid(span(-4, 5), span(-4, 5), span(1, 4), span(-6, 6)).filter(
          ([p, q]) => q - p >= 2 && q - p <= 6,
        ),
        "h2-0302-line-up",
      ) as A[],
    test: (p, q, a, b) => {
      const w = mistakes(p, q, a, b);
      const slots = [p, q, w.r, w.s].map(String);
      return (
        (!p && "정의역의 왼쪽 끝이 0") ||
        (!b && "b 가 0") ||
        (!(a + b) && "답이 0") ||
        ([w.r, w.s].some((v) => Math.abs(v) > 20) && "공역의 수가 큼") ||
        ([p, q, w.r, w.s].some((v) => Math.abs(v) === Math.abs(a + b)) &&
          "답이 발문에 보임") ||
        ([w.swap, w.sign, w.last].includes(a + b) && "오류의 답이 같음") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (p, q, a, b) => `${p}|${q}|${a}|${b}`,
    // 기울기와 정의역의 길이가 같으면 끝점을 옮긴 같은 문항이다(HC20301 lineRange 와 같은 열쇠).
    same: (p, q, a) => [`h2f2:lin-up:${a}|${q - p}`],
    count: 10,
    audit: (p, q, a, b) => {
      const w = mistakes(p, q, a, b);
      if (a * p + b !== w.r || a * q + b !== w.s) return "끝점이 맞지 않음";
      // 오류를 따라 다시 푼다: 끝점을 거꾸로 대응시킨 연립
      const a2 = (w.r - w.s) / (q - p);
      if (a2 + (w.s - a2 * p) !== w.swap) return "거꾸로 대응의 답이 다름";
      if ([w.swap, w.sign, w.last].includes(a + b)) return "오류가 같은 답";
      // 대안: f(q)=s 에 넣어 b 를 구해도 같다. 기울기로 a 를 바로 구해도, f(1) 로 a+b 를 바로 구해도 같다.
      if (w.s - a * q !== b) return "대안의 b 가 다름";
      if ((w.s - w.r) / (q - p) !== a) return "대안의 기울기가 다름";
      const near =
        Math.abs(q - 1) <= Math.abs(p - 1)
          ? w.s - (q - 1) * a
          : w.r - (p - 1) * a;
      if (near !== a + b) return "대안의 f(1) 이 다름";
      return false;
    },
  },
  make(p, q, a, b) {
    const w = mistakes(p, q, a, b);
    const { r, s } = w;
    return {
      branch: p < 0 ? "정의역의 왼쪽 끝이 음수" : "정의역의 왼쪽 끝이 양수",
      slots: [p, q, r, s].map(String),
      answer: `$${a + b}$`,
      // a+b 의 계산은 셋째 기준에서만 본다 — 답의 기준은 조건(a>0)을 버린 답을 함께 쓴 것.
      answerError: `$a<0$인 경우의 값 $${w.swap}$까지 함께 써서 $a+b$의 값을 둘로 답했다.`,
      steps: [
        `$f$가 $X$에서 $Y$로의 일대일대응이면 치역이 공역 $Y$와 같다. $a>0$이므로 $x$의 값이 커지면 $f(x)$의 값도 커지고, 치역은 $\\{y\\mid f(${p})\\le y\\le f(${q})\\}$이다.`,
        [
          `따라서 $f(${p})=${r}$, $f(${q})=${s}$이다.`,
          `끝점끼리 대응시키는 식이 하나만 있다.`,
          `그래프가 오른쪽 위로 올라가는 직선이라 끝점끼리 대응한다고 써도 된다.`,
          `끝점을 거꾸로 놓아 $a=${-a}$, $a+b=${w.swap}$를 얻었다.`,
          undefined,
          { evidence: `$f(${p})=${r}$, $f(${q})=${s}$` },
        ],
        `$${linText(p, 0, "a")}+b=${r}$, $${linText(q, 0, "a")}+b=${s}$에서 두 식을 빼면 $${q - p}a=${s - r}$이고, 첫째 식에서 $b=${r}-${wrap(a * p)}$이다.`,
        [
          `$a=${a}$, $b=${b}$이다.`,
          `연립방정식을 세웠으나 $a$, $b$ 가운데 하나를 구하지 않았다.`,
          `기울기 $\\frac{${s}-${wrap(r)}}{${q}-${wrap(p)}}$로 $a$를 구하거나 둘째 식으로 $b$를 구해도 된다. ${viaF1(p, q, r, s, a)}`,
          `$b=${r}+${wrap(a * p)}$로 부호를 바꾸어 $a+b=${w.sign}$를 얻었다.`,
          undefined,
          { points: 3, evidence: "$a$, $b$의 값" },
        ],
        `이때 $f(x)=${linText(a, b)}$이고 $f(${p})=${r}$, $f(${q})=${s}$이므로 $a>0$이고 치역이 $Y$와 같다.`,
        [
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
          `$a$, $b$를 구했으나 $a+b$를 계산하지 않았다.`,
          viaOne(p, q, a + b),
          `$b$의 부호를 바꾸어 $a-b=${w.last}$를 답으로 썼다.`,
          undefined,
          { points: 1, evidence: "$a+b$의 계산" },
        ],
      ],
    };
  },
  check([pt, qt, rt, st]) {
    // 인쇄된 두 구간의 끝을 읽어 a>0 이면 f(p)=r, f(q)=s 로 a, b 를 푼다.
    const [p, q, r, s] = [pt, qt, rt, st].map(Number);
    if (q <= p || s <= r) throw Error("구간이 아님");
    const a = n(s - r, q - p);
    const b = minus(n(r), scale(a, p));
    return res(
      plus(a, b),
      [eq(`f(${p})`, r), eq(`f(${q})`, s)],
      [eq("a", a), eq("b", b)],
      [eq("a+b", plus(a, b))],
    );
  },
});
