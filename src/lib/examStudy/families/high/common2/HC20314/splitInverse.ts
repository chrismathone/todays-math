/** 14-2 각 조각의 치역을 먼저 분리하고 경계의 실제 입력을 확인한다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { linear, readLinear } from "../HC20311/kit";

type Args = [
  form: number,
  t: number,
  u: number,
  q: number,
  a: number,
  b: number,
  c: number,
  v: number,
];
const CASES: Args[] = [
  [0, 1, 5, 8, 3, 3, -7, 2],
  [1, 2, 2, 1, 1, -2, 8, -4],
];
const BRANCH = ["이음 높이에서 한 식만 사용", "치역 사이의 공백"] as const;
const show = (r: (number | null)[]) =>
  r.map((z) => (z === null ? "없다" : `$${z}$`)).join(", ");
function solve(
  f: number,
  t: number,
  u: number,
  q: number,
  a: number,
  b: number,
  c: number,
  v: number,
) {
  const top = b * u + c,
    R = t + ((f ? 1 : -1) * (q - v) ** 2) / a,
    L = (v - c) / b;
  const wanted = f ? [R, null, u] : [u, R];
  const slips = f
    ? [
        [R, t, u],
        [R, (q - c) / b, u],
        [L, null, u],
        [R, null, t + (q - top) ** 2 / a],
        [R, u],
        [R, null, -u],
      ]
    : [
        [t, R],
        [u, L],
        [t, L],
        [u, t + (q - v) ** 2 / a],
        [u, t - (q + v) ** 2 / a],
      ];
  return { top, R, L, wanted, slips };
}
function bad(...g: Args) {
  const [f, t, u, q, a, b, c, v] = g,
    { top, R, L, wanted, slips } = solve(...g);
  if (
    a <= 0 ||
    q <= v ||
    t > u ||
    b === 0 ||
    !c ||
    !q ||
    !u ||
    !t ||
    !v ||
    !Number.isInteger(R) ||
    R === v
  )
    return "조각의 조건";
  if (f ? t !== u || top <= q || b > 0 : t === u || top !== q || b < 0)
    return "치역 겹침";
  if (slips.some((z) => show(z) === show(wanted))) return "역함수 구간 오해";
  return false;
}
const end = "로 정한다. 치역을 공역으로 할 때 이 함수의 역함수를 $g$라 하자. ";
export const splitInverse = spec<Args>({
  key: "split-inverse",
  format: "단답형",
  difficulty: "응용",
  title: "두 조각의 치역으로 결정하는 역함수의 입력",
  ability: "reasoning",
  plan: "두 식에서 얻는 함숫값의 범위와 경계의 포함 여부에 따라 역함수의 식을 정한다.",
  why: "두 치역 사이에서 어느 식을 거꾸로 쓸 수 있을지 입력을 나누어야 한다.",
  concepts: [1],
  pre: [],
  bundle: "역함수",
  prompt: [
    "$x<@$ 또는 $x\\ge @$인 모든 실수 $x$에 대하여 $f(x)=\\begin{cases}@&(x<@)\\\\ @&(x\\ge @)\\end{cases}$" +
      end +
      "$g(@)$, $g(@)$의 값을 차례로 구하시오.",
    "모든 실수 $x$에 대하여 $f(x)=\\begin{cases}@&(x\\le @)\\\\ @&(x>@)\\end{cases}$" +
      end +
      "$g(@)$, $g(@)$, $g(@)$의 값을 차례로 구하시오. 정의되지 않는 값은 그 자리에 ‘없다’라고 쓰시오.",
  ],
  args: [],
  more: {
    domain:
      "분리된 두 구간 또는 실수 전체에서 한 식은 무리식, 다른 식은 일차식이다.",
    when: "두 치역이 겹치지 않는다. 빠진 끝을 되살리면 출력에 해당하는 입력이 바뀐다.",
    branch: BRANCH.join(" / "),
    load: "치역 둘 · 열린 지점 · 값의 존재",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, t, u, q, a, b, c, v) => [
      `h2f14:join:${q - b * u - c}:${(v - q) ** 2 / a}:${t - u}`,
    ],
    drop: (...g) => show(solve(...g).slips[0]!),
    audit(...g): false | string {
      const item = splitInverse.make(...g),
        v = byText(item.slots.map(String), g[0]);
      return (
        (item.answer !== v.answer ||
          solve(...g).slips.some((s) => v.answer === show(s))) &&
        "두 식에서 역상 대조"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 출력 구간");
    const [f, t, u, q, a, b, c, v] = g,
      { R, wanted, top } = solve(...g);
    const row = linear(b, c),
      rad = linear(f ? a : -a, f ? -a * t : a * t),
      root = `${q}-\\sqrt{${rad}}`;
    const name = `$${q}-y=\\sqrt{${rad}}$에서 $${rad}=(${q}-y)^{2}$이다.`;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: f ? [row, u, root, t, v, q, top] : [t, u, root, t, row, u, q, v],
      answer: show(wanted),
      steps: [
        f
          ? `$x\\le ${u}$에서 $f(x)\\ge ${top}$이고 $x>${t}$에서 $f(x)<${q}$이다. 각 식에서 이 범위의 함숫값을 모두 얻는다.`
          : `$x<${t}$에서 $f(x)<${q}$이고 $x\\ge ${u}$에서 $f(x)\\ge ${top}$이다. 각 식에서 이 범위의 함숫값을 모두 얻는다.`,
        "각 조각에서 서로 다른 입력은 서로 다른 값을 내고 두 치역도 겹치지 않으므로 역함수가 있다.",
        f
          ? `$f(${u})=${top}$이므로 $g(${top})=${u}$이다. $${q}$는 어느 치역에도 속하지 않으므로 $g(${q})$는 정의되지 않는다.`
          : `$${q}$는 둘째 식의 함숫값이다. $${row}=${q}$에서 $g(${q})=${u}$이다.`,
        `${name} $y=${v}$이면 $${rad}=${(q - v) ** 2}$에서 $x=${R}$이고 $${R}${f ? ">" : "<"}${t}$이므로 $g(${v})=${R}$이다.`,
        `따라서 구하는 값은 차례로 ${show(wanted)}이다.`,
      ],
    };
  },
  check: byText,
});
function byText(s: readonly string[], f: number) {
  const [a, b] = readLinear(s[f ? 0 : 4]!),
    [c, d] = readLinear(s[2]!.match(/\\sqrt\{([^}]+)\}/)![1]!);
  const q = Number(s[2]!.split("-")[0]!),
    t = Number(s[3]),
    u = Number(s[f ? 1 : 5]);
  need(
    c * t + d === 0 &&
      q > 0 &&
      t <= u &&
      (f
        ? t === u && a < 0 && c > 0
        : t === Number(s[0]) && u === Number(s[1]) && a > 0 && c < 0),
    "합치는 곳",
  );
  const outputs = s.slice(f ? 4 : 6).map(Number);
  need(
    (f ? outputs[1] : outputs[0]) === q && (!f || outputs[2] === a * u + b),
    "두 치역 사이의 경계",
  );
  const valid = outputs.map((y) => {
    const v = (y - b) / a,
      w = ((q - y) ** 2 - d) / c;
    const line = f ? v <= u : v >= u,
      rad = y <= q && (f ? w > t : w < t);
    need(!(line && rad), "한 입력에 한 값");
    return line ? v : rad ? w : null;
  });
  need(a * u + b >= q, "공역의 두 부분");
  return res(show(valid), [q, a * u + b, ...valid.filter((v) => v !== null)]);
}
