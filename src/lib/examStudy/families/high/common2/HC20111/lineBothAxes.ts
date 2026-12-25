/**
 * 11-8 중심이 직선 위에 있고 두 축에 접하는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «두 축과 직선».
 *
 * 판단: 두 축에 접하면 중심 (a, b) 에서 |a| = |b| = r — b = a 또는 b = −a 의 두 경우를 직선 px + qy = c 와 연립한다.
 * (p + q)a = c · (p − q)a = c. c ≠ 0 이라 원점(반지름 0)은 나오지 않는다(총괄 답 ⑥ — 원점을 지나는 직선은 싣지 않는다).
 * 기울기가 ±1 이면 한 경우에는 직선과 만나지 않아 중심이 없다(총괄 답 ⑥ 의 «따로 본다» — 그 직선은 열쇠 하나라 한 문항).
 * 묻는 것: 모든 원의 중심의 y좌표의 합. 설계는 «넓이의 합»이었으나 넓이는 x · y 의 부호를 바꾼 직선에서도 같아
 * 변조 시험(«발문의 수가 다 쓰인다»)을 못 지난다 — 부호가 살아 있는 y좌표의 합으로 바꿨다(보고에 적는다).
 * 갈래: 두 중심의 y좌표 c/(p + q) · c/(q − p) 는 q² > p² 이면 부호가 같고(더해짐) q² < p² 이면 다르다(지워짐).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ④ b = a 의 경우만 봄(총괄 답 ⑥ — 문항마다) · 중심의 x좌표를 더함.
 * 같은 문항: x · y 의 부호를 바꾸거나(답의 부호만 바뀜) 상수항만 배수로 바꾼 직선 — 열쇠는 (|p|, |q|).
 * 두 축에 접하는 원은 반지름마다 하나라 같은 원 열쇠는 쓰지 않는다(11-4 와 같은 까닭). HC20110 이 쓴 원은 뺀다.
 */
import { E, coefOf, n, need, put, res, val } from "../../check";
import { spec } from "../../spec";
import { ft, gcd, pick, poly, scrub, span, usedBefore } from "./kit";

const KEY = "line-center-both-axes";
/** 직선 px + qy = c */
type Args = [p: number, q: number, c: number];
const BRANCH = [
  "두 중심의 y좌표의 부호가 같다(y의 계수가 크거나 같다)",
  "두 중심의 y좌표의 부호가 다르다(x의 계수가 크다)",
] as const;

/** 경우마다 중심의 x좌표(없으면 null) — 0 b = a · 1 b = −a */
const cases = (p: number, q: number, c: number) =>
  [p + q, p - q].map((k) => (k ? c / k : null));

function solve(...[p, q, c]: Args) {
  const [a1, a2] = cases(p, q, c);
  const ys = [a1, a2 === null ? null : -a2];
  const answer = (ys[0] ?? 0) + (ys[1] ?? 0);
  // ④ b = a 만 — 그 경우가 없으면 셈이 서지 않는다
  const onlyEq = a1 === null ? NaN : a1;
  // 중심의 x좌표를 더함
  const xs = (a1 ?? 0) + (a2 ?? 0);
  const branch = q * q >= p * p ? 0 : 1;
  return { a1, a2, ys, answer, slips: [onlyEq, xs], branch };
}

export function bad(...a: Args): string | false {
  const [p, q, c] = a;
  if (!c) return "원점을 지나는 직선";
  if (!p && !q) return "직선이 아님";
  if ([p, q, c].reduce((x, y) => gcd(x, Math.abs(y)), 0) !== 1)
    return "공약수가 있는 식";
  if (p < 0 || (p === 0 && q < 0)) return "x 의 계수를 양수로";
  const s = solve(...a);
  for (const [v, sg] of [
    [s.a1, 1],
    [s.a2, -1],
  ] as const) {
    if (v === null) continue;
    if (!Number.isInteger(v)) return "중심이 정수가 아님";
    if (Math.abs(v) > 12) return "원이 큼";
    if (usedBefore(v, sg * v, v * v)) return "HC20110 이 쓴 원";
  }
  if (!s.answer) return "답이 0";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if ([p, q, c].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].map((br) =>
    list.filter((a) => solve(...a).branch === br),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건. 검토의 61(직선 y+5=0 — 두 원의 y좌표가 정해져 기본)은 x−5y+36=0 으로 바꿨다(같은 갈래 · 답 15) */
const REVIEWED: Args[] = [
  [1, -4, -30],
  [3, 2, 5],
  [1, -1, 16],
  [6, -5, -11],
  [4, -3, -7],
  [1, -3, 20],
  [5, 4, 9],
  [1, -5, -36],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(0, 6).flatMap((p) =>
        span(-6, 6).flatMap((q) =>
          span(-40, 40)
            .map((c): Args => [p, q, c])
            .filter((a) => !bad(...a)),
        ),
      ),
      `${KEY}:pool`,
      600,
    ),
  ));

/** 인쇄할 직선 px + qy − c = 0 */
const lineText = (p: number, q: number, c: number) =>
  `${poly([
    [p, "x"],
    [q, "y"],
    [-c, ""],
  ])}=0`;

