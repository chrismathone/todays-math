/**
 * 19-8 원과 대칭이동한 원 (심화 · 단답형 · 그림 없음). 설계 `2 · 묶음 «위치» · 총괄 HC20119 지시 9.
 *
 * 판단: 원을 대칭이동한 원은 반지름의 길이가 같고 중심만 대칭이동한다. 두 원의 위치 관계를 중심과 반지름으로 옮긴다.
 * 외접은 축의 방향으로 옮겨 늘이면 같은 도형이다. 상수항을 묻는 꼴은 하나만 둔다.
 * 중심의 미지수를 묻는 외접, 원이 되면서 만나지 않는 자연수의 개수까지 구별한다.
 * 공통현은 반현과 중심에서 축까지의 거리의 제곱비를 약분한다. 두 교점은 각각 두 중심에서 같은 거리에 있다.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  rootText,
  about,
  pt,
  flip,
  gcd2,
  poly,
  scrub,
  usedBefore,
} from "./kit";

const KEY = "reflected-circle-pair";
/** 조건(0 외접의 상수항 · 1 공통현 · 2 외접의 양수 a · 3 서로 만나지 않을 자연수 k의 개수), 대칭, 중심, 공통현의 길이 또는 반지름의 제곱 */
type Args = [br: number, k: number, h: number, j: number, L: number];
const BRANCH = ["중심 사이의 거리와 지름", "공통현"] as const;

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
  if (br === 2) return L;
  if (br === 3) return Math.ceil(axis2(mk, h, j)) - 1;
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
  if (br === 2) {
    const r2 = g[4];
    const a = j + Math.sqrt(2 * r2);
    return {
      value: a,
      slips: [
        ["minus", j - Math.sqrt(2 * r2)],
        ["distance", j + Math.sqrt(r2 / 2)],
        ["vertical", Math.sqrt(r2)],
        ["sign", -j + Math.sqrt(2 * r2)],
      ] as [string, number][],
    };
  }
  if (br === 3) {
    const upper = h * h + j * j;
    const count = (limit: number) =>
      Math.max(0, upper - 1 - Math.max(0, Math.floor(upper - limit)));
    const limit = axis2(k, h, j);
    return {
      value: count(limit),
      slips: [
        ["radius", upper - 1],
        ["degenerate", count(limit) + 1],
        ["centres", count(4 * limit)],
        ["axisX", count(j * j)],
        ["axisY", count(h * h)],
      ] as [string, number][],
    };
  }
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
  if (![0, 1, 2, 3].includes(br) || (br >= 2 && k !== 3)) return "갈래";
  if (
    br === 2 &&
    (h <= 0 || j >= 0 || 2 * L !== (h - j) ** 2 || Math.abs(j) === h || h === L)
  )
    return "양수 해가 하나여야 한다";
  if (br === 3 && (L || h === j || axis2(k, h, j) >= h * h + j * j))
    return "자연수 범위";
  if (k !== 0 && k !== 1 && k !== 3) return "대칭";
  if (!h || !j || Math.abs(h) === Math.abs(j))
    return "중심이 축 위 · y = ±x 위";
  if (br < 2 && k === 3 && (h - j) % 2)
    return "중심과 y = x 의 거리의 제곱이 정수가 아님";
  if (br === 0 && L) return "쓰지 않는 칸";
  if (br === 1 && (L < 2 || L > 8 || L % 2)) return "공통현의 길이";
  const R = radius2(g, k);
  if (!Number.isInteger(R) || R <= 0) return "반지름";
  if (br === 3) {
    for (let r = 1; r <= R; r++) if (usedBefore(h, j, r)) return "앞 차시의 원";
  }
  if (usedBefore(h, j, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.value === 0) return "답이 0";
  if (Math.abs(s.value) > 60) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (br === 2 ? [j, L] : [2 * h, 2 * j, L]).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

// 검토가 끝난 차례를 고정한다. 63번의 h는 양수 쪽 해이고 65번은 자연수 k를 센다.
const reviewed: Args[] = [
  [1, 3, 6, -4, 8],
  [0, 3, 5, -3, 0],
  [1, 0, 5, -6, 2],
  [2, 3, 8, -2, 50],
  [1, 1, 6, -3, 8],
  [3, 3, 8, -1, 0],
];
export const all = () => reviewed;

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
  if (br === 2) return [`(x-a)^{2}+(y+${-j})^{2}=${L}`];
  if (br === 3) return [`${kCircle(h, j)}=0`];
  return br === 0 ? [`${kCircle(h, j)}=0`] : [`${kCircle(h, j)}=0`, String(L)];
}
const formOf = (br: number, k: number) => (br < 2 ? br * 4 + k : br + 6);
const FORMS = [0, 1].flatMap((br) =>
  [0, 1, 2, 3].map((k) =>
    br === 0
      ? `원 $@$와 이 원을 ${about(k)} 대칭이동한 원이 외접할 때, 상수 $k$의 값을 구하시오.`
      : `원 $@$와 이 원을 ${about(k)} 대칭이동한 원의 공통현의 길이가 $@$일 때, 상수 $k$의 값을 구하시오.`,
  ),
);
FORMS.push(
  "원 $@$과 이 원을 직선 $y=x$에 대하여 대칭이동한 원이 외접할 때, 양수 $a$의 값을 구하시오.",
  "방정식 $@$이 나타내는 도형이 원이고, 이 원을 직선 $y=x$에 대하여 대칭이동한 원이 처음 원과 만나지 않도록 하는 자연수 $k$의 개수를 구하시오.",
);
const AXIS = ["$x$축", "$y$축", "", "직선 $y=x$"];

