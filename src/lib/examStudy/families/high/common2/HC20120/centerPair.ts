/** 20-1 양 끝에 미지수가 하나씩 있거나 중심과 한 끝에 흩어져 있다. 두 갈래 모두 옮긴 점의 미지수가 필요하다. */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { direction, minusText, par, plusText, scrub } from "./kit";

const BRANCH = ["두 끝점", "중심과 한 끝점"] as const;
// A(x,y) · C(h,k) · B(u,v). 숨기는 좌표는 A의 x 또는 C의 x, B의 y.
type Args = [form: number, x: number, y: number, h: number, k: number];

function solve(form: number, x: number, y: number, h: number, k: number) {
  const center = form >= 2 && form !== 5;
  const u = 2 * h - x;
  const a = center ? h : x;
  const b = 2 * k - y;
  const ask = (m: number, t: number) => (formOf(form) === 0 ? m + t : m - t);
  // 중점의 식에서 두 배를 빠뜨리거나 중심과 한 끝을 바꾼 식을 끝까지 푼다.
  const slips = [
    ask(center ? x + u : h - u, k - y),
    ask(center ? 2 * x - u : (u + h) / 2, 2 * y - k),
    ask(center ? 2 * u - x : 2 * u - h, (k + y) / 2),
    ask(center ? 0 : -u, -y),
    ask(center ? (x + u) / 2 : u, y),
    ask(center ? k : 2 * k - u, center ? x + u - y : 2 * h - y),

    ask(a, k - y),
    ask(center ? x + u : h - u, b),
    ask(a, -y),
    ask(center ? -(x + u) / 2 : -u, b),
    ask(-a, b),
    ask(a, -b),
    ask(-a, -b),
  ];
  if (form >= 4) {
    // 양 끝 좌표의 합을 중심 좌표의 t배로 본다.
    const result = (t: number, scale = 2, offset = 10) => {
      const z =
        form === 4
          ? t === 0
            ? 0
            : (x + u) / t
          : (t * h - offset) / (1 + scale);
      const w = t * (form === 4 ? z - 4 : k) - y;
      return form === 4 ? z - w : z + w;
    };
    return {
      a,
      b,
      u,
      answer: result(2),
      slips: [
        result(1),
        result(-1),
        form === 4 ? y : result(0),
        result(-2),
        form === 4 ? a - (k - y) : a + (k - y),
        form === 4 ? a - y : a + y,
        form === 4 ? x + u - b : result(2, 1),
        form === 4 ? a - (2 * a - y) : result(2, 2, 0),
        form === 4 ? k - b : u + b,
        form === 4 ? b - a : -a + b,
      ],
    };
  }
  return { a, b, u, answer: ask(a, b), slips };
}

function bad(...args: Args) {
  const [form, x, y, h, k] = args;
  const { a, b, u, answer, slips } = solve(...args);
  if ((form === 4 && k !== h - 4) || (form === 5 && u !== 2 * x + 10))
    return "계수 조건";
  if (![0, 1, 2, 3, 4, 5].includes(form)) return "꼴";
  if ([x, y, h, k, u, b].some((t) => !t || Math.abs(t) > 11))
    return "범위 밖의 좌표";
  if (x + u === 0 || x === h || y === k || Math.abs(a) === Math.abs(b))
    return "같은 좌표";
  // 양 끝에 문자가 있는 꼴은 앞 차시의 좌표 범위를 벗어나는 방향을 쓴다. 중심 좌표가 미지수이면 중점 조건을 거꾸로 쓴다.
  if (form < 2 && Number(direction(x - h, y - k).split(":")[1]) <= 7)
    return "앞 차시에서 쓸 수 있는 방향";
  if (
    !answer ||
    Math.abs(answer) > 54 ||
    (form === 4
      ? [x, y, u, 4]
      : form === 5
        ? [y, h, k, 10]
        : [form < 2 ? h : x, y, k, u]
    )
      .map(Math.abs)
      .includes(Math.abs(answer))
  )
    return "답의 크기 또는 발문의 수";
  if (slips.includes(answer)) return "틀린 식으로도 답이 같다";
  return false;
}
// 원래 발문 순서를 유지하고 처음 두 경우에 미지수 사이의 관계를 둔다.
const CASES: Args[] = [
  [4, 4, -6, 5, 1],
  [5, -4, 5, -1, 1],
  [2, -10, -4, -1, 3],
  [1, -6, 7, -4, -2],
  [3, -4, 11, -3, 1],
  [1, -3, 6, 4, -2],
  [2, 2, 11, -2, 4],
  [1, 3, -11, -4, -1],
];
const formOf = (f: number) => (f === 4 ? 1 : f === 5 ? 0 : f % 2);
function slots(form: number, x: number, y: number, h: number, k: number) {
  return [
    `(${form < 2 || form === 5 ? "a" : x}, ${y})`,
    `(${form < 2 || form === 5 ? h : "a"}, ${form === 4 ? "a-4" : k})`,
    `(${form === 5 ? "2a+10" : 2 * h - x}, b)`,
  ];
}
const head =
  "점 $\\mathrm{A}@$를 점 $\\mathrm{C}@$에 대하여 대칭이동한 점이 $\\mathrm{B}@$일 때, ";
