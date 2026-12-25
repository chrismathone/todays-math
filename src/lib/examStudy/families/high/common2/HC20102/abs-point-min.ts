/**
 * 2-9 점 P(|t|, t+c) 와 점 A 사이의 거리의 제곱의 최솟값 (심화중 · 객관식 · 그림 없음). 설계 §2.
 *
 * 판단: |t| 때문에 t ≥ 0 과 t < 0 의 두 경우로 나누면 PA² 은 경우마다 t 의 이차식이다. 경우마다 꼭짓점이 그 범위에 드는지
 * 읽고(들지 않으면 t=0 쪽 끝), 두 경우의 가장 작은 값을 견준다. 경우 나누기와 꼭짓점의 자리 읽기가 겹친다.
 * 갈래: 두 꼭짓점이 모두 범위 안(작은 쪽) / t<0 의 꼭짓점만 범위 안 / 두 꼭짓점이 모두 범위 밖(t=0 에서 최소).
 * t ≥ 0 의 꼭짓점의 값이 답인 짜임은 거른다 — |t| 를 t 로 읽은 풀이(P(t, t+c))도 같은 값을 내기 때문이다.
 * 막을 오해: |t| 를 t 로 읽음 · 한 경우만 봄 · 범위 밖 꼭짓점의 값을 씀 · t=0 의 값 · 완전제곱식에서 ½ 을 빠뜨림.
 *
 * 같은 수: 답과 풀이는 A 의 x좌표 a 와 d = c − b 만으로 정해진다(y 방향으로 옮긴 것은 같은 문항) — 열쇠는 (a, d).
 *
 * 재검토 HC20102a(고칠 흠 3 · 4): 여덟 문항 모두 t<0 인 경우만 보아도 정답이었다(P 의 y좌표의 상수가 A 의 y좌표보다 늘 컸다).
 * 49 · 50 을 상수가 A 의 y좌표보다 작은 «t ≥ 0 의 꼭짓점이 답» 갈래로 바꾼다 — 이 둘은 t<0 인 경우만 보면 틀린다. 이 갈래의
 * 답은 (a+d)²/2 라 이 범위에서는 2 · 8 뿐이고, 같은 답은 여덟 문항에 둘까지(48 · 53 이 이미 2 · 8)라 셋째는 넣지 못해 51 은 그대로 둔다.
 * 이 갈래에서는 |t| 를 t 로 읽어도 같은 값이 나온다(총괄 결정 4 로 받는다 — 여섯 문항은 거꾸로 t ≥ 0 만 보면 틀린다).
 * «½ 을 빠뜨림»은 최솟값 (a±d)²/2 에서 ½ 을 뺀 값이라 그 식으로 쓴다.
 * y 를 −y, t 를 −t 로 바꾸면 P(|t|, t+c) 는 P(|t|, t−c) 가 되어 d 의 부호만 바뀐 같은 문항이다(두 경우가 맞바뀐다) — 열쇠는
 * (a, |d|). 새 둘은 남긴 48 · 53 을 뒤집은 꼴이 아니다.
 */
import { eq, int, n, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, minus, quad, seg, square } from "./kit";

const KEY = "abs-point-min";
/** P(|t|, t+c), A(a, b) — c 는 양수 */
type Args = [c: number, a: number, b: number];
const BRANCH = [
  "두 꼭짓점이 모두 범위 안",
  "t<0 의 꼭짓점만 범위 안",
  "두 꼭짓점이 모두 범위 밖",
  "t≥0 의 꼭짓점이 답",
];

/** (t − v)² 의 글 — v 가 0 이면 t² */
const sqT = (v: number) => (v === 0 ? "t^2" : `(${minus("t", v)})^2`);

