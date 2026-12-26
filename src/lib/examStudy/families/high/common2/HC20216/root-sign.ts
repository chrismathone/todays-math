import { int, need, res } from "../../check";
import { differs } from "../HC20211/numbers";
import { spec } from "../../spec";

function bounds(a: number, b: number, r: number, d: number, k: number) {
  const h = Math.sqrt(a * a + b * b),
    m = (a * r) / h,
    n = (b * r) / h;
  return { h, m, n, u: r * r + d, ans: k ? (a - h) * r : (a + h) * r };
}
type Row = [a: number, b: number, r: number, d: number, k: number];
const rows: Row[] = [
  [3, 4, 15, 11, 0],
  [8, 15, 34, 0, 1],
  [5, 12, 26, 13, 0],
  [7, 24, 50, 0, 1],
];

export const rootSign = spec<Row>({
  key: "root-sign",
  title: "제곱근의 부호로 두 극값의 등호 판정",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-14-c1"],
  plan: "두 수의 제곱의 합이 일정함을 이용하고 비례 조건의 부호가 가능한지 확인한다.",
  why: "한쪽 경계의 부호만 바꾸면 제곱근의 부호와 모순이 생긴다.",
  prompt: [
    "$@\\le x\\le @$일 때 다음 식의 최댓값과 최솟값의 합을 구하시오.\n$@\\sqrt{x-@}+@\\sqrt{@-x}$",
    "$x^2\\le @$일 때 다음 식의 최댓값과 최솟값의 합을 구하시오.\n$-@x-@\\sqrt{@-x^2}$",
  ],
  args: [],
  more: {
    domain: "음이 아닌 두 제곱근 또는 실수 하나와 음이 아닌 제곱근",
    when: "큰 쪽과 작은 쪽에서 같은 제곱 경계를 쓸 수 없다.",
    branch: "두 제곱근의 합 / 계수가 음수인 식",
    load: "피타고라스 수와 정수의 곱",
    count: 4,
    each: () => rows,
    test(a, b, r, d, k) {
      const { m, n, h, u, ans } = bounds(a, b, r, d, k);
      if (!(a < b && [h, m, n].every(Number.isInteger) && m > 0 && n > 0))
        return "등호";
      return differs(Math.abs(ans), k ? [a, b, r * r] : [a, b, u, d], [
        0,
        h * r,
        a * r,
        b * r,
        (h + b) * r,
        (h - b) * r,
        (b - a) * r,
        (a + b) * r,
      ]);
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["root-sign:" + v.join(":")],
  },
  make(a, b, r, d, k) {
    const { h, m, n, u, ans } = bounds(a, b, r, d, k);
    return {
      form: k,
      slots: k ? [r * r, a, b, r * r] : [d, u, a, d, b, u],
      answer: `$${ans}$`,
      branch: k ? "계수가 음수인 식" : "두 제곱근의 합",
      steps: k
        ? [
            `$y=\\sqrt{${r * r}-x^2}$이면 $y\\ge 0$이고 $x^2+y^2=${r * r}$이다. 주어진 식은 $-(${a}x+${b}y)$이다.`,
            `코시-슈바르츠의 부등식에서 $(${a}x+${b}y)^2\\le (${a * a}+${b * b})\\times ${r * r}=${(h * r) ** 2}$이다. 따라서 원래 식은 $-${h * r}$ 이상이다.`,
            `제곱한 식의 등호 조건은 $${a}y=${b}x$이다. $y\\ge 0$이므로 $x\\ge 0$이다. $x^2+y^2=${r * r}$에 대입하면 $x=${m}$, $y=${n}$이다. 이때 원래 식은 $-${a * m}-${b * n}=-${h * r}$로 최소이다.`,
            `한편 $x\\ge -${r}$, $y\\ge 0$이므로 $-${a}x-${b}y\\le ${a * r}$이다. 등호는 $x=-${r}$, $y=0$일 때만 성립하며 실제 값은 $${a}\\times ${r}=${a * r}$이다.`,
            `따라서 합은 $${a * r}-${h * r}=${ans}$이다.`,
          ]
        : [
            `$u=\\sqrt{x-${d}}$, $v=\\sqrt{${u}-x}$이면 $u,v\\ge 0$이고 $u^2+v^2=${u}-${d}=${r * r}$이다.`,
            `코시-슈바르츠의 부등식에서 $(${a}u+${b}v)^2\\le (${a * a}+${b * b})\\times ${r * r}=${(h * r) ** 2}$이므로 최댓값은 $${h * r}$ 이하이다.`,
            `등호는 $${a}v=${b}u$일 때 성립한다. 두 수가 음이 아니므로 $u=${m}$, $v=${n}$이다. 실제로 $x=${m * m + d}$에서 두 근호 안은 $${m * m}$과 $${n * n}$이고 값은 $${a * m}+${b * n}=${h * r}$이다.`,
            `$${a}u+${b}v\\ge ${a}(u+v)\\ge ${a}\\sqrt{u^2+v^2}=${a * r}$이다. 두 부등식의 등호가 동시에 성립하려면 $v=0$이어야 한다. $x=${u}$에서 $u=${r}$, $v=0$이므로 최솟값은 $${a * r}$이다.`,
            `구하는 합은 $${h * r}+${a * r}=${ans}$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [l, u, a, d, b, v] = slots.map(int);
    need(form ? l === d : l === d && u === v);
    const cap = form ? l : u - l,
      h = form ? u : a,
      j = form ? a : b;
    const answer =
      Math.sqrt((h * h + j * j) * cap) * (form ? -1 : 1) +
      Math.min(h, j) * Math.sqrt(cap);
    return res(answer);
  },
});
