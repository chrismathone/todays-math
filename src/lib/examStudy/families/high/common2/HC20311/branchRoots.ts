/** 11-8 교점의 가로좌표를 옮겨 두 근의 위치까지 확인한다. */
import { need, res, poly } from "../../check";
import { spec, type Marked } from "../../spec";
import { minusText, plusText, ratio, shape } from "./kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";
type Args = [f: number, p: number, q: number, d: number, h: number];
const CASES: Args[] = [
  [0, 3, 5, 3, 0],
  [1, -2, 6, 2, 0],
  [2, -4, 1, 8, 16],
  [3, 2, -3, 5, 7],
];
const BRANCH = ["한쪽에 두 교점", "두 경계 안의 두 교점"] as const;
const print = (l: number | undefined, h: number) =>
  `$${l === undefined ? "" : l + "<"}m<${h}$`;
function solve(f: number, p: number, q: number, d: number, h: number) {
  const k = (f < 2 ? -1 : 1) * d * d;
  const lo = [undefined, 0, p + q + 2 * d, -d * d][f];
  const hi = [q - p - 2 * d, d * d, p + q + h + (d * d) / h, h * (h - 2 * d)][
    f
  ]!;
  const slips = [`$m\\le ${hi}$`, print(lo, hi + 1)];
  if (f === 0)
    slips.push(
      print(undefined, q - p + 2 * d),
      print(undefined, q + p - 2 * d),
    );
  if (f === 1) slips.push(print(undefined, hi), print(-hi, 0));
  if (f === 2) slips.push(print(lo, 2 * h + p + q), print(lo, hi - 2 * p));
  if (f === 3) slips.push(print(lo, 0), print(lo, -hi));
  return { lo, hi, k, slips };
}
function bad(...g: Args) {
  const [f, p, q, d, h] = g,
    { hi, lo, slips } = solve(...g);
  if (
    !p ||
    !q ||
    d < 2 ||
    (f > 1 && !(d < h && h < 2 * d + 1 && Number.isInteger(hi)))
  )
    return "두 경계";
  if ((lo !== undefined && lo >= hi) || slips.includes(print(lo, hi)))
    return "오류 경계";
  return false;
}
const prompt = "두 그래프 $y=@$, $y=@$가 ";
const end =
  "서로 다른 두 점에서 만나도록 하는 실수 $m$의 값의 범위를 구하는 과정을 서술하시오.";
