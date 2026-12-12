import type { ReasoningCase } from "../types";
import { readTable, table } from "./classes";
import { mark, medium, read } from "./shared";

// Class boundaries and counts, a partially known record, the qualifying
// interval, and the claim. The known students always narrow a boundary class.
const givens = [
  [[10, 15, 20, 25], [5, 9, 4], 10, 2, 10, "초과", 24, "이하", 13, "이상"],
  [[20, 24, 28, 32], [8, 6, 3], 31, 1, 20, "이상", 30, "이하", 16, "초과"],
  [[30, 36, 42, 48], [3, 7, 6], 42, 2, 32, "이상", 42, "이하", 12, "이하"],
  [[15, 20, 25, 30], [6, 4, 5], 15, 3, 16, "이상", 29, "미만", 13, "미만"],
  [[50, 60, 70, 80], [8, 9, 7], 76, 3, 50, "이상", 72, "미만", 22, "이상"],
  [[8, 12, 16, 20], [6, 10, 8], 10, 3, 9, "초과", 19, "이하", 22, "초과"],
  [[18, 24, 30, 36], [7, 8, 4], 35, 2, 18, "초과", 32, "미만", 17, "이하"],
  [[40, 48, 56, 64], [5, 9, 3], 45, 2, 41, "이상", 63, "이하", 14, "미만"],
  [[12, 16, 20, 24], [3, 11, 6], 20, 3, 12, "이상", 21, "미만", 18, "이상"],
  [[14, 21, 28, 35], [9, 7, 6], 15, 2, 15, "초과", 30, "이하", 6, "초과"],
  [[25, 30, 35, 40], [5, 8, 10], 25, 2, 27, "이상", 39, "이하", 17, "이하"],
  [[36, 45, 54, 63], [6, 12, 5], 62, 4, 36, "초과", 62, "미만", 15, "미만"],
] as const;

