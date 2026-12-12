import { iGa, waGwa } from "@/lib/middle/m2Josa";
import { expression } from "../m1Depth/linear";
import { operand } from "../m1Depth/shared";
import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Values printed in x^(m+n) - x^p + (m-r)x^n + (n-s)x^m + (m-t)x + n.
const givens = [
  [8, 2, 6, 4],
  [10, 7, 3, 7],
  [8, 3, 5, 2],
  [9, 1, 1, 3],
  [6, 1, 1, 5],
  [8, 7, 1, 4],
  [12, 1, 11, 1],
  [7, 1, 1, 2],
  [10, 1, 9, 3],
  [10, 9, 1, 6],
  [6, 2, 4, 1],
  [12, 8, 4, 5],
  [14, 9, 5, 7],
  [12, 7, 5, 7],
  [11, 1, 1, 19],
  [14, 1, 13, 10],
] as const;

function conclusion(rows: number[][]) {
  return rows
    .map(([m, n, c]) => `$(${m},${n})$일 때 $${expression([c, n])}$`)
    .join(", ");
}

function make([p, r, s, t]: (typeof givens)[number]): ReasoningCase {
  const candidates: number[][] = [];
  const work = [
    `$m$, $n$은 모두 자연수이므로 $m+n$은 $m$, $n$ 각각보다 크고 적어도 $2$이다. 따라서 $x^{m+n}$ 항은 지수가 $m$이나 $n$인 항 또는 일차항과는 서로 지워질 수 없다.`,
    `일차식이 되려면 지수가 같은 항으로 $x^{m+n}$ 항을 없애야 한다. 이 역할을 할 수 있는 항은 $-x^{${p}}$뿐이다. 곧 $m+n=${p}$이다. 이때 두 항의 합은 $x^{${p}}-x^{${p}}=0$이다.`,
    `남은 두 거듭제곱에서 지수가 $1$이면 일차항에 합쳐지고, 두 지수가 같으면 같은 차수의 항끼리 합쳐진다. 그 밖에는 차수가 $2$ 이상인 각 항의 계수가 따로 $0$이어야 한다.`,
  ];
  const u = p - 1;
  for (const m of [1, u]) {
    const n = p - m;
    const h = m === 1 ? 1 - r : 1 - s;
    const first = m === 1 ? "m" : "n";
    const other = m === 1 ? "n" : "m";
    const second = m === 1 ? s : r;
    const intro = `$${first}=1$이면 $${other}=${p}-1=${u}$이다. $x^{${u}}$ 항의 계수는 $1-${m === 1 ? r : s}=${h}$이다.`;
    if (h !== 0) {
      work.push(
        `${intro} 이 값이 $0$이 아니므로 차수가 $${u}$인 항이 남아 불가능하다.`,
      );
    } else {
      work.push(
        `${intro} 따라서 이 항은 사라지고 $x$의 계수는 $(${u}-${second})+(${m}-${t})=${u - second}+${operand(m - t)}=${u - second + m - t}$이다.`,
      );
      candidates.push([m, n, u - second + m - t]);
    }
  }
  const half = Math.floor(p / 2);
  if (p % 2) {
    work.push(
      `$m=n$이면 $m+n$은 같은 자연수를 두 번 더한 짝수이다. 그런데 $${p}=2\\times${half}+1$은 홀수이므로 두 지수가 같을 수 없다.`,
    );
  } else {
    const combined = half - r + half - s;
    const prefix = `$m=n$이면 $m=n=${p}\\div2=${half}$이다. $x^{${half}}$ 항의 계수는 $(${half}-${r})+(${half}-${s})=${half - r}+${operand(half - s)}=${combined}$이다.`;
    if (combined === 0) {
      candidates.push([half, half, half - t]);
      work.push(
        `${prefix} 따라서 이 항이 없어지고 $x$의 계수는 $${half}-${t}=${half - t}$이다.`,
      );
    } else work.push(`${prefix} 계수가 $0$이 아니므로 이 경우는 제외한다.`);
  }
  const intro = `끝으로 $m$, $n$이 모두 $2$ 이상이고 서로 다르면 $x^n$ 항의 계수 $m-${r}$${waGwa(r)} $x^m$ 항의 계수 $n-${s}$${iGa(s)} 각각 $0$이어야 한다. 그러려면 $m=${r}$, $n=${s}$이어야 한다.`;
  if (r === 1 || s === 1) {
    work.push(`${intro} 적어도 하나가 $1$이므로 이 경우에 해당하지 않는다.`);
  } else {
    candidates.push([r, s, r - t]);
    work.push(
      `${intro} 실제로 $${r}+${s}=${p}$이고 서로 다르다. 두 계수는 각각 $${r}-${r}=0$, $${s}-${s}=0$이고 $x$의 계수는 $${r}-${t}=${r - t}$이다.`,
    );
  }
  candidates.sort(([a], [b]) => a - b);
  const keep = candidates.filter(([, , c]) => c !== 0);
  const constant = candidates.find(([, , c]) => c === 0);
  work.push(
    "차수가 높은 항을 모두 없애도 일차항의 계수가 $0$이면 상수만 남는다. 원래 식의 지수와 계수에 각 후보를 넣어 일차항이 남는지 확인한다.",
  );
  for (const [m, n, c] of candidates) {
    const power = (d: number) => (d === 1 ? "x" : `x^{${d}}`);
    const term = `$(${m}-${r})${power(n)}+(${n}-${s})${power(m)}+(${m}-${t})x+${n}$`;
    work.push(
      `$(m,n)=(${m},${n})$이면 $${m}+${n}=${p}$이므로 처음 두 항이 지워지고 남은 식은 ${term}이다. 위에서 구한 계수대로 정리하면 $${expression([c, n])}$이므로 ${c === 0 ? "상수만 남아 일차식이 아니다." : `$x$의 계수가 $${c}$인 일차식이다.`}`,
    );
  }
  const answer = conclusion(keep);
  const [m, n, c] = keep[0];
  return {
    parameters: { p, r, s, t },
    branch: constant
      ? "일차항도 사라지는 후보"
      : r === 1 && s === 1
        ? "한 지수만 일차항을 만드는 두 후보"
        : r === 1 || s === 1
          ? "일차항에 합칠 때와 두 지수가 같을 때"
          : "다른 두 차수와 같은 두 차수",
    content: `자연수 $m$, $n$에 대하여 식 $x^{m+n}-x^{${p}}+(m-${r})x^n+(n-${s})x^m+(m-${t})x+n$이 $x$에 대한 일차식이 되도록 하는 $(m,n)$을 모두 구하시오. 각 경우에 정리한 일차식을 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [...work, `모든 경우를 조사했으므로 답은 ${answer}이다.`],
    methods: [
      mark(
        `$m+n$이 $m$, $n$보다 모두 크므로 $m+n=${p}$일 수밖에 없음을 보였다.`,
        `$m+n=${p}$이면 처음 두 항이 서로 지워짐을 확인했다.`,
        `$m+n$이 $${p}$보다 작으면 $-x^{${p}}$ 항이, 크면 $x^{m+n}$ 항이 가장 높은 차수로 남음을 보였다.`,
        `$x^{m+n}$ 항과 $-x^{${p}}$ 항은 부호가 다르다는 이유만으로 지수와 관계없이 지웠다.`,
      ),
      mark(
        `지수가 $1$인 경우와 두 지수가 같은 경우를 따로 살피고, 나머지 경우에는 $m=${r}$, $n=${s}$${iGa(s)} 필요한 이유를 밝혔다.`,
        `$m=1$, $n=${u}$일 때 $x^{${u}}$ 항의 계수가 $1-${r}=${1 - r}$임을 구했다.`,
        `$m$을 $1$부터 $${u}$까지 하나씩 고르고 $n=${p}-m$으로 놓아 같은 차수의 계수만 더했다. 이때 일차항에 더할 계수 $m-${t}$도 따로 기록했다.`,
        `두 지수가 같을 때도 $m-${r}$${waGwa(r)} $n-${s}$${iGa(s)} 반드시 각각 $0$이어야 한다고 했다.`,
      ),
      mark(
        `일차항의 계수가 $0$이 아닌 경우만 남기고 상수항 $n$도 넣어 ${answer}임을 확인했다.`,
        `$(${m},${n})$에서 $x$의 계수 $${c}$을 구했다.`,
        `차수가 $2$ 이상인 항이 없음을 확인한 뒤 $x=1$을 넣은 값에서 $x=0$을 넣은 값을 뺐다. 예를 들어 $(${m},${n})$에서는 $${c + n}-${n}=${c}$이므로 일차항이 남는다.`,
        constant
          ? `$(${constant[0]},${constant[1]})$에서 $${constant[1]}$만 남는데도 일차식으로 세었다.`
          : `$(${m},${n})$에서 일차항의 계수 $${c}$만 쓰고 상수항 $${n}$을 빠뜨렸다.`,
      ),
    ],
  };
}

export const powers = medium({
  id: "reasoning-m1-equations-powers",
  section: "일차식의 뜻Ⅰ",
  title: "두 자연수로 정해지는 식",
  insight:
    "두 지수의 합이 다른 지수보다 크다는 점으로 범위를 좁힌다. 같은 차수의 항을 모을 때 일차항까지 없어지는 경우를 구별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, r, s, t] = read(
      content,
      figure,
      /^자연수 \$m\$, \$n\$에 대하여 식 \$x\^\{m\+n\}-x\^\{([3-9]|[1-9]\d)\}\+\(m-([1-9]\d?)\)x\^n\+\(n-([1-9]\d?)\)x\^m\+\(m-([1-9]\d?)\)x\+n\$이 \$x\$에 대한 일차식이 되도록 하는 \$\(m,n\)\$을 모두 구하시오\. 각 경우에 정리한 일차식을 쓰고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // An exponent at or above p makes m+n the unique leading power.
    // Accumulate each printed term by degree instead of using the author's split.
    const rows: number[][] = [];
    for (let m = 1; m < p; m++)
      for (let n = 1; n < p; n++) {
        const coeff = Array<number>(m + n + p + 1).fill(0);
        coeff[m + n]++;
        coeff[p]--;
        coeff[n] += m - r;
        coeff[m] += n - s;
        coeff[1] += m - t;
        if (coeff[1] && !coeff.slice(2).some(Boolean))
          rows.push([m, n, coeff[1]]);
      }
    if (!rows.length) throw Error("일차식으로 정리할 수 없습니다.");
    return conclusion(rows);
  },
});
