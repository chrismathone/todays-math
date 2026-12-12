import { eulReul, iGa, waGwa, euroRo } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { read, root, runs } from "./shared";

// Some windows hold several indices, some just a tie at a boundary.
// In every empty window exactly one neighbouring index is a square,
// so the final comparison needs only the order of positive square roots.
const givens = [
  [3, 4, 7, 11],
  [9, 28, 33, 39],
  [10, 25, 34, 36],
  [13, 19, 26, 29],
  [9, 26, 28, 32],
  [12, 45, 51, 53],
  [17, 47, 50, 52],
  [11, 21, 23, 26],
  [12, 20, 22, 25],
  [21, 34, 39, 43],
  [16, 31, 34, 36],
  [23, 68, 71, 73],
  [15, 24, 29, 30],
  [20, 34, 38, 41],
  [13, 25, 28, 30],
  [22, 66, 68, 71],
] as const;

function make([m, a, b, c]: (typeof givens)[number]): ReasoningCase {
  const u = a + b,
    v = b + c,
    w = (2 * m) ** 2;
  const low = Math.ceil((u * u) / w),
    high = Math.floor((v * v) / w);
  const exact = low <= high;
  let branch: string, answer: string, partial: string, error: string;
  const finish: string[] = [];
  if (exact) {
    const atEdge = w * low === u * u || w * high === v * v;
    branch = atEdge ? "tie" : "inside";
    const ns = Array.from({ length: high - low + 1 }, (_, i) => low + i);
    const range = runs(ns);
    finish.push(
      `$${low - 1}\\times ${w}=${(low - 1) * w}<${u * u}$이고 $${low}\\times ${w}=${low * w}\\ge ${u * u}$이다. 또 $${high}\\times ${w}=${high * w}\\le ${v * v}$이고 $${high + 1}\\times ${w}=${(high + 1) * w}>${v * v}$이다. 그러므로 가운데 범위에 드는 자연수는 ${range}이다.`,
      `이때 $${u}\\le 2z\\le ${v}$이므로 가장 작은 값 하나를 빼고 남길 두 수는 $z-${a}$, $${c}-z$이다. 실제로 그 합은 $z-${a}+${c}-z=${c - a}$이다. ${atEdge ? `$n=${w * low === u * u ? low : high}$에서는 가장 작은 값이 두 칸에 적혀 있지만 어느 쪽을 빼도 합이 같다.` : "이 범위의 왼쪽과 오른쪽에서는 모두 가장 큰 합이 이 값보다 커진다."}`,
    );
    answer = `최솟값 $${c - a}$, ${range}`;
    partial = `$n=${low}$에서 가장 큰 합이 $${c - a}$임을 확인했다.`;
    error = atEdge
      ? `가장 작은 두 값이 같아지는 $n=${w * low === u * u ? low : high}$${eulReul(w * low === u * u ? low : high)} 제외했다.`
      : `$${w}\\times ${low - 1}=${w * (low - 1)}<${u * u}$인데도 $n=${low - 1}$까지 포함했다.`;
  } else {
    const leftInt = Number.isInteger(Math.sqrt(high));
    const fixed = leftInt
      ? v - 2 * m * Math.sqrt(high)
      : 2 * m * Math.sqrt(low) - u;
    const left = leftInt ? String(fixed) : `${v}-${2 * m}${root(high)}`;
    const right = leftInt ? `${2 * m}${root(low)}-${u}` : String(fixed);
    // L-R has the sign of (L+u)^2-4m²·low or (v-R)^2-4m²·high.
    const edge = leftInt ? fixed + u : v - fixed;
    const other = leftInt ? low : high;
    const takeLeft = edge * edge < w * other;
    const rel = takeLeft ? "<" : ">";
    const n = takeLeft ? high : low;
    branch = takeLeft ? "below" : "above";
    answer = `최솟값 $${takeLeft ? left : right}$, $n=${n}$`;
    finish.push(
      `그런데 $${w}\\times ${high}=${w * high}<${u * u}$이고 $${v * v}<${w * low}=${w}\\times ${low}$이다. 연속한 두 자연수 $${high}$${waGwa(high)} $${low}$ 사이에는 자연수가 없으므로 $${c - a}$까지 작아질 수 없다.`,
      `$n$이 커질수록 $z$가 커진다. 따라서 $n\\le ${high}$에서는 $${v}-2z$가 가장 작은 $n=${high}$만, $n\\ge ${low}$에서는 $2z-${u}$${iGa(u)} 가장 작은 $n=${low}$만 비교하면 된다.`,
      `$n=${high}$일 때는 $${v}-${2 * m}${root(high)}${leftInt ? `=${left}` : ""}$이고, $n=${low}$일 때는 $${2 * m}${root(low)}-${u}${leftInt ? "" : `=${right}`}$이다.`,
      leftInt
        ? `두 값에 $${u}$${eulReul(u)} 더하면 $${fixed}+${u}=${edge}$, $${2 * m}${root(low)}$이다.`
        : `두 값을 비교하려면 $${v}-${fixed}=${edge}$${waGwa(edge)} $${2 * m}${root(high)}$의 크기를 비교하면 된다. 두 값의 차는 $${edge}-${2 * m}${root(high)}$이기 때문이다.`,
      `둘 다 양수이고 $${edge}^2=${edge * edge}${rel}${w * other}=${2 * m}^2\\times ${other}$이므로 $${left}${rel}${right}$이다. 따라서 $n=${n}$만 남는다.`,
      `이 값을 넣으면 $4z^2=${w}\\times ${n}=${w * n}${takeLeft ? "<" : ">"}${takeLeft ? u * u : v * v}$이다. 실제로 $k=${takeLeft ? a : c}$인 수가 가장 작고, 다른 두 수의 합은 $${takeLeft ? `(${b}-z)+(${c}-z)=${left}` : `(z-${a})+(z-${b})=${right}`}$이다.`,
    );
    partial = `$${w}n$이 두 경계 사이에 들어가지 않음을 보이고 후보 $${high},${low}$${eulReul(low)} 찾았다.`;
    error = `$${u}\\le 2z\\le ${v}$${iGa(v)} 가능하다고 보고 $${c - a}$${eulReul(c - a)} 답했다.`;
  }

  return {
    parameters: { m, a, b, c },
    branch,
    content: `자연수 $n$을 하나 정하고 $\\sqrt{(${m}\\sqrt n-k)^2}$에서 $k=${a},${b},${c}$일 때의 값을 세 칸에 차례로 적는다. 두 칸을 골라 더한 세 가지 합 중 가장 큰 값을 $S$라고 한다. $S$의 최솟값과 그때의 $n$을 모두 구하고, 더 작아질 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `가장 큰 합을 만들려면 가장 작은 값 하나만 빼면 된다. $z=${m}\\sqrt n$으로 놓으면 $\\sqrt{(z-k)^2}=|z-k|$이므로 수직선에서 $z$와 가장 가까운 수부터 찾는다.`,
      `$${a}$${waGwa(a)} $${b}$ 사이에서는 $z-${a}=${b}-z$일 때 두 거리가 같다. 즉 $2z=${a}+${b}=${u}$이다. 그 왼쪽에서는 $${a}$ 쪽이, 오른쪽에서는 $${b}$ 쪽이 가깝다. 두 수 사이를 벗어나도 이 순서는 그대로이다.`,
      `마찬가지로 $${b}$${waGwa(b)} $${c}$까지의 거리가 같아지는 곳은 $2z=${b}+${c}=${v}$이다. $2z<${u}$이면 $${a}$까지의 거리를 빼므로 $S=(${b}-z)+(${c}-z)=${v}-2z>${v}-${u}=${c - a}$이다.`,
      `$${u}\\le 2z\\le ${v}$이면 $${b}$까지의 거리가 다른 두 거리보다 크지 않다. 이때 $${a}<z<${c}$이므로 $S=(z-${a})+(${c}-z)=${c - a}$이다. $2z>${v}$이면 $${c}$까지의 거리를 빼므로 $S=(z-${a})+(z-${b})=2z-${u}>${v}-${u}=${c - a}$이다.`,
      `따라서 가운데 범위에 들어가는 자연수가 있는지 확인해야 한다. $${u}\\le ${2 * m}\\sqrt n\\le ${v}$에서 모두 양수이므로 각각 제곱하면 $${u * u}\\le ${w}n\\le ${v * v}$이다.`,
      ...finish,
      `따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `근호를 거리로 해석하여 $2z=${u}$, $2z=${v}$에서 가장 가까운 수가 바뀌는 이유를 설명했다.`,
        partial: `$${a}$${waGwa(a)} $${b}$에서 같은 거리만큼 떨어진 곳이 $2z=${u}$임을 구했다.`,
        alternative: `각 거리의 제곱을 직접 비교하여 $${b}$까지의 거리가 다른 두 거리 이하인 조건을 찾았다.`,
        error: `$z<${a}$일 때도 첫 칸의 값을 $z-${a}$${euroRo(a)} 보아 음수가 나오게 했다.`,
      },
      {
        full: `세 범위에서 $S$의 식을 모두 구하고 $${c - a}$보다 작을 수 없음을 설명했다.`,
        partial: `가운데 범위에서 $S=${c}-${a}=${c - a}$임을 보였다.`,
        alternative: `양 끝까지의 거리 합은 적어도 $${c - a}$이고 나머지 두 쌍의 합도 이 값 이하가 되는 범위를 따로 찾았다.`,
        error: `두 칸의 합을 가장 크게 만들 때 $${a}$까지의 거리를 무조건 포함했다.`,
      },
      {
        full: exact
          ? `$${u * u}\\le ${w}n\\le ${v * v}$${eulReul(v * v)} 만족하는 자연수 $${high - low + 1}$개를 찾고 각 끝을 확인했다.`
          : `$n=${high},${low}$${iGa(low)} 양쪽의 최선인 이유를 밝히고 양수를 제곱해 두 후보의 대소를 가렸다.`,
        partial,
        alternative: `$${m}\\sqrt n>${c}$이면 세 거리가 모두 커지므로 그 지점을 처음 넘는 자연수까지 세 쌍의 합을 직접 비교했다.`,
        error,
      },
    ],
  };
}

