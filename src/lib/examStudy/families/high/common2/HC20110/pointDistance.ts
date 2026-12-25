/**
 * 10-11 원 위의 점과 한 점 사이의 거리의 최대 · 최소 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 Z.
 *
 * 판단 하나: 정점 P 와 중심 C 사이의 거리 d 를 반지름 r 과 견주어 P 가 원의 밖(d > r)인지 안(d < r)인지 가린다.
 * 밖이면 최대 d+r · 최소 d−r, 안이면 최대 r+d · 최소 r−d. 묻는 것: 최댓값 M 과 최솟값 m 의 곱 Mm(= |d²−r²| — d 가 무리수여도 정수).
 * 총괄 ⑨: 안 · 밖을 가려야 답이 나온다 — 갈래 둘을 반씩 싣고, 안을 밖으로 본 값(부호가 바뀐 값)은 정답과 다르다.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 안 · 밖을 바꾸어 봄 ② 중심의 부호를 바꾸어 읽음 ③ 상수항의 부호를 바꾼 값을 반지름의 제곱으로 봄.
 * 검산은 인쇄된 원을 다시 읽어(`readCircle`) 중심 · 반지름의 제곱을 구하고 d² 과 견준다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  general,
  pick,
  pt,
  readCircle,
  scrub,
  span,
  standard,
  tail,
} from "./kit";
import { triKey } from "./threePoints";

const KEY = "circle-point-distance";
type Args = [h: number, k: number, r2: number, p: number, q: number];
const BRANCH = ["정점이 원 밖", "정점이 원 안"] as const;

/** 자연수의 양의 제곱근을 간단히 `2\sqrt{5}` · `3` */
function rootText(v: number): string {
  let [out, rest] = [1, v];
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  if (rest === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${rest}}`;
}

function solve(...[h, k, r2, p, q]: Args) {
  const D = (p - h) ** 2 + (q - k) ** 2;
  const inside = D < r2;
  const answer = Math.abs(D - r2);
  const C = general(h, k, r2)[2];
  const slips = [
    // ① 안 · 밖을 바꾸어 봄
    -answer,
    // ② 중심의 부호를 바꾸어 읽음
    (p + h) ** 2 + (q + k) ** 2 - r2,
    // ③ −C 를 반지름의 제곱으로 봄
    D + C,
  ];
  return { D, inside, answer, slips };
}

function bad(...a: Args): string | false {
  const [h, k, r2, p, q] = a;
  const s = solve(...a);
  if (!s.D) return "정점이 중심";
  if (s.D === r2) return "정점이 원 위";
  if (!h && !k) return "중심이 원점";
  if (!p && !q) return "정점이 원점";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if ([s.D, r2].every((v) => Number.isInteger(Math.sqrt(v))))
    return "거리 · 반지름이 다 정수(곱을 묻는 까닭이 없다)";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((inside) =>
    [true, false].map((rootR) =>
      list.filter(
        (a) =>
          solve(...a).inside === inside &&
          !Number.isInteger(Math.sqrt(a[2])) === rootR,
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
      span(-4, 4).flatMap((h) =>
        span(-4, 4).flatMap((k) =>
          [4, 9, 16, 25, 5, 8, 10, 13, 18, 20].flatMap((r2) =>
            span(-6, 6).flatMap((p) =>
              span(-6, 6)
                .map((q): Args => [h, k, r2, p, q])
                .filter((a) => !bad(...a)),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

const sq = (v: number) => (v < 0 ? `(${ft(v)})^{2}` : `${ft(v)}^{2}`);

export const pointDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원 위의 점과 한 점 사이의 거리의 최대 · 최소",
  ability: "reasoning",
  plan: "원의 중심 C 와 반지름 r 을 구하고, 정점 P 까지의 거리 d 를 r 과 견주어 P 가 원의 밖인지 안인지 가린 뒤 최댓값과 최솟값을 구한다.",
  why: "원 위의 점은 중심에서 r 만큼 떨어져 있다 — 직선 CP 위의 두 점에서 거리가 가장 크고 가장 작다. P 가 안에 있으면 최솟값은 r−d 이다.",
  concepts: [2, 3],
  pre: [],
  bundle: "Z",
  prompt: [
    `원 $x^{2}+y^{2}@=0$ 위의 점과 점 $\\mathrm{P}(@, @)$ 사이의 거리의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $Mm$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심은 원점이 아닌 -4 ~ 4 의 정수 좌표, 반지름의 제곱은 4 · 9 · 16 · 25 · 5 · 8 · 10 · 13 · 18 · 20, 정점은 원점이 아닌 -6 ~ 6 의 정수 좌표(중심 · 원 위가 아님)",
    when: "안 · 밖을 바꾼 값 · 중심의 부호를 바꾼 값 · 상수항을 반지름의 제곱으로 본 값이 정답과 다르고, 거리와 반지름 가운데 하나는 무리수다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 한 번 · 두 점 사이의 거리 · 안 · 밖 판단",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [h, k, r2, p, q] = a;
      return [triKey([[p, q]], h, k) + `|${r2}`, circleKey(h, k, r2)];
    },
    count: 10,
    audit(...a) {
      // 다른 길: 인쇄될 원을 다시 읽어 견준다
      const [h, k, r2, p, q] = a;
      const got = byText(tail(...general(h, k, r2)), p, q);
      return got !== solve(...a).answer && "원을 다시 읽어 구한 값과 다르다";
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r2, p, q] = a;
    const s = solve(...a);
    const t = tail(...general(h, k, r2));
    const R = rootText(r2);
    const d = rootText(s.D);
    const where = s.inside
      ? `$${ft(s.D)}<${ft(r2)}$이므로 점 $\\mathrm{P}$는 원의 안쪽에 있다`
      : `$${ft(s.D)}>${ft(r2)}$이므로 점 $\\mathrm{P}$는 원의 바깥쪽에 있다`;
    const [mx, mn] = s.inside
      ? [`${R}+${d}`, `${R}-${d}`]
      : [`${d}+${R}`, `${d}-${R}`];
    const last = s.inside ? `${ft(r2)}-${ft(s.D)}` : `${ft(s.D)}-${ft(r2)}`;
    return scrub({
      branch: BRANCH[s.inside ? 1 : 0],
      slots: [t, p, q],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `$x^{2}+y^{2}${t}=0$을 완전제곱식으로 나타내면 $${standard(h, k, r2)}$이므로 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이는 $${R}$이다.`,
        `$\\overline{\\mathrm{CP}}^{2}=${sq(p - h)}+${sq(q - k)}=${ft(s.D)}$이고, 반지름의 길이의 제곱과 견주면 ${where}.`,
        `원 위의 점과 점 $\\mathrm{P}$ 사이의 거리는 직선 $\\mathrm{CP}$ 위의 두 점에서 최대 · 최소이므로 $M=${mx}$, $m=${mn}$이다.`,
        `따라서 $Mm=(${mx})(${mn})=${last}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    const [t, p, q] = [String(slots[0]), Number(slots[1]), Number(slots[2])];
    const c = readCircle(`x^{2}+y^{2}${t}`);
    const [h, k, r2] = [c.a, c.b, c.r2].map((v) => Number(v.n) / Number(v.d));
    const D = (p - h!) ** 2 + (q - k!) ** 2;
    return res(n(byText(t, p, q)), [n(D), n(r2!)]);
  },
});

/** 인쇄된 원의 나머지 글과 정점으로 |d² − r²| */
function byText(t: string, p: number, q: number): number {
  const c = readCircle(`x^{2}+y^{2}${t}`);
  const [h, k, r2] = [c.a, c.b, c.r2].map((v) => Number(v.n) / Number(v.d));
  need(r2! > 0, "원이 아닙니다.");
  const D = (p - h!) ** 2 + (q - k!) ** 2;
  need(D !== r2 && D > 0, "정점이 원 위 또는 중심입니다.");
  return Math.abs(D - r2!);
}
