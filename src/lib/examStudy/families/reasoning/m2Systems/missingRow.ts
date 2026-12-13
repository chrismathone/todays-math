import type { ReasoningCase } from "../types";
import {
  factor,
  integerSpan,
  mark,
  medium,
  ratio,
  read,
  requireData,
  row,
  solving,
  tuples,
} from "./common";

const records = [
  [3, 2, 10, 9, 1, "x", 5, 10],
  [2, 5, 49, 9, 1, "y", 12, 84],
  [3, -4, 3, 9, 1, "x", 6, 30],
  [3, -4, -23, 8, 1, "y", 7, 56],
  [4, 2, 40, 8, -1, "x", 10, 80],
  [3, 6, 42, 8, -1, "y", 9, 36],
  [4, -4, -4, 7, -1, "x", 10, 40],
  [5, -2, 5, 9, -1, "y", 15, 75],
  [1, 5, 37, 6, 1, "x", 8, 56],
  [1, 5, 35, 6, 1, "y", 4, 24],
  [1, -5, -7, 9, 1, "x", 12, 36],
  [1, -3, -13, 6, 1, "y", 8, 56],
] as const;
const rule = "첫 식에 $u$, 둘째 식에 $v$를 곱했다";
const ask =
  "가능한 $(u,v)$와 원래 둘째 식, 연립방정식의 해 $(x,y)$를 구하고 해가 하나로 정해지는 이유를 설명하시오";
const answerText = (
  u: number,
  v: number,
  c: number,
  d: number,
  n: number,
  x: number | string,
  y: number | string,
) => `$(u,v)=(${u},${v})$, $${row(c, d, n)}$, $(x,y)=(${x},${y})$`;

