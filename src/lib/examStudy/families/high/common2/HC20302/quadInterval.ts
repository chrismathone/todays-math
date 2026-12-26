/**
 * 심화하 · 서술형(통합 — HC10212 이차함수) — 이차함수 f 가 X={x | α≤x≤β} 에서 Y={y | p≤y≤q} 로의 일대일대응이 되는
 * 정의역 X 는 축의 오른쪽에 하나, 왼쪽에 하나 있다. 가능한 모든 α 의 값의 합.
 * 결정적인 판단: ① X 가 축의 양쪽에 걸치면 같은 함숫값이 두 번 나오므로 X 는 축의 한쪽에 있다. ② 오른쪽이면 증가하므로
 * f(α)=p, f(β)=q. ③ 왼쪽이면 감소하므로 끝점이 엇갈려 f(α)=q, f(β)=p. 공역의 가장 작은 값 p 가 꼭짓점의 y 좌표보다
 * 크므로 두 경우가 모두 된다.
 * 흔한 오류: 증가하는 쪽만 본다 · 왼쪽에서도 f(α)=p 로 놓는다(α 가 β 보다 커진다).
 * quadSelf · quadCoef 와 판단이 다르다 — 정의역의 끝이 열려 있지 않아 축의 두 쪽이 모두 답이 되고, 감소하는 쪽은 끝점이 엇갈린다.
 */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { polyText, ratAt, steady, wrap } from "./kit";

const FUNC = "h2-03-01-c1";
const QUAD = "h1-02-12-c1";

/** 축 h, 상수항 e, 공역의 끝 p=m+u², q=m+w²(m 은 꼭짓점의 y 좌표) */
type A = [h: number, e: number, u: number, w: number];
const parts = (h: number, e: number, u: number, w: number) => {
  const m = e - h * h;
  return {
    m,
    p: m + u * u,
    q: m + w * w,
    right: h + u,
    left: h - w,
    answer: 2 * h + u - w,
  };
};
/** 인쇄된 칸(공역의 두 끝, 이차식)에서 다시 구한 모든 α 의 합 */
function solve([pt, qt, quad]: readonly string[]) {
  const [p, q] = [Number(pt), Number(qt)];
  need(
    Number.isInteger(p) && Number.isInteger(q) && p < q,
    "공역을 읽지 못했다",
  );
  const [f0, f1, f2] = [0, 1, 2].map((x) => ratAt(String(quad), x));
  const two = (f2! - 2 * f1! + f0!) / 2;
  need(two === 1, "이차항의 계수가 1 이 아니다");
  const h = -(f1! - f0! - two) / 2;
  const m = f0! - h * h;
  const [u, w] = [Math.sqrt(p - m), Math.sqrt(q - m)];
  need(
    Number.isInteger(h) && u > 0 && Number.isInteger(u) && Number.isInteger(w),
    "끝점이 정수가 아니다",
  );
  // 오른쪽: f(α)=p 인 α=h+u · 왼쪽: f(α)=q 인 α=h−w
  return { h, u, w, p, q, sum: h + u + (h - w) };
}

