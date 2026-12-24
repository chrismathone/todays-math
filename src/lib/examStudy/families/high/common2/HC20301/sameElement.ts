/**
 * 응용 · 서술형 — 정의역 X={r₀, t}에서 두 함수가 서로 같을 때 t의 값의 합.
 * 결정적인 판단: X의 원소는 모두 f(x)=g(x)의 해이고, 집합의 원소는 서로 다르므로 t는 r₀이 아닌 해이다.
 * 묶음 «같은 함수»에 더하는 판단이 «t≠r₀»이다 — 빼면 r₀까지 더한다.
 */
import { E, eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  diffCoefs,
  factorText,
  polyText,
  rootsKey,
  steady,
  sumText,
} from "./kit";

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
/**
 * 채점 기준의 흔한 오류를 끝까지 풀어 나오는 답. 없으면 undefined.
 * flip: 인수 (x−t)를 (x+t)로 잘못 써서 −t를 해로 얻음 · miss: 해 하나를 빠뜨림(t가 하나면 몫의 근의 부호를 틀림)
 * · with0: t=r₀도 된다고 봄.
 */
function errors(r0: number, r1: number, r2: number) {
  const ts = others(r0, r1, r2);
  const right = ts.reduce((s, r) => s + r, 0);
  const rs = roots(r0, r1, r2);
  const two = ts.length === 2;
  const flips = ts.flatMap((t) => {
    const i = rs.indexOf(t);
    const bad = [...new Set(rs.map((r, j) => (j === i ? -r : r)))].filter(
      (r) => r !== r0,
    );
    const v = bad.reduce((s, r) => s + r, 0);
    return bad.length && (two || bad.length === 1) && v !== right
      ? [[t, v] as const]
      : [];
  });
  if (!flips.length) return undefined;
  const [flipped, flip] = flips[0];
  const missed = two ? (ts.find((t) => t !== flipped) ?? ts[0]) : ts[0];
  const miss = two ? right - missed : -ts[0];
  // t가 하나인 문항의 기준 2 오류: 몫의 이차방정식의 두 근의 부호를 모두 바꾸어 읽음 — 그때 나오는 t를 모두 적는다.
  const signs = [...new Set([-r1, -r2])]
    .filter((r) => r !== r0)
    .sort((p, q) => p - q);
  if (
    !two &&
    (!signs.length ||
      (signs.length === 1 && (signs[0] === right || signs[0] === flip)))
  )
    return undefined;
  return { flipped, flip, missed, miss, signs, with0: right + r0 };
}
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
  prompt: [
    "정의역이 $X=\\{@, t\\}$이고 공역이 실수 전체의 집합인 두 함수 $f(x)=@$, $g(x)=@$가 서로 같은 함수일 때, 실수 $t$의 값을 구하고, 그 과정을 서술하시오.",
    "정의역이 $X=\\{@, t\\}$이고 공역이 실수 전체의 집합인 두 함수 $f(x)=@$, $g(x)=@$가 서로 같은 함수일 때, 모든 실수 $t$의 값의 합을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "r₀은 0 이 아닌 −3~3, 다른 두 근은 −3~3(r₀과 같으면 r₀이 중근), f(x)=x³+ex(e는 −2~2)",
    when: "t의 값이 하나 이상이고 합이 0 이 아니다. t에 0이 들지 않는다(양변을 x로 나누어 0을 잃어도 답이 같아지지 않게). g의 x²의 계수가 0 이 아니고 계수의 절댓값 12 이하. 발문의 수를 하나 바꾸면 답이 바뀐다. t가 하나면 «t의 값», 둘이면 «모든 t의 값의 합»을 묻는다.",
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
        (ts.includes(0) && "t에 0이 듦") ||
        (!gs[0] && "g의 x²의 계수가 0") ||
        (gs.some((v) => Math.abs(v) > 12) && "g의 계수가 큼") ||
        (steady([String(r0), f, g], solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (r0, r1, r2, e) => `${r0}|${r1}|${r2}|${e}`,
    // f−g 의 근을 주어진 원소에서 본 자리로 맞추고(평행이동) 좌우를 뒤집은 것과 견준다. f의 x항 계수는 f−g를 안 바꾼다.
    same: (r0, r1, r2) => {
      const p = [r1 - r0, r2 - r0].sort((a, b) => a - b).join(",");
      const q = [r0 - r1, r0 - r2].sort((a, b) => a - b).join(",");
      return [`h2f1:element:${p < q ? p : q}`, rootsKey([r0, r1, r2])];
    },
    count: 10,
    drop: (r0, r1, r2) => {
      const ts = others(r0, r1, r2);
      return `$${ts.reduce((s, r) => s + r, 0) + r0}$`;
    },
    audit: (r0, r1, r2) => {
      const w = errors(r0, r1, r2);
      if (!w) return "오류의 답을 못 만듦";
      const right = others(r0, r1, r2).reduce((s, r) => s + r, 0);
      if ([w.flip, w.miss, w.with0].includes(right))
        return "오류의 답이 정답과 같음";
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
    const w = errors(r0, r1, r2)!;
    const fv = r0 ** 3 + e * r0;
    const quot = polyText([1, -(r1 + r2), r1 * r2]);
    const two = ts.length === 2;
    // 묻는 것: t가 하나면 «t의 값», 둘이면 «t의 값의 합»
    const said = (v: number) =>
      two ? `$t$의 값의 합을 $${v}$로 구했다` : `$t=${v}$로 구했다`;
    const cs = diffCoefs(f, g);
    // 두 항씩 묶어 인수분해되는 꼴: x³+ax²+bx+ab = x²(x+a)+b(x+a) = (x+a)(x²+b). 바로 앞 부분 점수(일차식의 곱까지 가지
    // 않으면 1점)와 어긋나지 않게 일차식의 곱까지 적는다(셋째 검토 14 — 117, 119). b<0 이어야 일차식으로 나뉜다.
    const grouped =
      cs[1] && cs[2] < 0 && cs[1] * cs[2] === cs[3]
        ? ` 두 항씩 묶어 $x^2${factorText([-cs[1]])}${cs[2]}${factorText([-cs[1]])}=${factorText([-cs[1]])}(${polyText([1, 0, cs[2]])})=${factorText(rs)}$로 인수분해해도 된다.`
        : "";
    return {
      branch: two ? "t의 값이 둘" : "t의 값이 하나(중근)",
      form: two ? 1 : 0,
      slots: [r0, f, g],
      answer: `$${sum}$`,
      answerError: two
        ? `$t$의 값의 합을 구하지 않고 $t=${ts[0]}$, $t=${ts[1]}$로만 답했다.`
        : `$t$의 값을 묻는데 정의역을 $X=\\{${r0}, ${ts[0]}\\}$로 써서 답했다.`,
      steps: [
        `두 함수의 정의역은 $X$로 같고 공역도 실수 전체의 집합으로 같으므로, 서로 같은 함수이려면 정의역의 모든 원소 $x$에서 $f(x)=g(x)$이어야 한다. 곧 $${r0}$과 $t$는 모두 방정식 $f(x)=g(x)$의 해이다.`,
        [
          `$f(x)-g(x)=${d}$이고, $x=${r0}$을 넣으면 $0$이므로 $${factorText([r0])}$를 인수로 가져 $${d}=${factorText([r0])}(${quot})=${factorText(rs)}$이다.`,
          `$f(x)-g(x)$를 정리했으나 일차식의 곱까지 인수분해하지 않았다($${factorText([r0])}(${quot})$에서 멈춘 것도 이것이다).`,
          `$f(${r0})=g(${r0})=${fv}$임을 확인하고 조립제법으로 $${factorText([r0])}$로 나누어 인수분해해도 된다.${grouped}`,
          `$${factorText([w.flipped])}$를 $${factorText([-w.flipped])}$로 잘못 써서 $x=${-w.flipped}$을 해로 얻어 ${said(w.flip)}.`,
          undefined,
          { evidence: `$f(x)-g(x)$를 일차식의 곱으로 인수분해한 식` },
        ],
        [
          `방정식 $f(x)=g(x)$의 서로 다른 해는 ${distinct.map((r) => `$x=${r}$`).join(", ")}이다.`,
          `인수분해한 식에서 해를 읽었으나 해의 일부가 빠졌다.`,
          `$f(x)-g(x)$를 $${factorText([r0])}$로 나눈 몫으로 이차방정식 $${quot}=0$을 세우고, 이것을 풀어 나머지 해를 구해도 된다.`,
          two
            ? `$x=${w.missed}$을 해에서 빠뜨려 ${said(w.miss)}.`
            : `이차방정식 $${quot}=0$의 두 근의 부호를 바꾸어 읽어 ${
                w.signs.length === 2
                  ? `$t$를 $${w.signs[0]}$, $${w.signs[1]}$ 둘로 답했다`
                  : `$t=${w.signs[0]}$로 구했다`
              }.`,
          undefined,
          { evidence: `방정식 $f(x)=g(x)$의 서로 다른 해의 목록` },
        ],
        [
          `$X=\\{${r0}, t\\}$에서 집합의 원소는 서로 다르므로 $t\\ne ${r0}$이고, $t$는 ${ts.map((t) => `$${t}$`).join(" 또는 ")}이다.`,
          `$t$가 될 수 있는 값을 구했으나 $t\\ne ${r0}$의 까닭을 쓰지 않았다.`,
          `$t=${r0}$이면 $X$의 원소가 하나뿐이 되어 두 원소로 쓴 정의역과 맞지 않으므로 $t=${r0}$을 뺀다고 써도 된다.`,
          two
            ? `$t=${r0}$도 된다고 보아 $${r0}$까지 더해 ${said(w.with0)}.`
            : `$t=${r0}$도 된다고 보아 $t$의 값을 $${r0}$, $${ts[0]}$ 둘로 답했다.`,
          undefined,
          { evidence: `$t$가 주어진 원소 $${r0}$와 다르다는 문장` },
        ],
        two
          ? `따라서 모든 실수 $t$의 값의 합은 $${sumText(ts)}$이다.`
          : `따라서 $t=${sum}$이다.`,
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