function parts(...[c, a, b]: Args) {
  const d = c - b;
  // t ≥ 0: (t−a)² + (t+d)² = 2t² − 2(a−d)t + a² + d² — 꼭짓점 t₁ = (a−d)/2, 그 값 (a+d)²/2
  // t < 0: (t+a)² + (t+d)² = 2t² + 2(a+d)t + a² + d² — 꼭짓점 t₂ = −(a+d)/2, 그 값 (a−d)²/2
  const t1 = (a - d) / 2;
  const t2 = -(a + d) / 2;
  const m1 = (a + d) ** 2 / 2;
  const m2 = (a - d) ** 2 / 2;
  const at0 = a * a + d * d;
  const in1 = t1 > 0;
  const in2 = t2 < 0;
  const low1 = in1 ? m1 : at0;
  const low2 = in2 ? m2 : at0;
  const answer = Math.min(low1, low2);
  // t ≥ 0 의 꼭짓점이 범위 안이고 그 값이 더 작으면(또는 t<0 의 꼭짓점이 범위 밖이면) 갈래 3
  const branch = in1 && in2 ? (m1 < m2 ? 3 : 0) : in2 ? 1 : !in1 ? 2 : 3;
  /** (a ± d) 의 글 */
  const pm = (sign: number) => `${a}${sign * d < 0 ? "-" : "+"}${Math.abs(d)}`;
  const f1 = (t: number) => (t - a) ** 2 + (t + d) ** 2;
  const slips: { v: number; why: string }[] = [
    {
      v: m1,
      why: `$|t|$를 $t$로 읽어 점 $${P("P")}(t, t+${c})$로 두고 꼭짓점 $t=${t1}$에서의 값 $${m1}$을 구했다.`,
    },
    {
      v: low1,
      why: `$t\\ge 0$인 경우만 보고 ${in1 ? `꼭짓점 $t=${t1}$에서의 값` : "$t=0$일 때의 값"} $${low1}$을 구했다.`,
    },
    {
      v: low2,
      why: `$t<0$인 경우만 보고 ${in2 ? `꼭짓점 $t=${t2}$에서의 값` : "$t=0$일 때의 값"} $${low2}$을 구했다.`,
    },
    {
      v: m2,
      why: `$t<0$인 경우의 꼭짓점 $t=${t2}$가 범위 밖인데 그 값 $${m2}$을 최솟값으로 보았다.`,
    },
    {
      v: m1,
      why: `$t\\ge 0$인 경우의 꼭짓점 $t=${t1}$가 범위 밖인데 그 값 $${m1}$을 최솟값으로 보았다.`,
    },
    { v: at0, why: `$t=0$일 때의 값 $${at0}$을 최솟값으로 보았다.` },
    {
      v: (a - d) ** 2,
      why: `$t<0$인 경우의 최솟값 $\\dfrac{(${pm(-1)})^2}{2}$에서 $\\dfrac{1}{2}$을 빠뜨려 $${(a - d) ** 2}$로 구했다.`,
    },
    {
      v: (a + d) ** 2,
      why: `$t\\ge 0$인 경우의 최솟값 $\\dfrac{(${pm(1)})^2}{2}$에서 $\\dfrac{1}{2}$을 빠뜨려 $${(a + d) ** 2}$로 구했다.`,
    },
    {
      v: f1(a - d),
      why: `$t\\ge 0$인 경우 이차항의 계수 $2$를 묶지 않고 꼭짓점을 $t=${a - d}$로 보아 그때의 값 $${f1(a - d)}$을 구했다.`,
    },
  ].filter((s) => {
    // 범위 밖 꼭짓점의 잘못은 그 꼭짓점이 실제로 범위 밖일 때만 · 한 경우만 본 잘못은 그 값이 따로 있을 때만
    if (s.why.includes("$t<0$인 경우의 꼭짓점")) return !in2;
    if (s.why.includes("$t\\ge 0$인 경우의 꼭짓점")) return !in1;
    return true;
  });
  return {
    d,
    t1,
    t2,
    m1,
    m2,
    at0,
    in1,
    in2,
    low1,
    low2,
    answer,
    branch,
    slips,
  };
}

