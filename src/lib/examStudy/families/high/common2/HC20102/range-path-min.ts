/**
 * 2-8 범위가 있는 x축 위의 점 P(p, 0) 와 y축 위의 점 Q(0, q) 에 대한 AP²+PQ²+QB² 의 최솟값 (심화상 · 객관식 · 그림 없음).
 * 설계 §2(★ HC10212 · HC10213).
 *
 * 묶음 L «x축과 y축 위의 두 점»(2-7 에 더해지는 판단): 합이 p 만의 이차식과 q 만의 이차식으로 나뉜 뒤, 두 식마다 꼭짓점이
 * 주어진 범위 안인지 따로 읽고, 범위 밖이면 꼭짓점에 가까운 끝에서 가장 작다. 두 범위를 따로 읽는 판단이 둘이다.
 * 갈래: 두 꼭짓점이 모두 범위 밖 / 하나만 범위 밖(다른 하나는 범위 안).
 * 막을 오해: 범위를 보지 않음(`drop`) · 먼 끝을 잡음 · 2 를 묶지 않아 꼭짓점을 p=a₁, q=b₂ 로 봄 · PQ² 을 빠뜨림 ·
 * 한 범위만 봄. 오답은 그 잘못을 끝까지 한 값이고, 정답보다 작은 값(범위를 보지 않은 값)이 늘 있다.
 *
 * 같은 수: 축 대칭(좌표와 범위의 부호를 함께) · y=x 대칭(두 점과 두 범위를 맞바꿈)을 지운 열쇠.
 */
import { eq, int, n, res } from "../../check";
import { aim, seat } from "../../more";
import { lastSound, spec, type Wrong } from "../../spec";
import { P, pick, quad, seg, sqOf, square } from "./kit";

const KEY = "range-path-min";
/** A(a1, a2), B(b1, b2), pl ≤ p ≤ ph, ql ≤ q ≤ qh — a1, b2 는 짝수(꼭짓점이 정수) */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  pl: number,
  ph: number,
  ql: number,
  qh: number,
];
const BRANCH = ["두 꼭짓점이 모두 범위 밖", "꼭짓점 하나만 범위 밖"];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const far = (v: number, lo: number, hi: number) =>
  Math.abs(v - lo) > Math.abs(v - hi) ? lo : hi;

