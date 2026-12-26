/**
 * 19-4 원의 대칭이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «원» · 총괄 HC20119 지시 5.
 *
 * 판단: 원을 대칭이동하면 중심만 대칭이동하고 반지름의 길이는 그대로다. 식으로는 x 대신 · y 대신 넣는 것이 같다 — 일반형에서
 * x² + y² 는 그대로이고 x, y 의 일차항만 부호가 바뀌거나(축 · 원점) 맞바뀐다(y = x).
 * 갈래: 표준형(우변이 상수 k — 대칭이동한 원이 점을 지날 때 k = r²) / 일반형(상수항이 k — 같은 조건으로 k).
 * 반지름만 묻는 문항은 두지 않는다(대칭이동과 상관이 없다) · 중심은 축 위나 직선 y = x · y = −x 위가 아니다(지시 5).
 * 핵심 실수(`test`): 대칭이동하지 않음 · 다른 대칭(축을 바꿈 · 원점 · y = x) — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 중심 · 점을 함께 부호 뒤집기와 맞바꿈으로 지운 꼴 · 같은 원은 한 번 — `h2f19:cr:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  minusText,
  par,
  pick,
  pointsKey,
  poly,
  pt,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "reflect-circle";
/** 갈래(0 표준형 · 1 일반형) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) · 중심 (h, j) · 지나는 점 (s, t) */
type Args = [br: number, k: number, h: number, j: number, s: number, t: number];
const BRANCH = ["표준형", "일반형"] as const;
const STILL = 4;

const go = (mk: number, h: number, j: number): [number, number] =>
  mk === STILL ? [h, j] : flip(mk, h, j);
/** 대칭 mk 로 옮긴 원이 (s, t) 를 지날 때의 k(표준형 r² · 일반형 상수항) */
function valueAt(g: Args, mk: number) {
  const [br, , h, j, s, t] = g;
  const [H, J] = go(mk, h, j);
  const r2 = (s - H) ** 2 + (t - J) ** 2;
  // 일반형 x² + y² − 2Hx − 2Jy + k = 0 에서 k = H² + J² − r²
  return br === 0 ? r2 : H * H + J * J - r2;
}

function solve(...g: Args) {
  const k = g[1];
  const value = valueAt(g, k);
  const slips: [string, number][] = [["still", valueAt(g, STILL)]];
  for (const k2 of [0, 1, 2, 3])
    if (k2 !== k) slips.push([`mirror${k2}`, valueAt(g, k2)]);
  return { value, slips };
}

/** 처음 원의 r²(표준형은 답 · 일반형은 h² + j² − k) */
const radius2 = (g: Args) => {
  const [br, k, h, j, s, t] = g;
  const [H, J] = flip(k, h, j);
  void br;
  return (s - H) ** 2 + (t - J) ** 2;
};

