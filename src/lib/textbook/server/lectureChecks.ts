import "server-only";
import { teacherFeatureEnabled } from "@/lib/teacherFeatureSwitch.server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  lectureVideoSchema,
  type LectureMaterial,
  type TextbookLectureCheck,
} from "@/contracts/textbookLectureCheck.contract";
import {
  bankColumns,
  parseReviews,
  presentedQuestion,
  projectQuestion,
  questionPrompt,
  sourceSchema,
  type BankRow,
  type Lecture,
} from "../../../../scripts/import/lectureChecks/projection";
import manifest from "../../../../scripts/import/lectureChecks/textbook-manifest.json";
import { canonicalHash, sha256 } from "../hash.server";
import { lectureJobWarning } from "../lectureChecks";
import {
  captureProblemSnapshot,
  type CapturedSnapshot,
  type FigureLoader,
  type LectureCapture,
} from "../snapshotFromProblem";
import { invalid } from "./errors";
import { isoColumn, uuidList, type TextbookSql } from "./sql";

type Video = TextbookLectureCheck["video"];
type Published = Omit<Video, "sourceJobId"> & {
  sourceJobId: string | null;
  unitId: string;
  unitCode: string;
  grade: string;
  chapter: string;
  section: string;
};
type Stored = {
  id: string;
  problemCode: string;
  updatedAt: string;
  bank: BankRow;
};
export interface CapturedLecture {
  unitId: string;
  section: string;
  snapshots: CapturedSnapshot[];
}

type SourceEntry = { id: string; sha256: string; presentation?: boolean };
const files: Record<string, SourceEntry> = manifest;
const presentationFiles = new Map(
  Object.values(files)
    .filter((file) => file.presentation)
    .map((file) => [file.id, file]),
);
const root = join(/* turbopackIgnore: true */ process.cwd(), "scripts");
const problem = (title: string, reason: string) =>
  invalid(`«${title}» 강의 확인 문제를 담을 수 없습니다. ${reason}`);

/** 파일 이름은 정본과 대조한 목록에서만 가져온다. */
async function readVerifiedSource(file: SourceEntry) {
  if (!/^m[123]-[a-z0-9-]+$/.test(file.id)) return null;
  const bytes = await readFile(
    join(root, "lecture-pilot/checks", file.id + ".json"),
  ).catch(() => null);
  if (!bytes || sha256(bytes) !== file.sha256) return null;
  const source = sourceSchema.safeParse(JSON.parse(bytes.toString("utf8")));
  return source.success ? source.data : null;
}

/** 운영 은행 갱신 전에도 승인된 원래 발문과 일치하는 행에 새 보기 표기를 쓴다. */
export async function lectureCheckPresentation(id: string) {
  const entry = presentationFiles.get(id);
  if (!entry) return [];
  const file = await readVerifiedSource(entry);
  if (!file || file.lecture.id !== id) return [];
  return file.problems
    .filter((q) => q.presentation)
    .map((q) => ({
      legacy: projectQuestion(file, q, true).row,
      current: projectQuestion(file, q).row,
    }));
}

async function readSource(unit: Published) {
  const file = files[unit.unitCode];
  if (!file) throw problem(unit.section, "이 차시의 승인 원천이 없습니다.");
  const data = await readVerifiedSource(file);
  if (!data)
    throw problem(unit.section, "원천 파일이 없거나 검수한 판과 다릅니다.");
  const { id, unitCode, grade, chapter, section } = data.lecture;
  if (
    id !== file.id ||
    unitCode !== unit.unitCode ||
    grade !== unit.grade ||
    chapter !== unit.chapter ||
    section !== unit.section
  )
    throw problem(unit.section, "강의 원천의 차시와 은행의 차시가 다릅니다.");
  return data;
}

