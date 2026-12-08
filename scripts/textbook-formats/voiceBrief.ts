import { join } from "node:path";
import {
  TEXTBOOK_CHARACTERS,
  type TextbookCharacterId,
} from "../../src/lib/textbook/characters";
import {
  assembleDialoguePersona,
  readDialoguePersonas,
  type DialoguePersonas,
} from "../../src/lib/textbook/scripts/personas/personas.node";
import { checkDialogueVoices } from "../../src/lib/textbook/scripts/voiceCheck";
import type { TextbookLeakIndex } from "../qa/concept-blank/textbookLeak";
import {
  loadSectionLeakIndex,
  printFindings,
  type Finding,
} from "./checkSection";
import { readJson, repository, runCli, writeText } from "./io";
import { findSection } from "./manifest";
import { voiceDraftSchema, type Draft } from "./schema";
import { loadStoredManuscript } from "./store";

type Manuscript = ReturnType<typeof loadStoredManuscript>;
const voicedFormats = ["dialogue", "lecture"] as const;

export function characterFor(id: string) {
  const character = TEXTBOOK_CHARACTERS.find((entry) => entry.id === id);
  if (!character) throw new Error(`등록되지 않은 인물입니다. ${id}`);
  return character;
}

export function voiceTargets(draft: Draft, id: TextbookCharacterId) {
  const group = characterFor(id).role;
  const matches = (role: "teacher" | "student1" | "student2") =>
    (role === "teacher" ? "teacher" : "student") === group;
  return {
    dialogue: draft.dialogue.flatMap(
      ({ kind, role, turnId, expression, purpose, lessonTitle, markdown }) =>
        kind === "speech" && matches(role)
          ? [
              {
                id: String(turnId),
                role,
                expression,
                purpose,
                lessonTitle,
                markdown,
              },
            ]
          : [],
    ),
    lecture: draft.lecture.flatMap((block) =>
      block.kind === "say" && matches(block.role)
        ? [
            {
              id: block.blockId,
              role: block.role,
              expression: block.expression,
              purpose: block.purpose ?? ("explanation" as const),
              lessonTitle: block.lessonTitle,
              markdown: block.markdown,
            },
          ]
        : [],
    ),
  };
}

export function personaStamp(
  personas: DialoguePersonas,
  id: TextbookCharacterId,
) {
  const { prompt, promptSha256 } = assembleDialoguePersona(personas, id);
  return { prompt, promptSha256, revision: personas.cards.get(id)!.revision };
}

// 인물 프롬프트(promptSha256 의 대상) 밖에 둔다 — 카드 SSOT 와 저장된 말씨의 해시를 바꾸지 않는다.
// 검사기는 UNCHANGED_SKELETON_RULE 로 같은 것을 막는다(2026-12-08, 되돌린 636585b09).
export const FRESH_VOICE_RULE =
  "말씨는 인물마다 새로 쓴다. 뼈대 문장을 그대로 두거나 끝맺음만 바꾸지 않는다. 스크립트로 문장을 치환해 만들지 않는다.";

export function buildVoiceBrief(
  manuscript: Manuscript,
  grade: string,
  sectionKey: string,
  id: TextbookCharacterId,
  personas: DialoguePersonas,
) {
  const { prompt, promptSha256, revision } = personaStamp(personas, id);
  const targets = voiceTargets(manuscript.draft, id);
  const empty = (lines: typeof targets.dialogue) =>
    Object.fromEntries(lines.map(({ id }) => [id, ""]));
  const output = {
    characterId: id,
    revision,
    promptSha256,
    sectionSha256: manuscript.sectionSha256,
    dialogue: empty(targets.dialogue),
    lecture: empty(targets.lecture),
  };
  return `${prompt}\n# ${grade} ${sectionKey} 말씨 작업\n\n아래 두 형식의 지정된 발화만 한 파일에 작성한다. 학생 인물은 학생 두 자리를 각각 맡는다. 길이는 발화별로 검사하고 버릇과 종결 횟수는 형식마다 따로 센다. 판서와 나머지 블록은 쓰지 않는다. 이름 자리, 수식, 수식 밖 숫자와 굵은 용어를 보존한다. 아래 출력 꼴의 빈 문자열을 채우고 나머지 값은 그대로 둔다.\n\n## 공통 규칙 덧붙임\n\n- ${FRESH_VOICE_RULE}\n\n## 뼈대 발화\n\n\`\`\`json\n${JSON.stringify(targets, null, 2)}\n\`\`\`\n\n## 출력 꼴\n\n\`\`\`json\n${JSON.stringify(output, null, 2)}\n\`\`\`\n`;
}

