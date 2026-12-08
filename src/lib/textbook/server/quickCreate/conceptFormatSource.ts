import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  textbookConceptBookFileSchema,
  textbookConceptDialogueFileSchema,
  textbookConceptLectureFileSchema,
  textbookConceptVoiceFileSchema,
  type TextbookBookBlock,
  type TextbookConceptFormat,
  type TextbookConceptFormatGrade,
  type TextbookConceptTurn,
  type TextbookLectureBlock,
} from "@/contracts/textbookConceptFormats.contract";
import type { QuickCreateCast } from "@/contracts/textbookQuickCreate.contract";
import { resolveTextbookCast } from "../../characters";
import { particleAfter } from "../../scripts/roleMentions";
import type { ConceptScriptParticle } from "../../conceptScripts";

const RELEASE = "2026-12";
const roles = ["teacher", "student1", "student2"] as const;
const slots = {
  teacher: "teacherId",
  student1: "student1Id",
  student2: "student2Id",
} as const;
const schemas = {
  dialogue: textbookConceptDialogueFileSchema,
  lecture: textbookConceptLectureFileSchema,
  book: textbookConceptBookFileSchema,
};
type Role = (typeof roles)[number];
type VoiceIssue = "missing" | "stale" | "invalid" | "incomplete";
type VoiceStatus = { role: Role; characterId: string; reason: VoiceIssue };
type Check = { checkQuestions?: string[]; voiceFallbacks: VoiceStatus[] };
export type LoadedConceptFormatSection = Check &
  (
    | { format: "dialogue"; turns: TextbookConceptTurn[] }
    | { format: "lecture"; blocks: TextbookLectureBlock[] }
    | { format: "book"; blocks: TextbookBookBlock[] }
  );
export type ConceptFormatSource = (
  sectionKey: string,
) => LoadedConceptFormatSection | undefined;
type ReadText = (file: string) => Promise<string>;

async function readOptional(
  file: string,
  read: ReadText,
): Promise<string | undefined> {
  try {
    return await read(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

function parseVoice(source: string | undefined, characterId: string) {
  if (source === undefined) return { reason: "missing" } as const;
  try {
    const voice = textbookConceptVoiceFileSchema.safeParse(JSON.parse(source));
    if (voice.success && voice.data.characterId === characterId)
      return voice.data;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return { reason: "invalid" } as const;
}

function fillNames(
  markdown: string,
  names: ReturnType<typeof resolveTextbookCast> | undefined,
) {
  return markdown.replace(
    /\$\$[\s\S]*?\$\$|\$[^\n$]+\$|\{s([12])(?:\|(은\/는|이\/가|을\/를|과\/와|아\/야))?\}/g,
    (match, slot?: string, particle: ConceptScriptParticle = "") => {
      if (!slot) return match;
      const name = names?.[slot === "1" ? "student1" : "student2"].name;
      return name
        ? name + particleAfter(name, particle)
        : "친구" + particleAfter("친구", particle);
    },
  );
}

/** A request loads one grade/format file and at most the three selected voices. */
export async function loadTextbookConceptFormat(
  grade: TextbookConceptFormatGrade,
  format: TextbookConceptFormat,
  cast?: QuickCreateCast,
  read: ReadText = (file) => readFile(file, "utf8"),
): Promise<ConceptFormatSource> {
  const dir = path.join(
    process.cwd(),
    "data/textbook/concept-formats",
    RELEASE,
    grade,
  );
  const source = await readOptional(path.join(dir, `${format}.json`), read);
  if (source === undefined) return () => undefined;
  const file = schemas[format].parse(JSON.parse(source));
  const selection =
    cast && format !== "book" ? resolveTextbookCast(cast) : undefined;
  const voices =
    cast && selection
      ? await Promise.all(
          roles.map(async (role) => {
            const characterId = cast[slots[role]];
            const content = await readOptional(
              path.join(dir, "voices", `${characterId}.json`),
              read,
            );
            return {
              role,
              characterId,
              voice: parseVoice(content, characterId),
            };
          }),
        )
      : [];

  return (sectionKey) => {
    const section = Object.hasOwn(file.sections, sectionKey)
      ? file.sections[sectionKey]
      : undefined;
    if (!section) return undefined;
    const fallbacks = new Map<Role, VoiceStatus>();
    const phrases = new Map<
      Role,
      { characterId: string; lines: Record<string, string> }
    >();
    for (const { role, characterId, voice } of voices) {
      const voiceSection =
        "sections" in voice ? voice.sections[sectionKey] : undefined;
      if (
        voiceSection?.sectionSha256 === section.sectionSha256 &&
        format !== "book"
      ) {
        phrases.set(role, { characterId, lines: voiceSection[format] });
      } else {
        const reason =
          "reason" in voice ? voice.reason : voiceSection ? "stale" : "missing";
        fallbacks.set(role, { role, characterId, reason });
      }
    }
    const applyVoice = (role: Role, id: string | number, markdown: string) => {
      const phrase = phrases.get(role);
      const line =
        phrase && Object.hasOwn(phrase.lines, id)
          ? phrase.lines[id]
          : undefined;
      if (phrase && line === undefined) {
        fallbacks.set(role, {
          role,
          characterId: phrase.characterId,
          reason: "incomplete",
        });
      }
      return fillNames(line ?? markdown, selection);
    };

    if ("turns" in section) {
      const checkQuestions = section.turns
        .filter((turn) => turn.purpose === "check-question")
        .map(({ markdown }) => fillNames(markdown, undefined));
      const turns = section.turns.map((turn) => ({
        ...turn,
        markdown:
          turn.kind === "speech"
            ? applyVoice(turn.role, turn.turnId, turn.markdown)
            : fillNames(turn.markdown, selection),
      }));
      return {
        format: "dialogue",
        turns,
        checkQuestions,
        voiceFallbacks: [...fallbacks.values()],
      };
    }
    // The format and its file schema are selected together above.
    if (format === "lecture") {
      const lecture = section.blocks as TextbookLectureBlock[];
      const blocks = lecture.map((block): TextbookLectureBlock => {
        const fill = (line: string) => fillNames(line, selection);
        switch (block.kind) {
          case "say":
            return {
              ...block,
              markdown: applyVoice(block.role, block.blockId, block.markdown),
            };
          case "board":
            return { ...block, markdown: fill(block.markdown) };
          case "math":
            return { ...block, lines: block.lines.map(fill) };
          case "steps":
            return { ...block, items: block.items.map(fill) };
        }
      });
      const checkQuestions = lecture.flatMap((block) =>
        block.kind === "say" && block.purpose === "check-question"
          ? [fillNames(block.markdown, undefined)]
          : [],
      );
      return {
        format,
        blocks,
        checkQuestions,
        voiceFallbacks: [...fallbacks.values()],
      };
    }
    return {
      format: "book",
      blocks: section.blocks as TextbookBookBlock[],
      voiceFallbacks: [],
    };
  };
}
