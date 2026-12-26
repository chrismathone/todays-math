import { partitionSpec, span } from "./partitions";

export const recoverOverlap = partitionSpec(
  {
    key: "recover-overlap",
    title: "원소 수를 두 번 센 관계로 합집합과 교집합 복원",
    difficulty: "기본",
    concept: 1,
    plan: "두 단독 영역을 따로 떼어 내고 공통 원소를 센 횟수를 복원한다.",
    why: "두 집합의 크기 합과 합집합의 크기에서 교집합이 몇 번 세어지는지 구별해야 한다.",
  },
  [
    {
      // 검토 7번
      branch: "두 번 센 공통 원소",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A)+n(B)=@$, $n(A-B)=@$, $n(B-A)=@$일 때, $n(A\\cap B)$의 값을 구하시오.",
      given: [49, 9, 6],
      solve(a, b, c) {
        const value = (a - b - c) / 2;
        return {
          value,
          errors: [a - b - c, (a - b) / 2, (a - c) / 2],
          steps: [
            `$A-B$, $A\\cap B$, $B-A$는 서로 겹치지 않고 이들을 합하면 $A\\cup B$가 된다.`,
            `$n(A)+n(B)$에서 $A-B$와 $B-A$의 원소는 한 번씩, $A\\cap B$의 원소는 두 번씩 센다.`,
            `따라서 $2n(A\\cap B)=${a}-${b}-${c}=${2 * value}$이므로 $n(A\\cap B)=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) => span(a).filter((z) => b + z + c + z === a),
    },
    {
      // 검토 8번
      branch: "합집합에서 두 차집합 제외",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A\\cup B)=@$, $n(A-B)=@$, $n(B-A)=@$일 때, $n(A\\cap B)$의 값을 구하시오.",
      given: [41, 15, 7],
      solve(a, b, c) {
        const value = a - b - c;
        return {
          value,
          errors: [(a - b - c) / 2, a - b, a - c],
          steps: [
            `$A-B$, $A\\cap B$, $B-A$는 서로 겹치지 않고 이들을 합하면 $A\\cup B$가 된다.`,
            `$A\\cup B$에서 두 차집합의 원소를 제외하면 $A\\cap B$의 원소만 남는다.`,
            `따라서 $n(A\\cap B)=${a}-${b}-${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) => span(a).filter((z) => z + b + c === a),
    },
    {
      // 검토 9번
      branch: "중복에서 합집합 복원",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A)+n(B)=@$, $n(A-B)=@$, $n(B-A)=@$일 때, $n(A\\cup B)$의 값을 구하시오.",
      given: [59, 13, 14],
      solve(a, b, c) {
        const z = (a - b - c) / 2,
          value = a - z;
        return {
          value,
          errors: [a, a - 2 * z, z],
          steps: [
            `두 집합의 원소 수의 합에서 한쪽에만 속하는 원소 수를 빼면 공통 원소를 두 번씩 센 수가 남는다.`,
            `따라서 $2n(A\\cap B)=${a}-${b}-${c}=${2 * z}$이므로 $n(A\\cap B)=${z}$이다.`,
            `합집합에서는 공통 원소를 한 번씩만 세므로 $n(A\\cup B)=${a}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(a).filter((u) => u >= b + c && 2 * u - b - c === a),
    },
    {
      // 검토 10번
      branch: "한 집합의 크기부터 복원",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A)+n(B)=@$, $n(A-B)=@$, $n(B)=@$일 때, $n(B-A)$의 값을 구하시오.",
      given: [64, 11, 28],
      solve(a, b, c) {
        const z = a - c - b,
          value = c - z;
        return {
          value,
          errors: [c - b, c, z],
          steps: [
            `$n(A)=${a}-${c}=${a - c}$이고 이 중 $B$에도 속하는 원소는 $${a - c}-${b}=${z}$개이다.`,
            `따라서 $n(B-A)=${c}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) => span(c).filter((y) => b + 2 * c - y === a),
    },
    {
      // 검토 11번
      branch: "두 번 더한 수에서 한 칸 복원",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A)+n(B)=@$, $n(A\\cup B)=@$, $n(A-B)=@$일 때, $n(B-A)$의 값을 구하시오.",
      given: [42, 30, 7],
      solve(a, b, c) {
        const z = a - b,
          value = b - c - z;
        return {
          value,
          errors: [b - c, b - c - 2 * z, z],
          steps: [
            `두 집합의 원소 수를 더할 때 합집합보다 한 번 더 센 부분은 교집합이므로 $n(A\\cap B)=${a}-${b}=${z}$이다.`,
            `$A\\cup B$에서 $A-B$와 공통 부분을 빼면 $n(B-A)=${b}-${c}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(b - c).filter((y) => c + y + 2 * (b - c - y) === a),
    },
    {
      // 검토 12번
      branch: "비로 나누기",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A\\cup B)=@$, $n(A-B)=@$이고 $n(B-A):n(A\\cap B)=@:@$이다. $n(A\\cap B)$의 값을 구하시오.",
      given: [35, 8, 4, 5],
      solve(a, b, c, d) {
        const value = ((a - b) * d) / (c + d);
        return {
          value,
          errors: [a - b, ((a - b) * c) / (c + d), (a * d) / (c + d)],
          steps: [
            `합집합에서 $A-B$를 제외하면 $B$가 남으므로 $n(B)=${a}-${b}=${a - b}$이다.`,
            `$B$를 $B-A$와 $A\\cap B$로 나눈 비가 $${c}:${d}$이므로 $n(A\\cap B)=${a - b}\\times\\dfrac{${d}}{${c}+${d}}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        span(a).filter((z) => a >= b + z && (a - b - z) * d === c * z),
    },
  ],
);
