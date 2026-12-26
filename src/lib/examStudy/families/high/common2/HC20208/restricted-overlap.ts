import { partitionSpec, span } from "./partitions";

export const restrictedOverlap = partitionSpec(
  {
    key: "restricted-overlap",
    title: "서로소와 포함 관계에서 남는 칸 세기",
    difficulty: "심화하",
    concept: 4,
    plan: "포함 또는 서로소의 조건으로 비어 있는 부분을 정하고 남은 부분을 비나 크기 관계로 계산한다.",
    why: "한 부분이 다른 집합에 들어가는지 판정하고 두 번 센 부분을 가린 뒤 나머지 조건과 맞춘다.",
  },
  [
    {
      // 검토 39번
      branch: "공통 부분과 단독 부분의 비",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $A\\cap C=\\varnothing$이고 $n(A)=@$, $n(B\\cup C)=@$이다. $A$의 원소 중 $B$에 속하는 원소 수와 $B$에 속하지 않는 원소 수의 비가 $@:@$일 때, $n(A\\cup B\\cup C)$의 값을 구하시오.",
      given: [16, 39, 5, 11],
      solve(a, b, c, d) {
        const part = (a * d) / (c + d),
          value = b + part;
        return {
          value,
          errors: [b + a - part, b + a, b + a - 2 * (a - part)],
          steps: [
            `$A$의 원소 중 $B$에 속하지 않는 원소는 $${a}\\times\\dfrac{${d}}{${c}+${d}}=${part}$개이다.`,
            `$A$와 $C$가 서로소이므로 이들은 $C$에도 속하지 않는다. $A$의 나머지는 이미 $B$에 속한다.`,
            `따라서 $n(A\\cup B\\cup C)=${b}+${part}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        span(a)
          .filter((i) => i <= b && i * d === (a - i) * c)
          .map((i) => a - i + b),
    },
    {
      // 검토 40번
      branch: "부분집합과 크기 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $A$가 $B$의 부분집합이고 $n(A)=@$, $n(B)=@$, $n(A\\cup C)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$일 때, $n(A\\cup B\\cup C)$의 값을 구하시오.",
      given: [12, 27, 22, 7, 10],
      solve(a, b, c, d, e) {
        const size = c - a + d,
          value = b + size - e;
        return {
          value,
          errors: [a + b + size - e, b + c - e, b + size, b + c - a - e],
          steps: [
            `$A$가 $B$의 부분집합이므로 $A$의 모든 원소가 $B$에 속한다.`,
            `따라서 $A\\cup B\\cup C=B\\cup C$이다.`,
            `$n(A\\cup C)=n(A)+n(C)-n(A\\cap C)$에서 $n(C)=${c}-${a}+${d}=${size}$이다.`,
            `그러므로 $n(B\\cup C)=${b}+${size}-${e}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        span(c)
          .filter((x) => x === a - d && x + e <= b && e >= d && c >= x + e)
          .map((x) => b + c - x - e),
    },
    {
      // 검토 41번
      branch: "두 교집합의 비",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $A$와 $C$가 서로소이고 $n(A)=@$, $n(B)=@$, $n(C)=@$, $n(A\\cup B\\cup C)=@$이다. $n(A\\cap B):n(B\\cap C)=@:@$일 때, $n(B-A)$의 값을 구하시오.",
      given: [20, 30, 18, 54, 3, 4],
      solve(a, b, c, d, e, f) {
        const h = a + b + c - d,
          z = (h * e) / (e + f),
          value = b - z;
        return {
          value,
          errors: [b - h, b - (h * f) / (e + f), b, b - 2 * z],
          steps: [
            `$A$와 $C$가 서로소이므로 세 집합에 모두 속하는 원소는 없다. 두 번씩 센 부분은 $A\\cap B$와 $B\\cap C$로 나뉜다.`,
            `두 부분의 원소 수의 합은 $${a}+${b}+${c}-${d}=${h}$이므로 $n(A\\cap B)=${h}\\times\\dfrac{${e}}{${e}+${f}}=${z}$이다.`,
            `따라서 $n(B-A)=${b}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e, f) =>
        span(a).flatMap((i) =>
          span(c)
            .filter(
              (j) => i + j <= b && f * i === e * j && a + c + (b - i - j) === d,
            )
            .map((j) => b - i - j + j),
        ),
    },
    {
      // 검토 42번
      branch: "포함에서 두 집합만 남기기",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $A$가 $B$의 부분집합이고 $n(A)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$이다. 세 집합 중 정확히 두 집합에 속하는 원소의 개수를 구하시오.",
      given: [13, 6, 11],
      solve(a, b, c) {
        const value = a - b + c - b;
        return {
          value,
          errors: [a + c, a + c - b, a - b, c - b],
          steps: [
            `$A$가 $B$의 부분집합이므로 $A\\cap C$의 원소는 모두 $B$에도 속한다. 따라서 $A$, $C$에만 속하는 원소는 없다.`,
            `$A$, $B$에만 속하는 원소는 $${a}-${b}=${a - b}$개이고 $B$, $C$에만 속하는 원소는 $${c}-${b}=${c - b}$개이다.`,
            `두 부분을 합하면 $${a - b}+${c - b}=${value}$개이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(a).flatMap((i) =>
          span(c)
            .filter((j) => i + b === a && j + b === c)
            .map((j) => i + j),
        ),
    },
    {
      // 검토 43번
      branch: "두 합집합 사이의 교집합",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $A$와 $C$는 서로소이고 $B$는 $A\\cup C$의 부분집합이다. $n(A\\cup B)=@$, $n(B\\cup C)=@$, $n(B)=@$일 때, $n(A\\cup C)$의 값을 구하시오.",
      given: [28, 31, 18],
      solve(a, b, c) {
        const value = a + b - c;
        return {
          value,
          errors: [a + b, a + b - 2 * c, a + b + c],
          steps: [
            `$(A\\cup B)\\cap (B\\cup C)=B\\cup (A\\cap C)=B$이다. 마지막 등식은 $A$와 $C$가 서로소이기 때문이다.`,
            `또 $B$의 원소가 모두 $A\\cup C$에 들어 있으므로 두 합집합을 합하면 $A\\cup C$가 된다.`,
            `공통인 $B$의 원소를 한 번씩 빼면 $n(A\\cup C)=${a}+${b}-${c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) =>
        span(c)
          .filter((i) => a >= c && b >= c && i <= c)
          .map((i) => a - c + i + (c - i) + (b - c)),
    },
    {
      // 검토 44번
      branch: "전체집합을 덮는 두 집합",
      prompt:
        "원소가 $@$개인 전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 $A\\cup B=B$, $B\\cup C=U$이다. $n(B)=@$, $n(A\\cap C)=@$, $n((B\\cap C)-A)=@$일 때, $n(C)$의 값을 구하시오.",
      given: [38, 31, 8, 6],
      solve(a, b, c, d) {
        const value = a - b + c + d;
        return {
          value,
          errors: [a - b + c, a - b + d, c + d, a - b + c + 2 * d],
          steps: [
            `$B\\cup C=U$이므로 $B$ 밖의 $${a}-${b}=${a - b}$개는 모두 $C$에 속한다.`,
            `$A\\cup B=B$이므로 $A$는 $B$의 부분집합이다. 따라서 $C$ 중 $B$ 안에 있는 부분은 $A\\cap C$와 $(B\\cap C)-A$로 나뉜다.`,
            `그러므로 $n(C)=${a - b}+${c}+${d}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        span(a).filter((v) => v >= c + d && b >= c + d && b + v - c - d === a),
    },
  ],
);
