/**
 * 4-4 무게중심이 좌표축 위에 있을 때 (기본 · 단답형 · 그림 없음 — 문자가 든 점은 그릴 수 없다). 설계 §4(원 #6).
 *
 * 판단: 무게중심이 x축 위에 있으면 무게중심의 y좌표가 0 이므로 세 꼭짓점의 y좌표의 합이 0 이다(y축 위면 x좌표). 문자 a 는
 * x좌표에도 y좌표에도 있어 어느 좌표의 합을 0 으로 놓는지를 가려야 하고, 구한 a 로 무게중심의 나머지 좌표를 구한다.
 * 갈래: x축 위 / y축 위.
 *
 * 흔한 오류(모두 정답과 다른 값이 되도록 거른다): 다른 좌표의 합을 0 으로 놓음(`drop`) · 나머지 좌표를 3 으로 나누지 않음 ·
 * a 를 구할 때 옮긴 수의 부호를 바꾸지 않음 · 문자에 더한 수를 빠뜨림.
 *
 * 같은 수: 갈래와 모든 수(구한 a 와 무게중심의 좌표까지)의 절댓값의 목록.
 */
import { eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, wr, xy } from "./kit";

const KEY = "centroid-on-axis";
/**
 * 갈래 0(x축 위): A(a, p), B(q, a+c), C(r, s). 갈래 1(y축 위): A(p, a), B(a+c, q), C(s, r) — 두 갈래 모두 «합을 0 으로
 * 놓는 좌표»가 p, a+c, s 이고 나머지 좌표가 a, q, r 이다.
 */
type Args = [
  p: number,
  q: number,
  c: number,
  r: number,
  s: number,
  form: number,
];
const withNum = (c: number) => `a${c < 0 ? c : `+${c}`}`;

const solve = (...[p, q, c, r, s]: Args) => {
  const a = -(p + c + s);
  const k = (a + q + r) / 3;
  return { a, k };
};
/** 흔한 오류를 끝까지 따라간 «나머지 좌표» */
function slips(...x: Args) {
  const [p, q, c, r, s] = x;
  const { a, k } = solve(...x);
  // 다른 좌표의 합을 0 으로 놓음: a + q + r = 0 → a' = −(q + r), 그때 무게중심의 «합을 0 으로 놓아야 했던» 좌표
  const aOther = -(q + r);
  const other = (p + aOther + c + s) / 3;
  return {
    other,
    aOther,
    noThird: a + q + r,
    sign: (p + c + s + q + r) / 3,
    noC: (-(p + s) + q + r) / 3,
    k,
  };
}
function bad(...x: Args): string | false {
  const [p, q, c, r, s] = x;
  const { a, k } = solve(...x);
  const w = slips(...x);
  return (
    (a === 0 && "a 가 0 이다") ||
    (Math.abs(a) > 10 && "a 가 크다") ||
    (k === 0 && "무게중심이 원점이다") ||
    (w.other === 0 &&
      "다른 좌표의 합을 0 으로 놓아도 무게중심이 축 위에 있다") ||
    ([w.sign, w.noC, w.noThird].some((t) => t === k) &&
      "흔한 오류가 정답과 같다") ||
    (new Set([p, q, c, r, s, a].map(Math.abs)).size < 5 &&
      "같은 수가 여럿이다") ||
    (Math.abs(k) === Math.abs(a) && "a 와 무게중심의 좌표의 절댓값이 같다")
  );
}
const branchOf = (form: number) => (form === 0 ? "x축 위" : "y축 위");
const keyOf = (...x: Args) => {
  const [p, q, c, r, s, form] = x;
  const { a, k } = solve(...x);
  return `axis:${form}:${[p, q, c, r, s, a, 3 * k]
    .map(Math.abs)
    .sort((u, v) => u - v)
    .join(",")}`;
};

