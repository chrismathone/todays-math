/**
 * 15-1 원과 만나는 · 만나지 않는 직선 고르기 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 «거리».
 *
 * 판단: 원의 방정식을 완전제곱식으로 고쳐 중심과 반지름을 읽고, 보기의 직선마다 중심과의 거리 d 를 반지름 r 과 견준다
 * (d < r 두 점 · d = r 접한다 · d > r 만나지 않는다). 제곱끼리 견주어 근호를 피한다.
 * 갈래: 만나지 않는 직선을 고름 / 서로 다른 두 점에서 만나는 직선을 고름.
 * 오답(직선 넷 — 그 실수대로 견주면 조건을 만족하는 것으로 보이지만 실제로는 아니다): 접하는 직선 · 거리에서 √(a² + b²) 로 나누지 않음
 * (만나지 않는 쪽) 또는 반지름의 제곱을 반지름으로 봄(두 점 쪽) · 중심의 부호를 반대로 · 완전제곱식에서 상수항의 부호를 잘못 옮김.
 * 보기가 직선이라 정답의 자리는 공용 코드가 돌린다(수가 아닌 보기).
 */
import { eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  dist2,
  ft,
  general,
  lineText,
  pick,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-which";
type L = readonly [number, number, number];
/** 갈래(0 만나지 않음 · 1 두 점) · 원 · 정답 직선 · 오답 직선 넷(접함 · 거리 · 중심 · 상수항의 차례) */
type Args = [br: number, h: number, k: number, R: number, ...lines: number[]];
const BRANCH = [
  "만나지 않는 직선을 고름",
  "서로 다른 두 점에서 만나는 직선을 고름",
] as const;

const DIRS: L[] = (
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
    [1, 2],
    [2, 1],
    [1, -2],
    [2, -1],
    [1, 3],
    [3, 1],
    [1, -3],
    [3, -1],
    [3, 4],
    [4, 3],
    [3, -4],
    [4, -3],
  ] as const
).map(([a, b]) => [a, b, 0] as const);

type Circle = { h: number; k: number; R: number; C: number };
/** 실수마다 «만나는 점의 개수»를 셈하는 규칙. 0 은 바른 규칙이다. */
const SLIP = ["", "tangent", "dist", "centre", "const"] as const;
type Slip = (typeof SLIP)[number];
/** 그 규칙으로 센 만나는 점의 개수 */
function count(c: Circle, [a, b, cc]: L, slip: Slip, br: number): number {
  const s = a * a + b * b;
  const sgn = slip === "centre" ? -1 : 1;
  const n0 = a * sgn * c.h + b * sgn * c.k + cc;
  let d2 = (n0 * n0) / s;
  let R = c.R;
  if (slip === "dist") {
    // 만나지 않는 쪽: √(a²+b²) 로 나누지 않음 · 두 점 쪽: 반지름의 제곱을 반지름으로(거리와 R 을 견줌 — 제곱끼리는 d² 과 R²)
    if (br === 0) d2 = n0 * n0;
    else R = c.R * c.R;
  }
  if (slip === "const") R = c.h * c.h + c.k * c.k + c.C;
  const diff = d2 - R;
  if (Math.abs(diff) < 1e-9) return slip === "tangent" ? (br ? 2 : 0) : 1;
  return diff < 0 ? 2 : 0;
}
/** 갈래의 조건(만나지 않음 · 두 점)을 만족하는가 */
const meets = (br: number, cnt: number) => (br ? cnt === 2 : cnt === 0);

const WHY: Record<
  Exclude<Slip, "">,
  (br: number, c: Circle, l: L) => string
> = {
  tangent: (br) =>
    br
      ? "중심과 직선 사이의 거리가 반지름의 길이와 같아 원에 접하는 직선도 서로 다른 두 점에서 만난다고 보았다."
      : "중심과 직선 사이의 거리가 반지름의 길이와 같아 원에 접하는 직선도 만나지 않는다고 보았다.",
  dist: (br, c, [a, b]) =>
    br
      ? `반지름의 길이를 $${c.R}$로 보아 중심과 직선 사이의 거리와 견주었다.`
      : `중심과 직선 사이의 거리를 구할 때 $${rootText(a * a + b * b)}$로 나누지 않았다.`,
  centre: (_br, c) =>
    `원의 중심을 $(${ft(-c.h)}, ${ft(-c.k)})$로 부호를 반대로 읽었다.`,
  const: (_br, c) =>
    `완전제곱식으로 고칠 때 상수항의 부호를 잘못 옮겨 반지름의 길이의 제곱을 $${ft(c.h * c.h + c.k * c.k + c.C)}$로 보았다.`,
};

const circleOf = (h: number, k: number, R: number): Circle => ({
  h,
  k,
  R,
  C: h * h + k * k - R,
});
const linesOf = (g: Args): L[] =>
  [0, 1, 2, 3, 4].map((i) => g.slice(4 + 3 * i, 7 + 3 * i) as unknown as L);

