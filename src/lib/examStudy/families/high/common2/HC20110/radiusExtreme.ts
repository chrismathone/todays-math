/**
 * 10-6 반지름이 가장 클 때 · 넓이가 가장 작을 때 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 W.
 *
 * 판단 하나: 완전제곱식으로 r² 을 문자 k 의 이차식으로 나타내고, 그 이차식을 다시 완전제곱식으로 바꾸어 꼭짓점에서 최대 · 최소를
 * 읽는다(공통수학1 이차함수 ★). 중심이 (k, sk+m)(s ≠ 0) 으로 두 좌표가 다 움직여 10-5 와 식이 다르다(총괄 ⑤).
 * r²(k) = L(k−p)²+M — 꼴 0 최대(L < 0), 꼴 1 최소(L > 0). M > 0 이라 최소의 넓이는 0 보다 크고, 최대가 되는 k 에서 r² > 0 이다(총괄 ⑤).
 * 묻는 것: 그때의 k 를 a, 넓이를 bπ 라 할 때 a+b.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 꼭짓점의 k 의 부호를 바꿈 ② x 의 완전제곱식에서 더한 k² 을 우변에
 * 더하지 않아 r² 의 이차식이 달라짐(그 식에 꼭짓점이 있을 때).
 * 검산은 인쇄된 식으로 완전제곱식의 두 변을 다시 세우고(`squared`), k 의 정수 값마다 r² 을 셈해 가장 큰 · 작은 값을 찾는다.
 */
import { n, need, put, res, val } from "../../check";
import { spec } from "../../spec";
import { ft, pick, poly, scrub, span, squared } from "./kit";

const KEY = "circle-radius-extreme";
/** 중심 (k, sk+m) · r² = L(k−p)²+M */
type Args = [s: number, m: number, L: number, p: number, M: number];
const BRANCH = ["반지름이 최대", "넓이가 최소"] as const;

function coefs(...[s, m, L, p, M]: Args) {
  // C(k) = (1+s²−L)k² + (2sm+2Lp)k + (m²−Lp²−M)
  return [1 + s * s - L, 2 * s * m + 2 * L * p, m * m - L * p * p - M] as const;
}
function tailText(...a: Args): string {
  const [s, m] = a;
  const [c2, c1, c0] = coefs(...a);
  const t = poly([
    [-2, "kx"],
    [-2 * s, "ky"],
    [-2 * m, "y"],
    [c2, "k^{2}"],
    [c1, "k"],
    [c0, ""],
  ]);
  return t.startsWith("-") ? t : `+${t}`;
}

function solve(...a: Args) {
  const [, , L, p, M] = a;
  const answer = p + M;
  const r2 = (k: number) => L * (k - p) ** 2 + M;
  const slips = [-p + r2(-p)];
  // ② 더한 k² 을 빠뜨린 r²: (L−1)k² − 2Lpk + Lp² + M — 이차식일 때 그 꼭짓점
  if (L - 1 !== 0) {
    const k2 = (2 * L * p) / (2 * (L - 1));
    slips.push(k2 + (L - 1) * k2 * k2 - 2 * L * p * k2 + L * p * p + M);
  }
  return { answer, slips, r2 };
}

