import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "연립방정식의 활용(일, 속력)";
const workRatios = [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 7],
] as const;

const courseRuns = [3, 4, 5, 6].flatMap((fast) =>
  Array.from({ length: fast - 2 }, (_, i) => i + 2).flatMap((slow) =>
    Array.from({ length: 10 }, (_, i) => 27 + 3 * i).flatMap((first) =>
      Array.from({ length: 12 }, (_, i) => 64 + 3 * i).flatMap((second) => {
        const courseLength = first * (fast + slow);
        const turn = (courseLength + second * (fast - slow)) / 2;
        const answer = courseLength - second * slow;
        const distractors = [
          turn,
          first * fast,
          second * slow,
          (second - first) * slow,
        ] as const;
        // Removing the turning marker must allow another physically possible run
        // with the same two meeting times and a different second meeting place.
        const anotherTurn = [-1, 1].some(
          (change) =>
            fast + change > slow - change &&
            courseLength > second * (slow - change) &&
            turn + change * second < courseLength,
        );
        return Number.isInteger(turn) &&
          turn < courseLength &&
          courseLength > second * (slow + 1) &&
          anotherTurn &&
          new Set([answer, ...distractors]).size === 5
          ? [
              {
                fast,
                slow,
                first,
                second,
                courseLength,
                turn,
                answer,
                distractors,
              },
            ]
          : [];
      }),
    ),
  ),
);

