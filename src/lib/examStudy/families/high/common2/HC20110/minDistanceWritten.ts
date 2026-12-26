/**
 * 10-16 원 위의 점까지의 거리의 최소(과정) (심화상 · 서술형 · 그림 없음). 설계 §3 · 묶음 Z.
 *
 * 판단 하나: 문자 k 가 든 원(중심 (k, c), 반지름 R)과 정점 P 에 대하여 최솟값이 m(< R) 이 되는 경우는 둘이다 —
 * P 가 원의 밖이면 최솟값은 d − R 이라 d = R + m, P 가 원의 안이면 최솟값은 R − d 라 d = R − m(원 위이면 최솟값은 0).
 * 총괄 fix-110a ⑦ · ⑨: 여섯 문항 모두 m < R 로 두어 두 경우가 다 살게 한다((R−m)² > t² — 안쪽의 방정식도 실근 둘).
 * 그래서 (k−p)² + t² = (R+m)² 과 (k−p)² + t² = (R−m)² 의 네 근의 곱을 구한다.
 * 핵심 실수(`test` — 한 경우만 본 답이 정답과 다름): ① 밖의 경우만 봄 ② 안의 경우만 봄.
 * 검산은 인쇄된 원의 글에서 c · R² 을 다시 읽고, k 를 촘촘히 돌려 최솟값이 m 인 k 를 찾아 곱한다(풀이와 다른 길).
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, poly, rootText, scrub } from "./kit";

const KEY = "circle-min-distance-written";
/** 중심 (k, c) · 반지름 R · P(p, c+t) · 최솟값 m */
type Args = [c: number, R: number, p: number, t: number, m: number];
const BRANCH = ["P 가 중심의 자취와 같은 높이", "높이가 다름"] as const;

function tailText(c: number, R: number): string {
  const t = poly([
    [-2, "kx"],
    [-2 * c, "y"],
    [1, "k^{2}"],
    [c * c - R * R, ""],
  ]);
  return t.startsWith("-") ? t : `+${t}`;
}

function solve(...[, R, p, t, m]: Args) {
  // (k−p)² = D 의 두 근의 곱은 p² − D
  const D1 = (R + m) ** 2 - t * t;
  const D2 = (R - m) ** 2 - t * t;
  const out = p * p - D1;
  const inn = p * p - D2;
  return { D1, D2, out, inn, answer: out * inn, slips: [out, inn] };
}

function bad(...a: Args): string | false {
  const [c, R, p, t, m] = a;
  if (m >= R) return "최솟값이 반지름보다 작지 않음(안의 경우가 없다)";
  const s = solve(...a);
  if (s.D2 <= 0) return "안의 경우에 실근이 없음(두 경우가 다 살지 않는다)";
  if (!s.answer) return "답이 0";
  // 검토의 예(c = 3, r = 3, P(4, 2), 최솟값 1)는 밖의 곱이 1 이라 안의 경우만 본 곱 13 이 정답과 같아 여기서 빠진다
  if (s.slips.includes(s.answer)) return "한 경우만 본 값이 정답과 같다";
  if (!c) return "중심이 x축 위";
  if (Math.abs(p) > 5 || Math.abs(c + t) > 6) return "좌표가 큼";
  if (Math.abs(s.answer) > 400) return "곱이 큼";
  return false;
}

/**
 * 검토(fix-110a ⑦)대로 고친 여섯 조건(모두 최솟값 < 반지름 — 밖 · 안이 다 산다)으로 닫는다. 차시의 다른 유형을 고쳐도 다시 뽑히지 않게.
 */
const REVIEWED: Args[] = [
  [3, 3, 3, 0, 2],
  [-2, 4, 4, -1, 1],
  [-1, 3, 5, 0, 1],
  [1, 5, -3, 2, 1],
  [1, 5, 4, 0, 2],
  [2, 4, 4, 2, 1],
];

