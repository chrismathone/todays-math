import { partitionSpec, span } from "./partitions";

export const oppositeCell = partitionSpec(
  {
    key: "opposite-cell",
    title: "여집합의 겹침과 한쪽에만 들어 있는 원소",
    difficulty: "기본",
    concept: 2,
    plan: "두 여집합에서 공통으로 세는 부분을 먼저 찾고 필요한 영역만 남긴다.",
    why: "두 여집합에 공통인 바깥 원소와 원래 두 집합에 공통인 원소를 가려야 한다.",
  },
  [
    {
      // 검토 1번
      branch: "두 차집합의 차",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A^C)=@$, $n(B^C)=@$, $n(A-B)=@$일 때, $n(B-A)$의 값을 구하시오.",
      given: [25, 18, 8],
      solve(a, b, c) {
        const value = c + a - b;
        return {
          value,
          errors: [c + b - a, a - c, c + a, c],
          steps: [
            `$n(B)$와 $n(A)$에는 $n(A\\cap B)$가 똑같이 들어 있으므로 $n(B)-n(A)=n(B-A)-n(A-B)$이다.`,
            `$n(B)-n(A)=\\{n(U)-${b}\\}-\\{n(U)-${a}\\}=25-18=${a - b}$이다.`,
            `따라서 $n(B-A)=${c}+${a - b}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(b)
          .filter((o) => o + c === b && o <= a)
          .map((o) => a - o),
    },
    {
      // 검토 2번
      branch: "차집합의 합과 차",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A^C)=@$, $n(B^C)=@$이다. 두 집합 중 한쪽에만 속하는 원소가 $@$개일 때, $n(B-A)$의 값을 구하시오.",
      given: [23, 16, 17],
      solve(a, b, c) {
        const value = (c + a - b) / 2;
        return {
          value,
          errors: [(c + b - a) / 2, a - b, c + a - b, c / 2],
          steps: [
            `여집합에서 두 집합에 모두 속하지 않는 원소를 뺀 부분은 각각 $B-A$, $A-B$이다.`,
            `따라서 $n(B-A)-n(A-B)=${a}-${b}=${a - b}$이고 $n(B-A)+n(A-B)=${c}$이다.`,
            `두 식을 더하면 $2n(B-A)=${c}+${a - b}=${2 * value}$이므로 $n(B-A)=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(b)
          .filter((o) => o <= a && b - o + a - o === c)
          .map((o) => a - o),
    },
    {
      // 검토 3번
      branch: "두 번 센 바깥",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A^C)+n(B^C)=@$, $n(A-B)=@$, $n(A^C\\cap B^C)=@$일 때, $n(B-A)$의 값을 구하시오.",
      given: [39, 7, 9],
      solve(a, b, c) {
        const value = a - b - 2 * c;
        return {
          value,
          errors: [a - b - c, a - b, a - 2 * c],
          steps: [
            `두 집합에 모두 속하지 않는 원소는 두 여집합에서 한 번씩 세므로 $n(A^C)+n(B^C)$에 두 번씩 들어간다.`,
            `한쪽에만 속한 원소는 한 번씩 세므로 $n(B-A)=${a}-${b}-2\\times ${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) => span(a).filter((y) => y + c + (b + c) === a),
    },
    {
      // 검토 4번
      branch: "여집합의 합집합",
      prompt:
        "원소가 $@$개인 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(A\\cap B^C)=@$일 때, $n(A^C\\cup B^C)$의 값을 구하시오.",
      given: [39, 13, 11],
      solve(a, b, c) {
        const value = a - b + c;
        return {
          value,
          errors: [a - c, a - b, b - c],
          steps: [
            `$A$에서 $B$에 속하지 않는 원소가 $${c}$개이므로 $n(A\\cap B)=${b}-${c}=${b - c}$이다.`,
            `$A^C\\cup B^C=(A\\cap B)^C$이므로 구하는 값은 $${a}-${b - c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(a)
          .filter((z) => z + c === b)
          .map((z) => a - z),
    },
    {
      // 검토 5번
      branch: "한쪽만 세기",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A^C)=@$, $n(B^C)=@$, $n(A^C\\cup B^C)=@$이다. $A$, $B$ 중 한 집합에만 속하는 원소의 개수를 구하시오.",
      given: [9, 14, 21],
      solve(a, b, c) {
        const value = 2 * c - a - b;
        return {
          value,
          errors: [a + b, c, a + b - c],
          steps: [
            `두 여집합에 함께 속하는 원소는 $${a}+${b}-${c}=${a + b - c}$개이다.`,
            `한쪽 집합에만 속하는 원소는 한쪽 여집합에만 속하므로 여집합의 합집합에서 공통 부분을 빼면 된다.`,
            `따라서 구하는 수는 $${c}-${a + b - c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(c)
          .filter((o) => a >= o && b >= o && a - o + b - o + o === c)
          .map((o) => a - o + (b - o)),
    },
  ],
);