export const M2_WORK_SPEED_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "cable-inspection-backlog",
    title: "생산 중간의 기록과 검사 종료 시각으로 미검사 길이 구하기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "\\,\\mathrm{m}",
    basis:
      "같은 전선에 대한 생산 완료량과 검사 완료량이 같다는 조건으로 두 속력의 비를 잡고, 작업 중 아직 검사하지 못한 길이에서 두 속력을 복원한다.",
    make(rng) {
      const [p, q] = pick(rng, workRatios);
      const scale = intBetween(rng, 2, 7);
      const run = intBetween(rng, 4, 7);
      const tail = intBetween(rng, 2, 5);
      const producer = p * scale;
      const inspector = q * scale;
      const stop = q * run;
      const start = stop + tail - p * run;
      const finish = stop + tail;
      const check = start + intBetween(rng, 1, stop - start - 1);
      const checkedMinutes = check - start;
      const outstanding = check * producer - checkedMinutes * inspector;
      const coefficient = check * p - checkedMinutes * q;
      const answer = tail * inspector;
      return {
        parameters: { start, stop, finish, check, outstanding },
        stem: `한 공장에서 생산기가 만든 전선을 다른 기계가 같은 순서로 검사한다. 두 기계는 각자 일정한 속력으로 작동한다. 생산을 시작한 지 $${start}$분에 검사기가 작동하기 시작했다. 생산 시작 후 $${check}$분에 아직 검사하지 못한 전선이 $${outstanding}\\,\\mathrm{m}$ 있었다. 생산기는 생산 시작 후 $${stop}$분에 멈췄고, 검사기는 생산 시작 후 $${finish}$분에 만들어진 전선을 모두 검사하고 멈췄다. 검사기는 이미 만들어진 전선만 검사할 수 있으며 작동을 시작한 뒤에는 끝날 때까지 쉬지 않았다. 생산기가 멈춘 순간, 아직 검사하지 못한 전선의 길이는?`,
        answer,
        distractors: [
          tail * producer,
          outstanding,
          outstanding + (stop - check) * (inspector - producer),
          2 * outstanding,
        ],
        solution: `생산기와 검사기가 분당 처리하는 전선의 길이를 미터 단위로 각각 $x,y$라 하자. 생산기는 $${stop}$분간 전선을 만들었고, 검사기는 $${finish}-${start}=${finish - start}$분간 그 전선을 모두 검사했다. 전체 길이는 같으므로 $${stop}x=${finish - start}y$이다. 양변을 $${run}$으로 나누면 $${q}x=${p}y$이므로 $x=${p}k$, $y=${q}k$로 놓을 수 있다.\n\n생산 시작 후 $${check}$분에는 검사기가 $${check}-${start}=${checkedMinutes}$분 동안 작동했다. 이때 아직 검사하지 못한 길이는 그때까지 생산한 길이에서 검사한 길이를 뺀 것이다. 따라서 $${check}x-${checkedMinutes}y=${outstanding}$이다. 대입하면 $(${check}\\times${p}-${checkedMinutes}\\times${q})k=${outstanding}$이고, $${coefficient}k=${outstanding}$에서 $k=${scale}$이다. 생산기는 분당 $${producer}\\,\\mathrm{m}$, 검사기는 분당 $${inspector}\\,\\mathrm{m}$를 처리한다.\n\n생산이 멈추고 나면 검사기는 그때까지 남은 전선만 검사한다. 남은 검사 시간은 $${finish}-${stop}=${tail}$분이고 이 동안 매분 $${inspector}\\,\\mathrm{m}$를 검사하므로, 생산기가 멈춘 순간의 미검사 길이는 $${tail}\\times${inspector}=${answer}\\,\\mathrm{m}$이다.`,
      };
    },
    solve(stem) {
      const [start, check, outstanding, stop, finish] = readNumbers(
        stem,
        /생산을 시작한 지 \$(\d+)\$분에.*생산 시작 후 \$(\d+)\$분에 아직 검사하지 못한 전선이 \$(\d+)\\,\\mathrm\{m\}\$.*생산 시작 후 \$(\d+)\$분에 멈췄고.*생산 시작 후 \$(\d+)\$분에 만들어진 전선을/,
      );
      if (!(0 < start && start < check && check < stop && stop < finish))
        return NaN;
      const matches = [];
      for (let rate = 1; rate <= outstanding; rate++) {
        const made = rate * (finish - start);
        const remaining = made - (stop - start) * rate;
        if (
          remaining > 0 &&
          (made * check) / stop - (check - start) * rate === outstanding
        ) {
          matches.push(remaining);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "returning-runner-second-meeting",
    title: "표지에서 돌아선 달리기에서 두 번째 만난 장소",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "\\,\\mathrm{m}",
    basis:
      "돌아서기 전에는 서로를 향해 이동한 거리의 합을, 돌아선 뒤에는 되돌아간 거리를 빼서 얻은 위치를 식으로 나타낸다.",
    make(rng) {
      const {
        fast,
        slow,
        first,
        second,
        courseLength,
        turn,
        answer,
        distractors,
      } = pick(rng, courseRuns);
      const seconds = second - 60;
      const sum = fast + slow;
      const difference = fast - slow;
      const secondDistance = 2 * turn - courseLength;
      return {
        parameters: { courseLength, turn, first, seconds },
        stem: `길이가 $${courseLength}\\,\\mathrm{m}$인 곧은 길의 양 끝에서 가와 나가 서로를 향해 동시에 출발했다. 가와 나는 각자 일정한 속력으로 달린다. 가는 출발점에서 $${turn}\\,\\mathrm{m}$ 떨어진 표지에 도착하자마자 속력을 바꾸지 않고 자기 출발점 쪽으로 돌아섰다. 나는 방향을 바꾸지 않았다. 두 사람은 가가 표지에 도착하기 전인 출발 후 $${first}$초에 처음 만났다. 가가 돌아선 뒤, 두 사람이 다시 만난 것은 출발 후 $1$분 $${seconds}$초였다. 두 번째로 만난 곳은 가의 출발점에서 얼마나 떨어져 있는가?`,
        answer,
        distractors,
        solution: `가와 나가 1초에 달리는 거리를 미터 단위로 각각 $x,y$라 하자. 처음 만날 때는 두 사람이 서로를 향해 달렸으므로 두 이동 거리의 합이 길 전체의 길이이다. 따라서 $${first}x+${first}y=${courseLength}$이고, 양변을 $${first}$로 나누면 $x+y=${sum}$이다.\n\n두 번째로 만난 때는 출발 후 $60+${seconds}=${second}$초이다. 가는 표지까지 $${turn}\\,\\mathrm{m}$를 달렸으므로 되돌아온 거리는 전체 이동 거리에서 이를 뺀 $(${second}x-${turn})\\,\\mathrm{m}$이다. 따라서 가의 출발점을 기준으로 두 번째 만난 곳까지는 $${turn}-(${second}x-${turn})=${2 * turn}-${second}x$ 미터이다. 나는 반대쪽 끝에서 계속 다가왔으므로 같은 거리를 $${courseLength}-${second}y$ 미터로 나타낼 수 있다.\n\n두 식이 나타내는 위치가 같으므로 $${2 * turn}-${second}x=${courseLength}-${second}y$이다. 정리하면 $${second}(x-y)=${secondDistance}$에서 $x-y=${difference}$이다. 이 식과 $x+y=${sum}$을 더하면 $2x=${sum + difference}$이므로 $x=${fast}$이고, $y=${sum}-${fast}=${slow}$이다. 따라서 두 번째 만난 곳은 가의 출발점에서 $${courseLength}-${second}\\times${slow}=${answer}\\,\\mathrm{m}$ 떨어져 있다.`,
      };
    },
    solve(stem) {
      const [length, turn, first, seconds] = readNumbers(
        stem,
        /길이가 \$(\d+)\\,\\mathrm\{m\}\$인.*출발점에서 \$(\d+)\\,\\mathrm\{m\}\$ 떨어진 표지.*출발 후 \$(\d+)\$초에 처음 만났다.*출발 후 \$1\$분 \$(\d+)\$초/,
      );
      const second = 60 + seconds;
      const speedSum = length / first;
      const matches = [];
      for (let a = 1; a < speedSum; a++) {
        const b = speedSum - a;
        const turningMoment = turn / a;
        const bAtSecond = length - second * b;
        if (
          a > b &&
          first < turningMoment &&
          turningMoment < second &&
          bAtSecond > 0 &&
          turn - (second * a - turn) === bAtSecond
        ) {
          matches.push(bAtSecond);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