const ray = prompt + "$x>@$인 부분에서 " + end;
const segment = prompt + "$@<x<@$인 부분에서 " + end;
function lines(...g: Args) {
  const [f, p, q, d, h] = g,
    { k } = solve(...g),
    den = minusText("x", p);
  const first = plusText(ratio(f === 3 ? "m" : String(k), den), q);
  const second = [
    "x+m",
    plusText(`m(${den})`, q - 4 * d),
    "-x+m",
    plusText("x", q - p - 2 * d),
  ][f]!;
  return [first, second, p, ...(f > 1 ? [p + h] : [])];
}
export const branchRoots = spec<Args>({
  key: "branch-roots",
  format: "서술형",
  difficulty: "심화중",
  title: "한쪽 가지 안에서 직선과 두 번 만나는 조건",
  ability: "reasoning",
  plan: "교점 방정식의 두 근이 지정된 구간 안에 있는 조건을 함께 사용한다.",
  why: "실근의 개수를 정하고 두 근의 부호나 구간의 경계까지 고려해야 한다.",
  concepts: [1],
  pre: [],
  bundle: "교점",
  prompt: [
    ray,
    ray.replace(
      "두 그래프 $y=@$, $y=@$가",
      "그래프 $y=@$와 기울기가 $m$인 직선 $y=@$가",
    ),
    segment,
    segment.replace(
      "두 그래프 $y=@$, $y=@$가",
      "함수 $f(x)=@$의 그래프와 직선 $y=@$가",
    ),
  ],
  args: [],
  more: {
    domain:
      "직선의 기울기나 절편 또는 분자의 상수가 변한다. 구간은 분모의 근에서 시작한다.",
    when: "중근을 허용하거나 근의 부호 또는 오른쪽 경계를 빼면 범위가 다르다.",
    branch: BRANCH.join(" / "),
    load: "이차식 · 두 실근 · 위치 조건",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, _p, _q, d, h) =>
      f === 3 ? [`h2f11:cut:${h / d}`] : [shape(d * d)],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = branchRoots.make(...g),
        v = independent(r.slots.map(String), g[0]);
      return (
        (v.answer !== r.answer ||
          solve(...g).slips.includes(String(v.answer))) &&
        "교점 위치를 확인한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("가지 조건");
    const [f, p, q, d, h] = g,
      { k, lo, hi } = solve(...g),
      w = d * d;
    const S = [`${q - p}-m`, `${2 * d}`, plusText("m", -p - q), `${2 * d}`][f]!;
    const eq = [
      `t^{2}+(${minusText("m", q - p)})t+${w}`,
      `mt^{2}-${4 * d}t+${w}`,
      `t^{2}-(${S})t+${w}`,
      `t^{2}-${2 * d}t-m`,
    ][f]!;
    const dom = f < 2 ? "t>0" : `0<t<${h}`;
    const m1: Marked = [
      `두 식의 우변을 같게 놓고 $x=${plusText("t", p)}$을 대입한다. 분모 $t$는 양수이므로 양변에 곱하면 $${eq}=0$이다.`,
      "두 식을 같게 놓았으나 전개에 오류가 있다.",
      "치환 없이 $x$로 교점 방정식을 세워도 이 기준은 만점이다.",
      "분모를 곱할 때 한 항을 빠뜨렸다.",
      undefined,
      { evidence: "교점 방정식" },
    ];
    const m2: Marked = [
      [
        `서로 다른 두 실근의 조건은 $(${S})^{2}>${4 * w}$이다. 두 근의 곱이 $${w}$이므로 두 근이 모두 양수이려면 합 $${S}$가 양수여야 하고 그 역도 성립한다.`,
        `$m=0$이면 일차방정식이다. $m\\ne 0$일 때 서로 다른 두 실근을 가질 조건은 $${16 * w}-${4 * w}m>0$이다. 두 근의 곱 $\\dfrac{${w}}{m}$과 합 $\\dfrac{${4 * d}}{m}$이 모두 양수일 조건은 $m>0$이다.`,
        `두 실근이 서로 다르려면 $(${S})^{2}>${4 * w}$이다. 곱은 $${w}>0$이므로 합 $${S}$가 양수일 때만 두 근이 모두 양수이다. 따라서 $${S}>${2 * d}$이다.`,
        `서로 다른 두 실근을 가질 조건은 $${4 * w}+4m>0$이다. 두 근의 합은 $${2 * d}>0$이므로 두 근이 양수일 조건은 $-m>0$이다.`,
      ][f]!,
      "서로 다른 두 실근의 존재와 두 근의 부호 중 한쪽만 근거를 댔다.",
      "근의 공식이나 완전제곱식으로 두 실근의 존재와 위치를 함께 보여도 된다." +
        (f === 1 ? " 두 근이 있으려면 $m\\ne 0$을 식이나 말로 확인한다." : "") +
        carry,
      "판별식이 양수이면 항상 양의 두 근을 갖는다고 보았다.",
      undefined,
      { evidence: "서로 다른 실근과 부호 조건" },
    ];
    const m3: Marked = [
      [
        `$${S}>${2 * d}$를 풀면 $m<${hi}$이다.`,
        `두 조건을 함께 풀면 $0<m<${hi}$이다. 이때 두 근이 모두 양수이므로 두 교점을 얻는다.`,
        `두 근의 곱이 $${w}<${h}^{2}$이므로 작은 근은 $${h}$보다 작다. 큰 근도 $${h}$보다 작을 조건은 $t=${h}$에서 좌변이 양수인 것이다. $${h * h + w}-${h}(${S})>0$에서 $m<${hi}$이다.`,
        `두 근의 평균이 $${d}<${h}$이므로 작은 근은 $${h}$보다 작다. 큰 근도 $${h}$보다 작을 조건은 $t=${h}$에서 좌변이 양수인 것이다. $${h * h - 2 * d * h}-m>0$에서 $m<${hi}$이다.`,
      ][f]!,
      f < 2
        ? "두 조건을 얻고도 범위를 합치는 셈에 실수가 있다."
        : "오른쪽 끝을 대입했으나 두 근의 위치에 관한 근거가 부족하다.",
      (f < 2
        ? "다른 단계에서 두 근의 위치까지 보였어도 만점이다."
        : "완전제곱식으로 두 근이 범위 안에 있음을 한 번에 보여도 된다.") +
        carry,
      f < 2
        ? "중근도 두 점으로 세었다."
        : "오른쪽 끝에서 만나는 점도 포함했다.",
      undefined,
      {
        evidence: f < 2 ? "조건의 결합과 충분성" : "오른쪽 경계와 두 근의 위치",
      },
    ];
    const answer = print(lo, hi);
    return {
      branch: BRANCH[f < 2 ? 0 : 1],
      form: f,
      slots: lines(...g),
      answer,
      answerError: "경계에서 등호를 포함했다. " + conclusion,
      steps: [
        `$t=${minusText("x", p)}$로 놓으면 $${dom}$이다.`,
        m1,
        m2,
        m3,
        f === 0
          ? "이 범위에서는 두 근이 모두 양수이므로 두 교점을 얻는다."
          : `따라서 구하는 범위는 ${answer}이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[], f: number) {
  const [, top, qText] = s[0]!.match(
    /^\\dfrac\{(-?\d+|m)\}\{x[+-]\d+\}([+-]\d+)$/,
  )!;
  const p = Number(s[2]),
    bottom = Number(s[0]!.split("}{x")[1]!.split("}")[0]);
  need(bottom === -p, "분모의 제외값");
  const gap = Number(s[3]) - p,
    q = Number(qText),
    line = s[1]!;
  const y = (x: number, m: number) =>
    f === 1
      ? m * (x + Number(line.split(")")[0]!.split("x")[1])) +
        Number(line.split(")")[1])
      : f === 3
        ? x + Number(line.slice(1))
        : (line.startsWith("-") ? -x : x) + (line.endsWith("-m") ? -m : m);
  const at = (t: number, m: number) =>
    t * (y(p + t, m) - q) - (top === "m" ? m : Number(top));
  const A = at(2, 1) - 2 * at(1, 1) + at(0, 1);
  need(A === (f === 2 ? -2 : 2), "이차항");
  const diff = at(1, 1) - at(0, 1) - (at(1, 0) - at(0, 0));
  need(
    diff === (f === 3 ? 0 : 1),
    "직선의 두 식에 1과 0을 넣어 매개변수 항을 확인한다.",
  );
  const v = Number(top);
  if (f === 0 || f === 2) {
    const sense = f === 2 ? 1 : -1,
      level = (q - y(p, 0)) * sense;
    const d = Math.sqrt(v * sense);
    const edge = level + 2 * d;
    return f === 0
      ? res(print(undefined, -edge), [0], [4 * d * d], [2 * d])
      : res(print(edge, level + gap + v / gap), [0], [4 * d * d], [gap]);
  }
  const sum = q - y(p, 0);
  if (f === 1)
    return res(
      print(0, (-sum * sum) / (4 * v)),
      [0],
      [poly([4 * v, sum * sum], "m")],
      [0],
    );
  return res(
    print((-sum * sum) / 4, gap * (gap - sum)),
    [0],
    [poly([4, sum * sum], "m")],
    [gap],
  );
}