export const lineBothAxes = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "중심이 직선 위에 있고 두 축에 접하는 원",
  ability: "calculation",
  plan: "두 축에 접하면 중심 (a, b) 에서 |a| = |b| = r 이므로 b = a, b = −a 의 두 경우로 나누어 중심을 직선의 방정식에 넣는다. 경우마다 원이 있는지 보고 중심의 y좌표를 더한다.",
  why: "|a| = |b| 에는 b = a 와 b = −a 두 경우가 있다 — 중심은 직선 y = x 또는 y = −x 위에 있고, 그 두 직선과 주어진 직선의 교점이 중심이다.",
  concepts: [2],
  pre: [],
  bundle: "두 축과 직선",
  prompt: [
    "중심이 직선 $@$ 위에 있고 $x$축과 $y$축에 동시에 접하는 모든 원의 중심의 $y$좌표의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "직선 px + qy = c · p 는 0 ~ 6 · q 는 -6 ~ 6 · c 는 0 이 아닌 -40 ~ 40 · 공약수 없음 · 중심은 정수이고 좌표의 절댓값 12 이하 · HC20110 이 쓴 원은 뺀다",
    when: "b = a 의 경우만 본 값 · 중심의 x좌표를 더한 값이 정답과 다르다(문항마다 — 총괄 답 ⑥).",
    branch: BRANCH.join(" / "),
    load: "경우 나누기 둘 · 직선과 연립 · 중심 좌표의 합",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // x · y 의 부호를 바꾸거나 상수항만 배수로 바꾸어도 같은 문항 — (|p|, |q|)
    // 맞바꿈까지 지운다(첫 검토 fix-111a 3) — 작은 계수의 절댓값을 먼저
    same: (p, q) => [
      `h2f11:lineboth:${[Math.abs(p), Math.abs(q)].sort((x, y) => x - y).join("|")}`,
    ],
    count: 8,
    audit(...a) {
      const [p, q, c] = a;
      return (
        byText(lineText(p, q, c)).total !== solve(...a).answer &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(두 축에 접하면 |a| = |b|)에서 한 경우만 보면 b = a 의 값이 나온다
    drop: (...a) => {
      const v = solve(...a).slips[0]!;
      return Number.isNaN(v) ? "$0$" : `$${ft(v)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [p, q, c] = a;
    const s = solve(...a);
    const line = lineText(p, q, c);
    const one = (k: number, v: number | null, sign: string, b: string) => {
      const sub = `${poly([
        [p, "a"],
        [sign === "+" ? q : -q, "a"],
      ])}=${c}`;
      const head = `${b} 중심 $(a, ${sign === "+" ? "a" : "-a"})$을 직선의 방정식에 넣으면 $${sub}$`;
      if (v === null)
        return `${head}에서 좌변이 $0$이 되어 등식이 성립하지 않는다. 이 경우에는 중심이 없다.`;
      // 두 항이 있으면 묶어 쓰고, 이미 a = … 꼴이면 «에서 a = …» 를 되풀이하지 않는다
      const kt = k === 1 ? "" : k === -1 ? "-" : `${k}`;
      const eq = p && q ? `${kt}a=${c}` : sub;
      const mid = p && q ? `, 곧 $${eq}$` : "";
      const end = eq === `a=${ft(v)}` ? "이다" : `에서 $a=${ft(v)}$이다`;
      return `${head}${mid}${end}. 중심은 $(${ft(v)}, ${ft(sign === "+" ? v : -v)})$이다.`;
    };
    const ys = s.ys.filter((v): v is number => v !== null);
    const sum = ys
      .map((v, i) => (i && v >= 0 ? `+${ft(v)}` : i ? `+(${ft(v)})` : ft(v)))
      .join("");
    return scrub({
      branch: BRANCH[s.branch]!,
      slots: [line],
      answer: `$${ft(s.answer)}$`,
      steps: [
        "원의 중심을 $(a, b)$, 반지름의 길이를 $r$라 하면 $x$축과 $y$축에 동시에 접하므로 $|a|=|b|=r$이고, $r>0$이므로 $a\\neq0$이다. 곧 $b=a$ 또는 $b=-a$이다.",
        one(p + q, s.a1, "+", "(ⅰ) $b=a$일 때,"),
        one(p - q, s.a2, "-", "(ⅱ) $b=-a$일 때,"),
        ys.length === 2
          ? `따라서 조건을 만족하는 원은 두 개이고, 중심의 $y$좌표의 합은 $${sum}=${ft(s.answer)}$이다.`
          : `따라서 조건을 만족하는 원은 하나뿐이고, 중심의 $y$좌표는 $${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([line]) {
    const v = byText(String(line));
    // 사실: 경우마다 나온 중심의 x좌표(해설의 «a=…»)
    return res(
      n(v.total),
      v.ts.map((t) => ({ name: "a", value: n(t) })),
    );
  },
});

/** 인쇄된 직선에 (t, t) · (t, −t) 를 넣어 맞는 0 아닌 t 를 모두 찾아 중심의 y좌표를 더한다 */
function byText(line: string): { total: number; ts: number[] } {
  const [lhs, rhs] = line.split("=");
  need(rhs !== undefined, "직선의 방정식을 읽을 수 없습니다.");
  const L = E(lhs!);
  const R = E(rhs!);
  const num = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
  const co = (s: ReturnType<typeof E>, m: string) => num(coefOf(s, m));
  const at0 = (s: ReturnType<typeof E>) =>
    num(val(put(put(s, "x", 0), "y", 0)));
  const p = co(L, "x") - co(R, "x");
  const q = co(L, "y") - co(R, "y");
  const k = at0(L) - at0(R);
  let total = 0;
  const ts: number[] = [];
  for (const sg of [1, -1]) {
    const coef = p + sg * q;
    if (!coef) continue;
    const t = -k / coef;
    if (!t) continue;
    total += sg * t;
    ts.push(t);
  }
  need(ts.length > 0, "조건을 만족하는 원이 없습니다.");
  return { total, ts };
}
