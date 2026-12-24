/**
 * 응용 · 단답형(통합 — HC10212 이차함수) — X={x | x≥k} 에서 X 로의 이차함수 f(x)=a(x−h)²+m 이 일대일대응이 되는 k.
 * 결정적인 판단: ① k<h 이면 축의 양쪽에서 같은 함숫값이 나오므로 k≥h(축의 오른쪽). ② 그때 f 는 X 에서 증가하고 치역이
 * {y | y≥f(k)} 이므로 치역=X 에서 f(k)=k. f(k)=k 의 두 근 가운데 k<h 인 근을 버린다.
 * 흔한 오류: 두 근을 모두 답한다(합으로 적는다) · 버려야 할 근을 고른다 · 축 조건을 «k>h» 로 보아 꼭짓점에서 시작하는 경우를
 * 의심한다(이 유형의 근은 축과 같지 않다).
 * 묶음 «이차함수의 일대일대응» 의 첫 유형 — 결정적인 판단은 «축의 한쪽 + 끝점 조건».
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { polyText, ratAt } from "./kit";

const FUNC = "h2-03-01-c1";
const QUAD = "h1-02-12-c1";

/**
 * 꼭짓점 (h, m), 이차항의 계수 a, f(k)=k 의 근 가운데 남는 것 k=h+t(t 는 자연수). t 가 정해지면 m=h−t(at−1) 이고
 * 버리는 근은 h−(at−1)/a 이다.
 */
type A = [a: number, t: number, h: number];
const parts = (a: number, t: number, h: number) => {
  const m = h - t * (a * t - 1);
  const coefs = [a, -2 * a * h, a * h * h + m];
  const keep = h + t;
  // 버리는 근은 a·k2 = a·h − a·t + 1 (분수일 수 있다)
  const drop2 = a * h - a * t + 1;
  return { m, coefs, keep, drop2 };
};
/** a(x−h)²+m 의 글 */
function vertexText(a: number, h: number, m: number) {
  const inner = h ? `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^2` : "x^2";
  return `${a === 1 ? "" : a}${inner}${m ? (m > 0 ? `+${m}` : `${m}`) : ""}`;
}
/** 인쇄된 이차식을 읽어 f(k)=k 의 근 가운데 축의 오른쪽(k≥축)에 있는 것 */
function solve(text: string): number[] {
  const [f0, f1, f2] = [0, 1, 2].map((x) => ratAt(text, x));
  const a = (f2! - 2 * f1! + f0!) / 2;
  const b = f1! - f0! - a;
  const c = f0!;
  need(a > 0, "아래로 볼록이 아니다");
  // a k² + (b−1)k + c = 0
  const D = (b - 1) ** 2 - 4 * a * c;
  need(D > 0, "근이 둘이 아니다");
  const r = Math.sqrt(D);
  const axis = -b / (2 * a);
  return [(-(b - 1) - r) / (2 * a), (-(b - 1) + r) / (2 * a)].filter(
    (k) => k >= axis - 1e-9,
  );
}

