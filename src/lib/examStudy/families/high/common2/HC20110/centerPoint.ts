/**
 * 10-2 중심과 지나는 한 점으로 원의 방정식 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: 반지름의 제곱 = 중심과 지나는 점 사이의 거리의 제곱 → (x−a)²+(y−b)²=r² 을 전개해 일반형의 계수.
 * 묻는 것: x²+y²+Ax+By+C=0 일 때 A+B+C.
 * 핵심 실수(`test` 가 실수대로 끝까지 셈한 값이 정답과 다름을 본다): ① 중심의 부호를 바꾸어 전개(A=2a) ② C 에서 r² 을 더함
 * ③ 반지름을 제곱하지 않음(r² 이 제곱수일 때).
 * 같은 원 열쇠는 차시 전체(10-1 · 10-3 · 10-4)와 함께 본다: (|a|, |b|, r²) — 총괄 ⑽. 같은 원 위의 다른 점도 같은 문항이다.
 * 검산은 인쇄된 중심과 점으로 표준형의 식을 세워 전개하고 계수를 읽는다.
 */
import { E, coefOf, n, need, put, res, val } from "../../check";
import { spec } from "../../spec";
import { circleKey, ft, general, pick, scrub, span, standard } from "./kit";

const KEY = "circle-from-center-and-point";
/** 중심 (h, k) · 지나는 점 (p, q) */
type Args = [h: number, k: number, p: number, q: number];
/** 차의 제곱 `(-3)^{2}` · `4^{2}` */
const sqd = (v: number) => (v < 0 ? `(${ft(v)})^{2}` : `${ft(v)}^{2}`);
const BRANCH = ["지나는 점이 축 위", "지나는 점이 축 위에 있지 않음"] as const;

function solve(...[h, k, p, q]: Args) {
  const r2 = (p - h) ** 2 + (q - k) ** 2;
  const [A, B, C] = general(h, k, r2);
  const answer = A + B + C;
  const root = Math.round(Math.sqrt(r2));
  const slips = [
    // ① 중심의 부호를 바꾸어 전개
    2 * h + 2 * k + C,
    // ② C 에서 r² 을 더함
    A + B + h * h + k * k + r2,
    // ③ 반지름을 제곱하지 않음
    ...(root * root === r2 ? [A + B + h * h + k * k - root] : []),
  ];
  return { r2, A, B, C, answer, slips };
}

function bad(...a: Args): string | false {
  const [h, k, p, q] = a;
  const s = solve(...a);
  if (!h || !k) return "중심이 축 위";
  if (p === h && q === k) return "점이 중심";
  if (s.r2 > 50) return "반지름이 큼";
  if (h + k === 0) return "중심의 부호를 바꾸어도 A+B 가 같다";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if ([h, k, p, q].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 갈래(점이 축 위 / 아님)와 답의 부호가 차례로 돌게 */
function interleave(list: Args[]): Args[] {
  const lanes = [true, false].flatMap((onAxis) =>
    [true, false].map((neg) =>
      list.filter(
        (a) =>
          (a[2] === 0 || a[3] === 0) === onAxis &&
          solve(...a).answer < 0 === neg,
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
      span(-5, 5).flatMap((h) =>
        span(-5, 5).flatMap((k) =>
          span(-6, 6).flatMap((p) =>
            span(-6, 6)
              .map((q): Args => [h, k, p, q])
              .filter((a) => !bad(...a)),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

export const centerPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "중심과 지나는 한 점으로 원의 방정식",
  ability: "calculation",
  plan: "중심과 지나는 점 사이의 거리의 제곱으로 반지름의 제곱을 구해 (x−a)²+(y−b)²=r² 을 세우고 전개한다.",
  why: "반지름의 길이는 중심과 원 위의 점 사이의 거리다 — 방정식에는 그 제곱이 들어가고, 전개하면 x 의 계수는 −2a 이다.",
  concepts: [1],
  pre: [],
  bundle: "V",
  prompt: [
    `중심의 좌표가 $(@, @)$이고 점 $(@, @)$를 지나는 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, $A+B+C$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심의 두 좌표는 0 이 아닌 -5 ~ 5 의 정수, 지나는 점의 두 좌표는 -6 ~ 6 의 정수, 반지름의 제곱은 50 이하",
    when: "중심의 부호를 바꾼 값 · C 에 r² 을 더한 값 · 반지름을 제곱하지 않은 값이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: BRANCH.join(" / "),
    load: "두 점 사이의 거리의 제곱 한 번 · 전개 한 번",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (h, k, p, q) => [circleKey(h, k, (p - h) ** 2 + (q - k) ** 2)],
    count: 10,
    audit(...a) {
      // 다른 길: 원 위의 점 P 를 일반형에 넣으면 0 — 그 식으로 C 를 다시 구한다
      const [h, k, p, q] = a;
      const s = solve(...a);
      const C = -(p * p + q * q) + 2 * h * p + 2 * k * q;
      return C !== s.C && "점을 넣어 구한 C 가 다르다";
    },
    // 묶음의 바탕(중심 ↔ 방정식)을 빼면 중심의 부호를 바꾸어 전개한다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, p, q] = a;
    const s = solve(...a);
    const sum = [s.A, s.B, s.C]
      .map((v, i) => (i && v < 0 ? `(${ft(v)})` : ft(v)))
      .join("+");
    return scrub({
      branch: BRANCH[p === 0 || q === 0 ? 0 : 1],
      slots: [h, k, p, q],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `반지름의 길이를 $r$라 하면 $r^{2}$은 중심과 주어진 점 사이의 거리의 제곱이므로 $r^{2}=${sqd(p - h)}+${sqd(q - k)}=${s.r2}$이다.`,
        `원의 방정식은 $${standard(h, k, s.r2)}$이고, 전개하면 $x^{2}+y^{2}${s.A < 0 ? "" : "+"}${ft(s.A)}x${s.B < 0 ? "" : "+"}${ft(s.B)}y${s.C < 0 ? "" : "+"}${ft(s.C)}=0$이다.`,
        `따라서 $A=${ft(s.A)}$, $B=${ft(s.B)}$, $C=${ft(s.C)}$이므로 $A+B+C=${sum}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    // 인쇄된 중심과 점으로 표준형을 세워 전개하고 계수를 읽는다(저작의 계수 공식을 쓰지 않는다)
    const [h, k, p, q] = slots.map((v) => Number(v));
    need(
      [h, k, p, q].every((v) => Number.isInteger(v)),
      "좌표가 정수가 아닙니다.",
    );
    const r2 = (p! - h!) ** 2 + (q! - k!) ** 2;
    need(r2 > 0, "점이 중심입니다.");
    const s = E(`(x-(${h}))^{2}+(y-(${k}))^{2}-${r2}`);
    const A = coefOf(s, "x");
    const B = coefOf(s, "y");
    const C = val(put(put(s, "x", 0), "y", 0));
    const v = A.add(B).add(C);
    return res(n(Number(v.n), Number(v.d)), [n(r2)]);
  },
});