export const minDistanceWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "원 위의 점까지의 거리의 최솟값이 주어질 때(과정)",
  ability: "reasoning",
  plan: "원의 중심과 반지름을 k 로 나타내고, 정점이 원의 밖에 있는 경우(중심까지의 거리 = 반지름 + 최솟값)와 안에 있는 경우(중심까지의 거리 = 반지름 − 최솟값)를 나누어 k 의 방정식을 세운다.",
  why: "최솟값이 반지름보다 작으면 정점이 원의 밖에 있을 때와 안에 있을 때 모두 그 최솟값이 될 수 있다 — 한 경우만 보면 k 의 절반을 놓친다.",
  concepts: [2, 3],
  pre: [],
  bundle: "Z",
  prompt: `원 $x^{2}+y^{2}@=0$ 위의 점과 점 $\\mathrm{P}(@, @)$ 사이의 거리의 최솟값이 $@$가 되도록 하는 모든 실수 $k$의 값의 곱을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "중심 (k, c): c 는 0 이 아닌 -3 ~ 3, 반지름 2 ~ 5 · P 의 x좌표 -5 ~ 5, 중심의 y좌표와의 차 -3 ~ 3 · 최솟값 m 은 반지름보다 작은 1 ~ 4",
    when: "밖 · 안의 두 경우가 모두 실근 둘을 갖고((R−m)² > t²), 한 경우만 본 곱이 정답과 다르며 답이 0 이 아니다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 안 · 밖의 경우 나누기 · 이차방정식의 근과 계수의 관계 두 번",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (c, R, p, t, m) => [
      `h2f10:z16:${R}|${m}|${Math.abs(t)}|${Math.abs(p)}`,
    ],
    count: 6,
    audit(...a) {
      const [c, R, p, t, m] = a;
      const got = byText(tailText(c, R), p, c + t, m);
      return got !== solve(...a).answer && "k 를 돌려 찾은 값과 다르다";
    },
    // 묶음의 바탕(중심까지의 거리 ± r)에서 밖의 경우만 본 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [c, R, p, t, m] = a;
    const s = solve(...a);
    const q = c + t;
    const tl = tailText(c, R);
    const kIn = poly([
      [1, "k"],
      [-p, ""],
    ]);
    const quad = (v: number) =>
      poly([
        [1, "k^{2}"],
        [-2 * p, "k"],
        [v, ""],
      ]);
    const tSq = t ? `+${t * t}` : "";
    const [dO, dI] = [R + m, R - m];
    const paren = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));
    return scrub({
      branch: BRANCH[t === 0 ? 0 : 1],
      slots: [tl, p, q, m],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심과 반지름을 구하고, 점 $\\mathrm{P}$가 원의 밖에 있는 경우와 안에 있는 경우로 나누어 $k$의 방정식을 세운다.`,
        [
          `$x^{2}+y^{2}${tl}=0$을 완전제곱식으로 나타내면 $(x-k)^{2}+(y${c > 0 ? "-" : "+"}${Math.abs(c)})^{2}=${R * R}$이므로 중심은 $\\mathrm{C}(k, ${c})$, 반지름의 길이는 $r=${R}$이고, $d=\\overline{\\mathrm{CP}}$라 하면 $d^{2}=(${kIn})^{2}${tSq}$이다.`,
          `완전제곱식으로 바꾸었으나 중심이나 반지름 가운데 하나를 잘못 읽었다.`,
          `$x^{2}+y^{2}+Ax+By+C=0$에서 중심 $\\left(-\\dfrac{A}{2}, -\\dfrac{B}{2}\\right)$와 반지름을 바로 읽어도 된다.`,
          `상수항에서 $k^{2}$을 빼지 않아 반지름의 길이를 $k$의 식으로 잘못 놓았다.`,
          undefined,
          { evidence: "중심의 좌표와 반지름의 길이" },
        ],
        [
          `점 $\\mathrm{P}$가 원 위에 있으면 최솟값은 $0$이라 $${m}$이 될 수 없다. 원의 밖에 있으면 최솟값은 $d-${R}$이므로 $d-${R}=${m}$에서 $d=${dO}$이고, 원의 안에 있으면 최솟값은 $${R}-d$이므로 $${R}-d=${m}$에서 $d=${dI}$이다. $${dI}<${R}<${dO}$이므로 두 경우 모두 가능하다.`,
          `두 경우 가운데 하나만 다루었거나, 두 경우를 나누었으나 최솟값의 식을 잘못 세웠다.`,
          `최솟값이 $|d-${R}|$임을 쓰고 $|d-${R}|=${m}$에서 $d=${dO}$ 또는 $d=${dI}$를 얻어도 된다. 이때 $d=${dI}$가 양수여서 버리지 않는 까닭을 밝혀야 한다.`,
          `점 $\\mathrm{P}$가 원의 밖에 있다고만 보아 $d=${dO}$만 썼다.`,
          undefined,
          { evidence: "밖에 있는 경우와 안에 있는 경우의 중심까지의 거리" },
        ],
        [
          `$d=${dO}$이면 $(${kIn})^{2}${tSq}=${dO ** 2}$에서 $${quad(s.out)}=0$이고 $(${kIn})^{2}=${s.D1}>0$이므로 두 실근의 곱은 $${ft(s.out)}$이다. $d=${dI}$이면 $(${kIn})^{2}${tSq}=${dI ** 2}$에서 $${quad(s.inn)}=0$이고 $(${kIn})^{2}=${s.D2}>0$이므로 두 실근의 곱은 $${ft(s.inn)}$이다.`,
          `방정식을 세웠으나 실근을 갖는지 확인하지 않았거나 두 근의 곱을 구하는 데서 틀렸다.`,
          `네 근 $k=${ft(p)}\\pm${rootText(s.D1)}$, $k=${ft(p)}\\pm${rootText(s.D2)}$를 직접 구해 곱해도 된다.`,
          `$d=${dO}$에서 나온 두 근만 곱해 $${ft(s.out)}$을 얻었다.`,
          undefined,
          { evidence: "$k$에 대한 두 이차방정식" },
        ],
        `따라서 모든 실수 $k$의 값의 곱은 $${paren(s.out)}\\times${paren(s.inn)}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    const [tl, p, q, m] = [
      String(slots[0]),
      Number(slots[1]),
      Number(slots[2]),
      Number(slots[3]),
    ];
    const { c, R2 } = readTail(tl);
    const R = Math.sqrt(R2);
    const t = q - c;
    const quad = (d: number) =>
      E(
        poly([
          [1, "k^{2}"],
          [-2 * p, "k"],
          [p * p - (d * d - t * t), ""],
        ]),
      );
    return res(
      n(byText(tl, p, q, m)),
      [{ name: "r", value: n(R) }, E(`(x-k)^{2}+(y-(${c}))^{2}`)],
      [
        { name: "d", value: n(R + m) },
        { name: "d", value: n(R - m) },
      ],
      [quad(R + m), quad(R - m)],
    );
  },
});

/** 인쇄된 «−2kx+By+k²+C» 에서 중심의 y좌표 c 와 반지름의 제곱 */
function readTail(tl: string): { c: number; R2: number } {
  const s = tl.replace(/\s/g, "");
  const m = /^-2kx([+-]\d*)y\+k\^\{2\}([+-]\d+)?$/.exec(s);
  need(!!m, "원의 식을 읽을 수 없습니다.");
  const B = m![1] === "+" ? 1 : m![1] === "-" ? -1 : Number(m![1]);
  const C = m![2] ? Number(m![2]) : 0;
  const c = -B / 2;
  const R2 = c * c - C;
  need(R2 > 0, "원이 아닙니다.");
  return { c, R2 };
}

/** k 를 촘촘히 돌려 최솟값(|d − R|)이 m 인 k 를 찾아 곱한다 — 근은 이분법으로 다듬는다 */
function byText(tl: string, p: number, q: number, m: number): number {
  const { c, R2 } = readTail(tl);
  const R = Math.sqrt(R2);
  const f = (k: number) => Math.abs(Math.hypot(k - p, q - c) - R) - m;
  const roots: number[] = [];
  const step = 1 / 64;
  for (let k = -40; k < 40; k += step) {
    const [a, b] = [f(k), f(k + step)];
    if (a === 0) roots.push(k);
    else if (a * b < 0) {
      let [lo, hi] = [k, k + step];
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (f(lo) * f(mid) <= 0) hi = mid;
        else lo = mid;
      }
      roots.push((lo + hi) / 2);
    }
  }
  need(roots.length > 0, "그런 k 가 없습니다.");
  const prod = roots.reduce((x, y) => x * y, 1);
  const out = Math.round(prod);
  need(Math.abs(prod - out) < 1e-6, "곱이 정수가 아닙니다.");
  return out;
}
