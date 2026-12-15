import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const point = (name: string) => `\\mathrm{${name}}`;
const segment = (name: string) => `\\overline{${point(name)}}`;
const given = (name: string, value: number) => `$${segment(name)}=${value}$`;
const measurements = ["PQ", "QS", "PR", "RS", "QR", "PS"] as const;
type Measurement = (typeof measurements)[number];

// Each reported length is a linear expression in PQ and PR, with PS known.
const terms: Record<Measurement, readonly [number, number, number]> = {
  PQ: [1, 0, 0],
  QS: [-1, 0, 1],
  PR: [0, 1, 0],
  RS: [0, -1, 1],
  QR: [-1, 1, 0],
  PS: [0, 0, 1],
};

export const M2_PARALLEL_CHECKS_MCQ = [
  nativeNumericChoice({
    key: "parallel-join-by-two-distance-marks",
    title: "두 거리 후보 중 평행한 연결선의 위치 판정",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "\\,\\mathrm{cm}",
    basis:
      "두 거리 조건에서 기준점 양쪽의 위치를 모두 찾고, 두 반직선의 길이비가 같은 조합만 골라 평행 조건을 역으로 확인한다.",
    make(rng) {
      const p = intBetween(rng, 2, 6);
      const q = p + intBetween(rng, 1, 4);
      const whole = intBetween(rng, 6, 10);
      const step = intBetween(rng, 1, 3);
      const offset = intBetween(rng, 1, 3);
      const direction = pick(rng, [-1, 1]);
      const a = whole * p;
      const b = whole * q;
      const c = b - direction * offset;
      const ap = step * p;
      const bShift = step * q;
      const cq = bShift + offset;
      const innerP = a - ap;
      const outerP = a + ap;
      const innerQ = b - bShift;
      const outerQ = b + bShift;
      const answer = a + b + direction * (ap + bShift);
      const chosenP = a + direction * ap;
      const chosenQ = b + direction * bShift;
      return {
        parameters: { a, b, c, ap, cq },
        stem: `점 $${point("O")}$에서 나온 두 반직선은 서로 한 직선 위에 있지 않다. 첫째 반직선 위에 점 $${point("A")},${point("P")}$가 있고, 둘째 반직선 위에 점 $${point("B")},${point("C")},${point("Q")}$가 있다. 길이의 단위는 $\\mathrm{cm}$이고 ${given("OA", a)}, ${given("OB", b)}, ${given("OC", c)}, ${given("AP", ap)}, ${given("CQ", cq)}이다. $${segment("PQ")}\\parallel${segment("AB")}$일 때 $${segment("OP")}+${segment("OQ")}$의 길이는?`,
        answer,
        distractors: [
          a + b - direction * (ap + bShift),
          a + b + ap - bShift,
          a + b - ap + bShift,
          a + b,
        ],
        solution: `${given("AP", ap)}에서 $${segment("OP")}$는 $${a}-${ap}=${innerP}$ 또는 $${a}+${ap}=${outerP}$이다. 마찬가지로 ${given("CQ", cq)}에서 $${segment("OQ")}$는 $${c}-${cq}=${c - cq}$ 또는 $${c}+${cq}=${c + cq}$이다. 두 점의 위치를 처음부터 한쪽으로 정할 수는 없다.\n\n평행 조건으로 $${segment("OP")}:${segment("OQ")}=${segment("OA")}:${segment("OB")}=${p}:${q}$이다. 따라서 $${segment("OP")}=${innerP}$이면 $${segment("OQ")}=${innerP}\\times\\dfrac{${q}}{${p}}=${innerQ}$이어야 하고, $${segment("OP")}=${outerP}$이면 $${segment("OQ")}=${outerP}\\times\\dfrac{${q}}{${p}}=${outerQ}$이어야 한다. 이 중 $${segment("OQ")}=${chosenQ}$만 주어진 거리 조건에도 맞는다. 이때 두 변의 길이비와 끼인각이 같아 두 삼각형이 닮고, 동위각이 같으므로 실제로 두 연결선은 평행하다. 따라서 합은 $${chosenP}+${chosenQ}=${answer}\\,\\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, ap, cq] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{OA\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AP\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CQ\}\}=(\d+)/,
      );
      const possible = [];
      for (let op = 1; op <= a + ap; op++) {
        const oq = (op * b) / a;
        if (Math.abs(op - a) === ap && Math.abs(oq - c) === cq)
          possible.push(op + oq);
      }
      return possible.length === 1 ? possible[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "parallel-test-by-selecting-two-measurements",
    title: "두 연결선의 평행을 확정하는 측정 기록 고르기",
    grade: "중2",
    section: "평행선 사이의 선분의 길이의 비",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "평행할 때 필요한 두 교점의 위치를 구하고, 보완 관계인 길이를 묶어 두 기록이 그 위치를 각각 결정하는지 판단한다.",
    make(rng) {
      const a = intBetween(rng, 2, 7);
      const b = intBetween(rng, 3, 9);
      const c = intBetween(rng, 4, 11);
      const firstScale = intBetween(rng, 2, 5);
      const secondScale = firstScale + intBetween(rng, 1, 4);
      const total = (a + b + c) * secondScale;
      const u = a * secondScale,
        v = (a + b) * secondScale;
      const offered = [...measurements];
      for (let i = offered.length - 1; i > 0; i--) {
        const j = intBetween(rng, 0, i);
        [offered[i], offered[j]] = [offered[j], offered[i]];
      }
      const records = offered.slice(0, intBetween(rng, 4, 6));
      const groups = [
        records.filter((name) => name === "PQ" || name === "QS"),
        records.filter((name) => name === "PR" || name === "RS"),
        records.filter((name) => name === "QR"),
      ];
      const [left, right, middle] = groups.map((group) => group.length);
      const answer = left * right + left * middle + right * middle;
      const recordsText = records
        .map((name) => {
          const [x, y, z] = terms[name];
          return given(name, x * u + y * v + z * total);
        })
        .join(", ");
      const listedGroups = groups.map((group) =>
        group.length === 0
          ? "없음"
          : group.map((name) => `$${segment(name)}$`).join(", "),
      );
      return {
        parameters: { a, b, c, firstScale, secondScale, records },
        stem: `두 직선 위에 각각 점 $${point("A")},${point("B")},${point("C")},${point("D")}$와 점 $${point("P")},${point("Q")},${point("R")},${point("S")}$가 적힌 순서대로 놓여 있다. $${segment("AP")}\\parallel${segment("DS")}$이며 두 직선은 이 평행선 사이에서 만나지 않는다. 처음부터 알고 있는 길이는 ${given("AB", a * firstScale)}, ${given("BC", b * firstScale)}, ${given("CD", c * firstScale)}, ${given("PS", total)}이다. 추가로 공개할 수 있는 길이 기록은 ${recordsText}이다. 판정하는 사람에게 추가 기록 중 두 개의 값만 알려 주고 나머지는 알려 주지 않는다. $${segment("BQ")}$와 $${segment("CR")}$가 모두 $${segment("AP")}$와 평행임을 확정할 수 있는 두 기록의 조합은 몇 가지인가? (두 기록의 순서는 생각하지 않는다.)`,
        answer,
        distractors: [answer - 1, answer + 1, answer + 2, answer + 3],
        solution: `$${segment("AD")}=${a * firstScale}+${b * firstScale}+${c * firstScale}=${(a + b + c) * firstScale}$이다. 두 연결선이 평행할 때 둘째 직선의 대응 구간은 첫째 직선의 $\\dfrac{${secondScale}}{${firstScale}}$배이다. 따라서 필요한 위치는 ${given("PQ", u)}, ${given("PR", v)}이다. 거꾸로 이 두 거리가 맞으면, $${point("B")}$와 $${point("C")}$를 지나 $${segment("AP")}$에 평행하게 그은 선이 둘째 직선과 만나는 곳도 같은 비로 각각 $${point("P")}$에서 $${u}$, $${v}$만큼 떨어져 있으므로 그 교점은 $${point("Q")},${point("R")}$이다. 이 위치에서 $${segment("PQ")},${segment("QR")},${segment("RS")}$의 길이는 차례로 $${u},${v - u},${total - v}$이고, $${segment("PR")},${segment("QS")}$의 길이는 $${v},${total - u}$이므로 공개할 수 있는 기록과 일치한다.\n\n$${segment("PS")}=${total}$을 이미 알므로 $${segment("PQ")}$와 $${segment("QS")}$는 같은 위치 정보를 주고, $${segment("PR")}$와 $${segment("RS")}$도 마찬가지이다. $${segment("QR")}$만 알면 두 점 사이 간격만 안다. 같은 종류의 정보만 알고서는 다른 점을 옮기거나 두 점을 함께 옮겨도 알려진 길이가 그대로이므로 평행을 확정할 수 없다. 서로 다른 두 종류를 알면 두 위치 또는 한 위치와 사이 간격을 알게 되고, 공개된 값은 모두 위에서 구한 위치와 맞는다. 공개 대상은 첫째 위치 ${listedGroups[0]}, 둘째 위치 ${listedGroups[1]}, 두 점 사이 간격 ${listedGroups[2]}이다. 이미 아는 $${segment("PS")}$는 새 정보를 주지 않는다. 따라서 서로 다른 종류에서 하나씩 고르는 경우는 $${left}\\times${right}+${left}\\times${middle}+${right}\\times${middle}=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, total] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CD\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PS\}\}=(\d+)/,
      );
      const printed = stem.match(
        /추가로 공개할 수 있는 길이 기록은 (.*?)이다\./,
      )?.[1];
      if (!printed) return NaN;
      const values = [
        ...printed.matchAll(
          /\\overline\{\\mathrm\{(PQ|QS|PR|RS|QR|PS)\}\}=(\d+)/g,
        ),
      ].map(([, name, value]) => ({
        row: terms[name as Measurement],
        value: Number(value),
      }));
      let count = 0;
      for (const [
        i,
        {
          row: [p, q, k],
          value: m,
        },
      ] of values.entries()) {
        for (const {
          row: [r, s, l],
          value: n,
        } of values.slice(i + 1)) {
          const det = p * s - q * r;
          if (!det) continue;
          const u = (m - k * total) * s - q * (n - l * total);
          const v = p * (n - l * total) - r * (m - k * total);
          if (
            u * (a + b + c) === a * total * det &&
            v * (a + b + c) === (a + b) * total * det
          )
            count++;
        }
      }
      return count;
    },
  }),
];
