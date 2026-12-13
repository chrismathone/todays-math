import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import {
  assertMatches,
  middleLessonIds,
  readLesson,
} from "../../lecture-pilot/extract-checks.mjs";
import { sha256 } from "../../storage/shared-figures.mjs";
import {
  approval,
  LoadError,
  projectQuestion,
  requireValid,
  sourceSchema,
  type BankRow,
} from "./projection";

export const repo = fileURLToPath(new URL("../../../", import.meta.url));
const checkDir = new URL("../../lecture-pilot/checks/", import.meta.url);
const read = (id: string) => readFileSync(new URL(id + ".json", checkDir));
const reviewsSchema = z.record(z.string(), approval);

/** 별첨은 원천 파일을 손대지 않고도 실제 검수자의 판별 승인을 받을 수 있게 한다. */
export function parseReviews(value: unknown) {
  const records = z
    .array(approval.extend({ lectureId: z.string() }))
    .parse(value);
  const entries = records.map(
    ({ lectureId, ...review }) => [lectureId, review] as const,
  );
  requireValid(
    new Set(entries.map(([id]) => id)).size === entries.length,
    "중복된 강의 승인이 있습니다.",
  );
  return Object.fromEntries(entries);
}

export function projectLecture(raw: unknown, review?: unknown) {
  const file = sourceSchema.parse(raw);
  const { id } = file.lecture;
  assertMatches(raw, readLesson(id), { verifyFigures: true });
  const signed = review === undefined ? file.review : approval.parse(review);
  if (file.review.status === "approved") {
    requireValid(
      isDeepStrictEqual(signed, file.review),
      "원천과 별첨의 승인이 다릅니다.",
    );
  }
  const approved = signed.status === "approved";
  requireValid(
    !approved || signed.reviewedEditionRevision === file.editionRevision,
    "승인된 수록 판 지문이 다릅니다.",
  );
  const questions = file.problems.map((q) => projectQuestion(file, q));
  return { file, approved, questions };
}

export function buildLectureBatch(reviews: unknown = {}) {
  const signed = reviewsSchema.parse(reviews);
  const ids: string[] = middleLessonIds();
  const names = readdirSync(checkDir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  requireValid(
    ids.length === 130 &&
      isDeepStrictEqual(
        names,
        ids.map((id) => id + ".json"),
      ),
    "정본 130편과 확인 문제 파일 목록이 다릅니다.",
  );
  requireValid(
    Object.keys(signed).every((id) => ids.includes(id)),
    "정본에 없는 강의의 승인이 있습니다.",
  );
  const publicFigures = new Map<string, string>();
  const students = new Set<string>();
  const answers = new Set<string>();
  const overlays = new Set<string>();
  const sources = new Map<string, { id: string; digest: string }>();
  const lectures = ids.map((id) => {
    try {
      const bytes = read(id);
      const { file, approved, questions } = projectLecture(
        JSON.parse(bytes.toString()),
        signed[id],
      );
      requireValid(file.lecture.id === id, "강의 파일명과 ID가 다릅니다.");
      sources.set(questions[0].row.source_file, { id, digest: sha256(bytes) });
      for (const { students: figures, publicAssets } of questions) {
        for (const f of figures) students.add(f.sha256);
        for (const [url, svg] of publicAssets) publicFigures.set(url, svg);
      }
      for (const q of file.problems) {
        for (const f of q.answerFigures) {
          answers.add(f.sha256);
          if (f.teacherOverlay) overlays.add(f.teacherOverlay.sha256);
        }
      }
      return {
        ...file.lecture,
        editionRevision: file.editionRevision,
        approved,
        rows: questions.map((q) => q.row),
      };
    } catch (cause) {
      throw new LoadError(id + " 원천·검수·그림 대조 실패", { cause });
    }
  });
  const keys = lectures.flatMap((l) => l.rows.map((r) => r.external_id));
  requireValid(
    keys.length === 400 && new Set(keys).size === keys.length,
    "400문항의 적재 키가 빠졌거나 중복됐습니다.",
  );
  requireValid(
    [...students].every((hash) => !answers.has(hash) && !overlays.has(hash)),
    "학생 그림에 별책·교사용 그림이 섞였습니다.",
  );
  const stats = {
    lectures: lectures.length,
    problems: keys.length,
    studentFigures: students.size,
    answerFigures: answers.size,
    teacherOverlays: overlays.size,
    publicFigures: publicFigures.size,
    pending: lectures.filter((l) => !l.approved).length,
  };
  return { lectures, sources, publicFigures, stats };
}
export type LectureBatch = ReturnType<typeof buildLectureBatch>;

/** DB의 경로·순번으로 원천을 다시 찾아 공통 자료·비공개 그림까지 검증한다.
 * DB의 경로를 곧바로 열지 않는다. 대조가 끝난 원천 목록에 있는 ID만 허용한다. */
export function verifySourceLinks(batch: LectureBatch, rows: BankRow[]) {
  const checked = new Map<string, ReturnType<typeof sourceSchema.parse>>();
  for (const row of rows) {
    const ref = batch.sources.get(row.source_file);
    requireValid(ref, "원천 경로 불일치");
    let file = checked.get(ref.id);
    if (!file) {
      const bytes = read(ref.id);
      requireValid(sha256(bytes) === ref.digest, "적재 중 원천 지문 불일치");
      file = sourceSchema.parse(JSON.parse(bytes.toString()));
      checked.set(ref.id, file);
    }
    const q = file.problems[row.question_number - 1];
    requireValid(
      q &&
        q.externalId === row.external_id &&
        q.id + ":" + file.editionRevision === row.family_key,
      "문항 순번 또는 전체 판 지문 불일치",
    );
    const projected = projectQuestion(file, q);
    requireValid(
      isDeepStrictEqual(row, { ...projected.row, unit_id: row.unit_id }),
      "원천과 은행 문항 불일치",
    );
  }
}
