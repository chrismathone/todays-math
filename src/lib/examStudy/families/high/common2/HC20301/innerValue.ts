/**
 * 기본 · 단답형 — f(ax+b)=(x의 식)에서 함숫값 하나. 식 f(x)를 구하지 않는다(치환으로 f를 구하는 것은 HC20305).
 * 결정적인 판단: f(k)의 k는 괄호 안의 식 ax+b의 값이므로 ax+b=k가 되는 x를 찾아 오른쪽 식에 넣는다.
 */
import { E, eq, int, n, need, put, res } from "../../check";
import { spec } from "../../spec";
import { grid, nonzero, span, spread } from "../../common1/grid";
import { plug, polyText } from "./kit";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** 괄호 안 ax+b, 넣을 x 값 t(ax+b=k), 오른쪽 식의 계수(이차면 셋) */
type A = [a: number, b: number, t: number, right: number[]];
const rightAt = (cs: readonly number[], x: number) =>
  cs.reduce((s, c) => s * x + c, 0);

export const innerValue = spec<A>({
  key: "value-from-inner-linear",
  format: "단답형",
  difficulty: "기본",
  title: "f(ax+b)의 식이 주어진 함수의 함숫값",
  ability: "understanding",
  plan: "괄호 안의 식이 구하려는 수가 되는 x를 찾아 오른쪽 식에 넣는다.",
  why: "구하려는 수를 오른쪽 식의 x에 바로 넣으면 안 되고, 괄호 안의 식의 값으로 보아야 한다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt:
    "함수 $f$가 모든 실수 $x$에 대하여 $f(@)=@$를 만족시킬 때, $f(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "괄호 안 ax+b(a는 ±2 · ±3, b는 −5~5), 넣을 x는 −3~3, 오른쪽 식은 일차(계수 ±1~±5) 또는 이차(x²+px+q)",
    when: "k=at+b가 오른쪽 식에 바로 넣은 값과 다른 답을 낸다. k가 0 이 아니고, 답의 절댓값 40 이하.",
    branch: "오른쪽이 일차식 / 이차식",
    load: "답의 절댓값 40 이하",
    each: () =>
      spread(
        // 괄호 안의 x 계수 −1은 쓰지 않는다: −x+b=k 의 해와 −k+b 가 같아 거꾸로 넣어도 맞는다(재검토 5 — 51).
        grid([2, 3, -2, -3], span(-5, 5), span(-3, 3), [
          ...grid(nonzero(5), span(-6, 6)),
          ...grid([1], span(-3, 3), span(-5, 5)),
        ]),
        "h2-0301-inner-value",
      ) as A[],
    test: (a, b, t, cs) => {
      const k = a * t + b;
      const v = rightAt(cs, t);
      return (
        (!k && "k가 0") ||
        (!b && "괄호 안에 상수항이 없음") ||
        (rightAt(cs, k) === v && "바로 넣어도 같은 답") ||
        // 거꾸로 넣기: 괄호 안의 식에 x=k를 넣어 나온 값을 오른쪽 식에 넣는 풀이
        (rightAt(cs, a * k + b) === v && "거꾸로 넣어도 같은 답") ||
        (Math.abs(v) > 40 && "답이 큼") ||
        (!v && "답이 0") ||
        (cs.length === 3 && !cs[1] && !cs[2] && "오른쪽이 x²뿐")
      );
    },
    twin: (a, b, t, cs) => `${t}|${cs.join(",")}|${a}`,
    // x를 옮기거나 뒤집고 함숫값을 옮기면 일차는 두 기울기의 크기만, 이차는 괄호 안의 기울기의 크기와 t가 축에서
    // 떨어진 정도만 남는다(HC20301 첫 검토 43·49: f(3x−4)=5x+4, f(−3x+3)=5x+5).
    same: (a, _b, t, cs) => [
      cs.length === 2
        ? `h2f1:inner:1|${Math.abs(a)}|${Math.abs(cs[0])}`
        : `h2f1:inner:2|${Math.abs(a)}|${Math.abs(2 * t + cs[1])}`,
    ],
    count: 10,
  },
  make(a, b, t, cs) {
    const k = a * t + b;
    const inner = polyText([a, b]);
    const right = polyText(cs);
    const v = rightAt(cs, t);
    return {
      branch: cs.length === 2 ? "오른쪽이 일차식" : "오른쪽이 이차식",
      slots: [inner, right, k],
      answer: `$${v}$`,
      steps: [
        `$f(${k})$는 괄호 안의 식 $${inner}$의 값이 $${k}$가 되는 $x$를 주어진 식에 넣은 값이다. $${inner}=${k}$에서 $x=${t}$이다.`,
        `주어진 식에 $x=${t}$를 넣으면 $f(${k})=${plug(right, t)}=${v}$이다.`,
      ],
    };
  },
  check([inner, right, kt]) {
    // 괄호 안의 일차식이 k가 되는 x를 구해 오른쪽 식에 넣는다.
    const g = E(String(inner));
    const [a, b] = [
      int(put(g, "x", 1)) - int(put(g, "x", 0)),
      int(put(g, "x", 0)),
    ];
    const k = Number(kt);
    need(a !== 0 && (k - b) % a === 0);
    const x = (k - b) / a;
    const v = int(put(E(String(right)), "x", x));
    return res(n(v), [eq("x", n(x)), eq(`f(${k})`, n(v))]);
  },
});
