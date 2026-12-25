/**
 * 2-6 범위가 있을 때 PA²+PB² 의 최솟값이 주어진 값이 되는 상수의 모든 값 (심화상 · 단답형 · 그림 없음). 설계 §2 #38
 * (★ HC10212 · HC10206).
 *
 * 묶음 K «범위와 축의 위치». 2-4 · 2-5 에 더해지는 판단: 상수 k 에 따라 축이 움직이므로 축이 범위 안 · 왼쪽 · 오른쪽의 세
 * 경우마다 최솟값을 k 의 식으로 쓰고, 각 경우의 이차방정식의 근이 그 경우의 조건(축의 자리)을 지키는지 가려 버린다.
 * `drop` 은 축의 자리를 가리지 않고 세 방정식의 실근을 모두 더한 값이다.
 * 갈래: 값을 내는 경우가 «안 · 한 끝»(축이 범위 안인 경우와 왼쪽 · 오른쪽 가운데 하나) / «두 끝»(안의 근은 모두 버림).
 * 좌우 대칭이 같은 문항이라 «안 · 왼쪽» 과 «안 · 오른쪽» 은 한 갈래다.
 *
 * 같은 수: x 방향으로 옮김 · 좌우 대칭 · y좌표의 부호를 지운 «w = a2²+b2², 범위와 B 의 x좌표의 차, 최솟값» 을 열쇠로 쓴다.
 *
 * 재검토 HC20102a(고칠 흠 1 · 겹침): 89 는 범위가 B 의 x좌표를 가운데에 두어 범위를 보지 않고 (k+2)²=52 의 두 근을 더해도
 * 정답이었다 — 그 값을 거르는 견줌이 무리수 근의 합(떠도는 소수)을 정수와 글자 그대로 견주어 지나쳤다. 어림으로 견주고, 89 는
 * 범위를 B 의 x좌표에서 한쪽으로 치우친 꼴(B(1, −2), 0 ≤ t ≤ 5, 최솟값 70 — 처음 판의 수로는 거름을 지나는 범위가 없었다)로 바꾼다. 86 · 88 · 90 과 85 · 87 은 경우마다의 방정식과 근이 같은 꼴이라
 * 86 과 85 만 남긴다(뺀 자리는 채우지 않는다 — 3문항).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, minus, seg, wr } from "./kit";

const KEY = "range-min-constant";
/** A(k, a2), B(b, b2), 범위 p ≤ t ≤ q, 최솟값 m */
type Args = [
  a2: number,
  b: number,
  b2: number,
  p: number,
  q: number,
  m: number,
];
const BRANCH = ["안 · 한 끝", "두 끝"];
/** (v − c)² 의 글 — c 가 0 이면 괄호 없이 v² */
const sq = (v: string, c: number) =>
  c === 0 ? `${v}^2` : `(${minus(v, c)})^2`;

/** (k − c)² = v 의 실근(작은 것부터) */
const rootsOf = (c: number, v: number) =>
  v < 0 ? [] : v === 0 ? [c] : [c - Math.sqrt(v), c + Math.sqrt(v)];
/** √v 의 글: 정수면 그 수, 아니면 a√b 로 정리 */
function surd(v: number): string {
  const r = Math.round(Math.sqrt(v));
  if (r * r === v) return `${r}`;
  let out = 1;
  let rest = v;
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  return `${out === 1 ? "" : out}\\sqrt{${rest}}`;
}
/** (k − c)² = v 의 근의 글 — 정수면 그 수, 아니면 `c-a√b` · `c+a√b` */
const rootTexts = (c: number, v: number): string[] => {
  const s = surd(v);
  if (!s.includes("sqrt"))
    return v === 0 ? [`${c}`] : [`${c - Number(s)}`, `${c + Number(s)}`];
  return c === 0 ? [`-${s}`, s] : [`${c}-${s}`, `${c}+${s}`];
};

