/**
 * 10-12 원의 넓이(둘레)가 주어진 원 위의 점 조건 (심화하 · 단답형 · 그림 없음). 설계 §3 · 묶음 V.
 *
 * 판단 하나: 일반형 x²+y²+ax+By+b=0 의 계수 둘(a, b)이 미정이다 — 중심을 (h, −B/2)(h = −a/2)로 놓고 넓이(둘레)에서 r² 을,
 * 점 P 를 지난다는 데서 (h−p)² = s² 을 얻어 h 가 둘 나온다. 각각 a = −2h, b = h²+(B/2)²−r² 이다.
 * 갈래: 넓이가 주어짐 / 둘레의 길이가 주어짐. 묻는 것: a+b 의 최댓값(둘 가운데 고르게 한다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ① 중심의 x좌표를 a/2 로(부호) ② 반지름 대신 넓이의 계수를 반지름으로(넓이 갈래)
 * ③ 중심의 x좌표를 −a 로(절반을 빠뜨림).
 * 검산은 인쇄된 수로 h 의 이차방정식을 다시 풀어 a+b 의 두 값을 견준다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, pick, poly, scrub, span } from "./kit";

const KEY = "circle-area-and-point";
/** 꼴 0 넓이 · 1 둘레. 중심 (h, −β) 의 h = p ± s, t = q + β, R² = t² + s² */
type Args = [form: number, p: number, q: number, beta: number, s: number];
const BRANCH = ["넓이가 주어짐", "둘레의 길이가 주어짐"] as const;

function solve(...[form, p, q, beta, s]: Args) {
  const t = q + beta;
  const R2 = t * t + s * s;
  const hs = [p + s, p - s];
  const ab = (h: number, r2: number) => -2 * h + h * h + beta * beta - r2;
  const vals = hs.map((h) => ab(h, R2));
  const answer = Math.max(...vals);
  // ① 중심의 x좌표를 a/2 로: a = 2h
  const s1 = Math.max(...hs.map((h) => 2 * h + h * h + beta * beta - R2));
  // ③ 절반을 빠뜨림: 중심의 x좌표를 −a 로 보아 a = −h
  const s3 = Math.max(...hs.map((h) => -h + h * h + beta * beta - R2));
  const slips = [s1, s3];
  // ② 넓이 갈래: 넓이의 계수 R² 을 반지름으로 보아 r² = R⁴ — 그때 h 가 실수이면
  if (form === 0) {
    const d = R2 * R2 - t * t;
    const r = Math.sqrt(d);
    if (Number.isInteger(r))
      slips.push(
        Math.max(
          ...[p + r, p - r].map((h) => -2 * h + h * h + beta * beta - R2 * R2),
        ),
      );
  }
  return { t, R2, hs, vals, answer, slips };
}

