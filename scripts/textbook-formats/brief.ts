import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { repository, runCli, writeText } from "./io";
import { findSection, type ManifestSection } from "./manifest";
import { loadStoredManuscript } from "./store";

const jsonBlock = (value: unknown) =>
  `\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\``;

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
  const {
    grade,
    sectionKey,
    title,
    concepts,
    misconceptions,
    written,
    C,
    E,
    O,
    dialogue,
  } = section;
  return (
    [
      `# ${grade} ${sectionKey} ${title} 집필 지시문`,
      "한 사람이 대화형, 강의형, 개념서형 원고를 한 번에 쓴다. 세 형식의 사실, 예, 반례와 숫자를 먼저 함께 정한다. 은행 정의, 예와 오개념의 교정, 서술 항목을 각 형식에 반영하고 해당 블록의 `covers`에 은행 ID를 적는다.",
      `대화형은 판서를 포함해 ${dialogue.min}~${dialogue.max}차례 쓴다. 목표는 ${dialogue.target}차례다. 개념 C=${C}, 예 묶음 E=${E}, 오개념 확인 O=${O}이다.`,
      '출력 파일 하나에 `dialogue`, `lecture`, `book` 배열을 둔다. 필요하면 `uncovered: [{ id, reason }]`을 함께 내어 편집자에게 알린다. 개념 ID가 빠진 원고는 저장할 수 없다. 고정 `turnId`는 양의 정수, `blockId`는 문자열이다. 개념서 체 그림은 `kind: "sieve"`와 `n`으로 적는다.',
      "## 이 소단원의 은행 항목",
      jsonBlock({ concepts, misconceptions, written }),
      specification.slice(blocksAt).trimEnd(),
      "## 중1 01-01 세 형식 원고 견본",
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
