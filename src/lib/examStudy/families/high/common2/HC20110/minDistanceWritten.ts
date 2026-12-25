/**
 * 10-16 원 위의 점까지의 거리의 최소(과정) (심화상 · 서술형 · 그림 없음). 설계 §3 · 묶음 Z.
 *
 * 판단 하나: 문자 k 가 든 원(중심 (k, c), 반지름 R)과 정점 P 에 대하여 최솟값이 m(> R) 이 되려면 P 가 원의 밖이어야 한다 —
 * P 가 안이면 최솟값은 R − d ≤ R < m 이라 될 수 없다. 그래서 d = R + m 만 남고 (k−p)² + t² = (R+m)² 의 두 근의 곱을 구한다.
 * 총괄 ⑨: 문자의 범위(안 · 밖)를 건너뛰면 틀리는 문항만 싣는다 — |d − R| = m 으로 놓아 d = m − R 까지 넣으면 실근 둘이 더 생긴다
 * ((m−R)² > t²). 그 넷의 곱은 정답과 다르다.
 * 핵심 실수(`test`): ① 안 · 밖을 가리지 않음(근 넷의 곱) ② 최솟값을 d + R 로 봄.
 * 검산은 인쇄된 원의 글에서 c · R² 을 다시 읽고, k 를 촘촘히 돌려 최솟값이 m 인 k 를 찾아 곱한다(풀이와 다른 길).
 */
import { E, n, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, pick, poly, scrub, span } from "./kit";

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
  const D1 = (R + m) ** 2 - t * t;
  const D2 = (m - R) ** 2 - t * t;
  const answer = p * p - D1;
  const slips = [
    // ① 안 · 밖을 가리지 않음: 근 넷의 곱
    answer * (p * p - D2),
    // ② 최솟값을 d + R 로: d = m − R 만
    p * p - D2,
  ];
  return { D1, D2, answer, slips };
}