function bad(...g: Args): string | false {
  const [br, h, k, R] = g;
  const c = circleOf(h, k, R);
  const [A, B, C] = general(h, k, R);
  if ([A, B, C].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const ls = linesOf(g);
  if (new Set(ls.map((l) => `${l[0]}|${l[1]}`)).size !== 5)
    return "기울기가 같은 직선";
  if (ls.some((l) => Math.abs(l[2]) > 15)) return "상수항이 큼";
  // 바른 규칙으로는 정답만 조건을 만족한다
  const ok = ls.map((l) => meets(br, count(c, l, "", br)));
  if (!ok[0] || ok.slice(1).some(Boolean))
    return "조건을 만족하는 직선이 하나가 아님";
  // 오답마다 그 실수로는 조건을 만족하는 것으로 보인다
  for (let i = 1; i < 5; i++)
    if (!meets(br, count(c, ls[i]!, SLIP[i]!, br)))
      return `오답 ${SLIP[i]} 가 그 실수로도 안 골라짐`;
  if (count(c, ls[1]!, "", br) !== 1) return "접하는 직선이 아님";
  // 상수항 실수의 반지름의 제곱이 양수
  if (!(h * h + k * k + c.C > 0)) return "상수항 실수의 원이 없음";
  // 두 점 쪽에서 상수항 실수의 반지름의 제곱이 R² 이면 «반지름의 제곱을 반지름으로» 실수와 같은 견줌이 된다
  if (br === 1 && h * h + k * k + c.C === R * R) return "두 실수가 같은 견줌";
  return false;
}

/** 간단한 정수 섞기(유형 안 차례만 — 암호 해시가 필요 없다) */
const mix = (s: string) => {
  let x = 2166136261;
  for (const ch of s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0;
  return x;
};
const choose = <T>(list: readonly T[], seed: string): T | undefined =>
  list.length ? list[mix(seed) % list.length] : undefined;

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const out: Args[] = [];
    const circles = pick(
      span(-4, 4)
        .flatMap((h) =>
          span(-4, 4).flatMap((k) =>
            span(2, 30).map((R) => [h, k, R] as const),
          ),
        )
        .filter(([h, k, R]) => !usedBefore(h, k, R) && (h !== 0 || k !== 0)),
      `${KEY}:circle`,
      150,
    );
    const lines: L[] = DIRS.flatMap(([a, b]) =>
      span(-15, 15).map((c) => [a, b, c] as const),
    );
    for (const [h, k, R] of circles) {
      const c = circleOf(h, k, R);
      if (general(h, k, R).some((v) => Math.abs(v) > 30)) continue;
      for (const br of [0, 1]) {
        const by = (slip: Slip, want: (n: number) => boolean) =>
          lines.filter(
            (l) =>
              want(count(c, l, "", br)) && meets(br, count(c, l, slip, br)),
          );
        const right = lines.filter((l) => meets(br, count(c, l, "", br)));
        const tangent = lines.filter((l) => count(c, l, "", br) === 1);
        const notRight = (n: number) => !meets(br, n);
        const dist = by("dist", notRight).filter(
          (l) => count(c, l, "", br) !== 1,
        );
        const centre = by("centre", notRight).filter(
          (l) => count(c, l, "", br) !== 1,
        );
        const cons = by("const", notRight).filter(
          (l) => count(c, l, "", br) !== 1,
        );
        for (let t = 0; t < 2; t++) {
          const seed = `${KEY}:${h}|${k}|${R}|${br}|${t}`;
          const used = new Set<string>();
          const take = (list: L[], tag: string) => {
            const free = list.filter((l) => !used.has(`${l[0]}|${l[1]}`));
            const l = choose(free, `${seed}:${tag}`);
            if (l) used.add(`${l[0]}|${l[1]}`);
            return l;
          };
          const ls = [
            take(right, "r"),
            take(tangent, "t"),
            take(dist, "d"),
            take(centre, "c"),
            take(cons, "k"),
          ];
          if (ls.some((l) => !l)) continue;
          const a: Args = [br, h, k, R, ...ls.flatMap((l) => [...l!])];
          if (!bad(...a)) out.push(a);
        }
      }
    }
    // 갈래를 번갈아
    const lanes = [0, 1].map((br) => out.filter((a) => a[0] === br));
    const mixed: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) mixed.push(l[i]!);
    return mixed;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const cmpText = (d2: number, R: number) =>
  Math.abs(d2 - R) < 1e-9 ? "=" : d2 < R ? "<" : ">";
const sq = (v: number) => (v < 0 ? `(${v})^{2}` : `${v}^{2}`);
const d2Text = ([a, b, c]: L, h: number, k: number) => {
  const n0 = a * h + b * k + c;
  const s = a * a + b * b;
  return s === 1
    ? `$d^{2}=${sq(n0)}=${n0 * n0}$`
    : `$d^{2}=\\dfrac{${sq(n0)}}{${s}}=${ft((n0 * n0) / s)}$`;
};

export const whichLine = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "원과 만나는 직선 · 만나지 않는 직선",
  ability: "understanding",
  plan: "원의 방정식을 완전제곱식으로 고쳐 중심과 반지름을 읽고, 보기의 직선마다 중심과 직선 사이의 거리의 제곱을 반지름의 제곱과 견준다.",
  why: "원과 직선이 만나는 점의 개수는 중심과 직선 사이의 거리와 반지름의 길이의 크기로 정해진다 — 같으면 접하고, 작으면 두 점, 크면 만나지 않는다.",
  concepts: [1, 2],
  pre: [],
  bundle: "거리",
  prompt: [
    "원 $@$와 만나지 않는 직선은?",
    "원 $@$와 서로 다른 두 점에서 만나는 직선은?",
  ],
  args: [],
  more: {
    domain:
      "중심 -4 ~ 4 의 정수 좌표(원점 아님) · 반지름의 제곱 2 ~ 30 · 계수 30 이하 · 직선은 기울기가 서로 다른 다섯(상수항 15 이하) · 앞 차시가 쓴 원은 뺀다",
    when: "바른 견줌으로는 정답 직선만 조건을 만족하고, 오답 넷은 저마다의 실수로 견주면 조건을 만족한다(접하는 직선 하나가 든다).",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · 거리와 반지름의 비교",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 4).join("|"),
    same: (...a) => {
      const [br, h, k, R] = a;
      const [u, v] = [Math.abs(h), Math.abs(k)].sort((x, y) => x - y);
      return [`h2f15:which:${br}|${u}|${v}|${R}`];
    },
    count: 8,
    audit(...a) {
      const [br, h, k, R] = a;
      const p = readEq(circleText(h, k, R));
      const c = circleOf(p.h, p.k, p.r2);
      const ls = linesOf(a).map((l) => readLine(lineText(...l)));
      if (!meets(br, count(c, ls[0]!, "", br)))
        return "다시 읽은 정답이 조건을 만족하지 않는다";
      for (let i = 1; i < 5; i++) {
        if (meets(br, count(c, ls[i]!, "", br)))
          return `오답 ${SLIP[i]} 이 조건을 만족한다`;
        if (!meets(br, count(c, ls[i]!, SLIP[i]!, br)))
          return `오답 설명대로 견주어도 골라지지 않는다: ${SLIP[i]}`;
      }
      return false;
    },
    // 묶음의 바탕(거리를 바르게 구해 견줌)을 빼면 거리 실수의 직선
    drop: (...a) => `$${lineText(...linesOf(a)[2]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R] = g;
    const c = circleOf(h, k, R);
    const ls = linesOf(g);
    const wrong: Wrong[] = ls
      .slice(1)
      .map((l, i) => [
        `$${lineText(...l)}$`,
        WHY[SLIP[i + 1] as Exclude<Slip, "">](br, c, l),
      ]);
    const word = br ? "서로 다른 두 점에서 만나는" : "만나지 않는";
    // 해설의 차례는 직선의 글 차례(보기의 자리는 공용 코드가 정한다)
    const order = [...ls].sort((x, y) =>
      lineText(...x) < lineText(...y) ? -1 : 1,
    );
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: [circleText(h, k, R)],
      answer: `$${lineText(...ls[0]!)}$`,
      wrong,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $(${h}, ${k})$, 반지름의 길이는 $r=${rootText(R)}$이고 $r^{2}=${R}$이다.`,
        `중심과 직선 사이의 거리를 $d$라 하면 $d<r$일 때 서로 다른 두 점에서 만나고, $d=r$일 때 접하고, $d>r$일 때 만나지 않는다. $d\\ge0$, $r>0$이므로 $d^{2}$과 $r^{2}$을 견주어도 된다.`,
        order
          .map((l) => {
            const d2 = dist2(h, k, ...l);
            return `직선 $${lineText(...l)}$은 ${d2Text(l, h, k)}이므로 $d^{2}${cmpText(d2, R)}r^{2}$`;
          })
          .join(", ") + "이다.",
        `따라서 원과 ${word} 직선은 $${lineText(...ls[0]!)}$이다.`,
      ],
    });
  },
  check([circle], form, choices) {
    const p = readEq(String(circle));
    need(p.lead === 1, "이차항의 계수가 1 이 아닙니다.");
    const c = circleOf(p.h, p.k, p.r2);
    const ls = choices.map((t) => readLine(t.replace(/\$/g, "")));
    const hit = ls.flatMap((l, i) =>
      meets(form, count(c, l, "", form)) ? [i] : [],
    );
    need(hit.length === 1, "조건을 만족하는 직선이 하나가 아닙니다.");
    const l = ls[hit[0]!]!;
    const n0 = l[0] * p.h + l[1] * p.k + l[2];
    // 사실: 반지름의 제곱 · 정답 직선과 중심 사이의 거리의 제곱
    return res(choices[hit[0]!]!, [
      eq("r^{2}", num(Math.round(p.r2))),
      eq("d^{2}", num(n0 * n0, l[0] * l[0] + l[1] * l[1])),
    ]);
  },
});
