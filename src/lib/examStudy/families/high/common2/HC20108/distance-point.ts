/**
 * 8-6 거리가 주어진 점의 좌표 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «거리가 주어지면 두 경우». 8-5 와 주어진 것이 다르다(문자가 직선의 상수항이 아니라 점의 한 좌표 — 문자에 계수가 곱해져
 * 나눗셈이 든다). 판단 하나: |a·t+(나머지)|=d√(a²+b²) 를 두 경우로 풀어 t 를 구한다.
 * 갈래: 문자가 x좌표 / y좌표.
 * 막을 오해: 절댓값의 한 부호만 풂(`drop`). 상수항의 부호를 바꾼 직선 · 제곱근을 빠뜨림 · 문자에 곱해진 계수로 나누지 않음의
 * 답이 정답과 겹치지 않는다(`test`).
 * 같은 수: 법선의 방향 · 문자의 자리 · 두 값(평행이동은 지우지 않는다).
 */
import { res } from "../../check";
import { spec } from "../../spec";
import {
  DIST_NORMALS,
  denOf,
  dirKey,
  ft,
  lineText,
  orText,
  overRoot,
  pick,
  poly,
  rad,
  scrub,
  span,
  tidy,
  type Line,
} from "./kit";
import { lineOf, num, qints, qor, qtimesRoot } from "./read";

const KEY = "distance-point";
/** 직선 ax+by+c=0, 문자의 자리 at(0: x좌표 · 1: y좌표), 다른 좌표 w, D = d√(a²+b²) */
type Args = [a: number, b: number, c: number, at: number, w: number, D: number];
const BRANCH = ["문자가 x좌표", "문자가 y좌표"] as const;

function solve(...[a, b, c, at, w, D]: Args) {
  const S = a * a + b * b;
  const d = overRoot(D, S);
  const [p, r] = at ? [b, a * w + c] : [a, b * w + c]; // |p·t + r| = D
  const ts = [(-r - D) / p, (-r + D) / p].sort((u, v) => u - v);
  return { S, d, p, r, ts };
}
const sameSet = (u: readonly number[], v: readonly number[]) =>
  u.length === v.length && [...u].sort((x, y) => x - y).every((x, i) => Math.abs(x - [...v].sort((p, q) => p - q)[i]) < 1e-9);

function bad(...a: Args): string | false {
  const [A, B, C, at, w, D] = a;
  const s = solve(...a);
  if (!tidy(s.d)) return "거리의 꼴이 깔끔하지 않다";
  if (Math.abs(s.p) === 1) return "문자에 곱해진 계수가 1 이라 나눗셈이 없다";
  if (s.ts.some((t) => denOf(t) > 3 || Math.abs(t) > 12)) return "좌표가 깔끔하지 않다";
  if (s.r === 0) return "두 값이 부호만 다르다";
  if (s.ts.some((t) => t === 0)) return "좌표가 0 이 되는 값이 있다";
  // 상수항의 부호 · 제곱근을 빠뜨림(D 대신 d·S) · 계수로 나누지 않음
  const flipC = at ? A * w - C : B * w - C;
  const traps = [
    [-flipC - D, -flipC + D].map((v) => v / s.p),
    [-s.r - D, -s.r + D],
  ];
  if (traps.some((t) => sameSet(t, s.ts))) return "흔한 실수대로 풀어도 정답이다";
  return false;
}

function* candidates(): Generator<Args> {
  const C = span(-8, 8).filter((c) => c);
  for (const [a, b] of DIST_NORMALS) {
    const S = a * a + b * b;
    for (const D of span(1, 26)) {
      if (!tidy(overRoot(D, S))) continue;
      for (const c of C)
        for (const at of [0, 1])
          for (const w of span(-4, 4)) yield [a, b, c, at, w, D];
    }
  }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [0, 1].flatMap((k) =>
    pick(ok.filter((a) => a[3] === k), `${KEY}:${k}`, 1500),
  ));
};

export const distancePoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "점과 직선 사이의 거리가 주어진 점의 좌표",
  ability: "calculation",
  plan: "점의 좌표를 거리의 공식에 넣어 문자에 대한 절댓값의 식을 세우고, 절댓값 안이 양수인 경우와 음수인 경우를 모두 푼다.",
  why: "거리의 공식을 세운 뒤 절댓값을 두 경우로 푸는 한 번의 판단이다.",
  concepts: [1],
  pre: [],
  bundle: "거리가 주어지면 두 경우",
  prompt: [
    `점 $(a, @)$과 직선 $@=0$ 사이의 거리가 $@$일 때, $a$의 값을 모두 구하시오.`,
    `점 $(@, a)$와 직선 $@=0$ 사이의 거리가 $@$일 때, $a$의 값을 모두 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "법선은 a²+b² 가 2 · 5 · 10 · 13 · 25 · 169 인 서로소 정수, 상수항은 0 이 아닌 -8 ~ 8, 다른 좌표는 -4 ~ 4, d√(a²+b²) 는 1 ~ 26 의 정수",
    when: "문자에 곱해진 계수가 ±1 이 아니다. 두 값이 0 이 아니고 부호만 다르지 않다.",
    branch: BRANCH.join(" / "),
    load: "두 값은 분모 3 이하 · 절댓값 12 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`ab:${dirKey([[a[0], a[1], 0]])}:${a[3]}`, `t:${solve(...a).ts.join(",")}`],
    same: (...a) => {
      const s = solve(...a);
      return [`dp:${dirKey([[a[0], a[1], 0]])}:${Math.abs(s.p)}:${Math.abs(s.r)}:${a[5]}`];
    },
    count: 8,
    drop: (...a) => `$a=${ft(solve(...a).ts[1])}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [A, B, C, at, w, D] = a;
    const s = solve(...a);
    const L: Line = [A, B, C];
    const inner = poly([
      [s.p, "a"],
      [s.r, ""],
    ]);
    const pt = at ? `(${ft(w)}, a)` : `(a, ${ft(w)})`;
    return scrub({
      branch: BRANCH[at],
      form: at,
      slots: [ft(w), lineText(L), rad(s.d)],
      answer: orText("a", s.ts),
      steps: [
        `점 $${pt}$과 직선 $${lineText(L)}=0$ 사이의 거리는 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}$이므로 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}=${rad(s.d)}$, 곧 $|${inner}|=${D}$이다.`,
        `따라서 $${inner}=${D}$ 또는 $${inner}=${-D}$이므로 ${orText("a", s.ts)}이다.`,
      ],
    });
  },
  check([w, l, d], form) {
    const L = lineOf(l);
    const [a, b] = qints(L);
    const D = qtimesRoot(d, a * a + b * b);
    const [p, other] = form ? [L[1], L[0]] : [L[0], L[1]];
    const r = other.mul(num(w)).add(L[2]);
    return res(qor("a", [r.neg().sub(D).div(p), r.neg().add(D).div(p)]));
  },
});