export const quadSelf = spec<A>({
  key: "quadratic-self-bijection-right-of-axis",
  format: "단답형",
  difficulty: "응용",
  title: "X 에서 X 로의 이차함수가 일대일대응이 되는 k(축의 오른쪽)",
  ability: "reasoning",
  plan: "일대일함수이려면 정의역이 축의 한쪽에 있어야 하므로 k 는 축 이상이고, 치역이 X 와 같으려면 f(k)=k 이다. 두 근 가운데 축의 왼쪽에 있는 것을 버린다.",
  why: "아래로 볼록한 이차함수는 축의 오른쪽에서만 증가한다. 그 구간의 치역은 왼쪽 끝의 함숫값부터이므로, X 에서 X 로의 일대일대응이면 왼쪽 끝 k 가 자기 자신에 대응한다.",
  concepts: [2],
  pre: [FUNC, QUAD],
  bundle: "이차함수의 일대일대응",
  prompt:
    "집합 $X=\\{x\\mid x\\ge k\\}$에 대하여 $X$에서 $X$로의 함수 $f(x)=@$가 일대일대응이 되도록 하는 상수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "이차항의 계수 1 ~ 4, 남는 근과 축의 거리 t 1 ~ 6(a=1 이면 2 ~ 6), 축 −2 ~ 2",
    when: "버리는 근이 축의 왼쪽에 있고, 답이 발문의 수와 같지 않으며 0 이 아니다. 계수의 절댓값이 30 이하이다.",
    branch: "버리는 근이 정수 / 분수",
    load: "계수의 절댓값 30 이하",
    each: () => {
      const out: A[] = [];
      for (const [a, ts] of [
        [1, [2, 3, 4, 5, 6]],
        [2, [1, 2, 3]],
        [3, [1, 2]],
        [4, [1]],
      ] as const)
        for (const t of ts)
          for (const h of [1, -1, 2, -2, 0]) out.push([a, t, h]);
      return out;
    },
    test: (a, t, h) => {
      const v = parts(a, t, h);
      const shown = v.coefs.map(Math.abs);
      return (
        (v.coefs.some((c) => Math.abs(c) > 30) && "계수가 큼") ||
        (!v.keep && "답이 0") ||
        (shown.includes(Math.abs(v.keep)) && "답이 발문에 보임") ||
        (!v.coefs[2] && "상수항이 0")
      );
    },
    twin: (...a) => a.join("|"),
    // 축을 옮기면(x 와 y 를 함께 옮기면) 같은 문항이다 — 이차항의 계수와 t 로 견준다.
    // x 와 y 를 함께 늘리면 (이차항의 계수)×(꼭짓점의 y좌표 − x좌표) = −at(at−1) 이 같은 문항끼리 겹친다(재검토 3).
    // 풀이의 이차방정식이 다르면 둘까지 둔다(총괄 결정) — at 가 같은 것을 a 와 t 의 대소로 둘로 가른다.
    // 둘째 짝도 정답이 같으면 겹친다(fix302d 4 — 75 · 77) — at 와 남는 근이 같은 것은 하나만.
    same: (a, t, h) => [
      `h2f2:quad-self:${a}|${t}`,
      `h2f2:quad-self-scale:${a * t}|${Math.sign(a - t)}`,
      `h2f2:quad-self-scale-answer:${a * t}|${h + t}`,
    ],
    count: 10,
    audit: (a, t, h) => {
      const v = parts(a, t, h);
      const text = polyText(v.coefs);
      const kept = solve(text);
      if (kept.length !== 1 || kept[0] !== v.keep)
        return "남는 근이 하나가 아님";
      // 직접 확인: f(k)=k 이고, k 부터 정수 점에서 증가하며 f(x)≥k
      const f = (x: number) => a * (x - h) ** 2 + v.m;
      if (f(v.keep) !== v.keep) return "f(k)≠k";
      for (let x = v.keep; x < v.keep + 6; x++)
        if (!(f(x + 1) > f(x))) return "증가하지 않음";
      // 버리는 근은 축의 왼쪽
      if (!(v.drop2 / a < h)) return "버리는 근이 축의 왼쪽이 아님";
      return false;
    },
  },
  make(a, t, h) {
    const v = parts(a, t, h);
    const eq = polyText([a, -(2 * a * h + 1), a * h * h + v.m], "k");
    const k1 = v.keep;
    /** (ck − r) 의 글(r=0 이면 «k») */
    const factor = (c: number, r: number) =>
      r
        ? `(${c === 1 ? "" : c}k${r > 0 ? "-" : "+"}${Math.abs(r)})`
        : c === 1
          ? "k"
          : `${c}k`;
    const second = factor(a, v.drop2);
    const dropText =
      a === 1
        ? `${v.drop2}`
        : v.drop2 % a === 0
          ? `${v.drop2 / a}`
          : `${v.drop2 < 0 ? "-" : ""}\\frac{${Math.abs(v.drop2)}}{${a}}`;
    return {
      branch:
        a === 1 || v.drop2 % a === 0 ? "버리는 근이 정수" : "버리는 근이 분수",
      slots: [polyText(v.coefs)],
      answer: `$${k1}$`,
      steps: [
        `${h ? `$f(x)=${vertexText(a, h, v.m)}$이므로 ` : ""}$y=f(x)$의 그래프는 축이 직선 $x=${h}$인 아래로 볼록한 포물선이다.`,
        `$k<${h}$이면 $X$에 축의 양쪽이 들어가 축에 대하여 대칭인 두 수의 함숫값이 같으므로 일대일함수가 아니다. 따라서 $k\\ge ${h}$이고, 이때 $f$는 $X$에서 증가한다.`,
        `$X$에서 증가하므로 치역은 $\\{y\\mid y\\ge f(k)\\}$이고, 이것이 공역 $X$와 같아야 하므로 $f(k)=k$이다.`,
        `$f(k)=k$에서 $${eq}=0$, $${factor(1, k1)}${second}=0$이므로 $k=${k1}$ 또는 $k=${dropText}$이다.`,
        `$k\\ge ${h}$이므로 $k=${dropText}$은 버리고, $k=${k1}$이다.`,
      ],
    };
  },
  check([e]) {
    // 인쇄된 이차식을 읽어 f(k)=k 를 풀고, 축의 오른쪽(축 이상)에 있는 근만 남긴다.
    const kept = solve(String(e));
    need(kept.length === 1, `남는 근이 ${kept.length}개`);
    need(Number.isInteger(kept[0]), "근이 정수가 아니다");
    return res(n(kept[0]!), []);
  },
});
