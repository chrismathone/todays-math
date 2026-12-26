/** 12-1 분모에 있는 근호는 그 값이 0일 때 식 전체가 정의되는지 먼저 살핀다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { minusText, linear, ratio, readLinear } from "../HC20311/kit";

type Args = [form: number, l: number, h: number, c: number];
const CASES: Args[] = [
  [0, -4, 2, 0],
  [1, 2, 9, 2],
  [2, -6, 3, -1],
  [3, -3, 5, 3],
];
const BRANCH = ["오른쪽 끝 제외", "중간 한 값 제외"] as const;
const list = (a: number[]) => a.map((x) => `$${x}$`).join(", ");
function solve(f: number, l: number, h: number, c: number) {
  const skip = f === 1 ? h - c * c : c;
  const remove = (a: number, b: number, u: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => x !== u);
  const last = f === 0 || f === 3 ? h - 1 : h;
  const wanted = remove(l, last, f ? skip : Infinity);
  const slips = [
    remove(l, h, Infinity),
    remove(l + 1, last, f ? skip : Infinity),
  ];
  if (f === 1 || f === 3) slips.push(remove(l, last, Infinity));
  if (f === 1) slips.push(remove(l, last, h - c), remove(l, h - 1, skip));
  if (f === 2) slips.push(remove(l, h - 1, c), remove(l, h, -c));
  if (f === 3) slips.push(remove(l, h, skip), remove(l, last, -skip));
  return { skip, last, wanted, slips };
}
function bad(...g: Args) {
  const [f, l, h, c] = g;
  if (!l || !h || l >= h || h - l > 9 || h - l < 4 || (f === 1 && c <= 1))
    return "구간과 근호";
  const { skip, last, wanted, slips } = solve(...g);
  if (f && (skip <= l || skip >= last)) return "가운데 점";
  if (slips.some((u) => list(u) === list(wanted))) return "끝이나 분모의 처리";
  return false;
}
const root = (t: string) => `\\sqrt{${t}}`;
const prompt = "식 $@$의 값이 실수가 되도록 하는 정수 $x$를 모두 쓰시오.";
export const radicalInputs = spec<Args>({
  key: "radical-inputs",
  format: "단답형",
  difficulty: "기본",
  title: "두 근호와 분모의 조건을 동시에 만족하는 정수",
  ability: "reasoning",
  plan: "두 근호 안이 모두 음수가 아닌 범위에서 분모가 0이 되는 입력을 뺀다.",
  why: "근호가 놓인 자리에 따라 양 끝의 포함 여부와 구간 안의 제외값이 달라진다.",
  concepts: [1],
  pre: [],
  bundle: "실수 조건",
  prompt: [prompt, prompt, prompt, prompt],
  args: [],
  more: {
    domain:
      "두 근호 안은 기울기가 1과 음의 1인 일차식이다. 두 끝은 서로 다른 정수이다.",
    when: "두 끝을 모두 넣거나 근호 안이 반드시 양수여야 한다고 두면 정수 목록이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "근호 두 개 · 분모의 근",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, l, h, c) => [
      `h2f12:allowed:${h - l}:${f ? solve(f, l, h, c).skip - l : "끝"}`,
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("두 근호의 범위");
    const [f, l, h, c] = g,
      { skip, wanted } = solve(...g);
    const a = minusText("x", l),
      b = linear(-1, h),
      u = root(a),
      v = root(b),
      den = minusText("x", c);
    const expr = [
      ratio(u, v),
      ratio(u, minusText(v, c)),
      ratio(u + v, den),
      ratio(u, "(" + den + ")" + v),
    ][f]!;
    const edge = f === 0 || f === 3;
    const reason = [
      `분모 $${v}$가 $0$이 되지 않으려면 $${b}>0$이어야 하므로 $x<${h}$이다.`,
      `분모가 $0$이 되려면 $${v}=${c}$이다. 양변이 음수가 아니므로 $${b}=${c * c}$에서 $x=${skip}$을 제외한다.`,
      `분모 $${den}$이 $0$이 되는 $x=${skip}$을 제외한다.`,
      `분모의 근호에서 $${b}>0$이어야 하므로 $x<${h}$이다. 또 다른 인수에서 $x=${skip}$도 제외한다.`,
    ][f]!;
    return {
      form: f,
      branch: BRANCH[edge ? 0 : 1],
      slots: [expr],
      answer: list(wanted),
      steps: [
        `$${a}\\ge 0$, $${b}\\ge 0$에서 $${l}\\le x\\le ${h}$이다.`,
        reason,
        `따라서 구하는 정수는 ${list(wanted)}이다.`,
      ],
    };
  },
  check([t]) {
    const [u, v] = [...t!.matchAll(/\\sqrt\{([^{}]+)\}/g)].map((m) =>
      readLinear(m[1]!),
    );
    const cuts = [...t!.matchAll(/\}\{\(?(x[+-]\d+)[\)}]/g)].map(
      (m) => readLinear(m[1]!)[1],
    );
    const withRoot = t!.split("}{").at(-1)!.includes("\\sqrt"),
      offset = Number(t!.match(/\}\-(\d+)\}$/)?.[1] ?? 0);
    need(
      u![0] === 1 &&
        v![0] === -1 &&
        Math.abs(u![1]) < 25 &&
        Math.abs(v![1]) < 25,
      "근호의 방향",
    );
    const vals: number[] = [];
    for (let x = -25; x <= 25; x++) {
      const a = x + u![1],
        b = v![1] - x;
      if (a < 0 || b < 0 || cuts.some((k) => x + k === 0)) continue;
      if (withRoot && Math.sqrt(b) === offset) continue;
      vals.push(x);
    }
    return res(list(vals), [-u![1], v![1], ...vals]);
  },
});
