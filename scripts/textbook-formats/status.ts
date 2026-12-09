import { join, resolve } from "node:path";
import { TEXTBOOK_CHARACTERS } from "../../src/lib/textbook/characters";
import {
  readDialoguePersonas,
  type DialoguePersonas,
} from "../../src/lib/textbook/scripts/personas/personas.node";
import {
  readJsonIfPresent,
  releaseDirectory,
  repository,
  runCli,
  writeText,
} from "./io";
import { buildManifest, grades } from "./manifest";
import { reviewFileSchema } from "./schema";
import {
  figureCounts,
  readManuscriptFiles,
  readVoiceFile,
  storedManuscript,
} from "./store";
import { personaStamp, voiceTargets } from "./voiceBrief";

const cell = (text: string) =>
  text
    .replaceAll("|", "\\|")
    .replace(/\s+/g, " ")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function buildStatus(root: string, personas: DialoguePersonas) {
  const manifest = buildManifest();
  const cast = TEXTBOOK_CHARACTERS.map(({ id }) => ({
    id,
    ...personaStamp(personas, id),
  }));
  const summaries = [
    "| 학년 | 소단원 | 원고 | 검산 판정 | 대화 말씨 | 강의 말씨 | 그림 |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  const thin = [
    "## 기본 은행 개념 2개 이하 소단원",
    "",
    "| 학년 | 소단원 수 | 소단원 키 |",
    "| --- | ---: | --- |",
  ];
  const tables: string[] = [];
  for (const grade of grades) {
    const directory = join(root, grade);
    const files = readManuscriptFiles(directory);
    const reviews = reviewFileSchema.parse(
      readJsonIfPresent(join(directory, "review.json")) ?? [],
    );
    const reviewByKey = new Map(
      reviews.map((review) => [review.sectionKey, review]),
    );
    if (reviewByKey.size !== reviews.length)
      throw new Error(`수학 검산 판정에 소단원 키가 중복되었습니다. ${grade}`);
    const voiceFiles = cast.map(({ id }) => readVoiceFile(directory, id));
    const sections = manifest.filter((section) => section.grade === grade);
    const thinKeys = sections
      .filter(({ sourceDepth }) => sourceDepth.base.C <= 2)
      .map(({ sectionKey }) => sectionKey);
    if (thinKeys.length)
      thin.push(`| ${grade} | ${thinKeys.length} | ${thinKeys.join(" · ")} |`);
    const header = [
      "소단원",
      "원고",
      "수학 검산",
      "원천 두께 (기본 C/O · 보강 C/O)",
      ...cast.map(({ id }) => id),
    ];
    const rows = [
      `## ${grade}`,
      "",
      `| ${header.join(" | ")} |`,
      `| ${header.map(() => "---").join(" | ")} |`,
    ];
    let manuscripts = 0;
    let reviewed = 0;
    let gradeDialogue = 0;
    let gradeLecture = 0;
    let gradeFigures = 0;
    let gradeFigureQuota = 0;
    for (const {
      sectionKey,
      title,
      sourceDepth: { base, plus },
    } of sections) {
      const section = storedManuscript(files, sectionKey);
      if (section) manuscripts++;
      const review = reviewByKey.get(sectionKey);
      const currentReview =
        !!review && review.sectionSha256 === section?.sectionSha256;
      if (currentReview) reviewed++;
      const reviewStatus = currentReview
        ? [review.verdict, review.notes].filter(Boolean).join(" · ")
        : review
          ? "재검산 필요"
          : "미검산";
      let dialogueCount = 0;
      let lectureCount = 0;
      const voiceCells = cast.map(({ id, promptSha256, revision }, index) => {
        const file = voiceFiles[index];
        const voice = file?.sections[sectionKey];
        if (
          !section ||
          !voice ||
          file.promptSha256 !== promptSha256 ||
          file.revision !== revision ||
          voice.sectionSha256 !== section.sectionSha256
        )
          return "—";
        const expected = voiceTargets(section.draft, id);
        const complete = (format: "dialogue" | "lecture") =>
          expected[format].length > 0 &&
          expected[format].length === Object.keys(voice[format]).length &&
          expected[format].every(({ id }) => Object.hasOwn(voice[format], id));
        const dialogue = complete("dialogue");
        const lecture = complete("lecture");
        dialogueCount += Number(dialogue);
        lectureCount += Number(lecture);
        return (
          [dialogue && "대화", lecture && "강의"].filter(Boolean).join("·") ||
          "—"
        );
      });
      gradeDialogue += dialogueCount;
      gradeLecture += lectureCount;
      const figures = figureCounts(files, sectionKey);
      gradeFigures += figures.ready;
      gradeFigureQuota += figures.total;
      const manuscriptStatus = section
        ? "저장"
        : Object.values(files).some((file) =>
              Object.hasOwn(file.sections, sectionKey),
            )
          ? "해시 확인 필요"
          : "미작성";
      const counts = `${figures.total ? `그림 ${figures.ready}/${figures.total} · ` : ""}대화 말씨 ${dialogueCount}/${cast.length} · 강의 말씨 ${lectureCount}/${cast.length}`;
      rows.push(
        `| ${[`${sectionKey} ${title}`, `${manuscriptStatus} · ${counts}`, reviewStatus, `${base.C}/${base.O} · ${plus.C}/${plus.O}`, ...voiceCells].map(cell).join(" | ")} |`,
      );
    }
    const voiceQuota = sections.length * cast.length;
    summaries.push(
      `| ${grade} | ${sections.length} | ${manuscripts} | ${reviewed} | ${gradeDialogue}/${voiceQuota} | ${gradeLecture}/${voiceQuota} | 그림 ${gradeFigures}/${gradeFigureQuota} |`,
    );
    tables.push(rows.join("\n"));
  }
  return [
    "# 교재 개념 형식 집필 진행표",
    "",
    "2026-12 원고와 수학 검산, 인물 20명의 대화 및 강의 말씨 현황이다. 검산은 현재 원고 해시와 일치하는 판정만 집계한다. 말씨는 현재 원고와 프롬프트에 해당하는 발화가 모두 있으면 해당 형식에 표시한다.",
    "",
    ...summaries,
    "",
    ...thin,
    "",
    "원천 두께는 개념 수 C와 틀린 ○× 문항 수 O를 각 은행에서 센 값이다.",
    "",
    tables.join("\n\n"),
    "",
  ].join("\n");
}

runCli(import.meta.url, ([output, ...extra]) => {
  if (extra.length)
    throw new Error(
      "사용법  tsx scripts/textbook-formats/status.ts [<출력.md>]",
    );
  const file = output
    ? resolve(output)
    : join(
        repository,
        "docs/planning/tracks/reports/textbook-formats-status.md",
      );
  writeText(file, buildStatus(releaseDirectory, readDialoguePersonas()));
  console.log(file);
});