export const centroidOnAxis = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "무게중심이 좌표축 위에 있을 때 무게중심의 좌표",
  ability: "calculation",
  plan: "무게중심이 x축 위이면 세 꼭짓점의 y좌표의 합을, y축 위이면 x좌표의 합을 0 으로 놓아 a 를 구하고, 무게중심의 나머지 좌표를 구한다.",
  why: "축 위의 점은 한 좌표가 0 이라는 것을 무게중심에 쓰고, 문자가 두 좌표에 다 있어 어느 좌표의 합을 0 으로 놓는지 가려야 한다.",
  concepts: [1],
  pre: ["h2-01-03-c2"],
  signed: true,
  prompt: [
    `세 점 $${P("A")}(a, @)$, $${P("B")}(@, a+@)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 $x$축 위에 있을 때, 무게중심의 좌표를 구하시오.`,
    `세 점 $${P("A")}(@, a)$, $${P("B")}(a+@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심이 $y$축 위에 있을 때, 무게중심의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "주어진 좌표는 0 이 아닌 -7 ~ 7 의 정수, 문자에 더하는 수는 0 이 아닌 -5 ~ 5 의 정수",
    when: "a 가 0 이 아니고 절댓값 10 이하이다. 무게중심이 원점이 아니다. 다른 좌표의 합을 0 으로 놓은 풀이 · 3 으로 나누지 않은 풀이 · 부호를 바꾸지 않은 풀이 · 문자에 더한 수를 빠뜨린 풀이가 모두 정답과 다르다.",
    branch: "x축 위 / y축 위",
    load: "a 의 절댓값 10 이하",
    // 재검토 HC20104a-7: 무게중심의 0 이 아닌 좌표의 3 배(구한 a 와 나머지 두 수의 합)가 같으면 a 를 옮긴 같은 식이다.
    // 앞 판의 열 가운데 그 값이 8 인 셋과 4 · 1 · 11 과 겹친 넷 가운데 다섯을 바꾸었다 — 이제 열의 값이 모두 다르다
    // (8 · 2 · 5 · 4 · 7 · 6 · 10 · 1 · 3 · 11). 나머지 다섯은 앞 판(좌표 넷의 조합을 섞어 고른 것) 그대로이고 차례도 같다.
    each: (): Args[] => [
      [-1, -6, 2, 1, -4, 0],
      [-4, 1, -3, 2, 5, 1],
      [1, -5, -5, 3, 6, 0],
      [-2, -3, 5, 3, 4, 1],
      [-2, -6, -4, -1, 5, 0],
      [1, -3, -3, -5, 4, 1],
      [5, -7, -3, 3, 2, 0],
      [-1, -6, -4, -3, -3, 1],
      [-6, 4, -3, -3, 7, 0],
      [2, 4, 5, -5, 3, 1],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 다른 좌표의 합을 0 으로 놓으면(축을 바꾸어 읽으면) 무게중심이 다른 축 위에 놓인다.
    drop: (...x) => {
      const w = slips(...x);
      return x[5] === 0 ? `$${xy(0, w.other)}$` : `$${xy(w.other, 0)}$`;
    },
    audit(...x) {
      const [p, q, c, r, s] = x;
      const { a, k } = solve(...x);
      if (p + (a + c) + s !== 0) return "구한 a 로 합이 0 이 아니다";
      if ((a + q + r) / 3 !== k) return "무게중심의 좌표가 다르다";
      return false;
    },
  },
  make(...x) {
    const [p, q, c, r, s, form] = x;
    const { a, k } = solve(...x);
    const [zero, keep] = form === 0 ? ["y", "x"] : ["x", "y"];
    const G = form === 0 ? xy(k, 0) : xy(0, k);
    return {
      branch: branchOf(form),
      form,
      slots: form === 0 ? [p, q, c, r, s] : [p, c, q, s, r],
      answer: `$${G}$`,
      steps: [
        `무게중심이 $${form === 0 ? "x" : "y"}$축 위에 있으므로 무게중심의 $${zero}$좌표가 $0$이고, 세 꼭짓점의 $${zero}$좌표의 합이 $0$이다.`,
        `$${ft(p)}+(${withNum(c)})+${wr(s)}=0$이므로 $a=${a}$이다.`,
        `무게중심의 $${keep}$좌표는 $\\dfrac{${a}+${wr(q)}+${wr(r)}}{3}=${ft(k)}$이다.`,
        `따라서 무게중심의 좌표는 $${G}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const t = slots.map(int);
    // 갈래 0: A(a, p), B(q, a+c), C(r, s) · 갈래 1: A(p, a), B(a+c, q), C(s, r)
    const [p, q, c, r, s] =
      form === 0
        ? [t[0], t[1], t[2], t[3], t[4]]
        : [t[0], t[2], t[1], t[4], t[3]];
    // 다른 길: 무게중심의 «0 인 좌표» (p + a + c + s)/3 = 0 을 푼다.
    const a = -(p + c + s);
    need(a !== 0, "a 가 0 입니다.");
    const k = (a + q + r) / 3;
    return res(`$${form === 0 ? xy(k, 0) : xy(0, k)}$`, [eq("a", n(a))]);
  },
});
