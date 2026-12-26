/**
 * 19-8 원과 대칭이동한 원 (심화 · 단답형 · 그림 없음). 설계 §2 · 묶음 «위치» · 총괄 HC20119 지시 9.
 *
 * 판단: 원을 대칭이동한 원은 반지름의 길이가 같고 중심만 대칭이동한다. 두 원의 위치 관계를 중심과 반지름으로 옮긴다.
 * 갈래: 외접(중심 사이의 거리 = 두 반지름의 길이의 합 = 2r) /
 *       공통현(두 원은 대칭축에 대하여 대칭이므로 공통현은 대칭축 위에 있다 — 중심에서 대칭축까지의 거리 · 공통현의 길이의 절반 ·
 *       반지름의 길이가 직각삼각형을 이룬다).
 * 원은 x² + y² + Ax + By + k = 0 꼴로 주고 상수항 k 를 묻는다. 대칭은 공통현이 x축 · y축 · 직선 y = x, 외접은 직선 y = x 만 —
 * 축에 대하여 대칭인 두 원이 외접하면 처음 원이 그 축에 접하는데(r = 중심에서 축까지의 거리), 그 원은 앞 차시(축에 접하는 원)가 모두 썼고,
 * 원점 대칭은 외접하면 k = 0 이 되어 두지 않는다.
 * 핵심 실수(`test`): 중심 사이의 거리를 r 로(외접) · 공통현의 길이를 절반으로 나누지 않음 · 중심에서 대칭축까지의 거리 대신 중심 사이의
 *   거리(공통현) · 다른 대칭 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 중심을 부호 뒤집기와 맞바꿈으로 지운 꼴 · 공통현의 길이 — `h2f19:tc:…` · 같은 원은 한 번.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  pick,
  pointsKey,
  poly,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "reflected-circle-pair";
/** 갈래(0 외접 · 1 공통현) · 대칭(0 x축 · 1 y축 · 3 y = x) · 중심 (h, j) · 공통현의 길이 L(외접은 0) */
type Args = [br: number, k: number, h: number, j: number, L: number];
const BRANCH = ["외접", "공통현"] as const;

/** 대칭 mk 로 옮긴 중심과의 거리의 제곱 */
function d2(mk: number, h: number, j: number) {
  const [H, J] = flip(mk, h, j);
  return (H - h) ** 2 + (J - j) ** 2;
}
/** 중심에서 대칭축까지의 거리의 제곱(대칭 mk) */
function axis2(mk: number, h: number, j: number) {
  return mk === 0 ? j * j : mk === 1 ? h * h : ((h - j) * (h - j)) / 2;
}
/** 반지름의 제곱 R 에서 상수항 k = h² + j² − R */
const kOf = (h: number, j: number, R: number) => h * h + j * j - R;

/** 갈래 · 대칭 mk 로 셈한 반지름의 제곱 — slip 은 실수 */
function radius2(g: Args, mk: number, slip = "") {
  const [br, , h, j, L] = g;
  if (br === 0) {
    const d = d2(mk, h, j);
    return slip === "dIsR" ? d : d / 4;
  }
  const half = slip === "whole" ? L : L / 2;
  const a = slip === "centres" ? d2(mk, h, j) : axis2(mk, h, j);
  return half * half + a;
}

function solve(...g: Args) {
  const [br, k, h, j] = g;
  const at = (mk: number, slip = "") => kOf(h, j, radius2(g, mk, slip));
  const value = at(k);
  const slips: [string, number][] = [];
  for (const k2 of [0, 1, 3]) if (k2 !== k) slips.push([`mirror${k2}`, at(k2)]);
  if (br === 0) slips.push(["dIsR", at(k, "dIsR")]);
  else slips.push(["whole", at(k, "whole")], ["centres", at(k, "centres")]);
  return { value, slips };
}

