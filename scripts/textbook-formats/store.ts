import { join } from "node:path";
import type { TextbookCharacterId } from "../../src/lib/textbook/characters";
import { readJsonIfPresent, releaseDirectory } from "./io";
import type { Grade } from "./manifest";
import {
  bookFileSchema,
  dialogueFileSchema,
  lectureFileSchema,
  sectionSha256,
  voiceFileSchema,
} from "./schema";

export function readManuscriptFiles(directory: string) {
  return {
    dialogue: dialogueFileSchema.parse(
      readJsonIfPresent(join(directory, "dialogue.json")) ?? { sections: {} },
    ),
    lecture: lectureFileSchema.parse(
      readJsonIfPresent(join(directory, "lecture.json")) ?? { sections: {} },
    ),
    book: bookFileSchema.parse(
      readJsonIfPresent(join(directory, "book.json")) ?? { sections: {} },
    ),
  };
}

export function storedManuscript(
  files: ReturnType<typeof readManuscriptFiles>,
  key: string,
) {
  const dialogue = files.dialogue.sections[key];
  const lecture = files.lecture.sections[key];
  const book = files.book.sections[key];
  if (!dialogue || !lecture || !book) return undefined;
  const draft = {
    dialogue: dialogue.turns,
    lecture: lecture.blocks,
    book: book.blocks,
  };
  const sha = sectionSha256(draft);
  if (
    [dialogue, lecture, book].some((section) => section.sectionSha256 !== sha)
  )
    return undefined;
  return { draft, sectionSha256: sha };
}

export function loadStoredManuscript(
  grade: Grade,
  key: string,
  root = releaseDirectory,
) {
  const section = storedManuscript(readManuscriptFiles(join(root, grade)), key);
  if (!section)
    throw new Error(`세 원고 파일과 해시를 확인하세요. ${grade} ${key}`);
  return section;
}

export const voicePath = (directory: string, id: TextbookCharacterId) =>
  join(directory, "voices", `${id}.json`);

export function readVoiceFile(directory: string, id: TextbookCharacterId) {
  const input = readJsonIfPresent(voicePath(directory, id));
  if (input === undefined) return undefined;
  const file = voiceFileSchema.parse(input);
  if (file.characterId !== id)
    throw new Error(`말씨 파일 이름과 인물 ID가 다릅니다. ${id}`);
  return file;
}
