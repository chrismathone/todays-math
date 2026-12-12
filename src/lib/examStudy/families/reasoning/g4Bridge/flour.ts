import { fracLatex, unitNum } from "@/lib/elementary/format";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Bound = "적다" | "많지 않다" | "많다" | "적지 않다";
type Baking = readonly [
  initial: number,
  firstClass: number,
  secondClass: number,
  left: number,
  afterOne: number,
  oneRule: Bound,
  afterTwo: number,
  twoRule: Bound,
];
// All weights are in sevenths of a kilogram. Both scale readings are
// reachable exactly. Equality is either required to keep a row or to reject it.
const baking: readonly Baking[] = [
  [50, 9, 11, 17, 41, "적다", 30, "적다"],
  [72, 23, 18, 12, 54, "적다", 31, "많지 않다"],
  [64, 18, 16, 13, 48, "적다", 30, "적지 않다"],
  [58, 11, 23, 12, 46, "많지 않다", 24, "많지 않다"],
  [71, 25, 23, 13, 48, "많지 않다", 23, "많다"],
  [78, 15, 26, 17, 58, "많지 않다", 37, "적지 않다"],
  [86, 19, 22, 18, 59, "많다", 45, "적다"],
  [72, 11, 23, 12, 46, "많다", 23, "많다"],
  [57, 12, 8, 12, 32, "많다", 24, "적지 않다"],
  [71, 15, 19, 19, 53, "적지 않다", 38, "적다"],
  [78, 26, 15, 13, 54, "적지 않다", 37, "많지 않다"],
  [57, 13, 20, 13, 44, "적지 않다", 24, "많다"],
];

const kg = (n: number) => unitNum(fracLatex(n, 7), "kg");
const whole = (n: number) => Math.floor(n / 7);
const inPieces = (n: number) => `$${whole(n)}\\times7+${n % 7}=${n}$조각`;
const classes = ["가반", "나반", "다반"];

function borrow(a: number, b: number) {
  check(a > b && a % 7 < b % 7);
  return `${kg(a)}에서 ${kg(b)}을 뺄 때 분수 부분의 조각 수가 $${a % 7}<${b % 7}$이므로 자연수 부분에서 $1$을 가져온다. 자연수 부분은 $${whole(a)}-1-${whole(b)}=${whole(a - b)}$이고, 분수 부분에는 $${a % 7}+7-${b % 7}=${(a - b) % 7}$조각이 남아 ${kg(a - b)}이다.`;
}

