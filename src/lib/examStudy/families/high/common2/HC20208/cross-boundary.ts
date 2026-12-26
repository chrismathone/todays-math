import { partitionSpec, span } from "./partitions";
// 세 교집합과 세 집합의 공통 칸을 후보로 놓아 각 집합에만 남는 수가 음수가 아닌지 확인한다.
function cells(ab: number, ac: number, bc: number) {
  return span(Math.min(ab, ac, bc)).map((all) => ({
    ab: ab - all,
    ac: ac - all,
    bc: bc - all,
    all,
  }));
}
export const crossBoundary = partitionSpec(
  {
    key: "cross-boundary",
    title: "세 집합의 교집합을 안팎으로 나누어 세기",
    difficulty: "응용",
    concept: 4,
    plan: "교집합을 나머지 집합 안팎으로 나누고 각 부분이 몇 번씩 들어 있는지 센다.",
    why: "공통 부분을 다른 두 조건으로 복원한 뒤 셈에 들어갈 칸을 선별한다.",
  },
  [
    {
      // 검토 13번
      branch: "밖에서 안으로",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$, $n((B\\cap C)-A)=@$일 때, $n(A\\cap (B\\cup C))$의 값을 구하시오.",
      given: [18, 21, 13, 5],
      solve(a, b, c, d) {
        const z = c - d,
          value = a + b - z;
        return {
          value,
          errors: [a + b, a + b - c, a + b - 2 * z],
          steps: [
            `$B\\cap C$의 원소는 $A$에 속하는 것과 속하지 않는 것으로 나뉜다.`,
            `$n(A\\cap B\\cap C)=${c}-${d}=${z}$이다.`,
            `$A\\cap B$와 $A\\cap C$의 합집합은 $A\\cap (B\\cup C)$이고 교집합은 $A\\cap B\\cap C$이다.`,
            `두 번씩 센 공통 원소를 한 번씩 빼면 $n(A\\cap (B\\cup C))=${a}+${b}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        cells(a, b, c)
          .filter((t) => t.bc === d)
          .map((t) => t.ab + t.ac + t.all),
    },
    {
      // 검토 14번
      branch: "안에서 밖으로",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$, $n(A\\cap (B\\cup C))=@$일 때, $n((B\\cap C)-A)$의 값을 구하시오.",
      given: [12, 19, 17, 24],
      solve(a, b, c, d) {
        const z = a + b - d,
          value = c - z;
        return {
          value,
          errors: [c, c - 2 * z, c - d],
          steps: [
            `$A\\cap B$와 $A\\cap C$의 합집합은 $A\\cap (B\\cup C)$이고 교집합은 $A\\cap B\\cap C$이다.`,
            `세 집합에 모두 속하는 원소는 두 번씩 세었으므로 $n(A\\cap B\\cap C)=${a}+${b}-${d}=${z}$이다.`,
            `$B\\cap C$의 원소는 $A$에 속하는 것과 속하지 않는 것으로 나뉜다.`,
            `따라서 $n((B\\cap C)-A)=${c}-${z}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        cells(a, b, c)
          .filter((t) => t.ab + t.ac + t.all === d)
          .map((t) => t.bc),
    },
    {
      // 검토 15번
      branch: "두 곳 중 한 곳만",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$, $n((B\\cap C)-A)=@$이다. $A$에 속하면서 $B$, $C$ 중 한 집합에만 속하는 원소의 개수를 구하시오.",
      given: [14, 23, 16, 7],
      solve(a, b, c, d) {
        const z = c - d,
          value = a + b - 2 * z;
        return {
          value,
          errors: [a + b - z, a + b, a + b - 2 * d],
          steps: [
            `$B\\cap C$에서 $A$ 밖의 원소를 빼면 세 집합에 모두 속하는 원소는 $${c}-${d}=${z}$개이다.`,
            `$A\\cap B$와 $A\\cap C$에서 이들을 각각 빼야 한다.`,
            `따라서 구하는 수는 $(${a}-${z})+(${b}-${z})=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        cells(a, b, c)
          .filter((t) => t.bc === d)
          .map((t) => t.ab + t.ac),
    },
    {
      // 검토 16번
      branch: "한 곳에서 두 곳 이상으로",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A)=@$이고 $A$에만 속하는 원소는 $@$개이다. $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$일 때, 세 집합 중 적어도 두 집합에 속하는 원소의 개수를 구하시오.",
      given: [39, 12, 22, 13, 19],
      solve(a, b, c, d, e) {
        const v = a - b,
          z = c + d - v,
          value = v + e - z;
        return {
          value,
          errors: [c + d + e - z, c + d + e - 3 * z, v + e],
          steps: [
            `$A$의 원소 중 $B$ 또는 $C$에도 속하는 원소는 $${a}-${b}=${v}$개이다.`,
            `$A\\cap B$, $A\\cap C$의 원소 수를 더할 때 두 번씩 센 공통 원소는 $${c}+${d}-${v}=${z}$개이다.`,
            `앞의 $${v}$개에 $B\\cap C$에서 $A$에 속하지 않는 원소만 더하면 $${v}+(${e}-${z})=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        cells(c, d, e)
          .filter((t) => b + t.ab + t.ac + t.all === a)
          .map((t) => t.ab + t.ac + t.bc + t.all),
    },
    {
      // 검토 17번
      branch: "단독 영역 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A)=@$, $n(A\\cap B)=@$, $n(A\\cap C)=@$, $n(B\\cap C)=@$, $n((B\\cap C)-A)=@$일 때, $A$에만 속하는 원소의 개수를 구하시오.",
      given: [33, 13, 16, 11, 6],
      solve(a, b, c, d, e) {
        const z = d - e,
          value = a - b - c + z;
        return {
          value,
          errors: [a - b - c, a - b - c + 2 * z, a - b - c + e],
          steps: [
            `세 집합에 모두 속하는 원소는 $${d}-${e}=${z}$개이다.`,
            `$A$에서 $A\\cap B$와 $A\\cap C$의 원소를 빼면 공통 원소를 두 번씩 빼게 된다.`,
            `한 번씩 되돌리면 $A$에만 속하는 원소는 $${a}-${b}-${c}+${z}=${value}$개이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        cells(b, c, d).flatMap((t) =>
          t.bc === e
            ? span(a).filter((x) => x + t.ab + t.ac + t.all === a)
            : [],
        ),
    },
    {
      // 검토 18번
      branch: "바깥에서 교집합 복원",
      prompt:
        "세 유한집합 $A$, $B$, $C$에 대하여 $n(A\\cap(B\\cup C))=@$, $n((B\\cap C)-A)=@$, $n((A\\cap B)-C)=@$, $n((A\\cap C)-B)=@$일 때, $n(B\\cap C)$의 값을 구하시오.",
      given: [22, 10, 11, 7],
      solve(a, b, c, d) {
        const z = a - c - d,
          value = z + b;
        return {
          value,
          errors: [z, b, b - z, a + b],
          steps: [
            `$A\\cap (B\\cup C)$에서 $B$, $C$ 중 한쪽에만 속하는 원소를 빼면 세 집합에 모두 속하는 원소는 $${a}-${c}-${d}=${z}$개이다.`,
            `$B\\cap C$에서 $A$ 밖에 있는 원소까지 더하면 $n(B\\cap C)=${z}+${b}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d) =>
        span(a + b).filter((v) => v >= b && v - b + c + d === a),
    },
  ],
);