export const centerPair = spec<Args>({
  key: "center-pair",
  format: "단답형",
  difficulty: "기본",
  title: "한 점에 대하여 대칭인 두 점",
  ability: "calculation",
  plan: "대칭의 중심이 두 점을 잇는 선분의 중점임을 이용하여 좌표마다 식을 세운다.",
  why: "한 좌표에서 끝점을 구하고 다른 좌표에서는 미지수가 놓인 자리에 따라 중심 또는 끝점을 구한다.",
  concepts: [1],
  pre: [],
  bundle: "중심",
  prompt: [head + "$a+b$의 값을 구하시오.", head + "$a-b$의 값을 구하시오."],
  args: [],
  more: {
    domain:
      "양 끝의 좌표는 절댓값 11 이하, 중심의 좌표는 절댓값 5 이하인 정수로 모두 0이 아니다. 두 좌표에 같은 미지수가 나타나는 경우를 포함한다.",
    when: "중심의 두 배를 쓰지 않거나 중심과 끝점을 바꾸거나 원점에 대하여 대칭이동하면 답이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "중점의 두 좌표와 대칭점",
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_, x, y, h, k) => [`end:1:1:${direction(x - h, y - k)}`],
    count: 8,
    drop: (...g) => `$${solve(...g).slips[0]}$`,
    audit(...g) {
      return (
        byText(slots(...g), formOf(g[0])).answer !== solve(...g).answer &&
        "중점 조건과 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("조건을 확인한다.");
    const [form, x, y, h, k] = g;
    const { a, b, u, answer } = solve(...g);
    const first =
      form < 2 ? `${plusText("a", u)}=${2 * h}` : `${plusText(x, u)}=2a`;
    return scrub({
      form: formOf(form),
      branch: BRANCH[form < 2 || form === 5 ? 0 : 1],
      slots: slots(...g),
      answer: `$${answer}$`,
      steps: [
        "점 $\\mathrm{C}$는 선분 $\\overline{\\mathrm{AB}}$의 중점이므로 두 끝점의 $x$좌표의 합과 $y$좌표의 합은 각각 점 $\\mathrm{C}$의 $x$좌표와 $y$좌표의 두 배이다.",
        `$${form === 5 ? "a+2a+10=-2" : first}$, $${plusText("b", y)}=${form === 4 ? "2(a-4)" : 2 * k}$이다.`,
        form === 5
          ? `첫째 식에서 $3a=${2 * h - 10}$이므로 $a=${a}$이고, 둘째 식에서 $b=${b}$이다.`
          : form === 4
            ? `첫째 식에서 $a=${a}$이다. 이를 둘째 식에 대입하면 $b=${minusText(2 * k, y)}=${b}$이다.`
            : `따라서 $a=${form < 2 ? minusText(2 * h, u) : `\\dfrac{${x + u}}{2}`}=${a}$, $b=${minusText(2 * k, y)}=${b}$이다.`,
        formOf(form) === 0
          ? `그러므로 $a+b=${a}+${par(b)}=${answer}$이다.`
          : `그러므로 $a-b=${minusText(a, b)}=${answer}$이다.`,
      ],
    });
  },
  check(s, f) {
    const { a, b, answer } = byText(s.map(String), f);
    return res(n(answer), [eq("a", a)], [eq("b", b)]);
  },
});

// 인쇄한 점만 읽고 대칭의 중심에서 양 끝으로 잰 좌표 차가 반대임을 확인한다.
function byText(s: string[], form: number) {
  if (s[1]!.includes("a-4") || s[2]!.includes("2a")) {
    const rows = s.map((v) =>
      /^\((a|2a[+-]\d+|-?\d+), (a[+-]\d+|b|-?\d+)\)$/.exec(v.trim()),
    );
    need(rows.every(Boolean), "좌표를 읽는다.");
    const coord = (t: string, z: number) =>
      t.includes("a")
        ? (t[0] === "2" ? 2 : 1) * z + Number(t.split("a")[1])
        : Number(t);
    const at = (z: number) =>
      coord(rows[0]![1]!, z) +
      coord(rows[2]![1]!, z) -
      2 * coord(rows[1]![1]!, z);
    const a = at(0) / (at(0) - at(1));
    const b = 2 * coord(rows[1]![2]!, a) - Number(rows[0]![2]);
    return { a, b, answer: form ? a - b : a + b };
  }
  const [[x, y], [h, k], [u, b0]] = s.map((t) => {
    const m = /^\((a|-?\d+), (b|-?\d+)\)$/.exec(t.trim());
    need(!!m, "좌표를 읽을 수 없습니다.");
    return [m![1]!, m![2]!] as const;
  }) as [[string, string], [string, string], [string, string]];
  need((x === "a") !== (h === "a") && b0 === "b", "미지수의 자리가 다릅니다.");
  const a =
    x === "a"
      ? Number(h) - (Number(u) - Number(h))
      : Number(x) + (Number(u) - Number(x)) / 2;
  const b = Number(k) - (Number(y) - Number(k));
  return { a, b, answer: form === 0 ? a + b : a - b };
}