function bad(...a: Args): string | false {
  const [c, R, p, t, m] = a;
  if (m <= R) return "최솟값이 반지름보다 크지 않음";
  const s = solve(...a);
  if (s.D2 <= 0) return "범위를 건너뛰어도 근이 더 생기지 않음(총괄 ⑨)";
  if (!s.answer) return "답이 0";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if (!c) return "중심이 x축 위";
  if (Math.abs(p) > 5 || Math.abs(c + t) > 6) return "좌표가 큼";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((flat) =>
    [true, false].map((neg) =>
      list.filter(
        (a) => (a[3] === 0) === flat && solve(...a).answer < 0 === neg,
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      [-3, -2, -1, 1, 2, 3].flatMap((c) =>
        [1, 2, 3].flatMap((R) =>
          span(-5, 5).flatMap((p) =>
            span(-3, 3).flatMap((t) =>
              span(2, 7)
                .map((m): Args => [c, R, p, t, m])
                .filter((a) => !bad(...a)),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

export const minDistanceWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "원 위의 점까지의 거리의 최솟값이 주어질 때(과정)",
  ability: "reasoning",
  plan: "원의 중심과 반지름을 k 로 나타내고, 최솟값이 반지름보다 크므로 정점이 원의 밖에 있어야 함을 밝힌 뒤, 중심까지의 거리 = 반지름 + 최솟값 에서 k 의 방정식을 세운다.",
  why: "정점이 원 안에 있으면 최솟값은 반지름에서 중심까지의 거리를 뺀 값이라 반지름보다 클 수 없다 — 이 경우를 지우지 않으면 없는 k 가 섞인다.",
  concepts: [2, 3],
  pre: [],
  bundle: "Z",
  prompt: `원 $x^{2}+y^{2}@=0$ 위의 점과 점 $\\mathrm{P}(@, @)$ 사이의 거리의 최솟값이 $@$가 되도록 하는 모든 실수 $k$의 값의 곱을 구하는 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "중심 (k, c): c 는 0 이 아닌 -3 ~ 3, 반지름 1 ~ 3 · P 의 x좌표 -5 ~ 5, 중심의 y좌표와의 차 -3 ~ 3 · 최솟값 m 은 반지름보다 큰 2 ~ 7",
    when: "안 · 밖을 가리지 않으면 실근이 둘 더 생기고((m−R)² > t²), 그 넷의 곱 · 최솟값을 d+R 로 본 값이 정답과 다르며 답이 0 이 아니다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 안 · 밖의 경우 나누기 · 이차방정식의 근과 계수의 관계",
    each: all,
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
    // 묶음의 바탕(중심까지의 거리 ± r)에서 안 · 밖을 가리지 않은 값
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
    const quad = poly([
      [1, "k^{2}"],
      [-2 * p, "k"],
      [s.answer, ""],
    ]);
    const tSq = t ? `+${t * t}` : "";
    return scrub({
      branch: BRANCH[t === 0 ? 0 : 1],
      slots: [tl, p, q, m],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심과 반지름을 구하고, 최솟값이 반지름보다 크다는 데서 점 $\\mathrm{P}$의 자리를 정한 뒤 $k$의 방정식을 세운다.`,
        [
          `$x^{2}+y^{2}${tl}=0$을 완전제곱식으로 나타내면 $(x-k)^{2}+(y${c > 0 ? "-" : "+"}${Math.abs(c)})^{2}=${R * R}$이므로 중심은 $\\mathrm{C}(k, ${c})$, 반지름의 길이는 $r=${R}$이고, $d=\\overline{\\mathrm{CP}}$라 하면 $d^{2}=(${kIn})^{2}${tSq}$이다.`,
          `완전제곱식으로 바꾸었으나 중심이나 반지름 가운데 하나를 잘못 읽었다.`,
          `$x^{2}+y^{2}+Ax+By+C=0$에서 중심 $\\left(-\\dfrac{A}{2}, -\\dfrac{B}{2}\\right)$와 반지름을 바로 읽어도 된다.`,
          `상수항에서 $k^{2}$을 빼지 않아 반지름의 길이를 $k$의 식으로 잘못 놓았다.`,
          undefined,
          { evidence: "중심의 좌표와 반지름의 길이" },
        ],
        [
          `점 $\\mathrm{P}$가 원의 안에 있으면 최솟값은 $${R}-d\\le ${R}$이라 $${m}$이 될 수 없으므로 점 $\\mathrm{P}$는 원의 밖에 있고, 최솟값은 $d-${R}=${m}$에서 $d=${R + m}$이다.`,
          `원의 밖에 있는 경우만 다루었으나 안에 있는 경우가 왜 안 되는지 밝히지 않았다.`,
          `최솟값이 $|d-${R}|$임을 쓰고 $d=${m - R}$인 경우를 따로 넣어 보아 최솟값이 $${m}$이 아님을 확인해도 된다.`,
          `$|d-${R}|=${m}$으로 놓아 $d=${m - R}$인 경우까지 답에 넣었다.`,
          undefined,
          { evidence: "점 $\\mathrm{P}$가 원의 밖에 있어야 하는 까닭" },
        ],
        [
          `$(${kIn})^{2}${tSq}=${(R + m) ** 2}$을 정리하면 $${quad}=0$이고, $(${kIn})^{2}=${s.D1}>0$이므로 서로 다른 두 실근을 갖는다. 두 근의 곱은 $${ft(s.answer)}$이다.`,
          `방정식을 세웠으나 정리하거나 두 근의 곱을 구하는 데서 틀렸다.`,
          `두 근 $k=${ft(p)}\\pm\\sqrt{${s.D1}}$를 직접 구해 곱해도 된다.`,
          `$d=${m - R}$에서 나온 근까지 곱해 $${ft(s.slips[0]!)}$를 얻었다.`,
          undefined,
          { evidence: "$k$에 대한 이차방정식" },
        ],
        `따라서 모든 실수 $k$의 값의 곱은 $${ft(s.answer)}$이다.`,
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
    const D1 = (R + m) ** 2 - t * t;
    return res(
      n(byText(tl, p, q, m)),
      [{ name: "r", value: n(R) }, E(`(x-k)^{2}+(y-(${c}))^{2}`)],
      [{ name: "d", value: n(R + m) }],
      [
        E(
          poly([
            [1, "k^{2}"],
            [-2 * p, "k"],
            [p * p - D1, ""],
          ]),
        ),
      ],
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