function bad(...a: Args): string | false {
  const [form, p, q] = a;
  const v = solve(...a);
  const R = Math.sqrt(v.R2);
  if (form === 1 && !Number.isInteger(R))
    return "둘레 갈래인데 반지름이 무리수";
  if (form === 0 && Number.isInteger(R) && v.t !== 0)
    return "넓이 갈래는 반지름이 무리수이거나 t = 0";
  if (v.R2 > 30) return "반지름이 큼";
  if (!p) return "P 의 x좌표가 0";
  if (!q) return "P 의 y좌표가 0";
  if (v.vals[0] === v.vals[1]) return "두 값이 같다(최댓값을 고를 까닭이 없다)";
  if (v.slips.some((x) => x === v.answer)) return "실수의 값이 정답과 같다";
  if (v.hs.includes(0)) return "중심이 y축 위(a = 0)";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((f) =>
    [true, false].map((neg) =>
      list.filter((a) => a[0] === f && solve(...a).answer < 0 === neg),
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
      [0, 1].flatMap((form) =>
        span(-5, 5).flatMap((p) =>
          span(-5, 5).flatMap((q) =>
            [-3, -2, -1, 1, 2, 3].flatMap((beta) =>
              span(1, 4)
                .map((s): Args => [form, p, q, beta, s])
                .filter((a) => !bad(...a)),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      2000,
    ),
  ));

export const areaPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "넓이(둘레)가 주어진 원이 한 점을 지날 때",
  ability: "reasoning",
  plan: "중심을 (h, −B/2) 로 놓고 넓이(둘레)에서 반지름의 제곱을, 점을 지난다는 데서 h 의 값 둘을 구한 뒤, 각각 a, b 를 구해 a+b 를 견준다.",
  why: "넓이 · 둘레는 반지름을 정하고, 지나는 점은 중심의 자리를 정한다 — 중심이 지나는 점에서 반지름만큼 떨어진 곳은 둘일 수 있다.",
  concepts: [2],
  pre: [],
  bundle: "V",
  prompt: [
    `방정식 $x^{2}+y^{2}+ax@+b=0$이 나타내는 원이 점 $\\mathrm{P}(@, @)$를 지나고 넓이가 $@\\pi$일 때, $a+b$의 최댓값을 구하시오. (단, $a$, $b$는 상수이다.)`,
    `방정식 $x^{2}+y^{2}+ax@+b=0$이 나타내는 원이 점 $\\mathrm{P}(@, @)$를 지나고 둘레의 길이가 $@\\pi$일 때, $a+b$의 최댓값을 구하시오. (단, $a$, $b$는 상수이다.)`,
  ],
  args: [],
  more: {
    domain:
      "중심의 y좌표 −β 는 0 이 아닌 -3 ~ 3, P 는 축 위가 아닌 -5 ~ 5 의 정수 좌표, h = p ± s(s 는 1 ~ 4), 반지름의 제곱 30 이하 — 둘레 갈래는 반지름이 자연수",
    when: "a+b 의 두 값이 다르고, 중심의 부호 · 절반을 빠뜨린 값 · 넓이를 반지름으로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 이차방정식(완전제곱) 한 번 · 값 둘 견주기",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (form, p, q, beta, s) => [
      `h2f10:v12:${form}|${Math.abs(q + beta)}|${s}|${Math.abs(beta)}`,
    ],
    count: 4,
    audit(...a) {
      const [form, p, q, beta] = a;
      const v = solve(...a);
      const S = form ? 2 * Math.sqrt(v.R2) : v.R2;
      const got = byText(form, poly([[2 * beta, "y"]]), p, q, S);
      return got !== v.answer && "수를 다시 읽어 구한 값과 다르다";
    },
    // 묶음의 바탕(중심 · 반지름 ↔ 방정식)에서 절반을 빠뜨린 값
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [form, p, q, beta, s] = a;
    const v = solve(...a);
    const By = poly([[2 * beta, "y"]]);
    const S = form ? 2 * Math.sqrt(v.R2) : v.R2;
    const sq = (x: number) => (x < 0 ? `(${ft(x)})^{2}` : `${ft(x)}^{2}`);
    const first = form
      ? `둘레의 길이가 $${S}\\pi$이므로 $2\\pi r=${S}\\pi$에서 $r=${S / 2}$, $r^{2}=${v.R2}$이다`
      : `넓이가 $${S}\\pi$이므로 $\\pi r^{2}=${S}\\pi$에서 $r^{2}=${v.R2}$이다`;
    const hIn = poly([
      [1, "h"],
      [-p, ""],
    ]);
    const [h1, h2] = v.hs;
    const line = (h: number, val: number) =>
      `$h=${ft(h)}$일 때 $a=${ft(-2 * h)}$, $b=${ft(h * h + beta * beta - v.R2)}$이므로 $a+b=${ft(val)}$`;
    return scrub({
      branch: BRANCH[form],
      form,
      slots: [By.startsWith("-") ? By : `+${By}`, p, q, S],
      answer: `$${ft(v.answer)}$`,
      steps: [
        `원의 중심을 $(h, ${ft(-beta)})$, 반지름의 길이를 $r$라 하면 $a=-2h$이고, ${first}.`,
        `$(x-h)^{2}+(y${beta > 0 ? "+" : "-"}${Math.abs(beta)})^{2}=${v.R2}$을 전개하여 견주면 $b=h^{2}+${beta * beta}-${v.R2}$이다.`,
        `점 $\\mathrm{P}$가 원 위에 있으므로 $(${ft(p)}-h)^{2}+${sq(q + beta)}=${v.R2}$, 곧 $(${hIn})^{2}=${s * s}$에서 $h=${ft(h1!)}$ 또는 $h=${ft(h2!)}$이다.`,
        `${line(h1!, v.vals[0]!)}이고, ${line(h2!, v.vals[1]!)}이다.`,
        `따라서 $a+b$의 최댓값은 $${ft(v.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      String(slots[0]),
      Number(slots[1]),
      Number(slots[2]),
      Number(slots[3]),
    );
    const r2 = form ? (Number(slots[3]) / 2) ** 2 : Number(slots[3]);
    return res(n(got), [n(r2)]);
  },
});

/** 인쇄된 수로: B(y 의 계수 글) · P · 넓이 또는 둘레의 계수 → a+b 의 최댓값 */
function byText(form: number, By: string, p: number, q: number, S: number) {
  const m = /^\+?(-?\d*)y$/.exec(By.replace(/\s/g, ""));
  need(!!m, "y 의 계수를 읽을 수 없습니다.");
  const B = m![1] === "" ? 1 : m![1] === "-" ? -1 : Number(m![1]);
  const beta = B / 2;
  const r2 = form ? (S / 2) ** 2 : S;
  const d = r2 - (q + beta) ** 2;
  need(d > 0, "점을 지나는 원이 없습니다.");
  const s = Math.sqrt(d);
  need(Number.isInteger(s), "중심이 정수가 아닙니다.");
  const vals = [p + s, p - s].map((h) => -2 * h + h * h + beta * beta - r2);
  return Math.max(...vals);
}
