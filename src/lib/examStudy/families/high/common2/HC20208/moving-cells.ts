import { partitionSpec, span, both } from "./partitions";

export const movingCells = partitionSpec(
  {
    key: "moving-cells",
    title: "두 종류의 원소 이동 전후의 합집합과 교집합",
    difficulty: "응용",
    concept: 1,
    plan: "옮길 원소가 처음에 어디에 속했는지에 따라 합집합과 교집합의 변화를 따로 기록한다.",
    why: "원소의 소속을 먼저 가리고 바뀐 두 집합의 크기를 계산하거나 변화량을 거꾸로 찾는다.",
  },
  [
    {
      // 검토 27번
      branch: "한 집합에서 제거",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. $A\\cap B$의 원소 $@$개와 $A-B$의 원소 $@$개를 $A$에서 빼서 집합 $X$를 만들었다. $n(X\\cup B)$와 $n(X\\cap B)$의 값을 차례로 구하시오.",
      given: [25, 19, 33, 4, 6],
      pair: true,
      solve(a, b, c, d, e) {
        const z = a + b - c,
          value = both(c - e, z - d);
        return {
          value,
          errors: [
            both(c - d, z - e),
            both(c - d - e, z - 2 * d),
            both(c - e, z),
            both(c, z - d),
          ],
          steps: [
            `처음 공통 원소는 $${a}+${b}-${c}=${z}$개이다.`,
            `공통 원소 $${d}$개를 $A$에서 빼도 $B$에 남는다. $A-B$에서 뺀 $${e}$개만 합집합에서 사라진다.`,
            `따라서 $n(X\\cup B)=${c}-${e}=${c - e}$, $n(X\\cap B)=${z}-${d}=${z - d}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        span(b)
          .filter((z) => z >= d && a - z >= e && a - z + b === c)
          .map((z) => both(a - z - e + b, z - d)),
    },
    {
      // 검토 28번
      branch: "한 집합에 추가",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. $B-A$의 원소 $@$개와 $A\\cup B$에 속하지 않는 $U$의 원소 $@$개를 $A$에 넣어 집합 $X$를 만들었다. $n(X\\cup B)$와 $n(X\\cap B)$의 값을 차례로 구하시오.",
      given: [29, 32, 47, 7, 4],
      pair: true,
      solve(a, b, c, d, e) {
        const z = a + b - c,
          value = both(c + e, z + d);
        return {
          value,
          errors: [
            both(c + d, z + e),
            both(c + d + e, z + 2 * d),
            both(c, z + d),
            both(c + e, z),
          ],
          steps: [
            `처음 공통 원소는 $${a}+${b}-${c}=${z}$개이다.`,
            `$B-A$에서 고른 $${d}$개는 이미 $B$에 속하므로 교집합의 크기만 늘린다. 두 집합 밖의 $${e}$개는 합집합의 크기만 늘린다.`,
            `따라서 $n(X\\cup B)=${c}+${e}=${c + e}$, $n(X\\cap B)=${z}+${d}=${z + d}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        span(b)
          .filter((z) => b - z >= d && a - z + b === c)
          .map((z) => both(a - z + e + b, z + d)),
    },
    {
      // 검토 29번
      branch: "제거 수 역산",
      prompt:
        "두 유한집합 $A$, $B$에 대하여 $n(A\\cup B)=@$이다. $A$에서 원소 $@$개를 빼서 집합 $X$를 만들었다. $n(X\\cup B)=@$일 때, 뺀 원소 중 $B$에도 속하는 원소의 개수를 구하시오.",
      given: [35, 14, 30],
      solve(a, b, c) {
        const value = b - (a - c);
        return {
          value,
          errors: [a - c, b, b + a - c],
          steps: [
            `$B$에도 속하는 원소는 $A$에서 빼도 합집합에 남는다.`,
            `따라서 $A-B$에서 뺀 원소는 $${a}-${c}=${a - c}$개이다.`,
            `나머지는 $B$에도 속하므로 구하는 수는 $${b}-${a - c}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c) => span(b).filter((z) => b <= a && a - (b - z) === c),
    },
    {
      // 검토 30번
      branch: "비로 역산",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. $B-A$에서 고른 원소와 $U-(A\\cup B)$에서 고른 원소를 $A$에 넣어 집합 $X$를 만들었다. 두 곳에서 고른 원소 수의 비가 차례로 $@:@$이고 $n(X\\cap B)=@$일 때, $n(X\\cup B)$의 값을 구하시오.",
      given: [21, 18, 32, 3, 5, 10],
      solve(a, b, c, d, e, f) {
        const z = a + b - c,
          x = f - z,
          y = (x * e) / d,
          value = c + y;
        return {
          value,
          errors: [c + x + y, c + x, c + (x * d) / e, c + (f * e) / d],
          steps: [
            `처음 공통 원소는 $${a}+${b}-${c}=${z}$개이므로 $B-A$에서 넣은 원소는 $${f}-${z}=${x}$개이다.`,
            `합집합 밖에서 넣은 원소는 비에 따라 $${x}\\times\\dfrac{${e}}{${d}}=${y}$개이다.`,
            `이들만 합집합의 크기를 늘리므로 $n(X\\cup B)=${c}+${y}=${value}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e, f) =>
        span(b).flatMap((z) =>
          z <= a && a - z + b === c && z <= f && f <= b
            ? span(100)
                .filter((o) => o * d === (f - z) * e)
                .map((o) => a - z + b + o)
            : [],
        ),
    },
    {
      // 검토 31번
      branch: "두 집합에서 삭제 후 한쪽 보충",
      prompt:
        "유한한 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. $A\\cap B$의 원소 $@$개를 두 집합에서 모두 뺀 뒤, 처음의 $A-B$에서 고른 원소 $@$개를 $B$에도 넣었다. 바뀐 두 집합을 각각 $X$, $Y$라 하자. $n(X\\cup Y)$와 $n(X\\cap Y)$의 값을 차례로 구하시오.",
      given: [18, 25, 31, 5, 3],
      pair: true,
      solve(a, b, c, d, e) {
        const z = a + b - c,
          value = both(c - d, z - d + e);
        return {
          value,
          errors: [
            both(c, z - d + e),
            both(c - d + e, z - d + e),
            both(c - d, z - d),
            both(c - d, z - 2 * d + e),
          ],
          steps: [
            `처음 공통 원소는 $${a}+${b}-${c}=${z}$개이다.`,
            `공통 원소 $${d}$개가 양쪽에서 모두 빠지므로 합집합과 교집합의 크기가 각각 $${d}$만큼 줄어든다.`,
            `$A-B$에서 고른 $${e}$개는 이미 합집합에 있으므로 교집합의 크기만 늘어난다.`,
            `따라서 $n(X\\cup Y)=${c}-${d}=${c - d}$, $n(X\\cap Y)=${z}-${d}+${e}=${z - d + e}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e) =>
        span(c)
          .filter((z) => z >= d && a - z >= e && b >= z && a - z + b === c)
          .map((z) => both(a - z - e + b - z + z - d + e, z - d + e)),
    },
    {
      // 검토 32번
      branch: "바깥의 두 묶음이 겹침",
      prompt:
        "원소가 $@$개인 전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $n(A)=@$, $n(B)=@$, $n(A\\cup B)=@$이다. $U-(A\\cup B)$에서 $A$에 넣을 원소 $@$개와 $B$에 넣을 원소 $@$개를 골랐다. 두 묶음에 공통인 원소는 $@$개이다. 추가한 뒤의 두 집합을 각각 $X$, $Y$라 하자. $n((X\\cup Y)^C)$와 $n(X\\cap Y)$의 값을 차례로 구하시오.",
      given: [56, 23, 28, 41, 6, 4, 2],
      pair: true,
      solve(a, b, c, d, e, f, g) {
        const z = b + c - d,
          out = a - d - e - f + g,
          value = both(out, z + g);
        return {
          value,
          errors: [
            both(out - g, z),
            both(out + g, z + g),
            both(out, z),
            both(out - g, z + g),
          ],
          steps: [
            `처음 교집합의 원소는 $${b}+${c}-${d}=${z}$개이고 합집합 밖의 원소는 $${a}-${d}=${a - d}$개이다.`,
            `두 묶음의 겹친 원소는 한 번만 넣으므로 새로 합집합에 들어온 원소는 $${e}+${f}-${g}=${e + f - g}$개이다.`,
            `새로 교집합에 들어온 원소는 두 묶음에 공통인 원소뿐이다. 따라서 $n((X\\cup Y)^C)=${a - d}-${e + f - g}=${out}$, $n(X\\cap Y)=${z}+${g}=${z + g}$이다.`,
          ],
        };
      },
      verify: (a, b, c, d, e, f, g) =>
        span(a)
          .filter(
            (i) =>
              i >= g &&
              i - g <= Math.min(b, c) &&
              b + e + c + f - i === a - (a - d - e - f + g),
          )
          .map((i) => both(a - (b + e + c + f - i), i)),
    },
  ],
);