function make([
  a,
  b,
  m,
  t,
  sign,
  axis,
  h,
  r,
]: (typeof records)[number]): ReasoningCase {
  const keepX = axis === "x";
  const [k, l, other, saved, removed] = keepX
    ? ([a, b, "y", "c", "d"] as const)
    : ([b, a, "x", "d", "c"] as const);
  const op = sign === 1 ? "+" : "-";
  const ways = integerSpan(2, t - 2).map((u) => {
    const v = t - u;
    return { u, v, g: ((h - u * k) * sign) / v, w: (-u * l * sign) / v };
  });
  const candidates = ways.filter((z) => Number.isInteger(z.w));
  const [{ u, v, g, w }] = candidates.filter(
    (z) => Number.isInteger(z.g) && z.g !== 0,
  );
  const [c, d] = keepX ? [g, w] : [w, g];
  const n = ((r - u * m) * sign) / v;
  const first = r / h,
    second = (m - k * first) / l;
  const [x, y] = keepX ? [first, second] : [second, first];
  const answer = answerText(u, v, c, d, n, x, y);
  const pairs = ways.map((z) => [z.u, z.v]);
  const left = `${k}u${op}v${saved}=${h}`;
  const zero = `${l}u${op}v${removed}=0`;
  return {
    parameters: { a, b, m, t, sign, axis, h, r },
    branch: `${other} 소거 · ${sign === 1 ? "더함" : "뺌"}`,
    content: `연립방정식의 첫 식은 $${row(a, b, m)}$, 둘째 식은 $cx+dy=n$이다. $c$, $d$는 $0$이 아닌 정수이고 $n$은 정수이다. ${rule}. $u$, $v$는 각각 $2$ 이상인 자연수이고 $u+v=${t}$이다. 곱한 뒤 ${sign === 1 ? "두 식을 더한" : "첫 식에서 둘째 식을 뺀"} 결과는 $${h}${axis}=${r}$이다. ${ask}.`,
    answer,
    steps: [
      `$v=${t}-u$이고 $u$, $v$가 모두 $2$ 이상이므로 $2\\le u\\le ${t}-2=${t - 2}$이다. 가능한 순서쌍은 ${tuples(pairs)}이다.`,
      `결과에서 $${other}$가 사라지고 $${axis}$의 계수는 $${h}$가 되었다. 따라서 $${zero}$, $${left}$가 동시에 성립해야 한다.`,
      `먼저 $${removed}=${-sign * l}u\\div v$이다. 위 순서대로 계산한 값은 ${ways.map((z) => `$${ratio(-sign * l * z.u, z.v)}$`).join(", ")}이다. 정수가 되는 경우만 남긴다.`,
      `$${left}$에서 $${saved}=(${h}-${factor(k)}u)\\div (${sign === 1 ? "" : "-"}v)$이다. ${candidates.map((z) => `$(${z.u},${z.v})$일 때 $${saved}=${ratio((h - z.u * k) * sign, z.v)}$`).join(", ")}이다.`,
      `두 계수가 모두 $0$이 아닌 정수인 경우는 $(${u},${v})$뿐이고 $c=${c}$, $d=${d}$이다. 우변도 $${u}\\times ${factor(m)}${op}${v}n=${r}$이어야 하므로 $n=(${r}-${u}\\times ${factor(m)})\\div ${factor(sign * v)}=${n}$이다.`,
      `가감한 결과에서 $${axis}=${r}\\div ${h}=${first}$이다. 첫 식에 넣으면 $${other}=(${m}-${factor(k)}\\times ${first})\\div ${factor(l)}=${second}$이다.`,
      `원래 두 식에서 $${a}\\times ${x}${b > 0 ? "+" : ""}${b}\\times ${y}=${m}$, $${c}\\times ${x}${d > 0 ? "+" : ""}${d}\\times ${y}=${n}$이므로 실제 해이다. 모든 해는 가감한 식과 첫 식을 만족해야 하므로 다른 해는 없다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$u+v=${t}$에서 가능한 ${tuples(pairs)}를 구하고 없어진 계수에 대해 $${zero}$를 세웠다.`,
        `$2\\le u\\le ${t - 2}$에서 후보 $${ways.length}$개를 구했다.`,
        `$v$를 $2$부터 늘려 가며 $${other}$의 계수 $${l}$를 없애는 정수 $${removed}$를 조사했다.`,
        `$v=1$인 $(${t - 1},1)$도 조사 대상에 포함했다.`,
      ),
      mark(
        `$${left}$와 두 계수의 정수 조건으로 $(${u},${v})$만 남기고 우변까지 복원해 $${row(c, d, n)}$을 얻었다.`,
        `$${removed}$가 정수가 되는 후보 $${candidates.length}$개까지 좁혔다.`,
        `가감 결과에서 첫 식의 $u$배를 빼고 $${sign === 1 ? "" : "-"}v$로 나누어 두 계수와 우변이 모두 정수인지 확인했다.`,
        `$${removed}=${candidates[0].w}$인 후보에서 다른 계수의 정수 조건을 검사하지 않았다.`,
      ),
      mark(
        `$${axis}=${first}$와 첫 식에서 $${other}=${second}$가 유일함을 보이고 두 원식에서 검산했다.`,
        `가감한 식에서 $${h}$로 나누어 $${axis}=${first}$를 구했다.`,
        `복원한 $${row(c, d, n)}$에 $${axis}=${first}$를 먼저 넣고 구한 쌍을 첫 식에서 확인했다.`,
        `가감 결과의 우변 $${r}$을 그대로 $${axis}$의 값으로 보았다.`,
      ),
    ],
  };
}
export const missingRow = medium({
  id: "reasoning-m2-systems-missing-row",
  section: solving,
  title: "가감법 한 줄로 복원하는 둘째 식",
  insight:
    "사라진 항과 남은 항의 계수를 함께 비교해야 곱한 두 수가 정해진다. 양변을 같은 방식으로 복원한 뒤 해의 존재와 유일성을 따로 확인한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[A, op, B, M], , , [T], [action, H, axis, R]] = read(
      content,
      figure,
      /연립방정식의 첫 식은 \$([2-9]?)x([+-])([2-9]?)y=(-?[1-9]\d?)\$, 둘째 식은 \$cx\+dy=n\$이다/,
      "$c$, $d$는 $0$이 아닌 정수이고 $n$은 정수이다",
      rule,
      /\$u\$, \$v\$는 각각 \$2\$ 이상인 자연수이고 \$u\+v=([5-9])\$이다/,
      /곱한 뒤 (두 식을 더한|첫 식에서 둘째 식을 뺀) 결과는 \$([1-9]\d?)([xy])=([1-9]\d?)\$이다/,
      ask,
    );
    const [a, b, m, t, h, r] = [A || 1, op + (B || 1), M, T, H, R].map(Number);
    const options: string[] = [];
    for (let v = 2; v <= t - 2; v++) {
      const u = t - v,
        w = action === "두 식을 더한" ? v : -v;
      const c = ((axis === "x" ? h : 0) - a * u) / w,
        d = ((axis === "y" ? h : 0) - b * u) / w,
        n = (r - m * u) / w;
      if (!c || !d || ![c, d, n].every(Number.isInteger)) continue;
      // Solve the reconstructed pair directly, without using the surviving term.
      const scale = a * d - b * c;
      if (!scale) continue;
      const x = ratio(m * d - b * n, scale),
        y = ratio(a * n - c * m, scale);
      options.push(answerText(u, v, c, d, n, x, y));
    }
    requireData(options.length === 1);
    return options[0];
  },
});