export function checkSectionVoice(
  manuscript: Manuscript,
  input: unknown,
  personas: DialoguePersonas,
  leak?: TextbookLeakIndex,
) {
  const issues: Finding[] = [];
  const signals: Finding[] = [];
  let checkedLines = 0;
  const parsed = voiceDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map(({ path, message }) => ({
        code: "voice-schema",
        message: `${path.join(".")} · ${message}`,
      })),
      signals,
      checkedLines,
    };
  }
  const voice = parsed.data;
  const { id, role } = characterFor(voice.characterId);
  const { promptSha256, revision } = personaStamp(personas, id);
  if (voice.sectionSha256 !== manuscript.sectionSha256)
    issues.push({
      code: "voice-section-hash",
      characterId: id,
      message: "원고 해시가 바뀌었습니다.",
    });
  if (voice.promptSha256 !== promptSha256 || voice.revision !== revision)
    issues.push({
      code: "voice-prompt-hash",
      characterId: id,
      message: "인물 프롬프트 또는 편집판이 바뀌었습니다.",
    });

  const targets = voiceTargets(manuscript.draft, id);
  let supplied = 0;
  for (const format of voicedFormats) {
    const lines = voice[format];
    if (!Object.keys(lines).length) continue;
    supplied++;
    const allowed = new Set(targets[format].map(({ id }) => id));
    for (const [lineId, text] of Object.entries(lines)) {
      if (!allowed.has(lineId))
        issues.push({
          format,
          characterId: id,
          id: lineId,
          code: "voice-id",
          message: "이 인물에게 허용된 발화 ID가 아닙니다.",
        });
      if (leak) {
        const hit = leak.firstHit(text);
        if (hit)
          issues.push({
            format,
            characterId: id,
            id: lineId,
            code: "textbook-leak",
            message: `교재 원문 창 «${hit}»`,
          });
      }
    }
    const skeleton = targets[format].map(({ id: lineId, ...turn }, i) => ({
      lineId,
      ...turn,
      index: i + 1,
      kind: "speech",
    }));
    const turns = skeleton.flatMap(({ lineId, index, role }) =>
      Object.hasOwn(lines, lineId)
        ? [{ index, role, voices: { [id]: lines[lineId] } }]
        : [],
    );
    const empty = JSON.stringify({ turns: [] });
    const filled = JSON.stringify({ turns });
    const result = checkDialogueVoices(
      {
        skeleton: JSON.stringify(
          skeleton.map((line) => ({
            index: line.index,
            role: line.role,
            kind: line.kind,
            expression: line.expression,
            purpose: line.purpose,
            lessonTitle: line.lessonTitle,
            markdown: line.markdown,
          })),
        ),
        teacher: role === "teacher" ? filled : empty,
        student: role === "student" ? filled : empty,
      },
      personas,
      { characterId: id },
    );
    checkedLines += result.checkedLines;
    for (const [to, from] of [
      [issues, result.issues],
      [signals, result.signals],
    ] as const) {
      to.push(
        ...from.map(({ code, message, index }) => ({
          code,
          message,
          format,
          characterId: id,
          id: index === undefined ? undefined : skeleton[index - 1]?.lineId,
        })),
      );
    }
  }
  if (!supplied)
    issues.push({
      code: "voice-empty",
      characterId: id,
      message: "대화형 또는 강의형 말씨가 필요합니다.",
    });
  return { issues, signals, voice, checkedLines };
}

runCli(
  import.meta.url,
  ([grade, sectionKey, characterId, option, file, ...extra]) => {
    if (
      !grade ||
      !sectionKey ||
      !characterId ||
      extra.length ||
      (option && (option !== "--check" || !file))
    ) {
      throw new Error(
        "사용법  tsx scripts/textbook-formats/voiceBrief.ts <grade> <sectionKey> <characterId> [--check <말씨.json>]",
      );
    }
    const section = findSection(grade, sectionKey);
    const { id } = characterFor(characterId);
    const personas = readDialoguePersonas();
    const manuscript = loadStoredManuscript(section.grade, sectionKey);
    if (file) {
      const input = voiceDraftSchema.parse(readJson(file));
      if (input.characterId !== id)
        throw new Error(`말씨의 인물 ID가 다릅니다. ${id}`);
      const result = checkSectionVoice(
        manuscript,
        input,
        personas,
        loadSectionLeakIndex(),
      );
      printFindings(result);
      console.log(`말씨 ${result.checkedLines}줄 검사`);
      if (result.issues.length) process.exitCode = 1;
      return;
    }
    const output = join(
      repository,
      ".qa-artifacts/dialogue/briefs",
      grade,
      `${sectionKey}-${id}.md`,
    );
    writeText(
      output,
      buildVoiceBrief(manuscript, grade, sectionKey, id, personas),
    );
    console.log(output);
  },
);