const distinct = (...x: Args) => {
  const c = parts(...x);
  const seen = new Set<number>([c.answer]);
  return c.slips.filter(
    (s) =>
      Number.isInteger(s.v) && s.v > 0 && !seen.has(s.v) && !!seen.add(s.v),
  );
};

function bad(...x: Args): string | false {
  const [c, a, b] = x;
  const p = parts(...x);
  if (a === 0) return "A 가 y축 위에 있다";
  if ((a - p.d) % 2) return "꼭짓점이 정수가 아니다";
  if (p.t1 === 0 || p.t2 === 0) return "꼭짓점이 t=0 이다";
  if (p.branch === 0 && p.m1 === p.m2) return "두 꼭짓점의 값이 같다";
  // 갈래 3 은 P 의 y좌표의 상수가 A 의 y좌표보다 작은 것만(총괄 결정 4) — 나머지 갈래에서는 |t| 를 t 로 읽은 값을 거른다
  if (p.branch === 3) {
    if (c >= b)
      return "t ≥ 0 의 꼭짓점이 답인데 상수가 A 의 y좌표보다 작지 않다";
  } else if (p.answer === p.m1) return "|t| 를 t 로 읽은 값이 정답과 같다";
  if (p.answer > 60) return "최솟값이 크다";
  if ([c, a, b].map(Math.abs).includes(p.answer))
    return "답이 발문에 있는 수다";
  const dd = distinct(...x);
  if (dd.length < 4) return "서로 다른 오답이 넷이 안 된다";
  // 두 꼭짓점의 값을 견주는 갈래(0 · 3)는 정답이 모든 값 가운데 가장 작아 작은 오답이 없을 수 있다
  if (!dd.some((s) => s.v < p.answer) && p.branch !== 0 && p.branch !== 3)
    return "정답보다 작은 오답이 없다";
  return false;
}

