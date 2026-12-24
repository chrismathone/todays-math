/**
 * 8-5 거리가 주어진 직선의 상수항 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «거리가 주어지면 두 경우». 판단 하나: |ax₁+by₁+k|=d√(a²+b²) 의 절댓값을 두 경우로 푼다.
 * 갈래: 두 값의 부호가 다름 / 같음.
 * 막을 오해: 절댓값의 한 부호만 풂(①) — 답은 늘 두 값이라 한 값만 적으면 틀린다(`drop`). 점을 넣은 값의 부호를 바꾼 k(점의
 * 부호를 잘못 읽음) · 제곱근을 빠뜨린 |ax₁+by₁+k|=d(a²+b²) 의 k 가 정답과 겹치지 않는다(`test`).
 * 같은 수: 법선의 방향과 d√(a²+b²) · |ax₁+by₁|(평행이동은 지우지 않는다 — 점이 원점이면 다른 문항이다). 8-13 과 함께 돌린다.
 */
import { res } from "../../check";
import { spec } from "../../spec";
import {
  DIST_NORMALS,
  dirKey,
  ft,
  orText,
  overRoot,
  pick,
  poly,
  rad,
  scrub,
  span,
  tidy,
} from "./kit";
import { lineOf, num, q, qints, qor, qtimesRoot } from "./read";

const KEY = "distance-constant";
/** 직선 ax+by+k=0, 점 (px, py), D = d√(a²+b²) */
type Args = [a: number, b: number, px: number, py: number, D: number];
const BRANCH = ["두 값의 부호가 다름", "두 값의 부호가 같음"] as const;

function solve(...[a, b, px, py, D]: Args) {
  const S = a * a + b * b;
  const d = overRoot(D, S);
  const u = a * px + b * py;
  const ks = [-u - D, -u + D];
  return { S, d, u, ks };
}
const sameSet = (p: readonly number[], r: readonly number[]) =>
  [...p].sort().join() === [...r].sort().join();

function bad(...a: Args): string | false {
  const [A, B, px, py, D] = a;
  const s = solve(...a);
  if (s.ks.some((k) => k === 0)) return "k 가 0 이 되는 값이 있다";
  if (!tidy(s.d)) return "거리의 꼴이 깔끔하지 않다";
  if (s.u === 0) return "점을 넣은 값이 0 이라 두 값이 부호만 다르다";
  if (s.ks.some((k) => Math.abs(k) > 25)) return "k 가 크다";
  // 점의 부호를 잘못 읽음 · 제곱근을 빠뜨림(D 대신 d·S)
  const flips = [
    [-px, py],
    [px, -py],
  ].map(([x, y]) => {
    const v = A * x + B * y;
    return [-v - D, -v + D];
  });
  if (flips.some((f) => sameSet(f, s.ks))) return "점의 부호를 잘못 읽어도 정답이다";
  if (px === py) return "점의 두 좌표가 같다";
  return false;
}

function* candidates(): Generator<Args> {
  const XY = span(-5, 5);
  for (const [a, b] of DIST_NORMALS) {
    const S = a * a + b * b;
    for (const D of span(1, 20)) {
      if (!tidy(overRoot(D, S))) continue;
      for (const px of XY) for (const py of XY) yield [a, b, px, py, D];
    }
  }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const mixed = (a: Args) => {
    const s = solve(...a);
    return s.ks[0] * s.ks[1] < 0;
  };
  return (pool = [
    ...pick(ok.filter(mixed), `${KEY}:다름`, 1500),
    ...pick(ok.filter((a) => !mixed(a)), `${KEY}:같음`, 1500),
  ]);
};

export const distanceConstant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "점과 직선 사이의 거리가 주어진 직선의 상수항",
  ability: "calculation",
  plan: "점과 직선 사이의 거리의 공식에 넣은 식에서 절댓값 안이 양수인 경우와 음수인 경우를 모두 풀어 상수의 두 값을 구한다.",
  why: "거리의 공식을 세운 뒤 절댓값을 두 경우로 푸는 한 번의 판단이다.",
  concepts: [1],
  pre: [],
  bundle: "거리가 주어지면 두 경우",
  prompt: `점 $(@, @)$과 직선 $@+k=0$ 사이의 거리가 $@$일 때, 상수 $k$의 값을 모두 구하시오.`,
  args: [],
  more: {
    domain:
      "법선은 a²+b² 가 2 · 5 · 10 · 13 · 25 · 169 인 서로소 정수, 점은 -5 ~ 5 의 정수, d√(a²+b²) 는 1 ~ 20 의 정수",
    when: "두 k 가 0 이 아니고, 점을 넣은 값이 0 이 아니다(두 값이 부호만 다르면 한 값의 부호를 바꾼 답이 정답과 같아진다).",
    branch: BRANCH.join(" / "),
    load: "k 의 절댓값 25 이하 · 거리는 p√s/t 꼴(t 는 10 이하)",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`ab:${dirKey([[a[0], a[1], 0]])}:${solve(...a).ks.join(",")}`],
    same: (...a) => {
      const s = solve(...a);
      return [`dc:${dirKey([[a[0], a[1], 0]])}:${Math.abs(s.u)}:${a[4]}`];
    },
    count: 8,
    drop: (...a) => `$k=${ft(solve(...a).ks[1])}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [A, B, px, py, D] = a;
    const s = solve(...a);
    const ab = poly([
      [A, "x"],
      [B, "y"],
    ]);
    const inner = poly([
      [s.u, ""],
      [1, "k"],
    ]);
    return scrub({
      branch: BRANCH[s.ks[0] * s.ks[1] < 0 ? 0 : 1],
      slots: [ft(px), ft(py), ab, rad(s.d)],
      answer: orText("k", s.ks),
      steps: [
        `점 $(${ft(px)}, ${ft(py)})$과 직선 $${ab}+k=0$ 사이의 거리는 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}$이므로 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}=${rad(s.d)}$, 곧 $|${inner}|=${D}$이다.`,
        `따라서 $${inner}=${D}$ 또는 $${inner}=${-D}$이므로 ${orText("k", s.ks)}이다.`,
      ],
    });
  },
  check([px, py, ab, d]) {
    const L = lineOf(ab);
    const [a, b] = qints([L[0], L[1], q(0)]);
    // 계수를 정수로 맞춘 배수만큼 d√S 도 맞춘다: |a'x₁+b'y₁+k'| = d√(a'²+b'²), k = k'·(L[0]/a')
    const scale = L[0].eq(q(0)) ? L[1].div(q(Number(b))) : L[0].div(q(Number(a)));
    const D = qtimesRoot(d, a * a + b * b).mul(scale);
    const u = L[0].mul(num(px)).add(L[1].mul(num(py)));
    return res(qor("k", [u.neg().sub(D), u.neg().add(D)]));
  },
});
