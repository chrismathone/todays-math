import {
  CRUSH_DIFFICULTIES,
  CRUSH_DIFFICULTY_IDS,
  CRUSH_DURATION_MS,
  CRUSH_LEVELS,
  crushAdvance,
  crushColorsOf,
  crushStart,
  crushSubmit,
  type CrushDifficulty,
  type CrushState,
} from "../../../src/lib/math-arcade/crush";

const ROUNDS = 2_000;
const pace = process.argv[2];
if (pace !== undefined && pace !== "3" && pace !== "4")
  throw new Error("답 간격은 3초 또는 4초로 지정하세요.");
const answerSeconds = pace === undefined ? [3, 4] : [Number(pace)];

function answerChoices({ columns }: CrushState) {
  const all: number[] = [];
  const adjacent: number[] = [];
  columns.forEach((pile, column) => {
    pile.forEach((block, row) => {
      if (block.lit) return;
      all.push(block.item.answer);
      const neighbors = [
        pile[row - 1],
        pile[row + 1],
        columns[column - 1]?.[row],
        columns[column + 1]?.[row],
      ];
      if (
        // 섞인 블록은 색을 하나라도 나눠 가지면 이웃이다(2026-12-14).
        neighbors.some(
          (other) =>
            other?.lit &&
            crushColorsOf(other).some((color) =>
              crushColorsOf(block).includes(color),
            ),
        )
      ) {
        adjacent.push(block.item.answer);
      }
    });
  });
  return { all, adjacent };
}

function chained(result: ReturnType<typeof crushSubmit>) {
  return result.kind === "burst" && result.stages.length >= 2;
}

function aim(
  state: CrushState,
  random: number,
  all: number[],
  adjacent: number[],
) {
  if (!adjacent.length) return all[random % all.length]!;
  const choices = [...new Set(all)];
  const turns = choices.map((answer) => ({
    answer,
    result: crushSubmit(state, String(answer)),
  }));
  const ready = turns.find(({ result }) => chained(result));
  if (ready) return ready.answer;
  const setup = turns.find(
    ({ result }) =>
      result.kind === "lit" &&
      answerChoices(result.state).adjacent.some((answer) =>
        chained(crushSubmit(result.state, String(answer))),
      ),
  );
  if (setup) return setup.answer;
  const chosen = adjacent[random % adjacent.length]!;
  // Start another group while the board has room for a chain setup.
  if (
    state.columns.flat().filter((block) => block.lit).length < 4 &&
    turns.some(
      ({ answer, result }) => answer === chosen && result.kind === "burst",
    )
  ) {
    const seeds = turns.filter(({ result }) => result.kind === "lit");
    if (seeds.length) return seeds[random % seeds.length]!.answer;
  }
  return chosen;
}

function play(
  seed: number,
  difficulty: CrushDifficulty,
  targetNeighbors: boolean,
  answerIntervalMs: number,
) {
  let state = crushStart("초5", seed * 7919, difficulty);
  let random = (seed * 104729) % 2147483647;
  let answers = 0;
  let firstBurst: number | null = null;
  let bursts = 0;
  for (
    let time = answerIntervalMs;
    time <= CRUSH_DURATION_MS;
    time += answerIntervalMs
  ) {
    state = crushAdvance(state, time);
    if (state.reason) break;
    const { all, adjacent } = answerChoices(state);
    if (!all.length) continue;
    random = (random * 48271) % 2147483647;
    const answer = targetNeighbors
      ? aim(state, random, all, adjacent)
      : all[random % all.length]!;
    const result = crushSubmit(state, String(answer));
    state = result.state;
    answers++;
    if (result.kind === "burst") {
      firstBurst ??= answers;
      bursts++;
    }
  }
  return {
    firstBurst,
    bursts,
    groups: state.clearedGroups,
    maxChain: state.maxChain,
    level: state.level,
    overflow: state.reason === "overflow",
  };
}

function median(values: number[]) {
  if (!values.length) return "—";
  const sorted = values.toSorted((a, b) => a - b);
  return (
    (sorted[Math.floor((sorted.length - 1) / 2)]! +
      sorted[Math.floor(sorted.length / 2)]!) /
    2
  );
}

const percent = (count: number) => `${((100 * count) / ROUNDS).toFixed(2)}%`;

for (const seconds of answerSeconds) {
  console.log(`### ${seconds}초에 한 문제\n`);
  console.log(
    "| 난이도 | 학생 | 첫 터짐 문항 중앙값 | 무터짐 | 터진 입력 중앙값 | 터진 묶음 중앙값 | 연쇄 2 이상 | 마지막 레벨 중앙값 | 레벨 7 | 넘쳐서 끝 |",
  );
  console.log(
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const difficulty of CRUSH_DIFFICULTY_IDS) {
    for (const targetNeighbors of [false, true]) {
      const rounds = Array.from({ length: ROUNDS }, (_, index) =>
        play(index + 1, difficulty, targetNeighbors, seconds * 1_000),
      );
      const firstBursts = rounds.flatMap(({ firstBurst }) =>
        firstBurst === null ? [] : [firstBurst],
      );
      const cells = [
        CRUSH_DIFFICULTIES[difficulty].label,
        targetNeighbors ? "같은 색 켜진 이웃" : "아무 블록",
        median(firstBursts),
        percent(ROUNDS - firstBursts.length),
        median(rounds.map(({ bursts }) => bursts)),
        median(rounds.map(({ groups }) => groups)),
        percent(rounds.filter(({ maxChain }) => maxChain >= 2).length),
        median(rounds.map(({ level }) => level)),
        percent(rounds.filter(({ level }) => level === CRUSH_LEVELS).length),
        percent(rounds.filter(({ overflow }) => overflow).length),
      ];
      console.log(`| ${cells.join(" | ")} |`);
    }
  }
  console.log();
}
