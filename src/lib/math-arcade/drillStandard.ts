import "server-only";
import type { ArithmeticV2SheetPayload } from "@/contracts/arithmeticV2.contract";
import {
  ARITHMETIC_V2_CATALOG_VERSION,
  ARITHMETIC_V2_ENGINE_VERSION,
} from "@/contracts/arithmeticV2.contract";
import {
  arithmeticGeometryAnswerUnit,
  arithmeticGeometrySnapshotForPrompts,
} from "@/lib/arithmetic-v2/geometry";
import { withArithmeticPackReader } from "@/lib/arithmetic-v2/presentation/packAssets";
import { readNodeArithmeticPack } from "@/lib/arithmetic-v2/presentation/packAssets.node";
import { arithmeticV2Definitions } from "@/lib/arithmetic-v2/registry";
import type {
  ArithmeticV2Answer,
  ArithmeticV2Candidate,
  ArithmeticV2Definition,
} from "@/lib/arithmetic-v2/types";
import { arithmeticTypeTitle } from "@/lib/arithmetic-v2/presentation/text";
import { arithmeticToStudioProblems } from "@/lib/arithmeticOutput";
import { answerChoices } from "./answerChoices";
import { calcChapterKey, seedOf } from "./calcStandard";
import { drillWhy } from "./drillWhy";
import type { DrillAnswer, DrillItem } from "./drill";
import { arcadeRng } from "./rng";
import { speak } from "./speak";

/**
 * «유형 계산»의 재료 — 대단원 하나의 연산대장 유형 전부에서 몇 문항씩.
 * 문장 · 식 · 그림은 연산 학습지가 쓰는 투영(`arithmeticToStudioProblems`)을 그대로 지난다 — 지면과 화면이 같은 문항이다.
 * 🔴 서버에서만. 화면에는 뽑은 문항만 보낸다.
 */

/** 유형마다 싣는 문항 — 한 판에서 한 번 묻고, 틀리면 다른 문항으로 다시 묻고, 다음 판에 하나 더. */
const PER_TYPE = 3;
/** 유형이 적은 단원(중1 «기본 도형»은 한 유형)도 한 판 열 문항에 다시 물을 것까지 차게 한다. */
const MIN_ITEMS = 16;
const TRIES = 120;

const BLANK = " \\quad \\underline{\\hspace{2em}}";

/** 수로 쓰는 답. 식 · 근호 · 여러 근은 null — 보기로 묻는다. */
function typed(answer: ArithmeticV2Answer): DrillAnswer | null {
  const { kind, exact, latex } = answer;
  if (kind === "integer") return { values: [[exact[0]!, "1"]] };
  if (kind === "decimal")
    return { values: [[exact[0]!, `1${"0".repeat(Number(exact[1]))}`]] };
  if (kind === "rational") return { values: [[exact[0]!, exact[1] ?? "1"]] };
  // 연립방정식의 해 — [x의 분자, 분모, y의 분자, 분모]
  if (/^x=.+,\\quad y=/.test(latex) && exact.length === 4)
    return {
      labels: ["x", "y"],
      values: [
        [exact[0]!, exact[1]!],
        [exact[2]!, exact[3]!],
      ],
    };
  return null;
}

/** 음수일 수 없는 답 — 단위가 있거나, 물음에 «−» 가 없는 수. 문자가 든 식은 값의 부호를 말할 수 없다. */
const neverNegative = (latex: string, unit: string, asked: string) =>
  !latex.startsWith("-") &&
  !/[xy=]/.test(latex.replace(/\\[a-z]+/g, "")) &&
  (unit !== "" || /표준편차/.test(asked) || !/[-−]/.test(asked));

/** 지면의 본문(`content`)에서 답 칸 · 그림 자리를 떼고 줄로 가른다. */
function linesOf(content: string): DrillItem["lines"] {
  return content
    .split("\n\n")
    .filter((line) => line && line !== "[그림1]" && !line.startsWith("답: "))
    .map((line) => {
      if (!line.startsWith("$$")) return { text: speak(line) };
      const latex = line.slice(2, -2);
      const at = latex.lastIndexOf(BLANK);
      return {
        text: `$${at < 0 ? latex : latex.slice(0, at)}$`,
        formula: true as const,
      };
    });
}

/** 중2는 $y$축 방향의 평행이동만 배운다 — $x$축으로 옮기는 문항은 싣지 않는다. */
const tooEarly = (type: ArithmeticV2Definition, item: ArithmeticV2Candidate) =>
  type.id === "m2-fd-linear-translation" &&
  !/축 방향으로 \$?0\$?,/.test(JSON.stringify(item.prompt));