export const absPointMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "좌표에 절댓값이 든 점과 한 점 사이의 거리의 제곱의 최솟값",
  ability: "reasoning",
  plan: "t 의 부호로 두 경우를 나누어 PA² 을 경우마다 t 의 이차식으로 정리하고, 꼭짓점이 그 범위에 드는지 읽어 경우마다 가장 작은 값을 구한 뒤 둘을 견준다.",
  why: "좌표의 절댓값 때문에 경우를 나누고, 경우마다 꼭짓점이 범위 안인지 가려야 최솟값이 정해진다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "좌표에 절댓값이 든 점",
  prompt: `실수 $t$에 대하여 두 점 $${P("A")}(@, @)$, $${P("P")}(|t|, t+@)$가 있다. $${seg("PA")}^2$의 최솟값은?`,
  args: [],
  more: {
    domain: "c 는 1 ~ 5, A(a, b) 의 a 는 0 이 아닌 -6 ~ 6, b 는 -6 ~ 6 의 정수",
    when: "꼭짓점이 정수이고 t=0 이 아니다. t ≥ 0 의 꼭짓점의 값이 답이면 거른다(|t| 를 t 로 읽은 풀이와 같다). 서로 다른 오답이 넷 이상이다.",
    branch: BRANCH.join(" / "),
    load: "최솟값 60 이하",
    // 재검토 HC20102a 로 고정 — 49 · 50 자리에 «t≥0 의 꼭짓점이 답» 둘
    each: (): Args[] => [
      [4, -3, 3],
      [4, -3, -3],
      [1, 4, -1],
      [3, 5, 6],
      [1, 6, 3],
      [2, -6, -2],
      [3, -1, -4],
      [2, 5, 1],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => [`apm:${x[1]}:${Math.abs(parts(...x).d)}`],
    same: (...x) => [`apm:${x[1]}:${Math.abs(parts(...x).d)}`],
    count: 8,
    audit: (...x) => {
      const [c, a, b] = x;
      const p = parts(...x);
      // 다른 길: t 를 촘촘히 움직여 PA² 을 바로 잰다
      let lo = Infinity;
      for (let i = -4000; i <= 4000; i++) {
        const t = i / 100;
        lo = Math.min(lo, (Math.abs(t) - a) ** 2 + (t + c - b) ** 2);
      }
      return Math.abs(lo - p.answer) < 1e-9
        ? false
        : "촘촘히 잰 최솟값이 다르다";
    },
  },
  make(...x) {
    const [c, a, b] = x;
    const p = parts(...x);
    const { d, t1, t2, m1, m2, at0 } = p;
    const PA = `${seg("PA")}^2`;
    const one = p.in1
      ? `꼭짓점 $t=${t1}$는 $t\\ge 0$을 만족하므로 이 경우의 최솟값은 $${m1}$이다.`
      : `꼭짓점 $t=${t1}$는 $t\\ge 0$을 만족하지 않으므로 이 경우에는 $t=0$일 때 최솟값 $${at0}$을 가진다.`;
    const two = p.in2
      ? `꼭짓점 $t=${t2}$는 $t<0$을 만족하므로 이 경우의 최솟값은 $${m2}$이다.`
      : `꼭짓점 $t=${t2}$는 $t<0$을 만족하지 않으므로 이 경우의 $${PA}$은 $t=0$일 때의 값 $${at0}$보다 크다.`;
    const close =
      p.branch === 0 || (p.branch === 3 && p.in2)
        ? `두 경우의 최솟값 $${m1}$, $${m2}$ 가운데 작은 것은 $${p.answer}$이다.`
        : p.branch === 1
          ? `$t\\ge 0$일 때의 가장 작은 값 $${at0}$과 $t<0$일 때의 최솟값 $${m2}$ 가운데 작은 것은 $${p.answer}$이다.`
          : p.branch === 3
            ? `$t\\ge 0$일 때의 최솟값 $${m1}$과 $t<0$일 때의 값은 모두 $${at0}$보다 크므로 작은 것은 $${p.answer}$이다.`
            : `두 경우 모두 $t=0$에 가까울수록 작아지므로 $t=0$일 때 최솟값 $${at0}$을 가진다.`;
    const wrong: Wrong[] = distinct(...x).map((s) => [s.v, s.why]);
    const item = {
      branch: BRANCH[p.branch]!,
      slots: [a, b, c],
      answer: `$${p.answer}$`,
      steps: [
        `$t\\ge 0$이면 $${P("P")}(t, t+${c})$이고, $t<0$이면 $${P("P")}(-t, t+${c})$이다.`,
        `(i) $t\\ge 0$일 때 $${PA}=${sqT(a)}+${sqT(-d)}=${quad("t", 2, -2 * (a - d), at0)}=${square("t", 2, t1, m1)}$이다. ${one}`,
        `(ii) $t<0$일 때 $${PA}=${sqT(-a)}+${sqT(-d)}=${quad("t", 2, 2 * (a + d), at0)}=${square("t", 2, t2, m2)}$이다. ${two}`,
        close,
        `따라서 $${PA}$의 최솟값은 $${p.answer}$이다.`,
      ],
      wrong,
    };
    return aim(item, seat(x));
  },
  check(slots) {
    const [a, b, c] = slots.map(int);
    // 다른 길: 점 P 는 t ≥ 0 이면 (t, t+c), t < 0 이면 (−t, t+c) 이다. 두 반직선 위의 정수 · 반정수 점을 모두 잰다
    // (꼭짓점은 정수이고, 끝점은 (0, c) 이다).
    let lo = Infinity;
    let at = 0;
    for (let i = -200; i <= 200; i++) {
      const t = i / 2;
      const v = (Math.abs(t) - a) ** 2 + (t + c - b) ** 2;
      if (v < lo) [lo, at] = [v, t];
    }
    return res(n(lo), [eq("t", n(at))]);
  },
});
