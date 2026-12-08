import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { TextbookStoredConceptFigure } from "../../src/contracts/textbookConceptFormats.contract";
import { renderFigureSpec } from "../../src/lib/figure/renderFigureSpec";
import { TEXTBOOK_CHARACTERS } from "../../src/lib/textbook/characters";
import { styleConceptFigureSvg } from "../../src/lib/textbook/conceptFigureSvg";
import {
  readDialoguePersonas,
  type DialoguePersonas,
} from "../../src/lib/textbook/scripts/personas/personas.node";
import type { TextbookLeakIndex } from "../qa/concept-blank/textbookLeak";
import {
  checkSection,
  loadSectionLeakIndex,
  printFindings,
} from "./checkSection";
import { readJson, releaseDirectory, runCli } from "./io";
import { findSection, type ManifestSection } from "./manifest";
import { formats, sectionSha256, voiceDraftSchema } from "./schema";
import {
  readManuscriptFiles,
  readVoiceFile,
  storedManuscript,
  voicePath,
} from "./store";
import { checkSectionVoice, personaStamp } from "./voiceBrief";

type CommitOptions = {
  root?: string;
  personas: DialoguePersonas;
  leak: TextbookLeakIndex;
};

export async function commitSection(
  section: ManifestSection,
  input: unknown,
  voices: unknown[],
  { root = releaseDirectory, personas, leak }: CommitOptions,
) {
  const { issues, signals, draft } = checkSection(section, input, leak);
  if (!draft || issues.length) return { issues, signals };
  const pending = signals.filter(({ code }) => code === "figure-pending");
  if (pending.length)
    return {
      issues: pending,
      signals: signals.filter(({ code }) => code !== "figure-pending"),
    };
  const figures: TextbookStoredConceptFigure[] = [];
  for (const { id, alt, size, spec } of draft.figures ?? []) {
    const result = await renderFigureSpec(spec, { strict: true });
    if (!result.ok) {
      issues.push({ code: "figure-render", id, message: result.error });
      continue;
    }
    try {
      figures.push({
        id,
        alt,
        size,
        spec: spec!,
        svg: styleConceptFigureSvg(result.svg),
      });
    } catch (error) {
      issues.push({
        code: "figure-render",
        id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  if (issues.length) return { issues, signals };
  const incoming = new Map<string, ReturnType<typeof voiceDraftSchema.parse>>();
  for (const source of voices) {
    const voice = voiceDraftSchema.parse(source);
    if (incoming.has(voice.characterId))
      throw new Error(
        `같은 인물의 말씨 파일을 두 번 받았습니다. ${voice.characterId}`,
      );
    incoming.set(voice.characterId, voice);
  }
  const { grade, sectionKey } = section;
  const sha = sectionSha256(draft);
  const manuscript = { draft, sectionSha256: sha };
  const directory = join(root, grade);
  mkdirSync(directory, { recursive: true });
  const staging = join(directory, ".authoring-write");
  try {
    mkdirSync(staging);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    throw new Error(
      `${grade} 저장 잠금이 있습니다. 진행 중인 쓰기가 끝나면 다시 실행하세요. 중단된 작업의 잠금은 프로세스가 끝난 뒤 제거하세요. ${staging}`,
    );
  }
  try {
    const files = readManuscriptFiles(directory);
    const unchanged =
      storedManuscript(files, sectionKey)?.sectionSha256 === sha;
    const writes = new Map<string, unknown>();
    for (const { id } of TEXTBOOK_CHARACTERS) {
      const original = readVoiceFile(directory, id);
      const { revision, promptSha256 } = personaStamp(personas, id);
      const samePersona =
        original?.revision === revision &&
        original.promptSha256 === promptSha256;
      const prior = original?.sections[sectionKey];
      const current =
        unchanged && samePersona && prior?.sectionSha256 === sha
          ? prior
          : undefined;
      const submission = incoming.get(id);
      if (submission) {
        const { dialogue, lecture } = submission;
        const entry = {
          sectionSha256: submission.sectionSha256,
          dialogue: Object.keys(dialogue).length
            ? dialogue
            : (current?.dialogue ?? {}),
          lecture: Object.keys(lecture).length
            ? lecture
            : (current?.lecture ?? {}),
        };
        // A partial upload may retain an existing format. Check that content too.
        const result = checkSectionVoice(
          manuscript,
          { ...submission, ...entry },
          personas,
          leak,
        );
        issues.push(...result.issues);
        signals.push(...result.signals);
        writes.set(voicePath(directory, id), {
          characterId: id,
          revision,
          promptSha256,
          sections: {
            ...(samePersona && original.sections),
            [sectionKey]: entry,
          },
        });
      } else if (current) {
        const result = checkSectionVoice(
          manuscript,
          { ...current, characterId: id, revision, promptSha256 },
          personas,
          leak,
        );
        issues.push(...result.issues);
        signals.push(...result.signals);
      } else if (original && prior && !unchanged) {
        delete original.sections[sectionKey];
        writes.set(voicePath(directory, id), original);
      }
    }
    if (issues.length) return { issues, signals };

    const stamp = {
      sectionSha256: sha,
      ...(draft.uncovered?.length && { uncovered: draft.uncovered }),
    };
    files.dialogue.sections[sectionKey] = { ...stamp, turns: draft.dialogue };
    files.lecture.sections[sectionKey] = { ...stamp, blocks: draft.lecture };
    files.book.sections[sectionKey] = {
      ...stamp,
      blocks: draft.book,
      ...(figures.length && {
        figureRequests: Object.fromEntries(
          draft.figures!.map(({ id, request }) => [id, request]),
        ),
      }),
    };
    if (figures.length) {
      files.figures.sections[sectionKey] = { sectionSha256: sha, figures };
      writes.set(join(directory, "figures.json"), files.figures);
    } else if (Object.hasOwn(files.figures.sections, sectionKey)) {
      delete files.figures.sections[sectionKey];
      writes.set(join(directory, "figures.json"), files.figures);
    }
    for (const format of formats)
      writes.set(join(directory, `${format}.json`), files[format]);

    // Publish voices and figures before the drafts. Readers match the section
    // hashes, even if publication is interrupted between two files.
    const staged = [...writes.entries()].map(([target, file], i) => {
      mkdirSync(dirname(target), { recursive: true });
      const temporary = join(staging, `${i}.json`);
      writeFileSync(temporary, `${JSON.stringify(file, null, 2)}\n`);
      return { temporary, target };
    });
    for (const { temporary, target } of staged) renameSync(temporary, target);
    return { sectionSha256: sha, issues, signals };
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

runCli(import.meta.url, async ([grade, sectionKey, file, ...voiceFiles]) => {
  if (!grade || !sectionKey || !file)
    throw new Error(
      "사용법  tsx scripts/textbook-formats/commit.ts <grade> <sectionKey> <원고.json> [<말씨.json> ...]",
    );
  const result = await commitSection(
    findSection(grade, sectionKey),
    readJson(file),
    voiceFiles.map(readJson),
    {
      personas: readDialoguePersonas(),
      leak: loadSectionLeakIndex(),
    },
  );
  printFindings(result);
  if (result.issues.length) process.exitCode = 1;
  else console.log(`${grade} ${sectionKey} · ${result.sectionSha256}`);
});