export const twinCircles = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "원과 대칭이동한 원",
  ability: "reasoning",
  plan: "원을 표준형으로 고쳐 중심과 반지름의 길이를 쓰고, 대칭이동한 원은 반지름의 길이가 같고 중심만 대칭이동한다는 것으로 두 원의 위치 관계(외접 · 공통현 · 만나지 않음)를 중심과 반지름의 식으로 옮긴다.",
  why: "대칭이동한 원과 처음 원은 반지름의 길이가 같다. 외접하거나 만나지 않는 조건은 두 중심 사이의 거리와 지름을 비교하여 구한다. 두 점에서 만날 때 두 교점은 각각 두 중심에서 같은 거리에 있으므로 공통현은 두 중심을 잇는 선분의 수직이등분선 위에 있다.",
  concepts: [2],
  pre: [],
  bundle: "위치",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "중심 좌표의 절댓값은 8 이하이고 두 좌표의 절댓값이 다르다. 공통현의 길이는 2 또는 8, 주어진 반지름의 제곱은 50이다.",
    when: "중심 사이의 거리를 r 로 둔 값 · 공통현의 길이를 절반으로 나누지 않은 값 · 대칭축까지의 거리 대신 중심 사이의 거리를 쓴 값 · 다른 대칭의 값이나 반지름이 양수인 조건을 빠뜨린 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 대칭이동 · 두 원의 위치 관계 · 공통현 · 점과 직선 사이의 거리",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , h, j] = a;
      const [u, w] = [Math.abs(h), Math.abs(j)].sort((x, y) => x - y);
      return [
        ...pairKeys(...a),
        // 같은 원의 식(상수항만 다른 것)도 유형 안에서 한 번
        `h2f19:tcb:${u}|${w}`,
      ];
    },
    count: 6,
    audit(...a) {
      const collision = keyRegression();
      if (collision) return collision;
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
    if (br >= 2) return changed(g, v.value);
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
        `두 원은 반지름의 길이가 같으므로 두 교점은 각각 두 중심에서 같은 거리에 있다. 따라서 두 교점은 두 중심을 잇는 선분의 수직이등분선인 ${AXIS[k]} 위에 있고 공통현도 ${AXIS[k]} 위에 있다. ${dist}이다.`,
        `중심에서 공통현에 내린 수선은 공통현을 이등분하므로, 공통현의 길이의 절반 $${L / 2}$와 이 거리와 반지름의 길이 $r$ 사이에 $r^{2}=${L / 2}^{2}+${a2}=${R}$이다.`,
      );
    }
    steps.push(`따라서 $${s0}-k=${R}$이고, $k=${v.value}$이다.`);
    return scrub({
      branch: BRANCH[br === 1 ? 1 : 0],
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
    if (form === 8) return res(num(got), [eq("a", got)]);
    if (form === 9) {
      const [x, y] = readCentre(String(slots[0]).trim());
      return res(num(got), [eq(stdLhs(x, y), E(`${x * x + y * y}-k`))]);
    }
    // 인쇄된 원의 일차항은 표준형의 중심으로 해설과 맞대어 변조를 잡는다(x축 대칭은 x 의 일차항이 답에 닿지 않는다)
    const [h, j] = readCentre(String(slots[0]));
    return res(
      num(got),
      [eq("k", got)],
      [eq(stdLhs(h, j), E(`${h * h + j * j}-k`))],
    );
  },
});