function parts(...x: Args) {
  const [a1, a2, b1, b2, pl, ph, ql, qh] = x;
  const f = (p: number, q: number) =>
    (p - a1) ** 2 + a2 * a2 + p * p + q * q + b1 * b1 + (q - b2) ** 2;
  const pv = a1 / 2;
  const qv = b2 / 2;
  const ps = clamp(pv, pl, ph);
  const qs = clamp(qv, ql, qh);
  const pOut = ps !== pv;
  const qOut = qs !== qv;
  const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  const m0 = f(pv, qv);
  const answer = f(ps, qs);
  const pf = pOut ? far(pv, pl, ph) : ps;
  const qf = qOut ? far(qv, ql, qh) : qs;
  const at = (p: number, q: number) =>
    `$p=${p}$, $q=${q}$에서의 값 $${f(p, q)}$`;
  const [pa, qa] = [clamp(a1, pl, ph), clamp(b2, ql, qh)];
  const noPQ = (pa - a1) ** 2 + a2 * a2 + b1 * b1 + (qa - b2) ** 2;
  const half = (ps - pv) ** 2 + (qs - qv) ** 2 + m0;
  const slips: { v: number; why: string }[] = [
    // 정답보다 작은 잘못
    {
      v: m0,
      why: `범위를 보지 않고 꼭짓점 ${at(pv, qv)}을 최솟값으로 보았다. ${pOut ? `$p=${pv}$` : `$q=${qv}$`}는 범위 밖이다.`,
    },
    {
      v: half,
      why: `$p=${ps}$, $q=${qs}$는 바르게 골랐으나 완전제곱식의 계수 $2$를 빠뜨려 $${[
        ps - pv,
        qs - qv,
      ]
        .filter((d) => d !== 0)
        .map((d) => `${d * d}`)
        .join("+")}+${m0}=${half}$로 구했다.`,
    },
    {
      v: f(ps, qs) - a2 * a2 - b1 * b1,
      why: `$${seg("AP")}^2$에서 $${a2 * a2}$, $${seg("QB")}^2$에서 $${b1 * b1}$을 빠뜨리고 $p=${ps}$, $q=${qs}$에서 재어 $${f(ps, qs) - a2 * a2 - b1 * b1}$로 구했다.`,
    },
    {
      v: noPQ,
      why: `$${seg("PQ")}^2$을 빠뜨려 $${seg("AP")}^2+${seg("QB")}^2$만 범위에서 가장 작게 하여 $p=${pa}$, $q=${qa}$에서의 값 $${noPQ}$로 구했다.`,
    },
    ...(pOut && qOut
      ? [
          {
            v: f(ps, qv),
            why: `$p$의 범위만 보고 $q$는 꼭짓점 $q=${qv}$에 두어 ${at(ps, qv)}으로 구했다. $q=${qv}$는 범위 밖이다.`,
          },
          {
            v: f(pv, qs),
            why: `$q$의 범위만 보고 $p$는 꼭짓점 $p=${pv}$에 두어 ${at(pv, qs)}으로 구했다. $p=${pv}$는 범위 밖이다.`,
          },
        ]
      : []),
    // 정답보다 큰 잘못
    {
      v: f(pa, qa),
      why: `이차항의 계수 $2$를 묶지 않고 꼭짓점을 $p=${a1}$, $q=${b2}$로 보아, 범위에서 그에 가장 가까운 ${at(pa, qa)}으로 구했다.`,
    },
    ...(pOut
      ? [
          {
            v: f(pf, qs),
            why: `$p$의 범위에서 꼭짓점에서 먼 끝을 잡아 ${at(pf, qs)}으로 구했다.`,
          },
        ]
      : []),
    ...(qOut
      ? [
          {
            v: f(ps, qf),
            why: `$q$의 범위에서 꼭짓점에서 먼 끝을 잡아 ${at(ps, qf)}으로 구했다.`,
          },
        ]
      : []),
    ...(pOut && qOut
      ? [
          {
            v: f(pf, qf),
            why: `두 범위에서 모두 꼭짓점에서 먼 끝을 잡아 ${at(pf, qf)}으로 구했다.`,
          },
        ]
      : []),
    ...(!pOut
      ? [pl, ph].map((e) => ({
          v: f(e, qs),
          why: `꼭짓점 $p=${pv}$가 범위 안인데 범위의 끝 $p=${e}$에서 가장 작다고 보아 ${at(e, qs)}으로 구했다.`,
        }))
      : []),
    ...(!qOut
      ? [ql, qh].map((e) => ({
          v: f(ps, e),
          why: `꼭짓점 $q=${qv}$가 범위 안인데 범위의 끝 $q=${e}$에서 가장 작다고 보아 ${at(ps, e)}으로 구했다.`,
        }))
      : []),
  ];
  return { f, pv, qv, ps, qs, pOut, qOut, K, m0, answer, slips };
}

const distinct = (...x: Args) => {
  const c = parts(...x);
  const seen = new Set<number>([c.answer]);
  return c.slips.filter(
    (s) =>
      s.why &&
      Number.isInteger(s.v) &&
      s.v > 0 &&
      !seen.has(s.v) &&
      !!seen.add(s.v),
  );
};

function bad(...x: Args): string | false {
  const [a1, a2, b1, b2, pl, ph, ql, qh] = x;
  const c = parts(...x);
  if (a1 % 2 || b2 % 2) return "꼭짓점이 정수가 아니다";
  if ([a1, a2, b1, b2].includes(0)) return "점이 축 위에 있다";
  if (ph - pl < 2 || qh - ql < 2 || ph - pl > 5 || qh - ql > 5)
    return "범위의 폭";
  if (!c.pOut && !c.qOut) return "두 꼭짓점이 모두 범위 안이다";
  // 꼭짓점이 범위의 끝에 오거나 끝에 너무 가까우면 어느 쪽인지 읽는 판단이 흐려진다
  for (const [v, lo, hi] of [
    [c.pv, pl, ph],
    [c.qv, ql, qh],
  ] as const)
    if (
      Math.min(Math.abs(v - lo), Math.abs(v - hi)) < (v > lo && v < hi ? 2 : 1)
    )
      return "꼭짓점이 범위의 끝에 가깝다";
  if (c.answer > 99) return "최솟값이 크다";
  if (x.map(Math.abs).includes(c.answer)) return "답이 발문에 있는 수다";
  const d = distinct(...x);
  if (d.length < 4) return "서로 다른 오답이 넷이 안 된다";
  if (
    d.filter((s) => s.v < c.answer).length < 3 ||
    d.filter((s) => s.v > c.answer).length < 3
  )
    return "정답보다 작고 큰 오답이 셋씩 있지 않다";
  return false;
}

