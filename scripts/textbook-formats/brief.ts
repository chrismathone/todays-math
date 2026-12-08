import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { repository, runCli, writeText } from "./io";
import { findSection, type ManifestSection } from "./manifest";
import { loadStoredManuscript } from "./store";

const jsonBlock = (value: unknown) =>
  `\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\``;

type Items = Pick<ManifestSection, "concepts" | "misconceptions" | "written">;

/** ○× 항목은 은행의 참 · 거짓 칸(`answer`)을 ○ · ×로 바꿔 id 바로 뒤에 보인다. */
const oxItems = (items: Items["misconceptions"]) =>
  items.map(({ id, answer, ...rest }) => ({
    id,
    "○×": answer ? "○" : "×",
    ...rest,
  }));

const itemBlocks = ({ concepts, misconceptions, written }: Items) => [
  "### 개념",
  jsonBlock(concepts),
  "### ○× 항목 (○ 참 · × 거짓)",
  jsonBlock(oxItems(misconceptions)),
  "### 적용 문항",
  jsonBlock(written),
];

/**
 * 은행 글의 `$…$` 수식 가운데 수가 든 것을 모은다(글자만 있는 `$x$` · `$\overline{AB}$`는
 * 개념 표기라 뺀다). 빈칸을 지운 글자가 같으면 같은 수식이다. 처음 나온 차례대로, 문항 id를 단다.
 */
function collectFormulas(
  sources: { id: string; texts: (string | undefined)[] }[],
  seen = new Set<string>(),
) {
  const found = new Map<string, { formula: string; ids: string[] }>();
  for (const { id, texts } of sources)
    for (const text of texts)
      for (const [formula] of (text ?? "").matchAll(/\$[^$]+\$/g)) {
        const key = formula.replace(/\s+/g, "");
        if (!/\d/.test(formula) || seen.has(key)) continue;
        const entry = found.get(key) ?? { formula, ids: [] };
        found.set(key, entry);
        if (!entry.ids.includes(id)) entry.ids.push(id);
      }
  return found;
}

const formulaLines = (found: ReturnType<typeof collectFormulas>) =>
  found.size
    ? [...found.values()]
        .map(({ formula, ids }) => `- ${formula} — ${ids.join(" · ")}`)
        .join("\n")
    : "없음";

/** 고칠 곳 1 — 적용 문항의 수식은 피하고, 개념의 예 · ○× 진술의 수식은 되도록 겹치지 않는다. */
export function formulaAvoidance({
  concepts,
  misconceptions,
  written,
  pool,
}: ManifestSection) {
  const prompts = (items: Items["written"]) =>
    items.map(({ id, prompt }) => ({ id, texts: [prompt] }));
  const avoid = collectFormulas([
    ...prompts(written),
    ...prompts(pool.written),
  ]);
  const samples = ({ concepts, misconceptions }: Items) => [
    ...concepts.map(({ id, example }) => ({
      id,
      texts: [example?.prompt, example?.answer],
    })),
    ...misconceptions.map(({ id, statement }) => ({ id, texts: [statement] })),
  ];
  const soft = collectFormulas(
    [...samples({ concepts, misconceptions, written }), ...samples(pool)],
    new Set(avoid.keys()),
  );
  return [
    "## 겹치면 안 되는 수식",
    "수가 든 수식만 모았다. 같은 수식은 처음 나온 문항 차례에 한 번만 적고 나온 문항 id를 단다.",
    "### 피할 수식(적용 문항)",
    "적용 문항(`written` · 보강 `written`)의 문제 글에 나온 수식이다. 예 · 예제 · 확인 질문은 이 수식을 그대로 쓰거나 같은 수의 짝으로 묻지 않는다. 낱수 하나(`$3$` 같은)가 겹치는 것은 괜찮다. 적용 원리는 다른 수와 다른 상황으로 보여 준다.",
    formulaLines(avoid),
    "### 겹치면 좋지 않음",
    "개념의 예 · ○× 진술에 나온 수식이다. ○× 항목은 덮되, 원고의 예는 되도록 다른 수로 쓴다.",
    formulaLines(soft),
  ];
}