// Exact comparison by the sign of a + b√h and then of its square
// minus c²k. Only opposite signs need squaring.
type Value = { a: number; b: number; h: number };
function compare(x: Value, y: Value) {
  const sign = (a: number, b: number, h: number) =>
    a * b >= 0
      ? Math.sign(a || b)
      : Math.sign(a) * Math.sign(a * a - b * b * h);
  const a = x.a - y.a,
    b = x.b,
    c = -y.b;
  const left = sign(a, b, x.h);
  if (!left || !c || left === Math.sign(c)) return left || Math.sign(c);
  return left * sign(a * a + b * b * x.h - c * c * y.h, 2 * a * b, x.h);
}

function display({ a, b, h }: Value) {
  let k = Math.floor(Math.sqrt(h));
  while (h % (k * k)) k--;
  if (!b || k * k === h) return String(a + b * k);
  const r = `${Math.abs(b * k)}${root(h / (k * k))}`;
  return b < 0 ? `${a}-${r}` : `${r}${a < 0 ? "" : "+"}${a}`;
}

export const largestPair: ReasoningFamily = {
  id: "reasoning-m3-largest-pair",
  grade: "중3",
  section: "제곱근의 뜻과 성질",
  title: "두 칸의 합 중 가장 큰 값을 최소로 만들기",
  difficulty: "심화상",
  insight:
    "세 근호 중 가장 작은 것이 바뀌는 경계를 찾아도 자연수 조건 때문에 그 사이에 들어갈 수 없는 경우가 있어 양쪽 후보를 정확히 비교해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [m, a, b, c] = read(
      content,
      figure,
      /^자연수 \$n\$을 하나 정하고 \$\\sqrt\{\(([2-9]|1\d|2[0-5])\\sqrt n-k\)\^2\}\$에서 \$k=([1-9]\d?),([1-9]\d?),([1-9]\d?)\$일 때의 값을 세 칸에 차례로 적는다\. 두 칸을 골라 더한 세 가지 합 중 가장 큰 값을 \$S\$라고 한다\. \$S\$의 최솟값과 그때의 \$n\$을 모두 구하고, 더 작아질 수 없는 이유를 설명하시오\.$/,
    ).map(Number);
    if (!(a < b && b < c)) throw new Error("서로 다른 세 수가 필요합니다.");
    let best: Value | undefined,
      hits: number[] = [];
    // Once m√n passes c, all three individual entries grow strictly.
    for (let n = 1; n <= Math.floor((c * c) / (m * m)) + 1; n++) {
      const entries = [a, b, c]
        .map((k) =>
          k * k >= m * m * n ? { a: k, b: -m, h: n } : { a: -k, b: m, h: n },
        )
        .sort(compare);
      const sum = {
        a: entries[1].a + entries[2].a,
        b: entries[1].b + entries[2].b,
        h: n,
      };
      const order = best ? compare(sum, best) : -1;
      if (order < 0) {
        best = sum;
        hits = [];
      }
      if (order <= 0) hits.push(n);
    }
    if (!best) throw new Error("최솟값을 정할 수 없습니다.");
    return `최솟값 $${display(best)}$, ${runs(hits)}`;
  },
};