function flour([
  initial,
  firstClass,
  secondClass,
  left,
  afterOne,
  oneRule,
  afterTwo,
  twoRule,
]: Baking): ReasoningCase {
  const used = initial - left,
    known = firstClass + secondClass;
  const amounts = [firstClass, secondClass, used - known];
  const firstCut = initial - afterOne,
    lastCut = afterTwo - left;
  function choose(cut: number, rule: Bound, first: boolean) {
    const less = rule === "적다" || rule === "많지 않다";
    const wantLarge = first ? less : !less;
    const equal = rule.includes("않다");
    const selected = classes.filter((_, i) =>
      amounts[i] === cut
        ? equal
        : wantLarge
          ? amounts[i] > cut
          : amounts[i] < cut,
    );
    const tied = classes[amounts.indexOf(cut)];
    check(tied && selected.length === 2);
    const place = first ? "처음" : "마지막";
    const values = amounts.map((v, i) => `${classes[i]}은 ${kg(v)}`).join(", ");
    const allowed = `${kg(cut)}보다 ${wantLarge ? "많이" : "적게"} 가져가는 반을 고른다. ${values}이다. 기준과 양이 같은 ${tied}은 ${equal ? "포함한다" : "제외한다"}. 따라서 ${place}에 올 수 있는 반은 ${selected.join("과 ")}이다.`;
    return { selected, allowed, tied, equal };
  }
  const first = choose(firstCut, oneRule, true),
    last = choose(lastCut, twoRule, false);
  const overlap = first.selected.filter((name) => last.selected.includes(name));
  const order = first.selected.flatMap((name) =>
    last.selected
      .filter((end) => end !== name)
      .map((end) => {
        const middle = classes.find((v) => v !== name && v !== end)!;
        const x = amounts[classes.indexOf(name)],
          y = amounts[classes.indexOf(middle)],
          z = amounts[classes.indexOf(end)];
        const r = initial - x,
          s = r - y;
        const show = `(${name}, ${middle}, ${end})`;
        const sign = (n: number, t: number) =>
          n > t ? ">" : n < t ? "<" : "=";
        return {
          show,
          text: `${show} 순서이면 처음에는 $${initial}-${x}=${r}$조각, 다음에는 $${r}-${y}=${s}$조각이 남는다. $${r}${sign(r, afterOne)}${afterOne}$이고 $${s}${sign(s, afterTwo)}${afterTwo}$이므로 두 기록에 모두 맞는다. 마지막에는 $${s}-${z}=${left}$조각이 남는다.`,
        };
      }),
  );
  check(order.length >= 2 && new Set(amounts).size === 3);
  order.sort((p, q) => (p.show < q.show ? -1 : p.show > q.show ? 1 : 0));
  const answer = `다반이 가져간 양은 ${kg(amounts[2])}이고 가능한 순서는 ${order.map((o) => o.show).join(", ")}`;
  const carry = (firstClass % 7) + (secondClass % 7);
  const extra =
    carry >= 7
      ? `이 중 $7$조각으로 $1$을 만들어 자연수 부분에 보태면 $${whole(firstClass) + whole(secondClass)}+1=${whole(known)}$이고 $${carry}-7=${carry - 7}$조각이 남는다.`
      : "일곱 조각이 되지 않으므로 그대로 둔다.";
  return {
    parameters: {
      initial,
      firstClass,
      secondClass,
      left,
      afterOne,
      oneRule,
      afterTwo,
      twoRule,
    },
    branch:
      overlap.length === 2
        ? "처음과 끝 후보가 모두 겹침"
        : "처음과 끝 후보가 하나만 겹침",
    content: `밀가루 ${kg(initial)}에서 가반, 나반, 다반이 차례를 정해 한 번씩 가져가니 ${kg(left)}이 남았다. 가반은 ${kg(firstClass)}, 나반은 ${kg(secondClass)}을 가져갔다.\n\n첫 번째 반이 가져간 뒤 남은 양은 ${kg(afterOne)}보다 ${oneRule}. 두 번째 반이 가져간 뒤 남은 양은 ${kg(afterTwo)}보다 ${twoRule}. 다반이 가져간 양과 세 반이 가져간 순서로 가능한 경우를 모두 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `다반의 양까지 알아야 세 반을 비교할 수 있다. 한 조각은 ${kg(1)}이고 $1=\\frac{7}{7}$이므로 자연수 부분에서 $1$을 가져오면 일곱 조각이 생긴다.`,
      `처음 양에서 마지막에 남은 양을 빼면 세 반이 가져간 양이다. ${borrow(initial, left)}`,
      `가반과 나반의 양을 더하면 자연수 부분은 $${whole(firstClass)}+${whole(secondClass)}=${whole(firstClass) + whole(secondClass)}$이고 분수 부분은 $${firstClass % 7}+${secondClass % 7}=${carry}$조각이다. ${extra} 두 반의 양은 ${kg(known)}이다.`,
      `세 반의 양에서 두 반의 양을 빼면 다반의 양이다. ${borrow(used, known)}`,
      `처음에 많이 가져갈수록 남는 양은 적어진다. 첫 기록에 적힌 양만큼 정확히 남게 하는 양을 먼저 구한다. ${borrow(initial, afterOne)}`,
      `남은 양은 ${kg(afterOne)}보다 ${oneRule}. 첫 반으로는 ${first.allowed}`,
      `두 번째 반이 가져간 뒤에는 마지막 반이 가져갈 양과 끝까지 남을 양만 있다. 이때 많이 남을수록 마지막 반이 더 많이 가져간다. ${borrow(afterTwo, left)}`,
      `두 번째 기록은 ${kg(afterTwo)}보다 ${twoRule}는 뜻이다. 마지막 반으로는 ${last.allowed}`,
      `처음과 마지막에 올 수 있는 반을 하나씩 짝지으면 $2\\times2=4$가지이다. 각 반은 한 번씩만 가져가므로 ${overlap.map((name) => `(${name}, ${name})`).join(", ")}처럼 처음과 마지막에 같은 반을 고른 짝은 뺀다. 남은 $4-${overlap.length}=${order.length}$가지에서 가운데 반은 쓰지 않은 한 반으로 정해진다.`,
      `한 조각씩 세어 기록을 확인한다. 처음 양은 ${inPieces(initial)}, 가반은 ${inPieces(firstClass)}, 나반은 ${inPieces(secondClass)}, 다반은 ${inPieces(amounts[2])}이다. 비교할 두 양은 차례로 ${inPieces(afterOne)}, ${inPieces(afterTwo)}이고 마지막에 남은 양은 ${inPieces(left)}이다.`,
      ...order.map((o) => o.text),
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `자연수 $1$을 일곱 조각으로 바꾸어 세 반이 가져간 ${kg(used)}에서 가반과 나반의 ${kg(known)}을 빼고 다반의 양을 구한다.`,
        `처음 양에서 마지막에 남은 양을 빼 ${kg(used)}을 얻지만 두 반의 합을 빼지 못한다.`,
        `모든 양을 ${kg(1)}씩 세어 처음 $${initial}$조각에서 남은 $${left}$조각과 가반, 나반의 $${firstClass}$조각, $${secondClass}$조각을 각각 뺀다.`,
        `자연수 부분을 줄이지 않고 분수 부분에만 일곱 조각을 보탠다.`,
      ),
      mark(
        `남은 양과 첫 반의 양은 반대로, 남은 양과 마지막 반의 양은 같은 쪽으로 달라짐을 밝히고 ${kg(firstCut)}과 ${kg(lastCut)}에서 같은 경우를 판정한다.`,
        `${first.selected.join("과 ")}이 처음에 올 수 있음을 밝히지만 끝에 올 반을 가리지 못한다.`,
        `세 반의 양을 처음 양에서 하나씩 빼고 끝에 남은 양에 하나씩 더하여 두 기록과 각각 비교한다.`,
        `두 번째 기록에서 ${kg(lastCut)}을 가져간 ${last.tied}을 ${last.equal ? "제외한다" : "포함한다"}.`,
      ),
      mark(
        `처음과 끝이 같은 $${overlap.length}$가지를 제외한 뒤 $${order.length}$가지 순서에서 실제로 남은 양을 확인한다.`,
        `${order[0].show} 순서만 끝까지 확인하고 다른 순서를 살피지 않는다.`,
        `처음 반을 하나씩 정하여 여섯 순서에서 차례대로 밀가루를 덜고 두 조건과 마지막 ${kg(left)}을 확인한다.`,
        `${overlap[0]}이 첫 번째와 세 번째에 모두 올 수 있다고 보아 한 반을 두 번 센다.`,
      ),
    ],
  };
}

export const flourFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-flour",
  grade: "초4",
  section: "2-1-4 대분수의 뺄셈",
  title: "두 번의 저울 기록으로 밀가루를 가져간 순서 찾기",
  difficulty: "심화상",
  insight:
    "내림을 써서 다반의 양을 복원한 뒤 두 기록에서 처음 반과 마지막 반의 양을 각각 비교한다. 비교 방향이 달라지는 이유와 한 반을 두 번 고를 수 없는 조건을 함께 쓴다.",
  cases: baking.map(flour),
  solve(content, figure) {
    const [start, end, a, b, one, first, two, last] = read(
      content,
      /^밀가루 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$에서 가반, 나반, 다반이 차례를 정해 한 번씩 가져가니 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$이 남았다\. 가반은 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$, 나반은 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$을 가져갔다\.\n\n첫 번째 반이 가져간 뒤 남은 양은 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$보다 (적다|많지 않다|많다|적지 않다)\. 두 번째 반이 가져간 뒤 남은 양은 \$([1-9]\d?\\frac\{[1-6]\}\{7\})\\,\\mathrm\{kg\}\$보다 (적다|많지 않다|많다|적지 않다)\. 다반이 가져간 양과 세 반이 가져간 순서로 가능한 경우를 모두 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    function pieces(text: string) {
      const [whole, top, denom] = text.match(/\d+/g)!.map(Number);
      return whole * denom + top;
    }
    const fits = (v: number, bound: string, word: string) => {
      const cut = pieces(bound);
      return word === "적다"
        ? v < cut
        : word === "많다"
          ? v > cut
          : word === "많지 않다"
            ? v <= cut
            : v >= cut;
    };
    // Try the unknown weight and physically remove all three portions
    // in each order, checking the two intermediate readings directly.
    const orders: string[] = [];
    const unknown = new Set<number>();
    for (let c = 1; c < pieces(start); c++) {
      const weights = [pieces(a), pieces(b), c];
      for (const perm of ["012", "021", "102", "120", "201", "210"]) {
        let current = pieces(start);
        const levels = [...perm].map((i) => (current -= weights[+i]));
        if (
          levels[2] !== pieces(end) ||
          !fits(levels[0], one, first) ||
          !fits(levels[1], two, last)
        )
          continue;
        orders.push(`(${[...perm].map((i) => classes[+i]).join(", ")})`);
        unknown.add(c);
      }
    }
    check(unknown.size === 1);
    const [weight] = unknown;
    return `다반이 가져간 양은 ${kg(weight)}이고 가능한 순서는 ${orders.join(", ")}`;
  },
};
