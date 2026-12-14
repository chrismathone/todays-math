import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_SIMILARITY_UPPER_MCQ = [
  nativeNumericChoice({
    key: "similar-triangles-perimeter-recovery",
    title: "닮은 두 삼각형의 둘레 차로 빠진 변 찾기",
    grade: "중2",
    section: "닮은 도형",
    difficulty: "심화중",
    basis: "대응변을 찾아 닮음비를 얻고 둘레 차와 다른 대응변을 함께 이용한다.",
    make(rng) {
      const a = intBetween(rng, 4, 8),
        b = a + intBetween(rng, 1, 4),
        c = b + intBetween(rng, 1, 3);
      return {
        parameters: { a, b, c },
        stem: `$\\triangle\\mathrm{ABC}\\sim\\triangle\\mathrm{DEF}$이고 $\\overline{\\mathrm{AB}}=${5 * a}$, $\\overline{\\mathrm{DE}}=${8 * a}$, $\\overline{\\mathrm{EF}}=${8 * b}$이다. 삼각형 $\\mathrm{DEF}$의 둘레가 삼각형 $\\mathrm{ABC}$의 둘레보다 $${3 * (a + b + c)}$ 길 때, $\\overline{\\mathrm{AC}}$는?`,
        answer: 5 * c,
        distractors: [5 * a, 5 * b, 8 * c, 5 * (a + b + c)],
        solution: `대응하는 두 변 $\\overline{\\mathrm{AB}},\\overline{\\mathrm{DE}}$의 길이 비가 $5:8$이므로 둘레의 비도 $5:8$이다. 둘레의 차 $${3 * (a + b + c)}$가 비의 $3$에 해당하여 작은 삼각형의 둘레는 $${5 * (a + b + c)}$이다. $\\overline{\\mathrm{BC}}$는 $\\overline{\\mathrm{EF}}$에 대응하므로 길이는 $${5 * b}$이다. 둘레에서 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{BC}}$를 빼면 $\\overline{\\mathrm{AC}}=${5 * c}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = readNumbers(
        stem,
        /\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{DE\}\}=(\d+)\$, \$\\overline\{\\mathrm\{EF\}\}=(\d+)\$.*둘레보다 \$(\d+)\$/,
      );
      return (d * a) / (b - a) - a - (c * a) / b;
    },
  }),
  nativeNumericChoice({
    key: "two-similarity-correspondences",
    title: "같은 비를 이루는 두 대응에서 가능한 세 번째 변",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화상",
    basis:
      "길이 비는 같지만 대응하는 변의 쌍이 다른 두 경우에서 남은 변을 각각 계산한다.",
    make(rng) {
      const k = intBetween(rng, 2, 17);
      return {
        parameters: { k },
        stem: `세 변의 길이가 $4,6,9$인 삼각형과 닮은 삼각형을 만들었다. 만든 삼각형의 한 변의 길이는 $${12 * k}$이고 다른 한 변의 길이는 $${18 * k}$이다. 남은 한 변의 길이로 가능한 값을 모두 더하면?`,
        answer: 35 * k,
        distractors: [8 * k, 27 * k, 30 * k, 57 * k],
        solution: `알고 있는 두 변의 비가 $2:3$이다. 기준 삼각형에서 이 비를 갖는 짝은 $(4,6)$과 $(6,9)$ 두 가지이다. $(4,6)$에 대응하면 닮음비는 $1:${3 * k}$이므로 남은 변은 $9\\times${3 * k}=${27 * k}$이다. $(6,9)$에 대응하면 닮음비는 $1:${2 * k}$이므로 남은 변은 $4\\times${2 * k}=${8 * k}$이다. 두 경우 모두 세 변이 같은 비로 대응하므로 조건을 만족한다. 합은 $${35 * k}$이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(
        stem,
        /한 변의 길이는 \$(\d+)\$이고 다른 한 변의 길이는 \$(\d+)\$/,
      );
      const reference = [4, 6, 9];
      const found = new Set<number>();
      for (const A of reference)
        for (const B of reference)
          if (A !== B && a * B === b * A)
            found.add((reference.find((x) => x !== A && x !== B)! * a) / A);
      return [...found].reduce((sum, x) => sum + x, 0);
    },
  }),
  nativeNumericChoice({
    key: "two-parallel-cuts-discrete-separation",
    title: "평행한 두 절단선의 길이 합과 간격",
    grade: "중2",
    section: "삼각형에서 평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    basis:
      "두 평행선의 길이를 같은 변 위 거리로 바꾸고, 점의 순서가 정해지지 않은 간격 조건에서 정수 짝을 센다.",
    make(rng) {
      const k = intBetween(rng, 4, 10),
        r = intBetween(rng, 2, k - 1),
        s = 4 * k + 1,
        base = s + intBetween(rng, 3, 9);
      const d = 4 * r + 1;
      return {
        parameters: { k, r, base },
        stem: `삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=${base}$, $\\overline{\\mathrm{BC}}=${2 * base}$이다. 선분 $\\overline{\\mathrm{AB}}$의 양 끝점 사이에 있는 $\\mathrm{D},\\mathrm{E}$에서 각각 $\\overline{\\mathrm{BC}}$와 평행선을 그어 $\\overline{\\mathrm{AC}}$에 만나는 점을 $\\mathrm{F},\\mathrm{G}$라 한다. $\\overline{\\mathrm{DF}}+\\overline{\\mathrm{EG}}=${2 * s}$이고 $\\overline{\\mathrm{AD}}$는 양의 짝수, $\\overline{\\mathrm{AE}}$는 자연수이며 $\\overline{\\mathrm{DE}}\\geq ${d}$이다. 가능한 $\\overline{\\mathrm{AD}}$는 몇 가지인가?`,
        answer: 2 * (k - r),
        distractors: [k - r, 2 * (k - r) + 1, 2 * k, 4 * k],
        solution: `평행선으로 생긴 두 작은 삼각형은 각각 $\\triangle\\mathrm{ABC}$와 닮았으므로 $\\overline{\\mathrm{DF}}=2\\overline{\\mathrm{AD}}$, $\\overline{\\mathrm{EG}}=2\\overline{\\mathrm{AE}}$이다. 따라서 두 거리의 합은 $${s}$이다. $\\overline{\\mathrm{AD}}=2n$이라고 놓으면 $\\overline{\\mathrm{AE}}=${s}-2n$이고 간격 조건은 $|4n-${s}|\\geq ${d}$이다. 가능한 $n$은 $1$부터 $${2 * k}$이며, 간격 조건을 만족시키는 범위는 $n\\leq ${k - r}$ 또는 $n\\geq ${k + r + 1}$이다. 두 범위에 각각 $${k - r}$개가 있으므로 모두 $${2 * (k - r)}$개이다.`,
      };
    },
    solve(stem) {
      const [ab, bc, sum, gap] = readNumbers(
        stem,
        /\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$.*\\mathrm\{EG\}\}=(\d+)\$.*\\mathrm\{DE\}\}\\geq (\d+)/,
      );
      let count = 0;
      for (let d = 2; d < ab; d += 2)
        for (let e = 1; e < ab; e++)
          if ((d + e) * bc === sum * ab && Math.abs(d - e) >= gap) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "angle-bisector-from-segment-difference",
    title: "각의 이등분선이 만든 밑변 조각 차로 변의 길이 복원",
    grade: "중2",
    section: "삼각형의 각의 이등분선",
    difficulty: "심화중",
    basis:
      "밑변의 합과 차에서 두 조각을 복원한 뒤 각의 이등분선이 만드는 변의 비를 적용한다.",
    make(rng) {
      const v = intBetween(rng, 5, 8),
        u = v + intBetween(rng, 2, 4),
        k = intBetween(rng, 5, 9),
        q = k - 2;
      return {
        parameters: { v, u, k, q },
        stem: `삼각형 $\\mathrm{ABC}$에서 $\\angle\\mathrm{BAC}$의 이등분선이 변 $\\overline{\\mathrm{BC}}$와 만나는 점이 $\\mathrm{D}$이다. $\\overline{\\mathrm{BC}}=${(u + v) * q}$, $\\overline{\\mathrm{BD}}-\\overline{\\mathrm{DC}}=${(u - v) * q}$이고 $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{AC}}=${(u + v) * k}$일 때, $\\overline{\\mathrm{AB}}$는?`,
        answer: u * k,
        distractors: [v * k, (u + v) * k, (u - v) * k, (2 * u - v) * k],
        solution: `$\\overline{\\mathrm{BD}}$와 $\\overline{\\mathrm{DC}}$의 합과 차를 이용하면 각각 $${u * q}$와 $${v * q}$이다. 각의 이등분선의 성질로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=${u}:${v}$이다. 두 변의 합이 $${(u + v) * k}$이므로 $\\overline{\\mathrm{AB}}=${u}\\times${k}=${u * k}$이다.`,
      };
    },
    solve(stem) {
      const [base, difference, total] = readNumbers(
        stem,
        /\\mathrm\{BC\}\}=(\d+)\$.*\\mathrm\{DC\}\}=(\d+)\$.*\\mathrm\{AC\}\}=(\d+)\$/,
      );
      return (total * (base + difference)) / (2 * base);
    },
  }),
  nativeNumericChoice({
    key: "four-parallels-two-transversals",
    title: "네 평행선 사이 대응 구간과 차이를 함께 사용",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화중",
    basis:
      "세 조각 사이의 비가 두 직선에서 동일함을 이용하고, 전체 길이와 조각 차로 빠진 길이를 복원한다.",
    make(rng) {
      const k = intBetween(rng, 2, 7),
        m = intBetween(rng, 2, 6);
      const a = intBetween(rng, 3, 5),
        b = a + intBetween(rng, 2, 5),
        c = b + intBetween(rng, 2, 5);
      return {
        parameters: { k, m, a, b, c },
        stem: `네 평행선이 직선 하나와 차례로 점 $\\mathrm{A},\\mathrm{B},\\mathrm{C},\\mathrm{D}$에서 만나고, 다른 직선과는 같은 순서로 $\\mathrm{P},\\mathrm{Q},\\mathrm{R},\\mathrm{S}$에서 만난다. $\\overline{\\mathrm{AB}}=${a * k}$, $\\overline{\\mathrm{CD}}=${c * k}$, $\\overline{\\mathrm{AD}}=${(a + b + c) * k}$이다. $\\overline{\\mathrm{RS}}-\\overline{\\mathrm{PQ}}=${(c - a) * m}$일 때, $\\overline{\\mathrm{QR}}$는?`,
        answer: b * m,
        distractors: [a * m, c * m, (a + b + c) * m, (b + c) * m],
        solution: `첫 직선에서 $\\overline{\\mathrm{BC}}=\\overline{\\mathrm{AD}}-\\overline{\\mathrm{AB}}-\\overline{\\mathrm{CD}}=${b * k}$이다. 평행선 사이에서 대응하는 세 선분의 비는 두 직선에서 같다. 첫 직선에서 마지막 조각과 첫 조각의 차이는 $${(c - a) * k}$이고 다른 직선에서 차이는 $${(c - a) * m}$이므로, 다른 직선의 각 조각은 첫 직선의 대응 조각의 $\\dfrac{${m}}{${k}}$배이다. 따라서 $\\overline{\\mathrm{QR}}=${b * m}$이다.`,
      };
    },
    solve(stem) {
      const [a, c, sum, diff] = readNumbers(
        stem,
        /\\mathrm\{AB\}\}=(\d+)\$.*\\mathrm\{CD\}\}=(\d+)\$.*\\mathrm\{AD\}\}=(\d+)\$.*\\mathrm\{PQ\}\}=(\d+)/,
      );
      return ((sum - a - c) * diff) / (c - a);
    },
  }),
  nativeNumericChoice({
    key: "twice-midpoints-and-lost-diagonal",
    title: "두 대각선의 중점과 옆변 중점 사이의 여러 중점선",
    grade: "중2",
    section: "삼각형의 두 변의 중점을 연결한 선분",
    difficulty: "심화상",
    basis:
      "한 사다리꼴에 있는 네 중점 사이에서 서로 다른 세 삼각형의 중점선을 찾아 길이의 합과 차를 조합한다.",
    make(rng) {
      const upper = 2 * intBetween(rng, 4, 9);
      const lower = upper + 2 * intBetween(rng, 3, 8);
      const EF = (lower + upper) / 2;
      const MN = (lower - upper) / 2;
      return {
        parameters: { upper, lower },
        stem: `사다리꼴 $\\mathrm{ABCD}$에서 윗변은 $\\overline{\\mathrm{AD}}$, 밑변은 $\\overline{\\mathrm{BC}}$이고 밑변이 더 길다. 두 옆변 $\\overline{\\mathrm{AB}},\\overline{\\mathrm{CD}}$의 중점을 각각 $\\mathrm{E},\\mathrm{F}$라 하고 두 대각선 $\\overline{\\mathrm{AC}},\\overline{\\mathrm{BD}}$의 중점을 각각 $\\mathrm{M},\\mathrm{N}$이라 한다. $\\overline{\\mathrm{EF}}=${EF}$, $\\overline{\\mathrm{MN}}=${MN}$이다. $\\overline{\\mathrm{BC}}$의 길이는?`,
        answer: lower,
        distractors: [upper, EF, 2 * EF, 2 * EF + MN],
        solution: `삼각형 $\\mathrm{ABC}$의 중점선 $\\overline{\\mathrm{EM}}$은 밑변과 평행하고 길이가 $\\overline{\\mathrm{BC}}$의 절반이다. 삼각형 $\\mathrm{ABD}$의 중점선 $\\overline{\\mathrm{EN}}$은 윗변과 평행하고 길이가 $\\overline{\\mathrm{AD}}$의 절반이다. 두 선분은 $\\mathrm{E}$에서 같은 방향이며 $\\mathrm{N}$이 $\\mathrm{M}$보다 가깝다. 또한 삼각형 $\\mathrm{ACD}$의 중점선 $\\overline{\\mathrm{MF}}$는 $\\overline{\\mathrm{AD}}$의 절반이므로, $\\overline{\\mathrm{EF}}$는 두 밑변 길이의 합의 절반, $\\overline{\\mathrm{MN}}$은 그 차의 절반이다. 두 길이를 더하면 $\\overline{\\mathrm{BC}}=${EF}+${MN}=${lower}$이다.`,
      };
    },
    solve(stem) {
      const [sum, diff] = readNumbers(
        stem,
        /\\mathrm\{EF\}\}=(\d+)\$, \$\\overline\{\\mathrm\{MN\}\}=(\d+)\$/,
      );
      // Across the horizontal line through E, the two diagonal midpoints
      // occur at half the top and half the bottom lengths from E.
      const near = (sum - diff) / 2;
      const far = near + diff;
      return 2 * far;
    },
  }),
  nativeNumericChoice({
    key: "centroids-on-either-side-shared-base",
    title: "같은 밑변을 가진 두 삼각형의 무게중심 거리",
    grade: "중2",
    section: "삼각형의 무게중심",
    difficulty: "심화상",
    basis:
      "무게중심의 중선 분할 관계를 높이로 옮기고, 두 꼭짓점이 밑변의 같은 쪽과 반대쪽인 경우를 모두 계산한다.",
    make(rng) {
      const k = intBetween(rng, 3, 11),
        h = intBetween(rng, k + 1, 2 * k - 1);
      const base = 2 * intBetween(rng, 4, 9);
      const U = 3 * (k + h),
        V = 3 * (h - k);
      return {
        parameters: { k, h, base },
        stem: `삼각형 $\\mathrm{ABC}$와 $\\mathrm{ABD}$는 밑변 $\\overline{\\mathrm{AB}}=${base}$를 공유한다. 두 꼭짓점 $\\mathrm{C},\\mathrm{D}$는 밑변의 수직이등분선 위에 있다. $\\mathrm{C}$에서 직선 $\\overleftrightarrow{\\mathrm{AB}}$까지의 거리는 $${3 * k}$이고 두 삼각형의 무게중심 사이의 거리는 $${h}$이다. 삼각형 $\\mathrm{ABD}$의 가능한 서로 다른 넓이를 모두 더하면?`,
        answer: 3 * base * h,
        distractors: [(base * U) / 2, (base * V) / 2, base * h, base * (U + V)],
        solution: `밑변의 중점을 $\\mathrm{M}$이라 하면 두 무게중심은 각각 중선 $\\overline{\\mathrm{CM}}$과 $\\overline{\\mathrm{DM}}$ 위에 있고, 중점에서 중선 길이의 $\\dfrac13$만큼 떨어져 있다. $\\mathrm{C}$ 쪽 무게중심은 $\\mathrm{M}$에서 $${k}$ 떨어진다. 다른 무게중심까지 거리가 $${h}$이므로 그 무게중심은 같은 쪽으로 $${k + h}$ 떨어지거나 반대쪽으로 $${h - k}$ 떨어진다. 따라서 $\\mathrm{D}$의 높이는 $${U}$ 또는 $${V}$이고, 가능한 넓이의 합은 $\\dfrac12\\times${base}\\times(${U}+${V})=${3 * base * h}$이다.`,
      };
    },
    solve(stem) {
      const [base, height, gap] = readNumbers(
        stem,
        /\\mathrm\{AB\}\}=(\d+)\$.*까지의 거리는 \$(\d+)\$이고 두 삼각형의 무게중심 사이의 거리는 \$(\d+)\$/,
      );
      const [a, b] = [height - 3 * gap, height + 3 * gap];
      return (base * (Math.abs(a) + Math.abs(b))) / 2;
    },
  }),
  nativeNumericChoice({
    key: "three-similar-solids-from-surface-and-volume",
    title: "겉넓이 합과 부피 차로 세 번째 닮은 입체의 부피",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화상",
    basis:
      "겉넓이 비에서 길이 비를 복원하고, 알려진 부피 차를 사용하여 제곱 비와 세제곱 비를 두 차례 연결한다.",
    make(rng) {
      const k = intBetween(rng, 2, 16);
      return {
        parameters: { k },
        stem: `서로 닮은 세 입체 가, 나, 다가 있다. 가와 나의 겉넓이의 비는 $9:16$이고, 나의 부피는 가의 부피보다 $${37 * k}$만큼 크다. 다의 겉넓이가 가와 나의 겉넓이의 합일 때, 다의 부피는?`,
        answer: 125 * k,
        distractors: [91 * k, 25 * k, 64 * k, 125 * 37 * k],
        solution: `가와 나의 겉넓이의 비가 $9:16$이므로 길이의 비는 $3:4$이다. 다의 겉넓이는 가와 나의 겉넓이의 합이어서 세 겉넓이의 비는 $9:16:25$가 된다. 따라서 길이의 비는 $3:4:5$, 부피의 비는 $27:64:125$이다. 부피의 비에서 나와 가의 차는 $64-27=37$이고 실제 차는 $${37 * k}$이므로, 다의 부피는 $125\\times${k}=${125 * k}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, diff] = readNumbers(
        stem,
        /겉넓이의 비는 \$(\d+):(\d+)\$이고.*부피보다 \$(\d+)\$만큼/,
      );
      const scale = Math.sqrt(b / a),
        third = Math.sqrt(1 + b / a);
      return Math.round((diff * third ** 3) / (scale ** 3 - 1));
    },
  }),
  nativeNumericChoice({
    key: "four-parallels-integer-interval-configurations",
    title: "네 평행선 사이 두 직선에서 가능한 정수 길이 배열",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    basis:
      "두 직선의 대응 길이 비가 강제하는 배수 조건을 얻고 가운데 조각이 양끝보다 길어지는 범위를 동시에 적용한다.",
    make(rng) {
      const t = intBetween(rng, 3, 9),
        m = 2 * t + intBetween(rng, 2, 8);
      const N = 3 * m + t;
      return {
        parameters: { N, m },
        stem: `네 평행선이 첫째 직선과 차례로 $\\mathrm{A},\\mathrm{B},\\mathrm{C},\\mathrm{D}$에서 만나고, 둘째 직선과 같은 순서로 $\\mathrm{P},\\mathrm{Q},\\mathrm{R},\\mathrm{S}$에서 만난다. $\\overline{\\mathrm{AD}}=${3 * N}$, $\\overline{\\mathrm{PS}}=${2 * N}$, $\\overline{\\mathrm{AB}}+\\overline{\\mathrm{CD}}=${6 * m}$이다. 두 직선에서 이웃한 교점 사이의 길이 여섯 개가 모두 자연수이고 $\\overline{\\mathrm{QR}}$가 $\\overline{\\mathrm{PQ}},\\overline{\\mathrm{RS}}$보다 각각 길다. 가능한 $\\overline{\\mathrm{AB}}$의 길이는 몇 가지인가?`,
        answer: 2 * t - 1,
        distractors: [2 * t + 1, 2 * t, 2 * m - 1, 4 * t - 1],
        solution: `두 직선에서 평행선 사이의 대응 길이의 비는 $\\overline{\\mathrm{AD}}:\\overline{\\mathrm{PS}}=3:2$이다. 두 직선의 조각 길이가 모두 정수이므로 첫째 직선의 조각들은 $3$의 배수이다. $\\overline{\\mathrm{AB}}=3u$라 하면 $\\overline{\\mathrm{CD}}=3(${2 * m}-u)$, $\\overline{\\mathrm{BC}}=3(${m + t})$이다. 둘째 직선에서도 가운데 조각이 양끝 조각보다 길려면 $u<${m + t}$이고 $${2 * m}-u<${m + t}$여야 한다. 따라서 $${m - t}<u<${m + t}$이므로 가능한 정수 $u$는 $${2 * t - 1}$가지이다.`,
      };
    },
    solve(stem) {
      const [ad, ps, outer] = readNumbers(
        stem,
        /\\mathrm\{AD\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PS\}\}=(\d+)\$.*\\mathrm\{CD\}\}=(\d+)\$/,
      );
      const U = ad - outer;
      const Y = (U * ps) / ad;
      let count = 0;
      for (let first = 1; first < outer; first++) {
        const X = (first * ps) / ad,
          Z = ((outer - first) * ps) / ad;
        if ([X, Y, Z].every(Number.isInteger) && Y > X && Y > Z) count++;
      }
      return count;
    },
  }),
];
