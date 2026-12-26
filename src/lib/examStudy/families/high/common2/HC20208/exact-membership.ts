import { partitionSpec, span } from "./partitions";
// 한 곳, 두 곳, 세 곳에 속하는 수의 가능한 배치를 나열한다.
function enumerate(n: number) {
  return span(n).flatMap((x) => span(n - x).map((y) => [x, y, n - x - y]));
}
export const exactMembership = partitionSpec(
  {
    key: "exact-membership",
    title: "세 집합에서 센 횟수와 겹침 복원",
    difficulty: "응용",
    concept: 4,
    plan: "한 원소가 집합별 합과 두 집합씩의 교집합에 각각 몇 번 들어가는지 비교한다.",
    why: "한 번만 센 수와 두 번 이상 센 수를 구별한 뒤 세 집합 공통 부분의 몫을 복원한다.",
  },
  [
    {
      // 검토 19번
      branch: "두 집합만",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$, $n(A\\cap B\\cap C)=@$이다. 세 집합 중 정확히 두 집합에 속하는 원소의 개수를 구하시오.",
      given: [63, 104, 11],
      solve(a, b, c) {
        const value = b - a - 2 * c;
        return {
          value,
          errors: [b - a - c, b - a, b - a - 3 * c],
          steps: [
            `$n(A)+n(B)+n(C)$에서는 각 원소를 그 원소가 속한 집합의 수만큼 센다.`,
            `여기서 합집합의 원소를 한 번씩 빼면 $${b}-${a}=${b - a}$이다. 이때 정확히 두 집합에 속한 원소는 한 번씩, 세 집합 모두에 속한 원소는 두 번씩 남는다.`,
            `그러므로 정확히 두 집합에 속한 원소는 $${b - a}-2\\times ${c}=${value}$개이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        enumerate(a)
          .filter(([, y, z]) => z === c && a + y + 2 * z === b)
          .map(([, y]) => y),
    },
    {
      // 검토 20번
      branch: "한 집합만",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$, $n(A\\cap B\\cap C)=@$이다. 세 집합 중 정확히 한 집합에 속하는 원소의 개수를 구하시오.",
      given: [43, 68, 6],
      solve(a, b, c) {
        const y = b - a - 2 * c,
          value = a - y - c;
        return {
          value,
          errors: [2 * a - b, a - y, 2 * a - b + 2 * c],
          steps: [
            `$n(A)+n(B)+n(C)$에서는 각 원소를 그 원소가 속한 집합의 수만큼 센다.`,
            `여기서 합집합의 원소를 한 번씩 빼면 $${b}-${a}=${b - a}$이다. 이때 정확히 두 집합에 속한 원소는 한 번씩, 세 집합 모두에 속한 원소는 두 번씩 남는다.`,
            `그러므로 정확히 두 집합에 속한 원소는 $${b - a}-2\\times ${c}=${y}$개이다.`,
            `합집합에서 이들과 세 집합에 모두 속한 원소를 빼면 정확히 한 집합에 속한 원소는 $${a}-${y}-${c}=${value}$개이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        enumerate(a)
          .filter(([x, y, z]) => z === c && x + 2 * y + 3 * z === b)
          .map(([x]) => x),
    },
    {
      // 검토 21번
      branch: "적어도 두 곳",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$, $n(A\\cap B\\cap C)=@$이다. 세 집합 중 적어도 두 집합에 속하는 원소의 개수를 구하시오.",
      given: [51, 84, 9],
      solve(a, b, c) {
        const value = b - a - c;
        return {
          value,
          errors: [b - a, b - a - 2 * c, b - a - 3 * c],
          steps: [
            `세 집합의 크기 합에서 합집합의 크기를 빼면 $${b}-${a}=${b - a}$이다.`,
            `이때 정확히 두 집합에 속한 원소는 한 번씩, 세 집합에 모두 속한 원소는 두 번씩 남는다.`,
            `세 집합에 모두 속한 원소를 한 번씩 더 빼면 구하는 개수는 $${b - a}-${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        enumerate(a)
          .filter(([x, y, z]) => z === c && x + 2 * y + 3 * z === b)
          .map(([, y, z]) => y + z),
    },
    {
      // 검토 22번
      branch: "남은 횟수에서 세 곳 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$이고 세 집합 중 정확히 한 집합에 속하는 원소가 $@$개이다. $n(A\\cap B\\cap C)$의 값을 구하시오.",
      given: [39, 62, 21],
      solve(a, b, c) {
        const v = a - c,
          value = b - a - v;
        return {
          value,
          errors: [2 * value, b - a, v],
          steps: [
            `적어도 두 집합에 속한 원소는 $${a}-${c}=${v}$개이다.`,
            `세 집합의 크기 합에서 합집합의 크기를 빼면 $${b}-${a}=${b - a}$이다.`,
            `정확히 두 집합에 속한 원소는 한 번씩, 세 집합에 모두 속한 원소는 두 번씩 남으므로 세 집합 공통 원소는 $${b - a}-${v}=${value}$개이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        enumerate(a)
          .filter(([x, y, z]) => x === c && x + 2 * y + 3 * z === b)
          .map(([, , z]) => z),
    },
    {
      // 검토 23번
      branch: "쌍별 합과 초과 횟수",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$, $n(A)+n(B)+n(C)=@$, $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$이다. 세 집합 중 적어도 두 집합에 속하는 원소의 개수를 구하시오.",
      given: [48, 78, 13, 11, 13],
      solve(a, b, c, d, e) {
        const h = c + d + e,
          z = h - (b - a),
          value = h - 2 * z;
        return {
          value,
          errors: [h, h - z, h - 3 * z],
          steps: [
            `두 집합씩의 교집합의 원소 수를 더하면 $${c}+${d}+${e}=${h}$이다. 정확히 두 집합에 속하는 원소는 한 번씩, 세 집합에 모두 속하는 원소는 세 번씩 센다.`,
            `세 집합의 크기 합에서 합집합의 크기를 뺀 $${b}-${a}=${b - a}$에서는 이들을 각각 한 번씩과 두 번씩 센다.`,
            `두 수의 차 $${h}-${b - a}=${z}$가 세 집합에 모두 속한 원소 수이므로 구하는 수는 $${h}-2\\times ${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        enumerate(a)
          .filter(
            ([x, y, z]) =>
              z <= Math.min(c, d, e) &&
              x + 2 * y + 3 * z === b &&
              y === c - z + d - z + e - z,
          )
          .map(([, y, z]) => y + z),
    },
    {
      // 검토 24번
      branch: "합집합 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A)+n(B)+n(C)=@$이다. 세 집합 중 정확히 한 집합에 속하는 원소는 $@$개, 정확히 두 집합에 속하는 원소는 $@$개일 때, $n(A\\cup B\\cup C)$의 값을 구하시오.",
      given: [89, 23, 21],
      solve(a, b, c) {
        const z = (a - b - 2 * c) / 3,
          value = b + c + z;
        return {
          value,
          errors: [b + c + 3 * z, b + c + (3 * z) / 2, b + c],
          steps: [
            `세 집합의 크기 합에서 정확히 한 집합에 속하는 원소를 한 번씩, 정확히 두 집합에 속하는 원소를 두 번씩 빼면 $${a}-${b}-2\\times ${c}=${3 * z}$이다.`,
            `이는 세 집합에 모두 속하는 원소를 세 번씩 센 수이므로 공통 원소는 $${z}$개이다.`,
            `따라서 합집합의 원소 수는 $${b}+${c}+${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(a).filter((v) => v >= b + c && b + 2 * c + 3 * (v - b - c) === a),
    },
    {
      // 검토 25번
      branch: "소속 횟수의 합",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cup B\\cup C)=@$이다. 세 집합 중 정확히 두 집합에 속하는 원소는 $@$개, 세 집합에 모두 속하는 원소는 $@$개일 때, $n(A)+n(B)+n(C)$의 값을 구하시오.",
      given: [58, 23, 6],
      solve(a, b, c) {
        const value = a + b + 2 * c;
        return {
          value,
          errors: [a + b + c, a + b + 3 * c, a + b],
          steps: [
            `합집합의 각 원소를 한 번씩 세고, 정확히 두 집합에 속한 원소는 한 번씩, 세 집합에 모두 속한 원소는 두 번씩 더 센다.`,
            `따라서 $n(A)+n(B)+n(C)=${a}+${b}+2\\times ${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        enumerate(a)
          .filter(([, y, z]) => y === b && z === c)
          .map(([x, y, z]) => x + 2 * y + 3 * z),
    },
    {
      // 검토 26번
      branch: "쌍별 합을 바꾸어 단독 원소 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A)+n(B)+n(C)=@$, $n(A\\cap B)+n(B\\cap C)+n(C\\cap A)=@$, $n(A\\cap B\\cap C)=@$이다. 세 집합 중 정확히 한 집합에 속하는 원소의 개수를 구하시오.",
      given: [77, 35, 4],
      solve(a, b, c) {
        const y = b - 3 * c,
          value = a - 2 * y - 3 * c;
        return {
          value,
          errors: [
            a - 2 * (b - c) - 3 * c,
            a - 2 * (b - 2 * c) - 3 * c,
            a - 2 * b,
          ],
          steps: [
            `두 집합씩의 교집합의 원소 수를 더하면 세 집합 공통 원소는 세 번씩 들어간다.`,
            `따라서 정확히 두 집합에 속한 원소는 $${b}-3\\times ${c}=${y}$개이다.`,
            `세 집합의 크기 합에서 이들을 두 번씩, 세 집합 공통 원소를 세 번씩 빼면 $${a}-2\\times ${y}-3\\times ${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(a).flatMap((z) =>
          z === c
            ? span(b)
                .filter((y) => y + 3 * z === b && a >= 2 * y + 3 * z)
                .map((y) => a - 2 * y - 3 * z)
            : [],
        ),
    },
  ],
);