function requireApproval(
  data: Lecture,
  reviews: ReturnType<typeof parseReviews>,
) {
  const signed = reviews[data.lecture.id] ?? data.review;
  if (
    signed.status !== "approved" ||
    signed.reviewedEditionRevision !== data.editionRevision ||
    (data.review.status === "approved" &&
      !isDeepStrictEqual(signed, data.review))
  )
    throw problem(
      data.lecture.section,
      "이 수록 판의 독립 검수 승인을 확인하세요.",
    );
}

function materialRef(
  material: Lecture["sharedMaterials"][number],
): LectureMaterial {
  const body =
    material.kind === "figure"
      ? {
          kind: material.kind,
          id: material.id,
          problemNumbers: material.problemNumbers,
          ...(material.caption ? { caption: material.caption } : {}),
          assetId: material.figure.sha256,
        }
      : material;
  return { ...body, sha256: canonicalHash(body) };
}

function captureInput(
  file: Lecture,
  q: ReturnType<typeof presentedQuestion>,
  video: Video,
  students: LectureCapture["students"],
): LectureCapture {
  const choices = q.choiceSourceOrdinal
    ? file.problems[q.choiceSourceOrdinal - 1].choices
    : q.choices;
  const overlay = q.answerFigures.find((f) => f.teacherOverlay)?.teacherOverlay;
  const prompt = students.find((f) => f.choiceIndex === 0);
  if (overlay && (!prompt || q.answerFigures.length !== 1))
    throw problem(
      file.lecture.section,
      "답 겹침층과 발문 그림의 짝을 확인하세요.",
    );
  if (overlay && prompt) {
    const box = (svg: string) => /\bviewBox="([^"]+)"/.exec(svg)?.[1];
    const target = q.figures.find((f) => f.sha256 === prompt.sha256);
    if (
      !target ||
      !box(target.svg) ||
      box(target.svg) !== box(overlay.svg) ||
      target.sourceWidthMm !== q.answerFigures[0].sourceWidthMm
    )
      throw problem(
        file.lecture.section,
        "답 겹침층과 발문 그림의 좌표 틀이 다릅니다.",
      );
  }
  return {
    // 확정본은 발문 그림을 배열 맨 앞에 둔다. 칠판의 보기 그림끼리는 원래 차례를 유지한다.
    students: prompt
      ? [prompt, ...students.filter((f) => f !== prompt)]
      : students,
    answers: [...q.answerFigures, ...(overlay ? [overlay] : [])],
    check: {
      lectureId: file.lecture.id,
      unitCode: file.lecture.unitCode,
      editionRevision: file.editionRevision,
      video,
      ordinal: q.ordinal,
      displayNumber: q.displayNumber,
      prompt: questionPrompt(file, q),
      choices: choices.map(({ label, markdown, figureId }) => ({
        label,
        markdown,
        ...(figureId
          ? { figureAssetId: q.figures.find((f) => f.id === figureId)!.sha256 }
          : {}),
      })),
      ...(q.choicePresentation
        ? { choicePresentation: q.choicePresentation }
        : {}),
      sharedMaterialIds: q.sharedMaterialIds,
      materials: file.sharedMaterials
        .filter((m) => q.sharedMaterialIds.includes(m.id))
        .map(materialRef),
      answerKind: q.answer.kind,
      solutionLayout: q.solution.layout,
      answerFigures: q.answerFigures.map(
        ({ sha256, sourceWidthMm, widthPx, heightPx, altText }) => ({
          assetId: sha256,
          sha256,
          sourceWidthMm,
          widthPx,
          heightPx,
          altText,
        }),
      ),
      ...(overlay && prompt
        ? {
            teacherOverlay: {
              targetAssetId: prompt.sha256,
              assetId: overlay.sha256,
              sha256: overlay.sha256,
            },
          }
        : {}),
    },
  };
}