/** «20 + 15π/2 cm» 의 단위는 값 전체에 붙는다 — 두 항 이상이면 괄호로 묶는다. */
const grouped = (latex: string) =>
  latex.replace(
    /^((?!\\left\().+[+-].+?)(\\,\\mathrm\{.+)$/,
    "\\left($1\\right)$2",
  );

function sample(type: ArithmeticV2Definition, seed: number, count: number) {
  const rng = arcadeRng((seedOf(type.id) ^ seed) >>> 0);
  const picked = new Map<
    string,
    { index: number; item: ArithmeticV2Candidate }
  >();
  const answers = new Set<string>();
  for (let i = 0; i < TRIES && picked.size < count; i++) {
    const index = rng.int(0, type.domainSize - 1);
    const item = type.problemAt(index);
    if (tooEarly(type, item)) continue;
    // 정답을 바꿔 보기를 만들 수 없는 답(«0» · 근호 없는 근)은 뒤로 — 다른 문항의 답을 빌리면 모양만 보고 고른다
    if (
      i < TRIES / 2 &&
      !typed(item.answer) &&
      !answerChoices(
        item.answer.latex,
        [],
        arcadeRng(index),
        neverNegative(item.answer.latex, "", ""),
      )
    )
      continue;
    // 답이 같은 문항은 뒤로 — 다시 물을 때 앞의 답을 그대로 쓰면 맞는다
    if (answers.has(item.answer.latex) && i < TRIES / 2) continue;
    answers.add(item.answer.latex);
    picked.set(JSON.stringify(item.prompt), { index, item });
  }
  return [...picked.values()];
}

export function buildArcadeDrillPool(
  chapterKey: string,
  seed = 0,
): DrillItem[] {
  const types = arithmeticV2Definitions().filter(
    (type) =>
      chapterKey.startsWith(`${type.grade}::`) &&
      calcChapterKey(type) === chapterKey,
  );
  const count = Math.max(PER_TYPE, Math.ceil(MIN_ITEMS / types.length));
  const items = types.flatMap((type) =>
    sample(type, seed, count).map(({ index, item }) => ({ type, index, item })),
  );
  if (!items.length) return [];
  const figures = arithmeticGeometrySnapshotForPrompts(
    items.map(({ item }) => item.prompt),
  );
  const sheet: ArithmeticV2SheetPayload = {
    payloadVersion: 2,
    kind: "arithmeticSheet",
    engineVersion: ARITHMETIC_V2_ENGINE_VERSION,
    catalogVersion: ARITHMETIC_V2_CATALOG_VERSION,
    seed: "0",
    ...(figures ? { figures } : {}),
    rounds: [
      {
        round: 1,
        items: items.map(({ type, index, item }, i) => ({
          ...item,
          order: i + 1,
          typeId: type.id,
          domainIndex: index,
        })),
      },
    ],
  };
  const problems = withArithmeticPackReader(readNodeArithmeticPack, () =>
    arithmeticToStudioProblems(sheet),
  );
  return items.flatMap(({ type, index, item }, i): DrillItem[] => {
    const problem = problems[i]!;
    const answer = typed(item.answer);
    const rng = arcadeRng(seedOf(`${type.id}:${index}`));
    const unit = arithmeticGeometryAnswerUnit(item.prompt);
    const lines = linesOf(problem.content).map((line) => ({
      ...line,
      text: line.text.replace(/^(.+그래프를) \$x\$축 방향으로 \$0\$, /, "$1 "),
    }));
    const instruction = problem.arithmetic?.groupInstruction;
    const choices = answer
      ? null
      : answerChoices(
          item.answer.latex,
          Array.from(
            { length: 12 },
            () => type.problemAt(rng.int(0, type.domainSize - 1)).answer.latex,
          ),
          rng,
          neverNegative(
            item.answer.latex,
            unit,
            lines.map((line) => line.text).join(" "),
          ),
        );
    if (!answer && !choices) return [];
    return [
      {
        id: `${type.id}:${index}`,
        kind: type.id,
        // «함숫값»은 중2에서 배우는 말
        label: arithmeticTypeTitle(type.title).replace(
          /함숫값/,
          type.id.startsWith("m1-") ? "$y$$의 값" : "함숫값",
        ),
        lines: instruction ? [{ text: speak(instruction) }, ...lines] : lines,
        ...(problem.figureSvg ? { svg: problem.figureSvg } : {}),
        ...(answer ? { answer } : {}),
        ...(choices
          ? { ...choices, choices: choices.choices.map(grouped) }
          : {}),
        unit,
        correct: `$${grouped(item.answer.latex)}$`,
        why: drillWhy(type.id),
      },
    ];
  });
}