function bad(...g: Args): string | false {
  const [br, k, h, j, L] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k !== 0 && k !== 1 && k !== 3) return "대칭";
  if (!h || !j || Math.abs(h) === Math.abs(j))
    return "중심이 축 위 · y = ±x 위";
  if (k === 3 && (h - j) % 2)
    return "중심과 y = x 의 거리의 제곱이 정수가 아님";
  if (br === 0 && L) return "쓰지 않는 칸";
  if (br === 1 && (L < 2 || L > 8 || L % 2)) return "공통현의 길이";
  const R = radius2(g, k);
  if (!Number.isInteger(R) || R <= 0) return "반지름";
  if (usedBefore(h, j, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.value === 0) return "답이 0";
  if (Math.abs(s.value) > 60) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = [2 * h, 2 * j, L].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const br of [0, 1])
      for (const k of [0, 1, 3])
        for (const h of span(-6, 6))
          for (const j of span(-6, 6))
            for (const L of br === 0 ? [0] : [2, 4, 6, 8]) {
              const g: Args = [br, k, h, j, L];
              if (!bad(...g)) list.push(g);
            }
    const lane = (br: number, k: number) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === k),
        `${KEY}:${br}${k}`,
        30,
      );
    // 갈래마다 셋 — 외접은 직선 y = x 셋 · 공통현은 x축 · y축 · 직선 y = x 하나씩
    const tangent = lane(0, 3);
    const lanes = [lane(1, 3), lane(1, 0), lane(1, 1)];
    const out: Args[] = [];
    for (
      let i = 0;
      i < tangent.length || lanes.some((l) => i < l.length);
      i++
    ) {
      // 공통현을 먼저 — 외접(y = x 뿐)과 같은 원의 식이면 뒤에 선 외접이 빠진다
      const l = lanes[i % 3]!;
      const at = Math.floor(i / 3);
      if (at < l.length) out.push(l[at]!);
      if (i < tangent.length) out.push(tangent[i]!);
    }
    for (const l of lanes) out.push(...l);
    return out;
  })());

/** x² + y² + Ax + By + k = 0 의 좌변 */
const kCircle = (h: number, j: number) =>
  `x^{2}+y^{2}${poly([
    [-2 * h, "x"],
    [-2 * j, "y"],
  ]).replace(/^(?!-)/, "+")}+k`;
/** (x − h)² + (y − j)² 의 글 */
const stdLhs = (h: number, j: number) =>
  `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^{2}+(y${j > 0 ? "-" : "+"}${Math.abs(j)})^{2}`;
function slotsOf(...g: Args): string[] {
  const [br, , h, j, L] = g;
  return br === 0 ? [`${kCircle(h, j)}=0`] : [`${kCircle(h, j)}=0`, String(L)];
}
const formOf = (br: number, k: number) => br * 4 + k;
const FORMS = [0, 1].flatMap((br) =>
  [0, 1, 2, 3].map((k) =>
    br === 0
      ? `원 $@$와 이 원을 ${about(k)} 대칭이동한 원이 외접할 때, 상수 $k$의 값을 구하시오.`
      : `원 $@$와 이 원을 ${about(k)} 대칭이동한 원의 공통현의 길이가 $@$일 때, 상수 $k$의 값을 구하시오.`,
  ),
);
const AXIS = ["$x$축", "$y$축", "", "직선 $y=x$"];