/** 일반 후보 조회를 열지 않는다. 게시 강의·원천·은행을 묶음으로 읽어 초안과 발행에서 똑같이 대조한다. */
export async function captureLectures(
  sql: TextbookSql,
  unitIds: readonly string[],
  options: {
    lock?: boolean;
    loadFigure?: FigureLoader;
    warnings?: string[];
    savedContentHashes?: ReadonlyMap<string, string>;
  } = {},
): Promise<Map<string, CapturedLecture>> {
  const result = new Map<string, CapturedLecture>();
  if (!unitIds.length) return result;
  const published = await sql.query<Published>(
    `SELECT l.id AS "conceptLectureId", l.video_url AS "videoUrl", l.source_job_id AS "sourceJobId",
            l.title, l.seconds, u.id AS "unitId", u.grade, u.chapter, u.section, u.problem_code_prefix AS "unitCode"
       FROM concept_lecture l JOIN unit u ON u.id=l.unit_id
      WHERE l.unit_id IN ${uuidList("$1")} AND l.status='published'
      ORDER BY u.id, l.id${options.lock ? " FOR SHARE OF l, u" : ""}`,
    [JSON.stringify(unitIds)],
  );
  const groups = new Map<string, Published[]>();
  for (const row of published) {
    if (!Object.hasOwn(files, row.unitCode)) continue;
    const group = groups.get(row.unitId) ?? [];
    group.push(row);
    groups.set(row.unitId, group);
  }
  // 차시마다 실제 원천의 등록 일감과 대조한 뒤, 연결된 강의에만 승인을 요구한다.
  const candidates = await Promise.all(
    [...groups.values()].map(async (group) => {
      const unit = group[0];
      const file = await readSource(unit);
      const videos = group.filter(
        (row) => row.sourceJobId === file.video.registrationJobId,
      );
      return { unit, file, videos };
    }),
  );
  const matches = candidates.flatMap(({ unit, file, videos }) => {
    if (!videos.length) {
      options.warnings?.push(lectureJobWarning(unit.section));
      return [];
    }
    if (videos.length !== 1)
      throw problem(
        unit.section,
        "원천의 등록 일감과 일치하는 게시 강의가 한 편이어야 합니다.",
      );
    const { conceptLectureId, sourceJobId, title, videoUrl, seconds } =
      videos[0];
    const video = lectureVideoSchema.safeParse({
      conceptLectureId,
      sourceJobId,
      title,
      videoUrl,
      seconds,
    });
    if (!video.success)
      throw problem(
        unit.section,
        "게시 강의의 영상 주소와 제목, 길이를 확인하세요.",
      );
    return [{ unit, file, video: video.data }];
  });
  if (!matches.length) return result;
  const reviews = await readFile(
    join(root, "import/lectureChecks/reviews-20261213.json"),
    "utf8",
  )
    .then((json) => parseReviews(JSON.parse(json)))
    .catch(() => {
      throw problem(
        matches[0].unit.section,
        "독립 검수 승인 기록을 읽을 수 없습니다.",
      );
    });
  for (const { file } of matches) requireApproval(file, reviews);

  // 적재기와 같은 칸을 읽는다. 한 강의에 두 판이 들어오면 어느 쪽도 자동으로 고르지 않는다.
  const rows = await sql.query<Stored>(
    `SELECT p.id, p.problem_code AS "problemCode", ${isoColumn("p.updated_at")} AS "updatedAt",
            jsonb_build_object(${bankColumns.map((name) => `'${name}',p."${name}"`).join(",")}) AS bank
       FROM problem p WHERE p.unit_id IN ${uuidList("$1")}
        AND (p.external_id LIKE 'lecture:%' OR p.family_key LIKE 'lecture:%'
             OR p.source_file LIKE 'scripts/lecture-pilot/checks/%')
       ORDER BY p.unit_id,p.question_number,p.id${options.lock ? " FOR SHARE" : ""}`,
    [JSON.stringify(matches.map(({ unit }) => unit.unitId))],
  );
  for (const { file, unit, video } of matches) {
    const { unitId, section } = unit;
    const prefix = "lecture:" + file.lecture.id + ":";
    const bank = rows.filter(
      ({ bank }) =>
        bank.unit_id === unitId &&
        (bank.external_id?.startsWith(prefix) ||
          bank.family_key?.startsWith(prefix) ||
          bank.source_file ===
            "scripts/lecture-pilot/checks/" + file.lecture.id + ".json"),
    );
    if (bank.length !== file.problems.length)
      throw problem(
        section,
        "은행에 빠지거나 중복된 문항 또는 다른 판이 있습니다.",
      );
    const snapshots: CapturedSnapshot[] = [];
    for (const [index, q] of file.problems.entries()) {
      let projected: ReturnType<typeof projectQuestion>;
      try {
        projected = projectQuestion(file, q);
      } catch {
        throw problem(
          section,
          `${q.ordinal}번 발문과 보기, 그림의 승인 자료를 확인하세요.`,
        );
      }
      const { row, publicAssets, students } = projected;
      const legacy = q.presentation ? projectQuestion(file, q, true).row : null;
      const stored = bank[index];
      const sameRow = (expected: typeof row) =>
        isDeepStrictEqual(stored.bank, { ...expected, unit_id: unitId });
      if (
        q.ordinal !== index + 1 ||
        (!sameRow(row) && !(legacy && sameRow(legacy)))
      )
        throw problem(
          section,
          `${q.ordinal}번 은행 문항의 내용이나 판이 승인 원천과 다릅니다.`,
        );
      // 발행 때는 원격 파일을 다시 받지 않고 원천 바이트로 예상 지문을 만들고 판본 자산과 비교한다.
      const assets = new Map<string, string>(publicAssets);
      const load: FigureLoader = async (url) => {
        if (options.loadFigure) {
          try {
            return await options.loadFigure(url);
          } catch {
            throw problem(
              section,
              `${q.ordinal}번 보기 그림을 불러오지 못했습니다.`,
            );
          }
        }
        const svg = assets.get(url);
        return svg ? Buffer.from(svg) : null;
      };
      const capture = (
        p: typeof row,
        question: ReturnType<typeof presentedQuestion>,
      ) =>
        captureProblemSnapshot(
          {
            id: stored.id,
            problemCode: stored.problemCode,
            updatedAt: stored.updatedAt,
            unitId,
            unitGrade: unit.grade,
            unitChapter: unit.chapter,
            unitSection: section,
            familyKey: p.family_key,
            difficulty: p.difficulty,
            problemType: p.problem_type,
            questionType: p.question_type,
            score: p.score,
            content: p.content,
            answer: p.answer,
            solution: p.solution,
            figureSvg: p.figure_svg,
            figureUrls: p.figure_urls,
            figureDims: p.figure_dims,
            figureSourceMm: p.figure_source_mm,
            choiceFigureIndex: p.choice_figure_index,
          },
          load,
          captureInput(file, question, video, students),
        );
      let captured = await capture(row, presentedQuestion(q));
      const savedHash = options.savedContentHashes?.get(stored.id);
      if (
        legacy &&
        savedHash &&
        captured.ok &&
        savedHash !== captured.snapshot.contentHash
      ) {
        const previous = await capture(legacy, q);
        if (previous.ok && previous.snapshot.contentHash === savedHash)
          captured = previous;
      }
      if (!captured.ok)
        throw problem(section, `${q.ordinal}번 ${captured.reason}`);
      snapshots.push(captured.snapshot);
    }
    result.set(unitId, { unitId, section, snapshots });
  }
  return result;
}

export async function quickCreateLectures(
  sql: TextbookSql,
  ids: string[],
  loadFigure: FigureLoader,
  lock: boolean,
  teacherId: string,
) {
  const warnings: string[] = [];
  const lectures = teacherFeatureEnabled("TEXTBOOK_LECTURE_CHECKS", teacherId)
    ? await captureLectures(sql, ids, { lock, loadFigure, warnings })
    : new Map<string, CapturedLecture>();
  return { lectures, warnings };
}