export const quadInterval = spec<A>({
  key: "quadratic-bounded-bijection-both-sides",
  format: "서술형",
  difficulty: "심화하",
  title:
    "닫힌 구간에서 닫힌 구간으로의 이차함수가 일대일대응이 되는 정의역(축의 두 쪽)",
  ability: "reasoning",
  plan: "정의역이 축의 한쪽에 있어야 일대일함수이다. 축의 오른쪽이면 증가하므로 끝점끼리 차례대로, 왼쪽이면 감소하므로 엇갈려 대응시킨다. 공역의 가장 작은 값이 꼭짓점보다 위에 있어 두 경우가 모두 된다.",
  why: "이차함수는 축의 한쪽에서만 일대일이고, 그 쪽이 오른쪽인지 왼쪽인지에 따라 증가와 감소가 갈린다. 감소하는 쪽에서는 정의역의 왼쪽 끝이 공역의 가장 큰 값에 대응한다.",
  concepts: [2],
  pre: [FUNC, QUAD],
  bundle: "이차함수의 일대일대응",
  prompt:
    "두 집합 $X=\\{x\\mid \\alpha\\le x\\le \\beta\\}$, $Y=\\{y\\mid @\\le y\\le @\\}$에 대하여 $X$에서 $Y$로의 함수 $f(x)=@$가 일대일대응이 되도록 하는 두 실수 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$에 대하여 가능한 모든 $\\alpha$의 값의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "축 −2 ~ 3, 상수항 −6 ~ 8, 공역의 끝과 꼭짓점의 높이 차 u², w²(1 ≤ u < w ≤ u+4)",
    when: "공역의 두 끝의 절댓값이 20 이하이고, 답이 0 이 아니며 발문의 수와 같지 않다. 증가하는 쪽만 본 값 · 왼쪽에서 끝점을 엇갈리지 않은 값이 답과 다르고, 발문의 수 하나를 바꾸면 답이 바뀐다.",
    branch: "축이 양수 / 축이 0 이하",
    load: "공역의 끝의 절댓값 20 이하",
    each: () => {
      const out: A[] = [];
      for (const [u, w] of [
        [1, 3],
        [2, 3],
        [1, 2],
        [2, 4],
        [1, 4],
        [3, 4],
        [2, 5],
        [3, 5],
      ] as const)
        for (const h of [1, -1, 2, 3, -2, 0])
          for (const e of [3, -2, 5, -4, 1, 6, -6, 8, 2])
            out.push([h, e, u, w]);
      // 3b13bc954 재검토의 새 거름(오른쪽 α ≠ 0 · 감소하는 쪽만 · β 까지 더한 값)을 지난 100 · 102번을 앞에 두어 글자까지
      // 그대로 고르게 한다(서술형은 같은 갈래에서 앞의 것을 고른다). 101 · 103번은 오른쪽 α 가 0 이라 빠진다.
      const keep: A[] = [
        [2, 5, 2, 3],
        [2, 3, 2, 4],
      ];
      return [...keep, ...out];
    },
    test: (h, e, u, w) => {
      const v = parts(h, e, u, w);
      const coefs = [1, -2 * h, e];
      const shown = [v.p, v.q, ...coefs].map(Math.abs);
      return (
        ((Math.abs(v.p) > 20 || Math.abs(v.q) > 20) && "공역의 끝이 큼") ||
        (!e && "상수항이 0") ||
        (!v.answer && "답이 0") ||
        (shown.includes(Math.abs(v.answer)) && "답이 발문에 보임") ||
        (v.right === v.answer && "증가하는 쪽만 본 값이 같음") ||
        (2 * h === v.answer && "끝점을 엇갈리지 않은 값이 같음") ||
        // 재검토 5(둘째): 오른쪽 α 가 0 이면 감소하는 쪽만 풀어도 답이 나온다. β 까지 더한 값(네 끝점의 합 4h)도 막는다.
        (!v.right && "오른쪽 α 가 0") ||
        (v.left === v.answer && "감소하는 쪽만 본 값이 같음") ||
        (4 * h === v.answer && "β 까지 더한 값이 같음") ||
        (v.p === v.q && "공역이 한 점") ||
        (steady(
          [`${v.p}`, `${v.q}`, polyText(coefs)],
          (s) => `${solve(s).sum}`,
        ) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // x · y 의 평행이동으로 같은 문항 — 꼭짓점과 공역의 두 끝의 높이 차로 견준다.
    // 같은 이차식에 공역만 바꾼 두 문항도 하나로 친다(재검토 5 의 거름 뒤 x²+4x+3 이 두 번 나왔다).
    same: (h, e, u, w) => [
      `h2f2:quad-interval:${u}|${w}`,
      `h2f2:quad-interval-f:${h}|${e}`,
    ],
    count: 5,
    // 이 유형이 묶음에 더하는 판단 — 감소하는 쪽(축의 왼쪽)도 된다 — 을 빼면 오른쪽의 α 하나만 남는다.
    drop: (h, e, u, w) => parts(h, e, u, w).right,
    audit: (h, e, u, w) => {
      const v = parts(h, e, u, w);
      const f = (x: number) => x * x - 2 * h * x + e;
      // 오른쪽 [h+u, h+w] 는 증가하며 p → q, 왼쪽 [h−w, h−u] 는 감소하며 q → p
      if (f(h + u) !== v.p || f(h + w) !== v.q)
        return "오른쪽 끝점이 맞지 않음";
      if (f(h - w) !== v.q || f(h - u) !== v.p) return "왼쪽 끝점이 맞지 않음";
      if (!(v.p > v.m)) return "공역이 꼭짓점을 품음";
      const got = solve([`${v.p}`, `${v.q}`, polyText([1, -2 * h, e])]);
      if (got.sum !== v.answer) return "다시 푼 답이 다름";
      return false;
    },
  },
  make(h, e, u, w) {
    const v = parts(h, e, u, w);
    const quad = polyText([1, -2 * h, e]);
    const sq = h ? `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^2` : "x^2";
    const vertex = `${sq}${v.m ? (v.m > 0 ? `+${v.m}` : `${v.m}`) : ""}`;
    return {
      branch: h > 0 ? "축이 양수" : "축이 0 이하",
      slots: [`${v.p}`, `${v.q}`, quad],
      answer: `$${v.answer}$`,
      answerError: `증가하는 쪽의 $\\alpha=${v.right}$만 답했다.`,
      steps: [
        // fix302d 3: 버린 근의 까닭(축의 어느 쪽인지)과 다른 쪽 끝 f(β) 를 해설과 만점 문장에 둔다.
        `$f(x)=${vertex}$이므로 축은 직선 $x=${h}$이다. 축의 양쪽에 걸치면 같은 값이 두 번 나오므로 $X$는 축의 한쪽에 있다.`,
        `$f(x)=${v.p}$에서 $x=${h + u}$ 또는 $x=${h - u}$이고, $f(x)=${v.q}$에서 $x=${h + w}$ 또는 $x=${h - w}$이다.`,
        [
          `오른쪽이면 증가하므로 $f(\\alpha)=${v.p}$, $f(\\beta)=${v.q}$이고, $\\alpha\\ge ${h}$이므로 $\\alpha=${v.right}$, $\\beta=${h + w}$이다.`,
          `$f(\\alpha)=${v.p}$를 세웠으나 축의 오른쪽 근을 고르지 않았거나 $f(\\beta)=${v.q}$를 확인하지 않았다.`,
          `$\\alpha=${v.right}$, $\\beta=${h + w}$를 먼저 구하고 두 끝의 함숫값을 확인해도 된다.`,
          `$\\alpha=${h - u}$를 골라 축의 왼쪽 값을 썼다.`,
          undefined,
          {
            points: 2,
            evidence: `$\\alpha\\ge ${h}$로 고른 $\\alpha=${v.right}$와 $f(\\beta)=${v.q}$`,
          },
        ],
        [
          `왼쪽이면 감소하므로 $f(\\alpha)=${v.q}$, $f(\\beta)=${v.p}$이고, $\\beta\\le ${h}$이므로 $\\alpha=${v.left}$, $\\beta=${h - u}$이다.`,
          `축의 왼쪽인 경우를 세웠으나 축의 왼쪽 근을 고르지 않았거나 $f(\\beta)=${v.p}$를 확인하지 않았다.`,
          `$\\alpha=${v.left}$, $\\beta=${h - u}$를 먼저 구하고 두 끝의 함숫값을 확인해도 된다.`,
          `끝점을 엇갈리지 않고 $f(\\alpha)=${v.p}$로 놓아 $\\alpha=${h - u}$를 얻었다.`,
          undefined,
          {
            points: 3,
            evidence: `감소하는 까닭 · $\\beta\\le ${h}$로 고른 $\\alpha=${v.left}$와 $f(\\beta)=${v.p}$`,
          },
        ],
        [
          `모든 $\\alpha$의 값의 합은 $${v.right}+${wrap(v.left)}=${v.answer}$이다.`,
          `두 $\\alpha$를 구했으나 더하지 않았다.`,
          `$\\alpha$의 값을 $${v.right}$, $${v.left}$로 적고 합을 구해도 된다.`,
          `$\\beta$의 값까지 더해 $${4 * h}$를 얻었다.`,
          undefined,
          { points: 1, evidence: "$\\alpha$의 값의 합" },
        ],
      ],
    };
  },
  check(slots) {
    // 인쇄된 공역의 끝과 이차식을 읽어, 축의 오른쪽(차례대로)과 왼쪽(엇갈려)의 α 를 다시 구한다.
    const s = solve(slots.map(String));
    const [right, left] = [s.h + s.u, s.h - s.w];
    return res(
      n(s.sum),
      [eq("\\alpha", right)],
      [eq("\\alpha", left)],
      [n(s.sum)],
    );
  },
});
