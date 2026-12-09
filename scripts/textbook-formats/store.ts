import { join } from "node:path";
import { textbookConceptFiguresFileSchema } from "../../src/contracts/textbookConceptFormats.contract";
import type { TextbookCharacterId } from "../../src/lib/textbook/characters";
import { isSafeConceptFigureSvg } from "../../src/lib/textbook/conceptFigureSvg";
import { readJsonIfPresent, releaseDirectory } from "./io";
import type { Grade } from "./manifest";
import {
  bookFileSchema,
  dialogueFileSchema,
  lectureFileSchema,
  sectionSha256,
  voiceFileSchema,
  type Draft,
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
    figures: textbookConceptFiguresFileSchema.parse(
      readJsonIfPresent(join(directory, "figures.json")) ?? { sections: {} },
    ),
  };
}

type ManuscriptFiles = ReturnType<typeof readManuscriptFiles>;

function currentFigures(files: ManuscriptFiles, key: string) {
  const book = files.book.sections[key];
  const entry = files.figures.sections[key];
  return entry &&
    entry.sectionSha256 === book?.sectionSha256 &&
    [files.dialogue.sections[key], files.lecture.sections[key]].every(
      (section) => section?.sectionSha256 === entry.sectionSha256,
    )
    ? entry.figures
    : [];
}

export function figureCounts(files: ManuscriptFiles, key: string) {
  const requests = files.book.sections[key]?.figureRequests ?? {};
  const ready = new Set(
    currentFigures(files, key)
      .filter(
        ({ id, svg }) =>
          Object.hasOwn(requests, id) && isSafeConceptFigureSvg(svg),
      )
      .map(({ id }) => id),
  );
  return { ready: ready.size, total: Object.keys(requests).length };
}

export function storedManuscript(files: ManuscriptFiles, key: string) {
  const dialogue = files.dialogue.sections[key];
  const lecture = files.lecture.sections[key];
  const book = files.book.sections[key];
  if (!dialogue || !lecture || !book) return undefined;
  const draft: Draft = {
    dialogue: dialogue.turns,
    lecture: lecture.blocks,
    book: book.blocks,
  };
  if (book.figureRequests) {
    const requests = book.figureRequests;
    const figures = currentFigures(files, key).map(
      ({ id, alt, size, spec }) => ({
        id,
        alt,
        size,
        spec,
        request: requests[id]!,
      }),
    );
    if (
      figures.length !== Object.keys(requests).length ||
      figures.some(({ request }) => !request)
    )
      return undefined;
    draft.figures = figures;
  }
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
