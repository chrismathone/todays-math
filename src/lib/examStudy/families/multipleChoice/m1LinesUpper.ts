import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_LINES_UPPER_MCQ = [
  nativeNumericChoice({
    key: "rays-on-two-parallel-rows",
    title: "평행한 두 직선 위의 점들로 만들 수 있는 반직선",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화상",
    basis:
      "출발점과 방향을 구별하고, 같은 줄에서 여러 점을 지나도 같은 반직선으로 세는 경우를 찾아 합친다.",
    make(rng) {
      const m = intBetween(rng, 4, 7),
        n = intBetween(rng, 8, 14);
      const same = 2 * (m + n) - 4;
      const across = 2 * m * n;
      return {
        parameters: { m, n },
        stem: `서로 다른 두 평행한 직선 위에 각각 $${m}$개, $${n}$개의 점을 표시했다. 표시된 점 하나를 시작점으로 하고 다른 표시점을 지나도록 반직선을 만들었다. 시작점과 방향이 같으면 같은 반직선으로 셀 때, 서로 다른 반직선은 몇 개인가?`,
        answer: same + across,
        distractors: [
          same + m * n,
          2 * m * n,
          same + across + 4,
          (m + n) * (m + n - 1),
        ],
        solution: `반직선이 다른 줄의 점을 지나면 그 줄과는 한 점에서만 만나므로 두 끝의 역할을 정하는 각각의 선택이 서로 다른 반직선을 만든다. 이런 반직선은 $2\\times${m}\\times${n}=${across}$개이다. 같은 줄을 따라 향하는 반직선은 줄의 양 끝점마다 한 개, 나머지 점마다 두 개이므로 두 줄에 모두 $2(${m}-1)+2(${n}-1)=${same}$개이다. 따라서 합은 $${same + across}$개이다.`,
      };
    },
    solve(stem) {
      const [m, n] = readNumbers(
        stem,
        /직선 위에 각각 \$(\d+)\$개, \$(\d+)\$개/,
      );
      const points = [
        ...Array.from({ length: m }, (_, i) => [i, 0]),
        ...Array.from({ length: n }, (_, i) => [i, 1]),
      ];
      let count = 0;
      for (const [x, y] of points) {
        const rays = new Set<string>();
        for (const [u, v] of points) {
          if (u === x && v === y) continue;
          rays.add(v === y ? String(Math.sign(u - x)) : u - x + "," + (v - y));
        }
        count += rays.size;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "skew-edges-of-regular-prism",
    title: "정다각형을 밑면으로 하는 기둥에서 꼬인 모서리",
    grade: "중1",
    section: "두 직선의 위치 관계",
    difficulty: "심화중",
    basis:
      "아래 밑면·위 밑면·옆 모서리를 나누고, 정다각형의 홀짝에 따른 평행 예외를 반영한다.",
    make(rng) {
      const n = intBetween(rng, 5, 20);
      const parallel = n % 2 === 0 ? 2 : 1;
      const count = 2 * n - parallel - 2;
      return {
        parameters: { n },
        stem: `정$${n}$각형을 위와 아래의 밑면으로 하는 곧은 $${n}$각기둥이 있다. 아래 밑면의 모서리 하나를 연장한 직선을 $\\ell$이라 하자. 나머지 모서리를 하나씩 연장했을 때, 그중 $\\ell$과 꼬인 위치인 직선은 몇 개인가?`,
        answer: count,
        distractors: [n, n - parallel, 2 * n - 2, 2 * n],
        solution: `아래 밑면의 다른 모서리를 연장한 직선은 $\\ell$과 한 평면에 있으므로 꼬인 위치가 아니다. 위 밑면과 아래 밑면은 평행한 평면이다. 위 밑면의 모서리 중 아래 모서리에 바로 대응하는 것${parallel === 2 ? "과 그 마주 보는 것" : "만"}이 $\\ell$과 평행하므로, 위에서는 $${n - parallel}$개가 꼬인 위치이다. 옆 모서리에서 $\\ell$과 만나는 것은 정한 모서리의 양 끝점에 이은 두 개뿐이고 나머지는 꼬인 위치이다. 따라서 합은 $${n - parallel}+${n - 2}=${count}$개이다.`,
      };
    },
    solve(stem) {
      const [n] = readNumbers(stem, /정\$(\d+)\$각형을/);
      const points = Array.from({ length: n }, (_, i) => [
        Math.cos((2 * Math.PI * i) / n),
        Math.sin((2 * Math.PI * i) / n),
      ]);
      const dir = [points[1][0] - points[0][0], points[1][1] - points[0][1]];
      let count = 0;
      for (let i = 0; i < n; i++) {
        const [x, y] = points[i],
          [u, v] = points[(i + 1) % n];
        if (Math.abs(dir[0] * (v - y) - dir[1] * (u - x)) > 1e-9) count++;
        if (
          Math.abs(dir[0] * (y - points[0][1]) - dir[1] * (x - points[0][0])) >
          1e-9
        )
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "grid-cut-plane-intersection-inside",
    title: "세 방향으로 자른 평면 중 교선이 내부를 지나는 짝",
    grade: "중1",
    section: "공간에서 평면의 위치 관계",
    difficulty: "심화상",
    basis:
      "평행한 면과 수직으로 만나는 면을 구별하고, 교선이 겉면에만 놓이는 경계 경우를 제외한다.",
    make(rng) {
      const a = intBetween(rng, 3, 5),
        b = intBetween(rng, 6, 8),
        c = intBetween(rng, 9, 12);
      const p = a - 1,
        q = b - 1,
        r = c - 1;
      return {
        parameters: { a, b, c },
        stem: `직육면체를 세 방향의 면에 각각 평행하게 잘라 가로로 $${a}$칸, 세로로 $${b}$칸, 높이로 $${c}$층으로 나누었다. 자른 평면과 직육면체의 여섯 겉면을 포함하여 서로 다른 두 평면을 고른다. 그 두 평면이 만나는 직선이 직육면체의 내부를 지나는 경우는 몇 가지인가?`,
        answer: p * q + q * r + r * p,
        distractors: [
          (a + 1) * (b + 1) + (b + 1) * (c + 1) + (c + 1) * (a + 1),
          p * q,
          p * q + q * r,
          p * q * r,
        ],
        solution: `같은 방향의 두 평면은 평행하므로 만나지 않는다. 다른 방향이어도 어느 하나가 겉면이면 교선은 그 겉면 위에 있어 내부를 지나지 않는다. 따라서 안쪽을 자르는 평면 중 서로 다른 방향에서 하나씩 골라야 한다. 세 방향의 안쪽 평면은 각각 $${p}$개, $${q}$개, $${r}$개이므로 $${p}\\times${q}+${q}\\times${r}+${r}\\times${p}=${p * q + q * r + r * p}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b, c] = readNumbers(
        stem,
        /가로로 \$(\d+)\$칸, 세로로 \$(\d+)\$칸, 높이로 \$(\d+)\$층/,
      );
      const planes = [a, b, c].flatMap((n, axis) =>
        Array.from({ length: n + 1 }, (_, i) => ({ axis, i, n })),
      );
      let count = 0;
      for (const p of planes)
        for (const q of planes)
          if (p.axis < q.axis && p.i > 0 && p.i < p.n && q.i > 0 && q.i < q.n)
            count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "parallel-transversal-bisector",
    title: "두 평행선 사이에서 각의 이등분선이 만드는 각",
    grade: "중1",
    section: "평행선",
    difficulty: "심화중",
    choiceUnit: "^\\circ",
    basis:
      "보조 평행선과 엇각으로 꺾인 각을 옮긴 뒤, 이등분선의 방향과 보각을 구별한다.",
    make(rng) {
      const a = 2 * intBetween(rng, 8, 18);
      const b = a + 2 * intBetween(rng, 4, 12);
      const target = (a + b) / 2;
      return {
        parameters: { a, b },
        stem: `서로 평행한 두 수평선 위에 각각 점 $\\mathrm{A},\\mathrm{B}$가 있고, 두 수평선 사이에 점 $\\mathrm{P}$가 있다. $\\mathrm{A}$에서 오른쪽으로 향하는 수평 반직선과 $\\overrightarrow{\\mathrm{AP}}$가 이루는 각은 $${a}^\\circ$, $\\mathrm{B}$에서 오른쪽으로 향하는 수평 반직선과 $\\overrightarrow{\\mathrm{BP}}$가 이루는 각은 $${b}^\\circ$이다. $\\angle\\mathrm{APB}$의 이등분선과 $\\overrightarrow{\\mathrm{PA}}$가 이루는 각은?`,
        answer: target,
        distractors: [a, b, (b - a) / 2, 180 - target],
        solution: `점 $\\mathrm{P}$를 지나 두 수평선과 평행한 보조선을 긋는다. $\\overrightarrow{\\mathrm{PA}}$와 $\\overrightarrow{\\mathrm{PB}}$는 모두 왼쪽을 향하며 보조선의 서로 반대쪽에 놓인다. 엇각의 크기는 같으므로 두 반직선이 왼쪽 수평 반직선과 이루는 각은 각각 $${a}^\\circ$, $${b}^\\circ$이다. 따라서 $\\angle\\mathrm{APB}=${a + b}^\\circ$이고 이를 이등분하면 $${target}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(
        stem,
        /이루는 각은 \$(\d+)\^\\circ\$.*이루는 각은 \$(\d+)\^\\circ/,
      );
      const pa = 180 - a,
        pb = 180 + b;
      return Math.abs(pa - (pa + pb) / 2);
    },
  }),
  nativeNumericChoice({
    key: "compass-two-intersections-even-setting",
    title: "컴퍼스로 그린 두 원이 만나도록 벌림 정하기",
    grade: "중1",
    section: "작도",
    difficulty: "심화중",
    basis:
      "선분 양 끝에서 그린 원의 교점이 두 개가 되는 조건을 두 경계에 적용하고 허용된 컴퍼스 벌림을 센다.",
    make(rng) {
      const d = 2 * intBetween(rng, 7, 14);
      const b = 2 * intBetween(rng, 3, 6);
      const count = b - 1;
      return {
        parameters: { d, b },
        stem: `길이가 $${d}$인 선분 $\\overline{\\mathrm{AB}}$를 그렸다. 컴퍼스로 점 $\\mathrm{A}$를 중심으로 반지름 $${b}$인 원을 그린 뒤, 점 $\\mathrm{B}$를 중심으로 반지름이 양의 짝수인 원을 그린다. 두 원의 교점이 정확히 두 개가 되게 하는 컴퍼스 벌림은 몇 가지인가?`,
        answer: count,
        distractors: [count + 1, count + 2, 2 * b - 1, b / 2],
        solution: `두 원의 교점과 $\\mathrm{A},\\mathrm{B}$로 삼각형을 만들 수 있어야 한다. $\\mathrm{B}$에 놓인 컴퍼스의 벌림을 $r$이라 하면 한 원이 다른 원 밖에 떨어지거나 안에 들어가지 않도록 $${d}-${b}<r<${d}+${b}$여야 한다. 양 끝값에서는 두 원이 한 점에서만 만난다. 따라서 가능한 짝수 벌림은 $${d - b + 2}$부터 $${d + b - 2}$까지이고 모두 $${count}$가지이다.`,
      };
    },
    solve(stem) {
      const [dist, r] = readNumbers(
        stem,
        /길이가 \$(\d+)\$인.*반지름 \$(\d+)\$인/,
      );
      let count = 0;
      for (let x = 2; x <= 2 * (dist + r); x += 2) {
        const base = (dist * dist + r * r - x * x) / (2 * dist);
        if (r * r - base * base > 1e-9) count++;
      }
      return count;
    },
  }),
];
