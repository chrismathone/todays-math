import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { list, mark, pairs, read, roots } from "./shared";

// These are the five surviving sums in magnitude order. The lost sum
// may be known even when the four original numbers are not.
const remaining = [
  [3, 7, 8, 16, 17],
  [6, 9, 12, 15, 16],
  [8, 9, 11, 20, 22],
  [4, 7, 9, 12, 17],
  [5, 11, 14, 20, 26],
  [5, 9, 10, 14, 19],
  [4, 6, 8, 19, 21],
  [6, 8, 14, 16, 18],
  [7, 10, 13, 21, 24],
  [5, 8, 9, 12, 15],
  [8, 10, 14, 16, 22],
  [9, 14, 17, 22, 27],
] as const;

function make(s: (typeof remaining)[number]): ReasoningCase {
  const sums = s.map((v) => -v);
  const recorded = s.reduce<number>((sum, v) => sum + v, 0);
  const reasons: string[] = [],
    work: string[] = [],
    hits: number[][] = [];
  const candidates: number[] = [];
  let impossible = false;
  for (const single of s) {
    const [a, b, c, d] = s.filter((t) => t !== single);
    const total = a + d;
    const fits = total === b + c;
    reasons.push(
      `$${single}$을 빼면 $${a}+${d}=${total}${fits ? "=" : "\\ne "}${fits ? "" : b + c + "="}${b}+${c}$`,
    );
    if (!fits) continue;
    candidates.push(total);
    const m = total - single;
    const start = `합이 $${total}$이면 빠진 값은 $${total}-${single}=${m}$이다.`;
    if (m <= 0) {
      impossible = true;
      work.push(`${start} 양수끼리 더한 값이 $${m}$일 수 없으므로 제외한다.`);
      continue;
    }
    const trial: string[] = [];
    const all = [...s, m].sort((a, b) => a - b);
    const [p, q, h, k] = all;
    trial.push(`${start} 복원한 여섯 값은 $${all.join(",")}$이다.`);
    for (const t of [h, k]) {
      const u = (p + q - t) / 2;
      const first = `$v+w=${t}$이면 $2u=${p}+${q}-${t}=${2 * u}$`;
      if (u <= 0) {
        trial.push(`${first}이므로 $u>0$에 어긋난다.`);
        continue;
      }
      const v = p - u,
        w = q - u,
        z = total - t - u;
      hits.push([-m, u * u]);
      trial.push(
        `${first}이고 $u=${2 * u}\\div 2=${u}$이다. 따라서 $v=${p}-${u}=${v}$, $w=${q}-${u}=${w}$, $z=${total}-${t}-${u}=${z}$이다.`,
      );
      trial.push(
        `$${u},${v},${w},${z}$의 부호를 바꿔 두 개씩 더하면 $${[-u - v, -u - w, -u - z, -v - w, -v - z, -w - z].join(",")}$이다. 여기서 $-${m}$을 지우면 기록과 같고 $q$는 $${u}^2=${u * u}$이다.`,
      );
    }
    work.push(trial.join(" "));
  }
  hits.sort(([p, q], [r, t]) => p - r || q - t);
  const answer = pairs(hits);
  const [first, least] = hits[0];
  return {
    parameters: { sums },
    branch: impossible
      ? "지운 값의 부호로 하나 제외"
      : candidates.length === 1
        ? "네 수의 합이 하나로 결정"
        : hits[0][0] === hits[1][0]
          ? "같은 합에서 다른 최솟값"
          : "서로 다른 두 합을 복원",
    content: `양수 네 개의 음의 제곱근을 하나씩 적었다. 이 중 두 개씩 골라 더한 여섯 합에서 하나를 지웠다. 남은 합은 ${list(sums)}이다. 지운 합을 $p$, 처음 네 양수 중 가장 작은 수를 $q$라 할 때 가능한 $(p,q)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `네 음의 제곱근을 양수로 바꾼다. 같은 수가 둘이면 다른 두 수와의 합도 각각 겹쳐 서로 다른 합이 네 개 이하이다. 서로 다른 합이 다섯 개 남았으므로 $0<u<v<w<z$로 놓는다.`,
      `남은 합의 부호를 바꾸면 $${s.join(",")}$이다. 고른 두 수의 합과 나머지 두 수의 합을 짝지으면 세 쌍이 된다. 각 쌍을 더하면 네 수의 합이다.`,
      `지운 값의 짝을 빼면 두 쌍이 남는다. 최솟값과 최댓값이 한 쌍이어야 한다. 최솟값을 다른 값과 묶으면 나머지 쌍의 합이 더 크기 때문이다.`,
      `한 값씩 빼고 양 끝과 가운데의 합을 비교한다. ${reasons.join(", ")}이다.`,
      `따라서 전체 합은 ${list(candidates)}${candidates.length === 1 ? "" : " 중 하나"}이다. 한 항을 더 큰 수로 바꾸면 합이 커지므로 가장 작은 두 값은 $u+v,u+w$이고 가장 큰 두 값은 $v+z,w+z$이다. 남은 $u+z,v+w$의 순서는 아직 모른다.`,
      `작은 두 값의 합 $2u+v+w$에서 $v+w$를 빼면 $2u$이고, $u+z$에서 $u$를 빼면 $z$이다.`,
      ...work,
      `네 수를 제곱하면 처음의 양수들이 되므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 제곱근을 양수로 바꾸고 두 합씩 묶으면 전체 합이 되는 이유를 설명했다.`,
        `남은 다섯 합에서 부호를 바꾸어 ${list(s)}를 얻었다.`,
        `네 음의 제곱근의 합을 $-T$라 하고 여섯 합의 합이 $-${recorded}+p=-3T$임을 보였다.`,
        `지운 합을 넣지 않고 $(-${recorded})\\div 3$을 네 음의 제곱근의 합이라 했다.`,
      ),
      mark(
        `지운 값의 짝을 모두 조사하여 전체 합의 후보 ${list(candidates)}를 남겼다.`,
        `전체 합 $${candidates[0]}$을 만드는 두 쌍을 찾았다.`,
        `$-T$의 후보 ${list(candidates.map((t) => -t))}에서 $p=${recorded}-3T$를 계산했다.`,
        `지운 합이 무조건 남은 수 $${sums[0]}$보다 크다고 보았다.`,
      ),
      mark(
        `가운데 두 값을 각각 $v+w$로 놓고 $u>0$을 만족하는 경우만 남겼다.`,
        `$u+v$와 $u+w$를 더하면 $2u+v+w$임을 밝혔다.`,
        `세 수의 두 수씩의 합을 모두 더해 절반을 구하고 한 합을 뺐다.`,
        `항상 $u+z>v+w$라고 정했다.`,
      ),
      mark(
        `음의 제곱근으로 돌아가 여섯 합을 만들고 가장 작은 제곱을 확인했다.`,
        `지운 합이 $${first}$일 때 $q=${least}$이 가능한 예를 제시했다.`,
        `각 후보에서 여섯 합을 다시 만들어 $p$의 후보 ${list([...new Set(hits.map(([p]) => p))])}를 하나씩 지워 보았다.`,
        `$p=${first}$인 예에서 $-${Math.sqrt(least)}$ 대신 절댓값이 가장 큰 음의 제곱근을 제곱해 $q$로 썼다.`,
      ),
    ],
  };
}

export const erasedSum = roots({
  id: "reasoning-m3-erased-sum",
  title: "음의 제곱근을 두 개씩 더한 기록에서 사라진 합 찾기",
  difficulty: "심화상",
  insight:
    "겹치지 않는 두 쌍으로 전체 합을 복원한 뒤 가운데 두 합의 순서를 나누고 모든 제곱근의 부호까지 검사해야 한다.",
  cases: remaining.map(make),
  solve(line) {
    const given = read(
      line,
      /^양수 네 개의 음의 제곱근을 하나씩 적었다\. 이 중 두 개씩 골라 더한 여섯 합에서 하나를 지웠다\. 남은 합은 \$(-[1-9]\d?)\$, \$(-[1-9]\d?)\$, \$(-[1-9]\d?)\$, \$(-[1-9]\d?)\$, \$(-[1-9]\d?)\$이다\. 지운 합을 \$p\$, 처음 네 양수 중 가장 작은 수를 \$q\$라 할 때 가능한 \$\(p,q\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (new Set(given).size !== 5)
      throw new Error("다섯 합이 서로 달라야 합니다.");
    // One root still participates in three known sums. It belongs to a
    // triangle of known sums, so twice that root is integral. Try every
    // such root and every incident triple, then subtract the five entries
    // as a multiset. Neither an ordering of the six nor a total is needed.
    const answers = new Map<string, number[]>();
    for (let pivot = 2 * Math.min(...given) + 1; pivot < 0; pivot++) {
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 4; j++)
          for (let k = j + 1; k < 5; k++) {
            const values = [
              pivot,
              2 * given[i] - pivot,
              2 * given[j] - pivot,
              2 * given[k] - pivot,
            ];
            if (values.some((v) => v >= 0) || new Set(values).size !== 4)
              continue;
            const sums = values.flatMap((x, index) =>
              values.slice(index + 1).map((y) => (x + y) / 2),
            );
            for (const value of given) {
              const at = sums.indexOf(value);
              if (at < 0) break;
              sums.splice(at, 1);
            }
            if (sums.length !== 1) continue;
            const row = [sums[0], Math.max(...values) ** 2];
            answers.set(row.join(), row);
          }
    }
    if (!answers.size)
      throw new Error("이 기록을 만드는 네 음의 제곱근이 없습니다.");
    return [...answers.values()]
      .sort(([p, q], [r, t]) => p - r || q - t)
      .map(([p, q]) => `$(${p},${fraction(q, 4)})$`)
      .join(", ");
  },
});