function bad(...a: Args): string | false {
  const [s, m, , p] = a;
  const sol = solve(...a);
  const [c2] = coefs(...a);
  if (!s || !p) return "s 또는 p 가 0";
  if (!m) return "중심의 y좌표에 상수가 없음";
  if (c2 === 0) return "k² 의 항이 없음";
  if (sol.slips.some((v) => Math.abs(v - sol.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  if (!sol.answer) return "답이 0";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((mx) =>
    [true, false].map((neg) =>
      list.filter((a) => a[2] < 0 === mx && solve(...a).answer < 0 === neg),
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
      [-2, -1, 1, 2].flatMap((s) =>
        span(-3, 3).flatMap((m) =>
          [-2, -1, 1, 2].flatMap((L) =>
            span(-4, 4).flatMap((p) =>
              span(1, 12)
                .map((M): Args => [s, m, L, p, M])
                .filter((a) => !bad(...a)),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

export const radiusExtreme = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "반지름이 가장 클 때 · 넓이가 가장 작을 때",
  ability: "reasoning",
  plan: "완전제곱식으로 반지름의 제곱을 k 의 이차식으로 나타내고, 그 식을 다시 완전제곱식으로 바꾸어 최대 · 최소가 되는 k 와 그 값을 읽는다.",
  why: "원의 넓이는 반지름의 제곱에 π 를 곱한 것이다 — 반지름의 제곱을 k 의 이차함수로 보고 꼭짓점을 찾는다.",
  concepts: [2],
  pre: [],
  bundle: "W",
  prompt: [
    `방정식 $x^{2}+y^{2}@=0$이 나타내는 원의 반지름의 길이가 최대일 때의 $k$의 값을 $a$, 그때의 원의 넓이를 $b\\pi$라 할 때, $a+b$의 값을 구하시오.`,
    `방정식 $x^{2}+y^{2}@=0$이 나타내는 원의 넓이가 최소일 때의 $k$의 값을 $a$, 그때의 원의 넓이를 $b\\pi$라 할 때, $a+b$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심 (k, sk+m): s 는 ±1 · ±2, m 은 0 이 아닌 -3 ~ 3 · r² = L(k−p)²+M: L 은 ±1 · ±2, p 는 0 이 아닌 -4 ~ 4, M 은 1 ~ 12",
    when: "꼭짓점의 부호를 바꾼 값 · 더한 k² 을 빠뜨린 값이 정답과 다르고, 답이 0 이 아니다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 세 번(x · y · k)",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (s, m, L, p, M) => [
      `h2f10:extreme:${L}|${Math.abs(p)}|${M}|${Math.abs(s)}|${Math.abs(m)}`,
    ],
    count: 8,
    audit(...a) {
      // 다른 길: 인쇄된 식을 다시 세워 k 의 정수 값마다 r² 을 셈한다
      const got = brute(tailText(...a), a[2] < 0 ? 0 : 1);
      return got !== solve(...a).answer && "식을 다시 읽어 찾은 값과 다르다";
    },
    // 묶음의 바탕(r² > 0 · 완전제곱식)을 빼면 더한 k² 을 빠뜨린다 — 없으면 꼭짓점의 부호
    drop: (...a) => {
      const sl = solve(...a).slips;
      return `$${ft(sl[1] ?? sl[0]!)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [s, m, L, p, M] = a;
    const sol = solve(...a);
    const tail = tailText(...a);
    const yIn = poly([
      [1, "y"],
      [-s, "k"],
      [-m, ""],
    ]);
    const rhs = poly([
      [L, "k^{2}"],
      [-2 * L * p, "k"],
      [L * p * p + M, ""],
    ]);
    const vtx = `${L === -1 ? "-" : L === 1 ? "" : L}(k${p > 0 ? "-" : "+"}${Math.abs(p)})^{2}+${M}`;
    return scrub({
      branch: BRANCH[L < 0 ? 0 : 1],
      form: L < 0 ? 0 : 1,
      slots: [tail],
      answer: `$${ft(sol.answer)}$`,
      steps: [
        `$x^{2}+y^{2}${tail}=0$을 완전제곱식으로 나타내면 $(x-k)^{2}+(${yIn})^{2}=${rhs}$이다.`,
        `반지름의 길이의 제곱은 $${rhs}=${vtx}$이므로 ${L < 0 ? `$k=${p}$일 때 최댓값 $${M}$을 갖는다` : `$k=${p}$일 때 최솟값 $${M}$을 갖고, 이 값은 $0$보다 크므로 그때도 원이다`}.`,
        `따라서 $a=${p}$이고 그때의 넓이는 $${M}\\pi$이므로 $b=${M}$, $a+b=${ft(sol.answer)}$이다.`,
      ],
    });
  },
  check([slot], form) {
    const { lhs, rhs } = squared(String(slot));
    return res(n(brute(String(slot), form)), [lhs, rhs]);
  },
});

/** 인쇄된 식으로 다시 세운 r²(k) 를 정수 k 마다 셈해 가장 큰(꼴 0) · 작은(꼴 1) 값의 k 와 값을 더한다 */
function brute(tail: string, form: number): number {
  const { rhs } = squared(tail);
  let best: { k: number; v: number } | undefined;
  for (let k = -40; k <= 40; k++) {
    const r = val(put(rhs, "k", k));
    const v = Number(r.n) / Number(r.d);
    if (!best || (form === 0 ? v > best.v : v < best.v)) best = { k, v };
  }
  need(!!best && best.v > 0, "그때 원이 아닙니다.");
  need(best!.k > -40 && best!.k < 40, "꼭짓점이 범위 밖입니다.");
  need(Number.isInteger(best!.v), "넓이가 정수배가 아닙니다.");
  return best!.k + best!.v;
}