function readSharedSpecification() {
  const relative = ".qa-artifacts/dialogue/formats-schema.md";
  const local = join(repository, relative);
  let path = process.env.TEXTBOOK_FORMATS_SPEC;
  if (!path) {
    const gitDir = existsSync(local)
      ? undefined
      : execFileSync(
          "git",
          ["rev-parse", "--path-format=absolute", "--git-common-dir"],
          { encoding: "utf8", cwd: repository },
        ).trim();
    path = gitDir ? join(dirname(gitDir), relative) : local;
  }
  if (!existsSync(path))
    throw new Error(
      `공통 규격 ${relative}이 필요합니다. TEXTBOOK_FORMATS_SPEC로 경로를 지정할 수 있습니다.`,
    );
  return readFileSync(path, "utf8");
}

export function buildAuthoringBrief(
  section: ManifestSection,
  specification: string,
  example: ReturnType<typeof loadStoredManuscript>["draft"],
) {
  const blocksAt = specification.indexOf("## 블록 꼴");
  if (blocksAt < 0 || !specification.includes("## 집필 규칙"))
    throw new Error("공통 규격의 블록 꼴과 집필 규칙을 확인하세요.");
  const { grade, sectionKey, title, pool, C, E, O, dialogue } = section;
  return (
    [
      `# ${grade} ${sectionKey} ${title} 집필 지시문`,
      "한 사람이 대화형, 강의형, 개념서형 원고를 한 번에 쓴다. 세 형식의 사실, 예, 반례와 숫자를 먼저 함께 정한다. 기본 은행 항목은 각 형식에서 빠짐없이 다루고 해당 블록의 `covers`에 은행 ID를 적는다.",
      "정의, 성질, 방법과 ○× 항목은 기본 또는 보강 은행에서 가져온다. 은행에 없는 개념을 새로 세우지 않는다. 보강 항목을 쓴 블록에도 `covers`에 해당 ID를 적는다. 예제는 은행 개념을 보여 주는 새 수를 써도 되며 관련 개념 ID를 `covers`에 적는다. 적용 문항의 문제와 답을 그대로 예제로 옮기지 않는다. 적용 원리는 수치와 묻는 상황이 다른 예로 보여 준다.",
      `대화형은 판서를 포함해 ${dialogue.min}~${dialogue.max}차례 쓴다. 목표는 ${dialogue.target}차례다. 개념 C=${C}, 예 묶음 E=${E}, ○× 항목 O=${O}이다.`,
      '출력 파일 하나에 `dialogue`, `lecture`, `book` 배열을 둔다. 필요하면 `uncovered: [{ id, reason }]`을 함께 내어 편집자에게 알린다. 기본 은행 ID가 빠진 원고는 저장할 수 없다. 고정 `turnId`는 양의 정수, `blockId`는 문자열이다. 개념서 체 그림은 `kind: "sieve"`와 `n`으로 적는다.',
      "## 이 소단원의 기본 은행 항목",
      ...itemBlocks(section),
      "## 이 소단원의 보강 은행 재료",
      ...itemBlocks(pool),
      ...formulaAvoidance(section),
      specification.slice(blocksAt).trimEnd(),
      "## 중1 01-01 세 형식 원고 견본",
      "견본에서 세 형식의 구성과 발화·블록 표기를 참고한다. 개념서 견본의 `b24`는 적용 문항 `m1-01-01-a1`의 기존 예다. 새 예제는 앞의 적용 문항 규칙에 따라 작성한다.",
      jsonBlock(example),
    ].join("\n\n") + "\n"
  );
}

runCli(import.meta.url, ([grade, sectionKey, output, ...extra]) => {
  if (!grade || !sectionKey || extra.length)
    throw new Error(
      "사용법  tsx scripts/textbook-formats/brief.ts <grade> <sectionKey> [<출력.md>]",
    );
  const file = output
    ? resolve(output)
    : join(
        repository,
        ".qa-artifacts/dialogue/briefs",
        grade,
        `${sectionKey}.md`,
      );
  const section = findSection(grade, sectionKey);
  const { draft } = loadStoredManuscript("m1", "01-01");
  writeText(
    file,
    buildAuthoringBrief(section, readSharedSpecification(), draft),
  );
  console.log(file);
});