function parts(...x: Args) {
  const [a2, b, b2, p, q, m] = x;
  const w = a2 * a2 + b2 * b2;
  // 축 t = (k+b)/2 — 안: 2p−b ≤ k ≤ 2q−b · 왼쪽: k < 2p−b · 오른쪽: k > 2q−b
  const [lo, hi] = [2 * p - b, 2 * q - b];
  const vIn = 2 * (m - w);
  const vL = m - w - (p - b) ** 2;
  const vR = m - w - (q - b) ** 2;
  const rIn = rootsOf(b, vIn);
  const rL = rootsOf(p, vL);
  const rR = rootsOf(q, vR);
  const kIn = rIn.filter((k) => k >= lo && k <= hi);
  const kL = rL.filter((k) => k < lo);
  const kR = rR.filter((k) => k > hi);
  const all = [...kIn, ...kL, ...kR];
  const answer = all.reduce((s, k) => s + k, 0);
  return {
    w,
    lo,
    hi,
    vIn,
    vL,
    vR,
    rIn,
    rL,
    rR,
    kIn,
    kL,
    kR,
    all,
    answer,
    // 축의 자리를 가리지 않음
    loose: [...rIn, ...rL, ...rR].reduce((s, k) => s + k, 0),
    // 범위를 보지 않고 꼭짓점의 값만
    vertex: rIn.reduce((s, k) => s + k, 0),
  };
}

function bad(...x: Args): string | false {
  const [, , , p, q, m] = x;
  const c = parts(...x);
  if (q - p < 1 || q - p > 6) return "범위의 폭";
  if (m > 80) return "최솟값이 크다";
  const roots = [...c.rIn, ...c.rL, ...c.rR];
  // 버리는 근은 무리수여도 된다(정수와 견주어 버린다). 남는 근만 정수
  if (c.all.some((k) => Math.abs(k - Math.round(k)) > 1e-9))
    return "남는 근이 정수가 아니다";
  if (roots.some((k) => Math.abs(k - c.lo) < 1e-9 || Math.abs(k - c.hi) < 1e-9))
    return "축이 범위의 끝에 온다";
  // 버리는 무리수 근이 경계에 너무 가까우면 어림으로 가리기 어렵다
  if (roots.some((k) => Math.min(Math.abs(k - c.lo), Math.abs(k - c.hi)) < 0.2))
    return "근이 경계에 너무 가깝다";
  if (c.all.length < 2) return "값이 둘보다 적다";
  if (new Set(c.all).size !== c.all.length) return "같은 값이 겹친다";
  const cases = [c.kIn, c.kL, c.kR].filter((l) => l.length).length;
  if (cases < 2) return "값을 내는 경우가 하나다";
  if (c.kIn.length && c.kL.length && c.kR.length)
    return "세 경우가 다 값을 낸다";
  if (roots.length === c.all.length) return "버리는 근이 없다";
  if (c.rIn.length === 0) return "꼭짓점의 경우에 실근이 없다";
  const wrong = [
    c.loose,
    c.vertex,
    c.answer - (c.kL.length ? c.kL[0] : c.kR[0]),
  ];
  // 무리수 근의 합은 떠도는 소수라 어림으로 견준다(재검토 HC20102a 고칠 흠 1 — 89 가 이 탓으로 빠지지 않았다)
  if (wrong.some((v) => Math.abs(v - c.answer) < 1e-9))
    return "틀린 풀이의 값이 정답과 같다";
  if (c.all.includes(0)) return "값에 0 이 있다";
  return false;
}

function branchOf(...x: Args) {
  const c = parts(...x);
  return c.kIn.length ? 0 : 1;
}

function keyOf(...x: Args) {
  const [, b, , p, q, m] = x;
  const w = parts(...x).w;
  const [l, r] = [p - b, q - b];
  return `rmc:${w}:${[`${l},${r}`, `${-r},${-l}`].sort()[0]}:${m}`;
}