/** 인쇄된 원 · 공통현의 길이와 발문의 꼴(갈래 · 대칭)로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]): number {
  if (form === 8) {
    const m = /^\(x-a\)\^\{2\}\+\(y\+(\d+)\)\^\{2\}=(\d+)$/.exec(slots[0]!);
    need(!!m, "원의 식이 다릅니다.");
    const r = Number(m![2]),
      j = -Number(m![1]);
    const a = j + Math.sqrt(2 * r);
    need(r > 0 && a > 0, "양수인 해가 없습니다.");
    return a;
  }
  if (form === 9) {
    const [h, j] = readCentre(slots[0]!);
    // x=y를 넣어 얻은 이차방정식이 실근을 갖지 않고 원이 되는 수를 직접 센다.
    let count = 0;
    for (let k = 1; k < h * h + j * j; k++) if ((h + j) ** 2 < 2 * k) count++;
    return count;
  }
  const br = Math.floor(form / 4);
  const k = form % 4;
  const [h, j] = readCentre(slots[0]!);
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

function readCentre(t: string) {
  const m = /^x\^\{2\}\+y\^\{2\}([+-]\d+)x([+-]\d+)y\+k=0$/.exec(t.trim());
  need(!!m, "원의 식을 읽지 못했습니다.");
  return [-Number(m![1]) / 2, -Number(m![2]) / 2] as const;
}

/** 반현과 축까지 거리의 제곱비. 외접에서는 축의 종류와 구할 상수의 역할로 견준다. */
function pairKeys(...g: Args) {
  const [br, k, h, j, L] = g;
  const axis = k === 3 ? "빗금" : "좌표축";
  if (br === 3) return [`h2f19:apart:${axis}`];
  const r = radius2(g, k);
  const [u, w] = [Math.abs(h), Math.abs(j)].sort((a, b) => a - b);
  const keys = [`h2f19:circle:${u}|${w}|${r}`];
  if (br === 1) {
    const a = L * L,
      b = d2(k, h, j),
      d = gcd2(a, b);
    keys.push(`h2f19:ratio:${a / d}:${b / d}`);
  } else keys.push(`h2f19:touch:${axis}:${br === 0 ? "상수항" : "중심"}`);
  return keys;
}

// 첫 검토에서 걸린 세 쌍을 다시 넣어도 같은 열쇠가 나와야 한다.
function keyRegression() {
  const touch = pairKeys(0, 3, 5, -3, 0);
  for (const [x, y] of [
    [-2, 6],
    [5, 1],
  ] as const)
    if (!pairKeys(0, 3, x, y, 0).some((k) => touch.includes(k)))
      return "외접 조건의 이동과 배수";
  const chord = pairKeys(1, 0, 5, -6, 2);
  if (!pairKeys(1, 1, 6, -3, 2).some((k) => chord.includes(k)))
    return "공통현의 좌표축 맞바꿈";
  if (!pairKeys(1, 1, 12, 2, 4).some((k) => chord.includes(k)))
    return "공통현의 배수";
  return false;
}

function changed(g: Args, value: number) {
  const [br, k, h, j, r2] = g;
  const steps: string[] = [];
  if (br === 2) {
    const t = Math.sqrt(2 * r2);
    steps.push(
      `두 원의 중심은 각각 $(a, ${j})$, $(${j}, a)$이고 반지름의 길이는 모두 $${rootText(r2)}$이다.`,
      `외접하므로 두 중심 사이의 거리가 지름과 같다. 양변을 제곱하면 $2(a+${-j})^{2}=4\\times ${r2}$이다.`,
      `따라서 $(a+${-j})^{2}=${2 * r2}$이므로 $a+${-j}=\\pm ${t}$에서 $a=${j + t}$ 또는 $a=${j - t}$이다.`,
      `이 중 양수는 $a=${value}$이다.`,
    );
  } else {
    const sum = h * h + j * j,
      d = d2(k, h, j),
      low = sum - d / 4;
    steps.push(
      `주어진 식을 고치면 $${stdLhs(h, j)}=${sum}-k$이다. 원이 되려면 $${sum}-k>0$이므로 $k<${sum}$이다.`,
      `두 원의 중심은 $${pt(h, j)}$와 $${pt(j, h)}$이고 두 중심 사이의 거리의 제곱은 $2\\times ${h - j}^{2}=${d}$이다.`,
      `두 원의 반지름의 길이가 같고 중심이 다르므로 만나지 않으려면 두 중심 사이의 거리가 지름보다 커야 한다. 따라서 $${d}>4(${sum}-k)$에서 $k>\\dfrac{${(4 * sum - d) / 2}}{2}$이다.`,
      `그러므로 $${Math.floor(low) + 1}\\le k\\le ${sum - 1}$인 자연수 $k$의 개수는 $${sum - 1}-${Math.floor(low) + 1}+1=${value}$이다.`,
    );
  }
  return scrub({
    branch: BRANCH[0],
    form: formOf(br, k),
    slots: slotsOf(...g),
    answer: `$${value}$`,
    steps,
  });
}
