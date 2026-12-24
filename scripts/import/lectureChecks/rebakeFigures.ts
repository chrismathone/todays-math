/**
 * 도형 엔진이 바뀐 뒤 강의 확인 문제의 저장된 그림을 다시 굽는다. 차이가 모서리 이음뿐인 그림만 바꾼다.
 *
 *   npx tsx scripts/import/lectureChecks/rebakeFigures.ts           드라이런(기본)
 *   npx tsx scripts/import/lectureChecks/rebakeFigures.ts --write   원천 · 검수 기록 · 교재 명부를 함께 쓴다
 *
 * 그림은 수록 판 지문에 들어가므로 그림이 바뀌면 판 번호와 은행 적재 키도 바뀐다. 그래서 셋을 따로 고치지 않는다.
 * 이음 말고 다른 것이 달라진 그림은 사람이 다시 검수할 일이라 목록만 내고 아무것도 쓰지 않는다.
 * 이미 적재된 행은 replaceEdition.ts 가 옮긴다. python 3.10 이상이 필요하다(PYTHON_BIN).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import {
  assignEdition,
  coordinateTeacherOverlay,
  middleLessonIds,
  renderPrintFigure,
} from "../../lecture-pilot/extract-checks.mjs";
import { classifyRebake } from "../../qa/scan-redraw/rebake";
import { isDirectScript } from "../isDirectScript";
import {
  LoadError,
  parseReviews,
  projectQuestion,
  requireValid,
  sourceSchema,
} from "./projection";
import { buildLectureBatch } from "./source";
import { textbookManifest } from "./textbookManifest";

type Rendered = { svg: string; sha256: string };
type RawFigure = Rendered & {
  id: string;
  spec: unknown;
  source: { kind: string };
  teacherOverlay?: Rendered;
};
/** 원천 JSON 그대로다. 계약에 없는 칸도 잃지 않도록 sourceSchema 를 거치지 않는다. */
export type RawLecture = {
  lecture: {
    id: string;
    unitCode: string;
    grade: string;
    chapter: string;
    section: string;
  };
  editionRevision: string;
  review: { status: string; reviewedEditionRevision: string | null };
  sharedMaterials: { figure?: RawFigure }[];
  problems: { figures: RawFigure[]; answerFigures: RawFigure[] }[];
};
type Review = {
  lectureId: string;
  status: string;
  reviewedBy: string;
  reviewedEditionRevision: string;
};

export function rebakeLecture(
  original: RawLecture,
  render: (spec: unknown) => Rendered = renderPrintFigure,
) {
  const file = structuredClone(original);
  const changed: string[] = [];
  const blocked: string[] = [];
  const figures = [
    ...file.sharedMaterials.flatMap((m) => (m.figure ? [m.figure] : [])),
    ...file.problems.flatMap((q) => [...q.figures, ...q.answerFigures]),
  ];
  for (const figure of figures) {
    const next = render(figure.spec);
    const kind = classifyRebake(figure.svg, next.svg);
    if (kind === "same") continue;
    if (kind === "other") blocked.push(figure.id);
    else {
      figure.svg = next.svg;
      figure.sha256 = next.sha256;
      changed.push(figure.id);
    }
  }
  // 한 장이라도 막히면 그 강의는 통째로 옛 판에 둔다.
  if (blocked.length)
    return { file: structuredClone(original), changed: [], blocked };
  if (!changed.length) return { file, changed, blocked };
  for (const q of file.problems)
    for (const answer of q.answerFigures) {
      if (!answer.teacherOverlay) continue;
      const prompt = q.figures.find(
        (f) => f.source.kind === "board-coordinate",
      );
      requireValid(prompt, "교사용 답 그림이 올라갈 학생 그림이 없습니다.");
      answer.teacherOverlay = coordinateTeacherOverlay(prompt.svg, answer.svg);
    }
  assignEdition(file);
  if (file.review.status === "approved")
    file.review.reviewedEditionRevision = file.editionRevision;
  return { file, changed, blocked };
}

/** 사람이 본 판은 옛 판이다. 무엇만 달라졌는지 검수자 칸에 남긴다. */
export function carryReview(review: Review, from: string, to: string): Review {
  requireValid(
    review.status === "approved" && review.reviewedEditionRevision === from,
    `${review.lectureId} 검수 기록이 지금 원천의 판을 승인한 것이 아닙니다.`,
  );
  return {
    ...review,
    reviewedBy: `${review.reviewedBy} · 모서리 이음만 더한 재생성(기계 대조, 검수한 판 ${from.slice(0, 12)})`,
    reviewedEditionRevision: to,
  };
}

/** 보기 그림은 공개 저장소에 지문 이름으로 올라가 있다. 바뀌면 올리기와 영수증이 먼저다. */
const publicUrls = (raw: RawLecture) => {
  const file = sourceSchema.parse(raw);
  return file.problems.flatMap((q) =>
    projectQuestion(file, q).publicAssets.map(([url]) => url),
  );
};

function main() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: { write: { type: "boolean", default: false } },
    strict: true,
    allowPositionals: false,
  });
  const reviewsPath = new URL("./reviews-20261213.json", import.meta.url);
  const reviews: Review[] = JSON.parse(readFileSync(reviewsPath, "utf8"));
  const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  const writes: [URL, string][] = [];
  const blocked: string[] = [];
  for (const id of middleLessonIds()) {
    const path = new URL(
      `../../lecture-pilot/checks/${id}.json`,
      import.meta.url,
    );
    const old: RawLecture = JSON.parse(readFileSync(path, "utf8"));
    const result = rebakeLecture(old);
    blocked.push(...result.blocked);
    if (!result.changed.length) continue;
    requireValid(
      isDeepStrictEqual(publicUrls(old), publicUrls(result.file)),
      `${id} 공개 보기 그림이 바뀝니다. 그림 올리기와 영수증 갱신이 먼저 필요합니다.`,
    );
    const at = reviews.findIndex((r) => r.lectureId === id);
    requireValid(at >= 0, `${id} 검수 기록이 없습니다.`);
    const { editionRevision } = result.file;
    reviews[at] = carryReview(
      reviews[at],
      old.editionRevision,
      editionRevision,
    );
    writes.push([path, json(result.file)]);
    console.log(
      `${id} · 그림 ${result.changed.length}장 · 판 ${old.editionRevision.slice(0, 12)} → ${editionRevision.slice(0, 12)}`,
    );
  }
  requireValid(
    !blocked.length,
    `이음 말고 다른 것도 달라진 그림이 있어 쓰지 않습니다. 다시 검수하세요. ${blocked.join(", ")}`,
  );
  if (values.write && writes.length) {
    writes.push([reviewsPath, json(reviews)]);
    for (const [path, text] of writes) writeFileSync(path, text);
    // 명부는 디스크의 원천을 다시 읽어 정본·그림·승인 대조를 모두 지난 뒤에만 쓴다.
    const batch = buildLectureBatch(parseReviews(reviews));
    writeFileSync(
      new URL("./textbook-manifest.json", import.meta.url),
      json(textbookManifest(batch)),
    );
  }
  const count =
    values.write && writes.length ? writes.length - 1 : writes.length;
  console.log(`${values.write ? "씀" : "드라이런"} · 바뀌는 강의 ${count}편`);
}

if (isDirectScript(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(
      "멈춤 · " +
        (error instanceof LoadError || error instanceof Error
          ? error.message
          : "원천과 도형 엔진을 확인하세요."),
    );
    process.exitCode = 1;
  }
}
