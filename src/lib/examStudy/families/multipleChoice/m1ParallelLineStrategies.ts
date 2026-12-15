import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "평행선";
const degree = (angle: number) => `$${angle}^\\circ$`;

export const M1_PARALLEL_LINE_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "parallel-crossing-record-repair",
    title: "평행선을 지나는 두 직선의 각도 기록 바로잡기",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "^\\circ",
    basis:
      "평행선과 동위각의 성질로 네 기록에서 맞는 한 쌍을 찾고, 교점에서 잰 두 반직선의 순서와 각의 차이로 틀린 기록을 바로잡는다.",
    make(rng) {
      const t = intBetween(rng, 29, 53);
      const gap = intBetween(rng, 5, 11);
      const u = t + gap;
      const wrong = intBetween(rng, 0, 3);
      const recorded = [t, u, t, u] as [number, number, number, number];
      const answer = recorded[wrong];
      const isT = wrong % 2 === 0;
      recorded[wrong] = isT ? u + gap : t - gap;
      const [topT, topU, bottomT, bottomU] = recorded;
      const changed = isT ? "t" : "u";
      const unchanged = isT ? "u" : "t";
      const correctOther = isT ? u : t;
      const operation = isT ? "-" : "+";
      const row = wrong < 2 ? "\\ell" : "m";
      return {
        parameters: { topT, topU, bottomT, bottomU, gap },
        stem: `위쪽 직선 $\\ell$과 아래쪽 직선 $m$이 서로 평행하다. 두 직선 $t,u$는 각각 $m$에서 $\\ell$ 쪽으로 두 평행선을 지나며, 두 평행선 사이의 점 $\\mathrm{O}$에서 서로 만난다. 네 교점에서 $\\ell$ 또는 $m$의 오른쪽 반직선과 $t$ 또는 $u$의 위쪽 반직선이 이루는 각을 기록했다. $t,u$의 순서로 $\\ell$에서는 $${topT}^\\circ,${topU}^\\circ$, $m$에서는 $${bottomT}^\\circ,${bottomU}^\\circ$라고 적었다.\n\n점 $\\mathrm{O}$에서 $\\ell$에 평행한 오른쪽 반직선부터 위쪽으로 돌면 $t$, $u$의 위쪽 반직선을 차례로 만나고, 두 반직선 사이의 각은 $${gap}^\\circ$이다. 이 관측은 정확하고 앞의 네 기록 중 하나만 틀렸다. 틀린 기록의 올바른 각의 크기는?`,
        answer,
        distractors: [recorded[wrong], correctOther, 180 - answer, gap],
        solution: `직선 $t$가 $\\ell,m$과 만나는 두 곳에서 잰 각은 같은 위치의 동위각이다. $\\ell$과 $m$이 평행하므로 두 각의 크기는 같다. 직선 $u$에 대해서도 두 곳에서 잰 각의 크기는 같다. 기록을 직선별로 비교하면 $${changed}$에서는 $${recorded[wrong % 2]}^\\circ$와 $${recorded[(wrong % 2) + 2]}^\\circ$가 서로 다르고, $${unchanged}$에서는 두 값이 모두 $${correctOther}^\\circ$이다. 따라서 $${unchanged}$의 두 기록은 맞고, $${changed}$의 두 기록 중 하나가 틀렸다.\n\n점 $\\mathrm{O}$를 지나는 보조 반직선도 $\\ell,m$과 평행하므로, 그 반직선과 $t,u$가 이루는 각의 크기는 각각 해당 직선에서 잰 동위각의 크기와 같다. 이곳에서는 보조 반직선부터 $t$의 위쪽 반직선, $u$의 위쪽 반직선을 차례로 만난다. 따라서 $u$에서의 기준각은 $t$에서의 기준각보다 $${gap}^\\circ$ 크다.\n\n$${unchanged}$에서 잰 각이 $${correctOther}^\\circ$이므로 $${changed}$에서 잰 각은 $${correctOther}^\\circ${operation}${gap}^\\circ=${answer}^\\circ$이다. 따라서 $${row}$에서 $${changed}$와 이루는 각을 $${recorded[wrong]}^\\circ$로 적은 기록은 $${answer}^\\circ$로 바로잡아야 한다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, gap] = readNumbers(
        stem,
        /\\ell\$에서는 \$(\d+)\^\\circ,(\d+)\^\\circ\$, \$m\$에서는 \$(\d+)\^\\circ,(\d+)\^\\circ\$라고 적었다\.[\s\S]*두 반직선 사이의 각은 \$(\d+)\^\\circ/,
      );
      const written = [a, b, c, d];
      const answers = [];
      for (let t = 1; t + gap < 180; t++) {
        const measured = [t, t + gap, t, t + gap];
        const changes = measured.filter((angle, i) => angle !== written[i]);
        if (changes.length === 1) answers.push(changes[0]);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "parallel-pairs-after-matched-turns",
    title: "서로 반대 방향으로 돌려 두 쌍이 평행해지는 각",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "^\\circ",
    basis:
      "서로 다른 쪽에서 잰 각을 평각으로 통일하고, 같은 변화량 때문에 순서가 보존됨을 이용해 두 쌍의 동위각이 동시에 같아지는 경우를 판정한다.",
    make(rng) {
      const a = intBetween(rng, 29, 48);
      const halfStep = intBetween(rng, 3, 9);
      const step = 2 * halfStep;
      const turn = intBetween(rng, 13, 24);
      const b = a + step;
      const c = a + 2 * turn;
      const d = c + step;
      const oppositeB = 180 - b;
      const oppositeD = 180 - d;
      return {
        parameters: { a, oppositeB, c, oppositeD },
        stem: `종이에 세로로 그은 직선 $s$가 네 직선 $\\ell_1,\\ell_2,\\ell_3,\\ell_4$를 서로 다른 네 점에서 지난다. 각 교점에서 $s$의 위쪽 반직선과 그곳에서 만나는 직선의 오른쪽 반직선이 이루는 각을 기준각이라 한다. $\\ell_1,\\ell_3$의 기준각은 각각 $${a}^\\circ,${c}^\\circ$이다. $\\ell_2,\\ell_4$에서는 같은 오른쪽 반직선과 $s$의 아래쪽 반직선이 이루는 각을 쟀으며 각각 $${oppositeB}^\\circ,${oppositeD}^\\circ$이다.\n\n교점을 고정한 채 네 직선을 돌려 $\\ell_1,\\ell_2$의 기준각은 같은 크기만큼 커지고, $\\ell_3,\\ell_4$의 기준각은 그 크기만큼 작아지게 한다. 바뀐 기준각은 모두 $0^\\circ$보다 크고 $180^\\circ$보다 작다. 돌린 뒤 서로 평행한 직선의 쌍이 정확히 두 개가 되려면 기준각을 몇 도씩 바꾸어야 하는가?`,
        answer: turn,
        distractors: [2 * turn, turn + halfStep, turn - halfStep, turn + 1],
        solution: `$s$의 위쪽 반직선과 아래쪽 반직선은 한 직선을 이룬다. 같은 오른쪽 반직선을 끼고 잰 두 각의 합은 $180^\\circ$이다. 따라서 $\\ell_2$의 기준각은 $180^\\circ-${oppositeB}^\\circ=${b}^\\circ$, $\\ell_4$의 기준각은 $180^\\circ-${oppositeD}^\\circ=${d}^\\circ$이다. 네 기준각을 $\\ell_1$부터 차례로 쓰면 ${[a, b, c, d].map(degree).join(", ")}이다.\n\n기준각들은 한 직선 $s$를 기준으로 같은 쪽에서 잰 동위각이다. 평행하면 동위각이 같고, 동위각이 같으면 두 직선은 평행하다. $\\ell_1,\\ell_2$의 각은 같은 크기만큼 커지므로 처음의 순서대로 $\\ell_1$의 각이 더 작다. $\\ell_3,\\ell_4$의 각도 같은 크기만큼 작아지므로 $\\ell_3$의 각이 더 작다. 같은 방향으로 바뀌는 두 직선끼리는 평행해질 수 없다. 따라서 두 평행 쌍을 만들려면 두 쪽에서 작은 각끼리, 큰 각끼리 같아야 하므로 $\\ell_1$과 $\\ell_3$, $\\ell_2$와 $\\ell_4$를 짝지어야 한다.\n\n처음에 작은 각끼리의 차는 $${c}^\\circ-${a}^\\circ=${2 * turn}^\\circ$이고 큰 각끼리의 차도 $${d}^\\circ-${b}^\\circ=${2 * turn}^\\circ$이다. 짝 안에서 한 각이 커지는 만큼 다른 각이 작아지므로 각의 차는 바꾸는 크기의 두 배만큼 줄어든다. 따라서 $${2 * turn}^\\circ\\div2=${turn}^\\circ$씩 바꾸면 두 쌍의 기준각이 각각 $${a + turn}^\\circ$, $${b + turn}^\\circ$로 같아진다. 두 값이 서로 달라서 평행한 쌍은 정확히 두 개이다.`,
      };
    },
    solve(stem) {
      const [a, c, oppositeB, oppositeD] = readNumbers(
        stem,
        /기준각은 각각 \$(\d+)\^\\circ,(\d+)\^\\circ\$이다\..*각을 쟀으며 각각 \$(\d+)\^\\circ,(\d+)\^\\circ/,
      );
      const answers = [];
      for (let change = 1; change < 180; change++) {
        const angles = [
          a + change,
          180 - oppositeB + change,
          c - change,
          180 - oppositeD - change,
        ];
        if (angles.some((angle) => angle <= 0 || angle >= 180)) continue;
        const matches = angles.reduce(
          (total, angle, i) =>
            total +
            angles.slice(i + 1).filter((other) => other === angle).length,
          0,
        );
        if (matches === 2) answers.push(change);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
];
