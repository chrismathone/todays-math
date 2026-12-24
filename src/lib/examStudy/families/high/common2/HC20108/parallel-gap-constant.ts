/**
 * 8-13 평행한 두 직선 사이의 거리가 d 인 상수 (기본 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «평행한 두 직선». 8-12 와 묻는 것이 다르다(거리가 주어지고 상수항을 구한다 — 절댓값의 두 경우가 더해진다).
 * 판단: 계수를 맞춘 뒤 |c−k/t|=d√(a²+b²) 를 두 경우로 푼다.
 * 갈래: 계수가 같음 / 배수(계수를 맞춰야 한다).
 * 막을 오해: 절댓값의 한 부호만(`drop`) · 배수 갈래에서 계수를 맞추지 않음(④ — 그 답이 정답과 다르다, `test`).
 * 같은 수: 법선의 방향 · 첫 직선의 상수항 · d√(a²+b²) · 배수.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import {
  DIST_NORMALS,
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

const KEY = "parallel-gap-constant";
/** 첫 직선 ax+by+c=0, 둘째 직선 t(ax+by)+k=0, D = d√(a²+b²) */
type Args = [a: number, b: number, c: number, t: number, D: number];
const BRANCH = ["계수가 같음", "배수"] as const;

function solve(...[a, b, c, t, D]: Args) {
  const S = a * a + b * b;
  const d = overRoot(D, S);
  // |c − k/t| = D → k = t(c ∓ D)
  const ks = [t * (c - D), t * (c + D)].sort((u, v) => u - v);
  // 계수를 맞추지 않음: |c − k| = D
  const loose = [c - D, c + D];
  return { S, d, ks, loose };
}

function bad(...a: Args): string | false {
  const [, , c, t] = a;
  const s = solve(...a);
  if (!tidy(s.d)) return "거리의 꼴이 깔끔하지 않다";
  if (s.ks.some((k) => k === 0)) return "k 가 0 이 되면 직선이 원점을 지나 상수항이 없다";
  if (s.ks.some((k) => Math.abs(k) > 30)) return "k 가 크다";
  if (t !== 1 && s.loose.some((v) => s.ks.includes(v))) return "계수를 맞추지 않아도 정답의 값이 나온다";
  if (c === 0) return "첫 직선이 원점을 지난다";
  return false;
}

function* candidates(): Generator<Args> {
  for (const [a, b] of DIST_NORMALS) {
    const S = a * a + b * b;
    for (const D of span(1, 15)) {
      if (!tidy(overRoot(D, S))) continue;
      for (const c of span(-8, 8).filter((v) => v))
        for (const t of [1, 2, 3]) yield [a, b, c, t, D];
    }
  }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  return (pool = [
    ...pick(ok.filter((a) => a[3] === 1), `${KEY}:같음`, 1500),
    ...pick(ok.filter((a) => a[3] !== 1), `${KEY}:배수`, 1500),
  ]);
};

export const parallelGapConstant = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "평행한 두 직선 사이의 거리가 주어진 상수",
  ability: "calculation",
  plan: "두 직선의 x, y 의 계수를 같게 맞춘 뒤 상수항의 차의 절댓값으로 거리를 나타내고, 절댓값을 두 경우로 푼다.",
  why: "평행한 두 직선 사이의 거리의 식을 세운 뒤 절댓값을 두 경우로 푼다. 계수가 다르면 먼저 맞춘다.",
  concepts: [2],
  pre: [],
  bundle: "평행한 두 직선",
  prompt: `평행한 두 직선 $@=0$, $@+k=0$ 사이의 거리가 $@$일 때, 상수 $k$의 값을 모두 구하시오.`,
  args: [],
  more: {
    domain:
      "첫 직선의 법선은 a²+b² 가 2 · 5 · 10 · 13 · 25 · 169 인 서로소 정수, 상수항은 0 이 아닌 -8 ~ 8. 둘째 직선의 x, y 의 계수는 그 1 · 2 · 3 배, d√(a²+b²) 는 1 ~ 15",
    when: "두 k 가 0 이 아니다. 배수 갈래는 계수를 맞추지 않고 푼 값이 정답의 값과 겹치지 않는다.",
    branch: BRANCH.join(" / "),
    load: "k 의 절댓값 30 이하 · 거리는 p√s/t 꼴(t 는 10 이하)",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => [`ab:${dirKey([[a[0], a[1], 0]])}:${a[3]}`, `k:${solve(...a).ks.join(",")}`],
    same: (...a) => [`gk:${dirKey([[a[0], a[1], 0]])}:${Math.abs(a[2])}:${a[4]}:${a[3]}`],
    count: 8,
    drop: (...a) => `$k=${ft(solve(...a).ks[1])}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [A, B, c, t, D] = a;
    const s = solve(...a);
    const L1: Line = [A, B, c];
    const ab2 = poly([
      [t * A, "x"],
      [t * B, "y"],
    ]);
    const kt = t === 1 ? "k" : `\\dfrac{k}{${ft(t)}}`;
    const inner = `${ft(c)}-${t === 1 ? "k" : kt}`;
    const steps = [
      ...(t !== 1
        ? [
            `직선 $${ab2}+k=0$의 양변을 $${ft(t)}$로 나누면 $${poly([
              [A, "x"],
              [B, "y"],
            ])}+${kt}=0$이다.`,
          ]
        : []),
      `두 직선 사이의 거리는 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}$이므로 $\\dfrac{|${inner}|}{\\sqrt{${s.S}}}=${rad(s.d)}$, 곧 $|${inner}|=${D}$이다.`,
      `따라서 $${inner}=${D}$ 또는 $${inner}=${-D}$이므로 ${orText("k", s.ks)}이다.`,
    ];
    return scrub({
      branch: BRANCH[t === 1 ? 0 : 1],
      slots: [lineText(L1), ab2, rad(s.d)],
      answer: orText("k", s.ks),
      steps,
    });
  },
  check([l1, ab2, d]) {
    const L1 = lineOf(l1);
    const M = lineOf(`${ab2}+1`);
    need(M[0].mul(L1[1]).eq(M[1].mul(L1[0])), "두 직선이 평행하지 않습니다.");
    const t = M[0].div(L1[0].eq(num("0")) ? L1[1] : L1[0]);
    const [a, b] = qints(L1);
    const D = qtimesRoot(d, a * a + b * b);
    // 계수를 맞춘 둘째 직선의 상수항 k/t: |c − k/t| = D
    const c = L1[2];
    return res(qor("k", [c.sub(D).mul(t), c.add(D).mul(t)]));
  },
});