function make([
  edges,
  counts,
  known,
  amount,
  left,
  from,
  right,
  to,
  cutoff,
  relation,
]: (typeof givens)[number]): ReasoningCase {
  const lo = left + Number(from === "초과"),
    hi = right - Number(to === "미만");
  const [a, b, c, d] = edges;
  const inside = lo <= known && known <= hi;
  const fixed = known < b ? 0 : 2;
  const rest = counts.map((n, i) => n - (i === fixed ? amount : 0));
  const first = lo === a,
    last = hi === d - 1;
  if ((fixed === 0 ? first : last) || rest[fixed] <= 0 || lo >= b || hi < c)
    throw new Error("추가 기록이 양 끝 계급의 가능한 인원을 좁혀야 합니다.");
  const full: number[] = [
    ...(first ? [counts[0]] : []),
    counts[1],
    ...(last ? [counts[2]] : []),
  ];
  const required = inside ? [...full, amount] : full;
  const min = required.reduce((s, n) => s + n, 0);
  const max = counts[0] + counts[1] + counts[2] - (inside ? 0 : amount);
  const holds = (n: number) =>
    ({
      이상: n >= cutoff,
      초과: n > cutoff,
      미만: n < cutoff,
      이하: n <= cutoff,
    })[relation];
  const choice =
    holds(min) !== holds(max)
      ? "자료에 따라 다르다"
      : holds(min)
        ? "항상 맞다"
        : "항상 틀리다";
  const answer = `최소 $${min}$명, 최대 $${max}$명, ‘${choice}’`;
  const claim = `$${cutoff}$명 ${relation}`;
  const fixedName = fixed === 0 ? "첫째" : "셋째";
  const witness = (values: readonly number[]) =>
    rest.map((n, i) => `$${values[i]}$쪽 $${n}$명`).join(", ");
  const minimumExample = witness([a, b, d - 1]);
  const maximumExample = witness([lo, b, hi]);
  const assertClaim =
    choice === "자료에 따라 다르다"
      ? `$${min}$명일 때는 주장이 ${holds(min) ? "맞고" : "틀리고"} $${max}$명일 때는 ${holds(max) ? "맞는다" : "틀린다"}.`
      : `${(relation === "이상" || relation === "초과") === holds(min) ? `가장 적은 $${min}$명` : `가장 많은 $${max}$명`}인 경우에도 ‘${claim}’이라는 조건${holds(min) ? "을 만족하므로 어느 경우에나 주장이 맞는다" : "을 만족하지 못하므로 어느 경우에도 주장이 맞지 않는다"}.`;
  return {
    parameters: {
      edges,
      counts,
      known,
      amount,
      left,
      from,
      right,
      to,
      cutoff,
      relation,
    },
    branch: first
      ? "셋째 계급만 나뉨"
      : last
        ? "첫째 계급만 나뉨"
        : "양쪽 계급이 나뉨",
    content: `학생들이 읽은 쪽수는 모두 자연수이다. 도수분포표의 세 계급과 도수는 다음과 같다.\n${table(edges, counts)}이다. 이 중 $${known}$쪽을 읽은 학생이 적어도 $${amount}$명 있다.\n\n“읽은 쪽수가 $${left}$쪽 ${from} $${right}$쪽 ${to}인 학생은 ${claim}이다.”라는 주장에 알맞은 표현을 ‘항상 맞다’, ‘항상 틀리다’, ‘자료에 따라 다르다’ 중에서 고르시오. 해당 학생 수의 최솟값과 최댓값을 구하고, 각각이 가능한 기록을 예로 들어 그 이유를 설명하시오.`,
    answer,
    steps: [
      `같은 계급에 속해도 실제로 읽은 쪽수는 다를 수 있다. 쪽수는 자연수이므로 $${left}$쪽 ${from}이면 가장 작은 값은 ${from === "초과" ? `$${left}+1=${lo}$` : `$${lo}$`}쪽이고 $${right}$쪽 ${to}이면 가장 큰 값은 ${to === "미만" ? `$${right}-1=${hi}$` : `$${hi}$`}쪽이다.`,
      `첫째 계급은 $${a}$쪽부터 $${b - 1}$쪽까지이므로 ${first ? "전원이 해당한다" : `$${lo}$쪽부터 해당한다`}. 둘째 계급의 $${b}$쪽부터 $${c - 1}$쪽까지는 모두 해당한다. 셋째 계급은 $${c}$쪽부터 $${d - 1}$쪽까지이므로 ${last ? "전원이 해당한다" : `$${hi}$쪽까지만 해당한다`}.`,
      `$${known}$쪽을 읽은 학생 중 $${amount}$명을 따로 두면 이들은 ${fixedName} 계급에 속하고 조사할 범위에 ${inside ? "들어간다" : "들어가지 않는다"}. 이 계급의 나머지 학생은 $${counts[fixed]}-${amount}=${rest[fixed]}$명이다.`,
      `${inside ? `조건을 모두 만족하는 계급의 도수에 따로 둔 $${amount}$명도 더해야 한다` : "조건을 모두 만족하는 계급의 학생은 반드시 센다"}. 따라서 최소한 $${required.join("+")}${required.length > 1 ? `=${min}` : ""}$명은 해당한다. 한편 ${inside ? "모든 계급에 범위 안의 값이 있으므로 전체 학생 수인" : `따로 둔 $${amount}$명은 반드시 빠지므로 전체 학생 수에서 이들을 뺀`} $${counts.join("+")}${inside ? "" : `-${amount}`}=${max}$명보다 많을 수 없다.`,
      `따로 둔 $${amount}$명의 기록은 그대로 두고, 나머지 기록을 계급 순서대로 ${minimumExample}으로 정하면 해당 학생은 $${min}$명이다.`,
      `같은 방법으로 나머지 기록을 ${maximumExample}으로 정하면 $${max}$명이 해당한다. 두 예에서 모두 ${fixedName} 계급은 $${rest[fixed]}+${amount}=${counts[fixed]}$명이고 다른 두 계급의 도수도 원래와 같다.`,
      `${assertClaim} 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `해당 쪽수를 $${lo}$쪽부터 $${hi}$쪽까지로 바꾸고 세 계급에서 전부 또는 일부가 해당하는 까닭을 밝혔다.`,
        `$${left}$쪽 ${from} 또는 $${right}$쪽 ${to} 중 한쪽의 경계를 바르게 해석했다.`,
        `각 계급의 자연수를 차례로 적고 $${lo}$쪽부터 $${hi}$쪽까지에 표시했다.`,
        `$${b}$쪽을 첫째 계급에도 넣어 두 번 셌다.`,
      ),
      mark(
        `$${known}$쪽을 읽은 $${amount}$명의 소속과 포함 여부를 반영하여 가능한 인원의 한계 $${min}$명과 $${max}$명을 설명했다.`,
        `${fixedName} 계급에서 기록이 확인된 $${amount}$명을 구별했다.`,
        `조건에 들지 않는 학생 수의 최대와 최소를 구한 뒤 전체 $${counts[0] + counts[1] + counts[2]}$명에서 뺐다.`,
        `$${known}$쪽을 읽은 $${amount}$명까지 범위 ${inside ? "밖으로" : "안으로"} 옮길 수 있다고 보았다.`,
      ),
      mark(
        `최소와 최대가 되는 기록을 각각 만들고 $${min}$명과 $${max}$명을 각각 ‘${claim}’과 비교해 판단했다.`,
        `원래의 세 도수와 추가 기록을 만족하는 예로 한쪽 끝값이 가능함을 보였다.`,
        `범위 안과 밖에 둘 수 있는 값을 계급마다 한 개씩 표시하여 $${min}$명과 $${max}$명이 모두 가능함을 보였다.`,
        `자료 한 가지에서 얻은 인원만으로 ‘${claim}’이라는 주장이 항상 맞거나 항상 틀리다고 단정했다.`,
      ),
    ],
  };
}

export const recordClaims = medium({
  id: "reasoning-m1-record-claims",
  section: "도수분포표",
  title: "같은 표에서 달라지는 인원과 주장의 판단",
  insight:
    "계급의 경계와 일부 알려진 기록을 함께 고려하여 가능한 인원의 양 끝값을 실제 자료로 만들고 주장의 범위를 판단한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [tableText, k, n, left, from, right, to, limit, relation] = read(
      content,
      figure,
      /^학생들이 읽은 쪽수는 모두 자연수이다\. 도수분포표의 세 계급과 도수는 다음과 같다\.\n([^\n]+)이다\. 이 중 \$([1-9]\d?)\$쪽을 읽은 학생이 적어도 \$([1-9]\d?)\$명 있다\.\n\n“읽은 쪽수가 \$([1-9]\d?)\$쪽 (이상|초과) \$([1-9]\d?)\$쪽 (이하|미만)인 학생은 \$([1-9]\d?)\$명 (이상|초과|이하|미만)이다\.”라는 주장에 알맞은 표현을 ‘항상 맞다’, ‘항상 틀리다’, ‘자료에 따라 다르다’ 중에서 고르시오\. 해당 학생 수의 최솟값과 최댓값을 구하고, 각각이 가능한 기록을 예로 들어 그 이유를 설명하시오\.$/,
    );
    const rows = readTable(tableText, 3);
    const l = Number(left),
      r = Number(right),
      known = Number(k);
    if (
      l >= r ||
      !rows.some(
        ([a, b, count]) => a <= known && known < b && count >= Number(n),
      )
    )
      throw new Error("알려진 기록이나 조사 범위가 맞지 않습니다.");
    // Add one student at a time. Each can be assigned any actual integer
    // record in the class except for the explicitly reserved students.
    let totals = new Set([0]);
    for (const [a, b, count] of rows) {
      const outcomes = new Set<number>();
      const qualifies = (v: number) =>
        Number(
          (v > l || (v === l && from === "이상")) &&
            (v < r || (v === r && to === "이하")),
        );
      for (let value = a; value < b; value++) outcomes.add(qualifies(value));
      for (let i = 0; i < count; i++) {
        const options =
          a <= known && known < b && i < Number(n)
            ? [qualifies(known)]
            : outcomes;
        const next = new Set<number>();
        for (const total of totals)
          for (const hit of options) next.add(total + hit);
        totals = next;
      }
    }
    const t = Number(limit);
    const results = new Set(
      [...totals].map((v) =>
        relation === "이상"
          ? v >= t
          : relation === "이하"
            ? v <= t
            : relation === "초과"
              ? v > t
              : v < t,
      ),
    );
    const decision =
      results.size === 2
        ? "자료에 따라 다르다"
        : results.has(true)
          ? "항상 맞다"
          : "항상 틀리다";
    return `최소 $${Math.min(...totals)}$명, 최대 $${Math.max(...totals)}$명, ‘${decision}’`;
  },
});