export const twinCircles = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "원과 대칭이동한 원",
  ability: "reasoning",
  plan: "원을 표준형으로 고쳐 중심과 반지름의 길이를 쓰고, 대칭이동한 원은 반지름의 길이가 같고 중심만 대칭이동한다는 것으로 두 원의 위치 관계(외접 · 공통현)를 중심과 반지름의 식으로 옮긴다.",
  why: "외접하는 두 원은 중심 사이의 거리가 두 반지름의 길이의 합이다. 원과 그 원을 대칭이동한 원은 대칭축에 대하여 대칭이므로, 두 원이 만나는 두 점도 대칭축에 대하여 대칭이 되어 공통현은 대칭축 위에 놓인다.",
  concepts: [2],
  pre: [],
  bundle: "위치",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "원 x² + y² + Ax + By + k = 0(중심 −6 ~ 6 · 축 위 · y = ±x 위가 아님 · 앞 차시가 쓴 원은 뺀다) · 대칭은 x축 · y축 · 직선 y = x(중심과 y = x 의 거리의 제곱이 정수) · 공통현의 길이 2 · 4 · 6 · 8 · 답은 0 이 아니고 절댓값 60 이하",
    when: "중심 사이의 거리를 r 로 둔 값 · 공통현의 길이를 절반으로 나누지 않은 값 · 대칭축까지의 거리 대신 중심 사이의 거리를 쓴 값 · 다른 대칭의 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 두 원의 위치 관계 · 공통현 · 점과 직선 사이의 거리",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, k, h, j, L] = a;
      const [u, w] = [Math.abs(h), Math.abs(j)].sort((x, y) => x - y);
      return [
        `h2f19:tc:${br}|${pointsKey(k, [[h, j]])}|${L}`,
        `h2f19:circle:${u}|${w}|${radius2(a, k)}`,
        // 같은 원의 식(상수항만 다른 것)도 유형 안에서 한 번
        `h2f19:tcb:${u}|${w}`,
      ];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      return got !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 — 대칭축을 바꾼 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, k, h, j, L] = g;
    const v = solve(...g);
    const R = radius2(g, k);
    const [H, J] = flip(k, h, j);
    const s0 = h * h + j * j;
    const steps: string[] = [
      `원 $${kCircle(h, j)}=0$을 고치면 $${stdLhs(h, j)}=${s0}-k$이므로 중심은 $(${h}, ${j})$이고, 반지름의 길이를 $r$라 하면 $r^{2}=${s0}-k$이다.`,
      `이 원을 ${about(k)} 대칭이동한 원은 반지름의 길이가 $r$로 같고 중심은 $(${H}, ${J})$이다.`,
    ];
    if (br === 0) {
      const d = d2(k, h, j);
      steps.push(
        `두 원이 외접하면 중심 사이의 거리가 두 반지름의 길이의 합 $2r$와 같다. 중심 사이의 거리의 제곱은 $(${H}-${h < 0 ? `(${h})` : h})^{2}+(${J}-${j < 0 ? `(${j})` : j})^{2}=${d}$이므로 $(2r)^{2}=${d}$, 곧 $r^{2}=${R}$이다.`,
      );
    } else {
      const a2 = axis2(k, h, j);
      const dist =
        k === 3
          ? `점 $(${h}, ${j})$와 직선 $x-y=0$ 사이의 거리는 $\\frac{|${h}-${j < 0 ? `(${j})` : j}|}{\\sqrt{2}}$이고, 그 제곱은 $${a2}$`
          : `중심 $(${h}, ${j})$에서 ${AXIS[k]}까지의 거리는 $${Math.sqrt(a2)}$이고, 그 제곱은 $${a2}$`;
      steps.push(
        `두 원은 ${AXIS[k]}에 대하여 대칭이므로 두 원이 만나는 두 점도 ${AXIS[k]}에 대하여 대칭이고, 공통현은 ${AXIS[k]} 위에 있다. ${dist}이다.`,
        `중심에서 공통현에 내린 수선은 공통현을 이등분하므로, 공통현의 길이의 절반 $${L / 2}$와 이 거리와 반지름의 길이 $r$ 사이에 $r^{2}=${L / 2}^{2}+${a2}=${R}$이다.`,
      );
    }
    steps.push(`따라서 $${s0}-k=${R}$이고, $k=${v.value}$이다.`);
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
    // 인쇄된 원의 일차항은 표준형의 중심으로 해설과 맞대어 변조를 잡는다(x축 대칭은 x 의 일차항이 답에 닿지 않는다)
    const r = /^x\^\{2\}\+y\^\{2\}([+-]\d+)x([+-]\d+)y\+k=0$/.exec(
      String(slots[0]).trim(),
    )!;
    const [h, j] = [-Number(r[1]) / 2, -Number(r[2]) / 2];
    return res(
      num(got),
      [eq("k", got)],
      [eq(stdLhs(h, j), E(`${h * h + j * j}-k`))],
    );
  },
});

/** 인쇄된 원 · 공통현의 길이와 발문의 꼴(갈래 · 대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]): number {
  const br = Math.floor(form / 4);
  const k = form % 4;
  const r = /^x\^\{2\}\+y\^\{2\}([+-]\d+)x([+-]\d+)y\+k=0$/.exec(
    slots[0]!.trim(),
  );
  need(!!r, "원을 읽을 수 없습니다.");
  const [h, j] = [-Number(r![1]) / 2, -Number(r![2]) / 2];
  const [H, J] = k === 0 ? [h, -j] : k === 1 ? [-h, j] : [j, h];
  let R: number;
  if (br === 0) R = ((H - h) ** 2 + (J - j) ** 2) / 4;
  else {
    const L = Number(slots[1]);
    need(Number.isInteger(L) && L > 0, "공통현의 길이를 읽을 수 없습니다.");
    // 대칭축(x축 · y축 · y = x)까지의 거리의 제곱
    const a = k === 0 ? j * j : k === 1 ? h * h : ((h - j) * (h - j)) / 2;
    R = (L / 2) ** 2 + a;
  }
  return h * h + j * j - R;
}
