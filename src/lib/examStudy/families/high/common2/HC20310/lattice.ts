/** 10-10 음의 약수와 양의 약수에 대하여 원래 좌표의 범위를 확인한다. */
import { res, eq, need } from "../../check";
import { spec } from "../../spec";
import { general, minusText, readGeneral, shape } from "./kit";
type Args = [
  sign: number,
  p: number,
  q: number,
  k: number,
  l: number,
  h: number,
];
const CASES: Args[] = [
  [0, -3, 2, 54, -21, 6],
  [1, 7, 4, -60, 0, 0],
  [0, 5, -3, -50, 0, 15],
  [-1, 7, -2, 48, 0, 0],
  [0, 4, -2, -64, -4, 20],
  [-1, 7, -4, 36, 0, 0],
];
const BRANCH = ["한 좌표의 범위", "두 좌표의 부호"] as const;
const list = (v: number[]) => v.map((z) => `$${z}$`).join(", ");
const outside = (sign: number, x: number, y: number, l: number, h: number) =>
  sign ? !(x > 0 && sign * y > 0) : x < l || x > h;
function solve(
  sign: number,
  p: number,
  q: number,
  k: number,
  l: number,
  h: number,
) {
  const ds = [];
  for (let d = 1; d <= Math.abs(k); d++) if (k % d === 0) ds.push(d);
  const both = [...ds.map((t) => -t).reverse(), ...ds];
  const count = (u: number, v: number, pool = both) =>
    pool.filter((d) => !outside(sign, u + d, v + k / d, l, h));
  const keep = count(p, q);
  // 상수항을 그대로 쓰거나 한 좌표만 옮기는 실수도 끝까지 계산한다.
  const errors = [
    count(0, 0).length,
    count(p, q, ds).length,
    count(0, q).length,
    both.length,
  ];
  if (sign)
    errors.push(
      count(p, 0).length,
      both.filter((d) => d + p > 0).length,
      both.filter((d) => sign * (q + k / d) > 0).length,
    );
  else
    errors.push(count(p, q).filter((d) => p + d !== l && p + d !== h).length);
  return { ds, both, keep, errors };
}
function bad(...g: Args) {
  const [sign, p, q, k, l, h] = g;
  if (!k || !p || !q || (!sign && l >= h)) return "좌표의 범위";
  const { keep, errors } = solve(...g);
  const n = keep.length;
  const mist = solve(sign, p, q, k - p * q, l, h).keep.length;
  if (!n || mist === n || errors.includes(n) || g.map(Math.abs).includes(n))
    return "제외해야 할 약수를 세어도 같다";
  if (!sign && (!keep.includes(l - p) || !keep.includes(h - p)))
    return "끝 좌표를 쓰지 않는다";
  return false;
}
const start = "유리함수 $y=@$의 그래프 위의 점 중 ";
const final = "이고 두 좌표가 모두 정수인 점의 개수를 구하시오.";
export const lattice = spec<Args>({
  key: "lattice",
  format: "단답형",
  difficulty: "심화하",
  title: "유리함수의 그래프 위의 정수점과 범위",
  ability: "reasoning",
  plan: "두 좌표에서 점근선의 상수를 뺀 값의 곱을 구하고, 약수의 부호와 좌표의 범위를 확인한다.",
  why: "두 좌표의 곱으로 약수를 정한 다음 음의 약수를 포함하여 원래 좌표의 조건을 다시 판정한다.",
  concepts: [1, 5],
  pre: [],
  bundle: "정수점",
  prompt: [
    start + "$@\\le x\\le @$" + final,
    start + "$x>0$, $y>0$" + final,
    start + "$x>0$, $y<0$" + final,
  ],
  args: [],
  more: {
    domain:
      "두 좌표 차의 곱의 절댓값이 36 이상 64 이하이고 중심은 두 좌표가 모두 정수이다.",
    when: "음의 약수도 정답에 기여한다. 양의 약수만 쓰거나 원래 좌표 대신 차에 범위를 씌우거나 분자의 상수항을 곱으로 쓰면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "부호 있는 약수와 좌표 범위",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_f, _p, _q, k) => [shape(k)],
    drop: (...g) => `$${solve(...g).errors[1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("약수 조건");
    const [sign, p, q, k, l, h] = g;
    const { ds, keep } = solve(...g);
    const eqn = general(q, k - p * q, 1, -p);

    const cond = sign
      ? `$x>0$인 경우 $d>${-p}$이다. $y${sign > 0 ? ">" : "<"}0$인지도 확인한다.`
      : `$x=${l}$일 때 $d=${l - p}$이고 $x=${h}$일 때 $d=${h - p}$이므로 $${l - p}\\le d\\le ${h - p}$이다.`;
    return {
      branch: BRANCH[sign ? 1 : 0],
      form: sign > 0 ? 1 : sign < 0 ? 2 : 0,
      slots: sign ? [eqn] : [eqn, l, h],
      answer: `$${keep.length}$개`,
      steps: [
        `주어진 식에서 $(${minusText("x", p)})(${minusText("y", q)})=${k}$이다.`,
        `$d=${minusText("x", p)}$라 하면 $x=${minusText("d", -p)}$, $y=\\dfrac{${k}}{d}${q > 0 ? "+" : ""}${q}$이다. 두 좌표가 모두 정수이려면 $d$는 $${Math.abs(k)}$의 양의 약수 또는 그 반대 부호의 수여야 한다.`,
        `양의 약수는 ${list(ds)}이다. ${cond}`,
        `조건에 맞는 $d$의 값은 ${list(keep)}이다. 각 값에 한 점씩 대응하므로 구하는 개수는 $${keep.length}$개이다.`,
      ],
    };
  },
  check(s, f) {
    const { a, b, c, d } = readGeneral(s[0]!);
    need(c === 1, "분모의 계수를 확인한다.");
    const bound = Math.abs(b) + Math.abs(a * d);
    let n = 0;
    // 분모의 절댓값이 나머지의 절댓값보다 크면 나누어떨어질 수 없다. 가능한 x를 하나씩 확인한다.
    for (let x = -d - bound; x <= -d + bound; x++) {
      if (x === -d) continue;
      const y = (a * x + b) / (c * x + d);
      if (!Number.isInteger(y)) continue;
      if (
        f === 0
          ? x >= Number(s[1]) && x <= Number(s[2])
          : x > 0 && (f === 1 ? y > 0 : y < 0)
      )
        n++;
    }
    return res(n, [
      b - a * d,
      ...(f ? [] : [eq("x", Number(s[1])), eq("x", Number(s[2]))]),
    ]);
  },
});