export const rangeMinConstant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "범위가 있을 때 거리의 제곱의 합의 최솟값이 주어지면 상수의 모든 값",
  ability: "reasoning",
  plan: "PA²+PB² 을 t 의 이차식으로 정리하여 축을 k 의 식으로 쓰고, 축이 범위 안 · 왼쪽 · 오른쪽인 세 경우마다 최솟값이 주어진 값이 되는 k 의 이차방정식을 풀어, 그 경우의 조건에 맞는 근만 모아 더한다.",
  why: "상수에 따라 축이 움직이므로 축의 자리로 경우를 나누고, 경우마다 얻은 근이 그 경우의 조건을 지키는지 가려 버리는 판단이 2-4 에 더해진다.",
  concepts: [1],
  pre: ["h1-02-12-c1", "h1-02-06-c1"],
  bundle: "범위와 축의 위치",
  prompt: `두 점 $${P("A")}(k, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}(t, 0)$에 대하여 $@\\le t\\le @$일 때, $${seg("PA")}^2+${seg("PB")}^2$의 최솟값이 $@$가 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain:
      "A, B 의 y좌표는 0 이 아닌 -3 ~ 3, B 의 x좌표는 -3 ~ 3 의 정수, 범위의 두 끝은 정수이고 폭은 1 ~ 6, 최솟값은 80 이하",
    when: "세 방정식의 근이 모두 정수이고 축이 범위의 끝에 오지 않으며, 값을 내는 경우가 둘, 버리는 근이 있다. 축의 자리를 가리지 않은 합 · 꼭짓점의 경우만 본 합 · 한 경우를 빠뜨린 합이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "최솟값 80 이하",
    each: (): Args[] => [
      [1, -1, 1, 0, 5, 52],
      [1, 3, 2, 3, 6, 30],
      [-1, 1, -2, 0, 5, 70],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => [keyOf(...x), `rmc-ans:${parts(...x).answer}`],
    same: (...x) => [keyOf(...x)],
    count: 8,
    drop: (...x) => `$${parts(...x).loose}$`,
    audit: (...x) => {
      const [a2, b, b2, p, q, m] = x;
      const c = parts(...x);
      // 다른 길: 찾은 k 마다 t 를 범위에서 촘촘히 움직여 최솟값이 m 인지, 버린 근은 m 이 아닌지 잰다
      const minAt = (k: number) => {
        let lo = Infinity;
        for (let i = 0; i <= 2000; i++) {
          const t = p + ((q - p) * i) / 2000;
          lo = Math.min(lo, (t - k) ** 2 + a2 * a2 + (t - b) ** 2 + b2 * b2);
        }
        return lo;
      };
      if (c.all.some((k) => Math.abs(minAt(k) - m) > 1e-3))
        return "찾은 값에서 최솟값이 다르다";
      const dropped = [...c.rIn, ...c.rL, ...c.rR].filter(
        (k) => !c.all.includes(k),
      );
      if (dropped.some((k) => Math.abs(minAt(k) - m) < 1e-3))
        return "버린 값에서도 최솟값이 맞다";
      return false;
    },
  },
  make(...x) {
    const [a2, b, b2, p, q, m] = x;
    const c = parts(...x);
    const sum2 = `${seg("PA")}^2+${seg("PB")}^2`;
    const kb = b === 0 ? "k" : `k${b > 0 ? "+" : "-"}${Math.abs(b)}`;
    const list = (ks: number[]) => ks.map((k) => `$k=${k}$`).join(", ");
    const solved = (
      head: string,
      at: number,
      v: number,
      keep: number[],
      cond: string,
    ) => {
      const eqText = `${head}=${v}$`;
      if (v < 0) return `${eqText}이고 실근이 없다.`;
      const texts = rootTexts(at, v);
      const got =
        texts.length === 1
          ? `$k=${texts[0]}$`
          : `$k=${texts[0]}$ 또는 $k=${texts[1]}$`;
      const kept = keep.length
        ? `${cond}을 만족하는 것은 ${list(keep)}이다.`
        : `${cond}을 만족하는 것은 없다.`;
      return `${eqText}에서 ${got}이고, ${kept}`;
    };
    const lo = c.lo;
    const hi = c.hi;
    return {
      branch: BRANCH[branchOf(...x)]!,
      slots: [a2, b, b2, p, q, m],
      answer: `$${c.answer}$`,
      steps: [
        `$${seg("PA")}^2=(t-k)^2+${a2 * a2}$, $${seg("PB")}^2=${sq("t", b)}+${b2 * b2}$이므로 $${sum2}=2\\left(t-\\dfrac{${kb}}{2}\\right)^2+\\dfrac{${sq("k", b)}}{2}+${c.w}$이다. 축은 $t=\\dfrac{${kb}}{2}$이다.`,
        `(i) 축이 범위 안, 곧 $${lo}\\le k\\le ${hi}$일 때 최솟값은 $\\dfrac{${sq("k", b)}}{2}+${c.w}=${m}$이다. ${solved(`$${sq("k", b)}`, b, c.vIn, c.kIn, `$${lo}\\le k\\le ${hi}$`)}`,
        `(ii) 축이 범위의 왼쪽, 곧 $k<${lo}$일 때 최솟값은 $t=${p}$일 때의 값 $${sq("k", p)}+${(p - b) ** 2 + c.w}=${m}$이다. ${solved(`$${sq("k", p)}`, p, c.vL, c.kL, `$k<${lo}$`)}`,
        `(iii) 축이 범위의 오른쪽, 곧 $k>${hi}$일 때 최솟값은 $t=${q}$일 때의 값 $${sq("k", q)}+${(q - b) ** 2 + c.w}=${m}$이다. ${solved(`$${sq("k", q)}`, q, c.vR, c.kR, `$k>${hi}$`)}`,
        `따라서 모든 $k$의 값의 합은 $${c.all.map((k, i) => (i === 0 ? `${k}` : `+${wr(k)}`)).join("")}=${c.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a2, b, b2, p, q, m] = slots.map(int);
    need(p < q, "범위가 거꾸로입니다.");
    // 다른 길: 선분 AB 의 중점 N((k+b)/2, (a2+b2)/2) 에 대하여 PA²+PB² = 2PN² + AB²/2.
    // 범위 안에서 N 의 x좌표에 가장 가까운 t 에서 최소이다. 경우마다 k 의 이차방정식 k² + Bk + C = 0 을 근의 공식으로 푼다.
    const half = ((a2 + b2) ** 2 + (a2 - b2) ** 2) / 2;
    const out: number[] = [];
    const solve = (B: number, C: number, ok: (k: number) => boolean) => {
      const D = B * B - 4 * C;
      if (D < 0) return;
      const ks =
        D === 0 ? [-B / 2] : [(-B - Math.sqrt(D)) / 2, (-B + Math.sqrt(D)) / 2];
      out.push(...ks.filter(ok));
    };
    // 안: 2PN² 의 최소는 0 — AB²/2 = ((k−b)² + (a2−b2)²)/2 이고 (a2+b2)²/2 를 더해 m: k² − 2bk + b² + 2half − 2m = 0
    solve(
      -2 * b,
      b * b + 2 * half - 2 * m,
      (k) => k >= 2 * p - b && k <= 2 * q - b,
    );
    // 끝 e 에서: ((2e−k−b)² + (k−b)²)/2 + half = m — 전개하면 k² − 2ek + (2e² − 2eb + b²) + half − m = 0
    for (const [e, ok] of [
      [p, (k: number) => k < 2 * p - b],
      [q, (k: number) => k > 2 * q - b],
    ] as const)
      solve(-2 * e, 2 * e * e - 2 * e * b + b * b + half - m, ok);
    const total = out.reduce((s, k) => s + k, 0);
    const near = Math.round(total);
    // 축이 범위의 끝에 오는 k(경우를 가르는 두 값)도 해설에 있어야 한다 — 범위의 끝을 바꾸면 이 값이 바뀐다
    return res(
      Math.abs(total - near) < 1e-9 ? near : total,
      n(2 * p - b),
      n(2 * q - b),
      ...out.map((k) => n(Math.round(k * 1e6) / 1e6)),
    );
  },
});
