/**
 * 응용 · 서술형 — 정의역 X={r₀, t}에서 두 함수가 서로 같을 때 t의 값의 합.
 * 결정적인 판단: X의 원소는 모두 f(x)=g(x)의 해이고, 집합의 원소는 서로 다르므로 t는 r₀이 아닌 해이다.
 * 묶음 «같은 함수»에 더하는 판단이 «t≠r₀»이다 — 빼면 r₀까지 더한다.
 */
import { E, eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { diffCoefs, factorText, polyText, steady, sumText } from "./kit";

const FUNC = "m2-04-01-c2";
const FACTOR = "h1-02-04-c1";

/** 주어진 원소 r₀, 다른 근 둘(같을 수 있음, r₀과 같을 수 있음 — 중근), f의 x항 계수 e */
type A = [r0: number, r1: number, r2: number, e: number];
const roots = (r0: number, r1: number, r2: number) => [r0, r1, r2];
function parts(r0: number, r1: number, r2: number, e: number) {
  const [s1, s2, s3] = [
    r0 + r1 + r2,
    r0 * r1 + r1 * r2 + r2 * r0,
    r0 * r1 * r2,
  ];
  // f(x)−g(x)=(x−r₀)(x−r₁)(x−r₂)
  return { f: polyText([1, 0, e, 0]), g: polyText([s1, e - s2, s3]) };
}
/** t 의 값들: r₀ 이 아닌 서로 다른 해 */
const others = (r0: number, r1: number, r2: number) =>
  [...new Set([r1, r2])].filter((r) => r !== r0).sort((p, q) => p - q);
/** 인쇄된 칸에서 f−g 의 정수근을 찾아 r₀을 뺀 합을 구한다. */
function solveSlots([r0t, f, g]: readonly string[]) {
  const r0 = Number(r0t);
  const cs = diffCoefs(f, g);
  need(cs[0] === 1, "x³의 계수가 1 이 아니다");
  const at = (x: number) => ((cs[0] * x + cs[1]) * x + cs[2]) * x + cs[3];
  need(at(r0) === 0, "r₀이 해가 아니다");
  // x−r₀ 으로 나눈 몫 x²+ux+v 의 근. 판별식이 완전제곱수가 아니면(무리수 · 허수 근) t 를 정수로 못 쓰므로 던진다.
  const u = cs[1] + r0;
  const v = cs[2] + r0 * u;
  const D = u * u - 4 * v;
  need(D >= 0 && Number.isInteger(Math.sqrt(D)), "몫의 근이 정수가 아니다");
  const ts = [
    ...new Set([(-u - Math.sqrt(D)) / 2, (-u + Math.sqrt(D)) / 2]),
  ].filter((r) => r !== r0);
  need(ts.length > 0 && ts.every(Number.isInteger), "t 가 없다");
  return `${ts.reduce((s, r) => s + r, 0)}|${cs}`;
}

export const sameElement = spec<A>({
  key: "other-element-of-equal-functions",
  format: "서술형",
  difficulty: "응용",
  title: "서로 같은 두 함수의 정의역의 나머지 원소",
  ability: "reasoning",
  plan: "f(x)=g(x)를 정리해 해를 모두 구하고, 집합의 원소는 서로 다르므로 주어진 원소가 아닌 해만 t로 남긴다.",
  why: "정의역의 원소는 모두 f(x)=g(x)의 해여야 하고, t는 이미 있는 원소와 같을 수 없다.",
  concepts: [4, 2],
  pre: [FUNC, FACTOR],
  bundle: "같은 함수",
  prompt:
    "정의역이 $X=\\{@, t\\}$인 두 함수 $f(x)=@$, $g(x)=@$가 서로 같은 함수일 때, 실수 $t$의 값의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "r₀은 0 이 아닌 −3~3, 다른 두 근은 −3~3(r₀과 같으면 r₀이 중근), f(x)=x³+ex(e는 −2~2)",
    when: "t의 값이 하나 이상이고 합이 0 이 아니다. g의 x²의 계수가 0 이 아니고 계수의 절댓값 12 이하. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "t의 값이 둘 / 하나(중근)",
    load: "근 −3~3",
    each: () =>
      spread(
        grid(
          [-3, -2, -1, 1, 2, 3],
          span(-3, 3),
          span(-3, 3),
          span(-2, 2),
        ).filter(([, r1, r2]) => r1 <= r2),
        "h2-0301-same-element",
      ) as A[],
    test: (r0, r1, r2, e) => {
      const ts = others(r0, r1, r2);
      const { f, g } = parts(r0, r1, r2, e);
      const gs = diffCoefs(f, g)
        .slice(1)
        .map((v) => -v);
      const sum = ts.reduce((s, r) => s + r, 0);
      return (
        (!ts.length && "t가 없음") ||
        (!sum && "답이 0") ||
        (!gs[0] && "g의 x²의 계수가 0") ||
        (gs.some((v) => Math.abs(v) > 12) && "g의 계수가 큼") ||
        (steady([String(r0), f, g], solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (r0, r1, r2, e) => `${r0}|${r1}|${r2}|${e}`,
    count: 10,
    drop: (r0, r1, r2) => {
      const ts = others(r0, r1, r2);
      return `$${ts.reduce((s, r) => s + r, 0) + r0}$`;
    },
    audit: (r0, r1, r2) => {
      const ts = others(r0, r1, r2);
      const right = ts.reduce((s, r) => s + r, 0);
      // 오류 1: 인수 (x−r) 를 (x+r) 로 — 0 이 아닌 다른 근이 부호를 바꾼다.
      const flip = ts.find((t) => t !== 0);
      if (flip === undefined) return "부호를 바꿀 근이 없음";
      if (right - 2 * flip === right) return "부호 오류가 같은 답";
      // 오류 2: r₀ 까지 더함.
      if (right + r0 === right) return "r₀을 더해도 같은 답";
      // 대안: 근과 계수의 관계 — 세 근의 합에서 r₀(중근이면 두 번)을 뺌.
      const all = r0 + r1 + r2;
      const dup = [r1, r2].filter((r) => r === r0).length + 1;
      const extra = r1 === r2 && r1 !== r0 ? r1 : 0;
      if (all - dup * r0 - extra !== right) return "대안의 답이 다름";
      return false;
    },
  },
  make(r0, r1, r2, e) {
    const { f, g } = parts(r0, r1, r2, e);
    const ts = others(r0, r1, r2);
    const rs = roots(r0, r1, r2);
    const distinct = [...new Set(rs)].sort((p, q) => p - q);
    const d = polyText(diffCoefs(f, g));
    const sum = ts.reduce((s, r) => s + r, 0);
    const flip = ts.find((t) => t !== 0)!;
    const fv = r0 ** 3 + e * r0;
    const all = r0 + r1 + r2;
    const twice = rs.filter((r) => r === r0).length > 1;
    const double = r1 === r2 && r1 !== r0;
    return {
      branch: ts.length === 2 ? "t의 값이 둘" : "t의 값이 하나(중근)",
      slots: [r0, f, g],
      answer: `$${sum}$`,
      steps: [
        `두 함수가 서로 같으므로 정의역의 모든 원소 $x$에서 $f(x)=g(x)$이다. 곧 $${r0}$과 $t$는 모두 방정식 $f(x)=g(x)$의 해이다.`,
        [
          `$f(x)-g(x)=${d}$이고, $x=${r0}$을 넣으면 $0$이므로 $${factorText([r0])}$를 인수로 가져 $${d}=${factorText(rs)}$이다.`,
          `$f(x)-g(x)$를 정리했으나 인수분해하지 않았다.`,
          `$f(${r0})=g(${r0})=${fv}$임을 확인하고 조립제법으로 $${factorText([r0])}$로 나누어 인수분해해도 된다.`,
          `$${factorText([flip])}$를 $${factorText([-flip])}$로 잘못 써서 $x=${-flip}$을 해로 얻었다.`,
        ],
        [
          `방정식 $f(x)=g(x)$의 서로 다른 해는 ${distinct.map((r) => `$x=${r}$`).join(", ")}이다.`,
          `인수분해한 식에서 해를 읽었으나 서로 다른 해를 정리하지 않았다.`,
          `세 근의 합이 $${all}$임을 근과 계수의 관계로 구하고 ${twice ? `중근 $${r0}$을 두 번` : double ? `$${r0}$과 중근 $${r1}$을 한 번씩` : `$${r0}$을`} 빼어 나머지 해를 구해도 된다.`,
          `$x=${flip}$을 해에서 빠뜨렸다.`,
        ],
        [
          `$X=\\{${r0}, t\\}$에서 집합의 원소는 서로 다르므로 $t\\ne ${r0}$이고, $t$는 ${ts.map((t) => `$${t}$`).join(" 또는 ")}이다.`,
          `$t$가 될 수 있는 값을 구했으나 $t\\ne ${r0}$의 까닭을 쓰지 않았다.`,
          `$t$의 값마다 $X$를 쓰고 두 원소에서 $f$와 $g$의 함숫값이 같은지 확인해도 된다.`,
          `$t=${r0}$도 된다고 보아 $${r0}$까지 더했다.`,
        ],
        `따라서 $t$의 값의 합은 $${sumText(ts)}$이다.`,
      ],
    };
  },
  check(slots) {
    // 인쇄된 r₀과 두 식으로 f−g 의 정수근을 찾아 r₀이 아닌 근을 더한다.
    const [sum] = solveSlots(slots.map(String)).split("|");
    const cs = diffCoefs(String(slots[1]), String(slots[2]));
    const r0 = Number(slots[0]);
    const at = (x: number) => ((cs[0] * x + cs[1]) * x + cs[2]) * x + cs[3];
    const rs = span(-12, 12).filter((x) => at(x) === 0);
    return res(
      n(Number(sum)),
      [E(polyText(cs))],
      rs.map((r) => eq("x", n(r))),
      rs.filter((r) => r !== r0).map((r) => n(r)),
    );
  },
});