function keyOf(...x: Args) {
  const [a1, a2, b1, b2, pl, ph, ql, qh] = x;
  const forms: string[] = [];
  // 축 대칭: x → −x 는 a1, b1, p 의 범위의 부호를 · y → −y 는 a2, b2, q 의 범위의 부호를 바꾼다
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      const pr = sx > 0 ? [pl, ph] : [-ph, -pl];
      const qr = sy > 0 ? [ql, qh] : [-qh, -ql];
      const one = [sx * a1, sy * a2, sx * b1, sy * b2, ...pr, ...qr];
      // y=x 대칭: A(a1, a2), B(b1, b2) → A(b2, b1), B(a2, a1) 이고 p 와 q 의 범위가 맞바뀐다
      const two = [
        one[3],
        one[2],
        one[1],
        one[0],
        one[6],
        one[7],
        one[4],
        one[5],
      ];
      forms.push(one.join(","), two.join(","));
    }
  return `rpm:${forms.sort()[0]}`;
}

export const rangePathMin = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화상",
  title:
    "범위가 있는 x축 위의 점과 y축 위의 점을 지나는 거리의 제곱의 합의 최솟값",
  ability: "reasoning",
  plan: "세 거리의 제곱의 합을 p 만의 이차식과 q 만의 이차식으로 나누고, 두 식마다 꼭짓점이 주어진 범위 안인지 읽어 범위 밖이면 꼭짓점에 가까운 끝을 잡은 뒤, 두 값에서 합을 구한다.",
  why: "두 문자의 범위를 따로 읽어 꼭짓점이 범위 밖이면 가까운 끝에서 가장 작다는 판단이 2-7 에 더해진다.",
  concepts: [1],
  pre: ["h1-02-12-c1", "h1-02-13-c2"],
  bundle: "x축과 y축 위의 두 점",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}(p, 0)$, $y$축 위의 점 $${P("Q")}(0, q)$에 대하여 $@\\le p\\le @$, $@\\le q\\le @$일 때, $${seg("AP")}^2+${seg("PQ")}^2+${seg("QB")}^2$의 최솟값은?`,
  args: [],
  more: {
    domain:
      "a₁, b₂ 는 0 이 아닌 짝수 -6 ~ 6, a₂, b₁ 은 0 이 아닌 -4 ~ 4, 범위의 끝은 -5 ~ 5 의 정수이고 폭은 1 ~ 5",
    when: "꼭짓점 가운데 적어도 하나가 범위 밖이고, 두 꼭짓점이 범위의 끝에서 1 이상 떨어진다. 다섯 보기가 서로 다르고 정답보다 작은 오답과 큰 오답이 있다. 정답은 발문에 없는 수다.",
    branch: BRANCH.join(" / "),
    load: "최솟값 99 이하",
    each: () => {
      const E2 = [-6, -4, -2, 2, 4, 6];
      const R = [-4, -3, -2, -1, 1, 2, 3, 4];
      const out: Args[] = [];
      for (const a1 of E2)
        for (const a2 of R)
          for (const b1 of R)
            for (const b2 of E2)
              for (let pl = -5; pl <= 4; pl++)
                for (let ph = pl + 1; ph <= Math.min(5, pl + 5); ph++)
                  for (let ql = -5; ql <= 4; ql++)
                    for (let qh = ql + 1; qh <= Math.min(5, ql + 5); qh++) {
                      const x: Args = [a1, a2, b1, b2, pl, ph, ql, qh];
                      if (!bad(...x)) out.push(x);
                    }
      return pick(out, KEY);
    },
    test: (...x) => bad(...x),
    twin: (...x) => [keyOf(...x)],
    same: (...x) => [keyOf(...x)],
    count: 8,
    // 묶음의 바탕(2-7)만 하고 범위를 읽지 않은 값
    drop: (...x) => `$${parts(...x).m0}$`,
    audit: (...x) => {
      const [, , , , pl, ph, ql, qh] = x;
      const c = parts(...x);
      // 다른 길: 범위 안의 p, q 를 촘촘히 움직여 잰다
      let lo = Infinity;
      for (let i = 0; i <= 200; i++)
        for (let j = 0; j <= 200; j++)
          lo = Math.min(
            lo,
            c.f(pl + ((ph - pl) * i) / 200, ql + ((qh - ql) * j) / 200),
          );
      return Math.abs(lo - c.answer) < 1e-9
        ? false
        : "촘촘히 잰 최솟값이 다르다";
    },
  },
  make(...x) {
    const [a1, a2, b1, b2, pl, ph, ql, qh] = x;
    const c = parts(...x);
    const sum = `${seg("AP")}^2+${seg("PQ")}^2+${seg("QB")}^2`;
    const wide = `${quad("p", 2, -2 * a1, 0)}+${quad("q", 2, -2 * b2, c.K)}`;
    const narrow = `${square("p", 2, c.pv, 0)}+${square("q", 2, c.qv, c.m0)}`;
    const eun = (t: number) => (lastSound(`${t}`) ? "은" : "는");
    const read = (
      v: string,
      top: number,
      lo: number,
      hi: number,
      at: number,
    ) =>
      top === at
        ? `꼭짓점 $${v}=${top}$${eun(top)} 범위의 두 끝 $${v}=${lo}$, $${v}=${hi}$ 사이에 있으므로 $${v}$에 관한 식은 $${v}=${top}$일 때 가장 작다.`
        : `꼭짓점 $${v}=${top}$${eun(top)} 범위의 두 끝 $${v}=${lo}$, $${v}=${hi}$보다 ${top < lo ? "작으므로" : "크므로"} $${v}$에 관한 식은 꼭짓점에 가까운 끝 $${v}=${at}$일 때 가장 작다.`;
    const wrong: Wrong[] = distinct(...x).map((s) => [s.v, s.why]);
    const item = {
      branch: BRANCH[c.pOut && c.qOut ? 0 : 1]!,
      slots: [a1, a2, b1, b2, pl, ph, ql, qh],
      answer: `$${c.answer}$`,
      steps: [
        `$${sum}=(${p1(a1)})^2+${a2 * a2}+p^2+q^2+${b1 * b1}+(${q1(b2)})^2=${wide}=${narrow}$이다.`,
        read("p", c.pv, pl, ph, c.ps),
        read("q", c.qv, ql, qh, c.qs),
        `두 식은 서로 관계없이 정해지므로 $p=${c.ps}$, $q=${c.qs}$일 때 합이 가장 작고, 그 값은 $${valueAt(c.ps, c.pv, c.qs, c.qv, c.m0)}=${c.answer}$이다.`,
        `따라서 최솟값은 $${c.answer}$이다.`,
      ],
      wrong,
    };
    return aim(item, seat(x));
  },
  check(slots) {
    const [a1, a2, b1, b2, pl, ph, ql, qh] = slots.map(int);
    // 다른 길: 범위의 정수 · 반정수 점을 모두 재어 가장 작은 값을 고른다(꼭짓점은 정수이므로 이 안에 있다)
    let lo = Infinity;
    for (let p = 2 * pl; p <= 2 * ph; p++)
      for (let q = 2 * ql; q <= 2 * qh; q++) {
        const [u, v] = [p / 2, q / 2];
        lo = Math.min(
          lo,
          (u - a1) ** 2 + a2 * a2 + u * u + v * v + b1 * b1 + (v - b2) ** 2,
        );
      }
    // 범위의 네 끝은 해설에 그대로 있어야 한다 — 범위를 바꾸는 변조를 잡는다
    return res(n(lo), [
      eq("p", n(pl)),
      eq("p", n(ph)),
      eq("q", n(ql)),
      eq("q", n(qh)),
    ]);
  },
});

/**
 * 완전제곱식에 고른 p, q 를 넣은 값의 글 `2(p₀−p_v)²+2(q₀−q_v)²+m₀`. 범위 안(차 0)인 항은 쓰지 않고, 차가 ±1 이면 `2` 로
 * 쓴다(«0의 제곱» · «1의 제곱»을 지면에 두지 않는다).
 */
function valueAt(
  ps: number,
  pv: number,
  qs: number,
  qv: number,
  m0: number,
): string {
  const terms = [ps - pv, qs - qv]
    .filter((d) => d !== 0)
    .map((d) => (Math.abs(d) === 1 ? "2" : `2\\times ${sqOf(d)}`));
  return [...terms, `${m0}`].join("+");
}
/** p − a₁ · q − b₂ 의 글 */
const p1 = (a1: number) => (a1 > 0 ? `p-${a1}` : `p+${-a1}`);
const q1 = (b2: number) => (b2 > 0 ? `q-${b2}` : `q+${-b2}`);