function bad(...g: Args): string | false {
  const [br, k, h, j, s, t] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k < 0 || k > 3) return "대칭";
  if (h === 0 || j === 0) return "중심이 축 위";
  if (Math.abs(h) === Math.abs(j)) return "중심이 직선 y = ±x 위";
  if (s === 0 || t === 0) return "점이 축 위";
  const [H, J] = flip(k, h, j);
  if (s === H || t === J) return "0 을 더하는 식";
  const R = radius2(g);
  if (R > 60) return "원이 큼";
  if (usedBefore(h, j, R)) return "앞 차시의 원";
  const v = solve(...g);
  if (v.value === 0) return "답이 0";
  if (Math.abs(v.value) > 60) return "답이 큼";
  for (const [key, w] of v.slips)
    if (w === v.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (br === 0 ? [h, j, s, t] : [2 * h, 2 * j, s, t]).map(
    Math.abs,
  );
  if (printed.includes(Math.abs(v.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const br of [0, 1])
      for (const k of [0, 1, 2, 3])
        for (const h of span(-5, 5))
          for (const j of span(-5, 5))
            for (const s of span(-5, 5))
              for (const t of span(-5, 5)) {
                const g: Args = [br, k, h, j, s, t];
                if (!bad(...g)) list.push(g);
              }
    const lane = (br: number, f: (k: number) => boolean, tag: string) =>
      pick(
        list.filter((g) => g[0] === br && f(g[1])),
        `${KEY}:${tag}`,
        30,
      );
    // 갈래마다 넷 — 축 대칭 둘 · 원점 하나 · 직선 y = x 하나
    const lanes = [
      lane(0, (k) => k < 2, "s0"),
      lane(1, (k) => k === 3, "g3"),
      lane(0, (k) => k === 2, "s2"),
      lane(1, (k) => k < 2, "g0"),
      lane(0, (k) => k === 3, "s3"),
      lane(1, (k) => k === 2, "g2"),
      lane(0, (k) => k < 2, "s0b"),
      lane(1, (k) => k < 2, "g0b"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** (x − h)² + (y − j)² 의 글 */
const sq = (h: number, j: number) =>
  `(${minusText("x", h)})^{2}+(${minusText("y", j)})^{2}`;
/** x² + y² + ax + by 의 글 */
const gen = (a: number, b: number) =>
  `x^{2}+y^{2}+${poly([
    [a, "x"],
    [b, "y"],
  ])}`.replace("+-", "-");
function slotsOf(...g: Args): string[] {
  const [br, , h, j, s, t] = g;
  return [br === 0 ? `${sq(h, j)}=k` : `${gen(-2 * h, -2 * j)}+k=0`, pt(s, t)];
}
const formOf = (br: number, k: number) => br * 4 + k;
const FORMS = [0, 1].flatMap((br) =>
  [0, 1, 2, 3].map(
    (k) =>
      `원 $@$를 ${about(k)} 대칭이동한 원이 점 $@$를 지날 때, ${br === 0 ? "양수" : "상수"} $k$의 값을 구하시오.`,
  ),
);
/** «x 대신 −x 를» 처럼 바뀌는 것만 */
const PUT = [
  "$y$ 대신 $-y$를",
  "$x$ 대신 $-x$를",
  "$x$ 대신 $-x$, $y$ 대신 $-y$를",
  "$x$ 대신 $y$, $y$ 대신 $x$를",
];

export const circleFlip = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원의 대칭이동",
  ability: "calculation",
  plan: "원의 중심을 대칭이동하고 반지름의 길이는 그대로 두거나(표준형), x 대신 · y 대신 넣어 일차항을 바꾼 뒤(일반형), 대칭이동한 원이 지나는 점을 넣어 상수를 구한다.",
  why: "대칭이동은 도형의 모양과 크기를 바꾸지 않는다 — 원은 중심만 옮겨지고 반지름의 길이는 그대로다. 그래서 일반형에서도 x² + y² 와 상수항은 그대로이고 일차항만 바뀐다.",
  concepts: [2],
  pre: [],
  bundle: "원",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "중심 −5 ~ 5(축 위 · 직선 y = ±x 위가 아님) · 지나는 점 −5 ~ 5(축 위가 아님 · 0 을 더하는 식 없음) · 처음 원의 r² 60 이하(앞 차시가 쓴 원은 뺀다) · 답은 0 이 아니고 절댓값 60 이하",
    when: "대칭이동하지 않은 값 · 다른 대칭(축을 바꿈 · 원점 · y = x)의 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 원의 방정식(표준형 · 일반형)",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, k, h, j, s, t] = a;
      const [u, v] = [Math.abs(h), Math.abs(j)].sort((x, y) => x - y);
      return [
        `h2f19:cr:${br}|${pointsKey(k, [
          [h, j],
          [s, t],
        ])}`,
        // 같은 원은 한 번(차시 안 — 다른 유형도)
        `h2f19:circle:${u}|${v}|${radius2(a)}`,
      ];
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 처음 원으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, k, h, j, s, t] = g;
    const v = solve(...g);
    const [H, J] = flip(k, h, j);
    const steps: string[] = [];
    if (br === 0) {
      steps.push(
        `원을 대칭이동하면 중심만 대칭이동하고 반지름의 길이는 그대로이다. 중심 $${pt(h, j)}$를 ${about(k)} 대칭이동하면 $${pt(H, J)}$이므로 대칭이동한 원은 $${sq(H, J)}=k$이다.`,
        `이 원이 점 $${pt(s, t)}$를 지나므로 $${par(s - H)}^{2}+${par(t - J)}^{2}=k$이고, $k=${v.value}$이다.`,
      );
    } else {
      steps.push(
        `대칭이동한 원 위의 점을 다시 같은 대칭이동을 하면 처음 원 위의 점이므로 처음 원의 방정식의 ${PUT[k]} 넣는다. $x^{2}+y^{2}$과 상수항은 그대로이고 일차항만 바뀌어 대칭이동한 원은 $${gen(-2 * H, -2 * J)}+k=0$이다.`,
        `이 원이 점 $${pt(s, t)}$를 지나므로 $x=${s}$, $y=${t}$를 넣으면 $${poly(
          [
            [s * s + t * t, ""],
            [-2 * H * s, ""],
            [-2 * J * t, ""],
          ],
        )}+k=0$이고, $k=${v.value}$이다.`,
        `확인하면 대칭이동한 원의 중심은 $${pt(H, J)}$이고 반지름의 길이의 제곱은 $${par(H)}^{2}+${par(J)}^{2}-${par(v.value)}=${radius2(g)}$이므로 원이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, k),
      slots: slotsOf(...g),
      answer: `$${v.value}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), [E(got.moved)], [eq("k", got.answer)]);
  },
});

/** 인쇄된 원 · 점과 발문의 꼴(대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const br = Math.floor(form / 4);
  const k = form % 4;
  let h: number;
  let j: number;
  if (br === 0) {
    const m = /^\(x([+-]\d+)\)\^\{2\}\+\(y([+-]\d+)\)\^\{2\}=k$/.exec(
      slots[0]!.trim(),
    );
    need(!!m, "원을 읽을 수 없습니다.");
    [h, j] = [-Number(m![1]), -Number(m![2])];
  } else {
    const m = /^x\^\{2\}\+y\^\{2\}([+-]\d+)x([+-]\d+)y\+k=0$/.exec(
      slots[0]!.trim(),
    );
    need(!!m, "원을 읽을 수 없습니다.");
    [h, j] = [-Number(m![1]) / 2, -Number(m![2]) / 2];
  }
  const p = /^\((-?\d+), (-?\d+)\)$/.exec(slots[1]!.trim());
  need(!!p, "점을 읽을 수 없습니다.");
  const [s, t] = [Number(p![1]), Number(p![2])];
  const [H, J] =
    k === 0 ? [h, -j] : k === 1 ? [-h, j] : k === 2 ? [-h, -j] : [j, h];
  const r2 = (s - H) ** 2 + (t - J) ** 2;
  return {
    answer: br === 0 ? r2 : H * H + J * J - r2,
    // 수식 조각(등호 없이) — 해설의 대칭이동한 원의 좌변
    moved: br === 0 ? sq(H, J) : `${gen(-2 * H, -2 * J)}+k`,
  };
}
