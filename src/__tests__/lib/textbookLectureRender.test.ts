// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  projectQuestion,
  sourceSchema,
} from "../../../scripts/import/lectureChecks/projection";
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import {
  blockWidthMm,
  paginateTextbookSections,
} from "@/lib/textbook/layout/paginate";
import { createTextbookRenderModel } from "@/lib/textbook/render/model";
import {
  measurementHtml,
  renderPageHtml,
  type RenderResources,
} from "@/lib/textbook/render/html";
import {
  createSolutionsBook,
  measureSolutionsHtml,
} from "@/lib/textbook/render/solutions";
import { reservePublish } from "@/lib/textbook/publish/reserve";
import {
  lectureWorld,
  lectureSource,
  type LectureWorld,
} from "../helpers/textbookLectureChecks";
import {
  fakePublishDeps,
  insertBankProblem,
} from "../helpers/textbookServerWorld";
import { fakeHash } from "../helpers/textbookPglite";
import { ITEMS } from "@/app/dev/print-check/items";

const similar = "m2-6-2-similar-triangles",
  coordinate = "m1-4-1-coordinate";
const frequency = "m1-8-3-frequency-table",
  numberLine = "m2-2-2-solve";
const graph = "m1-4-3-graph",
  single = "m1-1-2-factorization",
  prime = "m1-1-1-prime-power";
let w: LectureWorld;
const resources: RenderResources = {
  assetUrl: (id) => "/그림/" + id,
  qrDataUrl: (id) => "/코드/" + id,
};
beforeAll(async () => {
  w = await lectureWorld();
  for (const id of [
    coordinate,
    similar,
    frequency,
    numberLine,
    graph,
    single,
    prime,
  ])
    await w.post(id);
  await insertBankProblem(w.pg, w.unit(similar).unitId);
  vi.stubEnv("TEXTBOOK_LECTURE_CHECKS", "on");
}, 120_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await w?.pg.close();
});
async function draft(id: string) {
  const { editionId, exchange } = await w.make(
    id,
    id === similar ? ["practice"] : ["unitIntro"],
  );
  const requestId = randomUUID();
  await reservePublish(
    w.db,
    w.actor,
    editionId,
    { requestId, expectedRevision: exchange.edition.revision },
    fakeHash(requestId),
    fakePublishDeps(),
  );
  return w.read(editionId);
}
function render(
  exchange: TextbookExchange,
  variant: "student" | "teacher",
  split = false,
) {
  const model = createTextbookRenderModel(exchange, variant);
  const sizes = model.sections.flatMap((s) =>
    s.blocks.map((b) => ({
      blockId: b.id,
      widthMm: blockWidthMm(model.config, b),
      heightMm:
        b.kind !== "problem"
          ? 16
          : split
            ? b.lectureCheck?.ordinal === 1
              ? 188
              : 65
            : 36,
      continuedHeightMm: 115,
    })),
  );
  const { pages, pageMap } = paginateTextbookSections(
    model.sections,
    sizes,
    model.config,
  );
  const html = pages.map((p) => renderPageHtml(p, model, resources, pages));
  const book = createSolutionsBook(
    exchange,
    [{ sectionIndices: model.sections.map((_, i) => i), pages }],
    resources,
  );
  return {
    html,
    pages,
    pageMap,
    model,
    book,
    solution: measureSolutionsHtml(book),
  };
}

describe("청록 머리 띠와 세 지면", () => {
  it("실물 출력 검수 목록에서 아홉 가지 판정 조건을 찾을 수 있다", () => {
    const checks = ITEMS.filter((i) =>
      i.id.startsWith("textbook-lecture-check-"),
    );
    expect(new Set(checks.map((i) => i.id)).size).toBe(9);
    expect(
      checks.every(
        (i) =>
          i.needs &&
          i.look &&
          i.evidence.length &&
          ["대기", "통과"].includes(i.status),
      ),
    ).toBe(true);
  });
  it("한 상자와 머리 오른쪽 영상 한 개, 칠판 번호와 일반 문항 묶음을 같은 쪽에 놓는다", async () => {
    const exchange = await draft(similar);
    const { html, solution, book } = render(exchange, "student");
    const content = html.find((h) => h.includes("강의와 함께 풀기"))!;
    expect(content.match(/tb-lecture-head"/g)).toHaveLength(1);
    expect(content).toContain("찍으면 이 문제를 풀어 주는 강의가 열립니다.");
    expect(content).toContain("6분 36초");
    expect(content).toContain("width:53mm");
    expect(content.match(/data-qr-id=/g)).toHaveLength(2);
    expect(content.match(/class="tb-lecture-number">[123]\./g)).toHaveLength(3);
    expect(content.indexOf("일반 문항")).toBeGreaterThan(
      content.indexOf('class="tb-lecture-number">3.'),
    );
    expect(solution).toContain("빠른 정답표");
    expect(solution).toContain("강의와 함께 풀기");
    expect(solution).not.toContain("data-qr-id");
    expect(book.lessons[0].rows.slice(0, 3).map((r) => r.wide)).toEqual([
      false,
      false,
      true,
    ]);
  });
  it("이어지는 쪽은 계속 머리 높이를 다시 재고 영상은 반복하지 않는다", async () => {
    const e = await draft(frequency);
    const { model, html, pageMap, pages } = render(e, "student", true);
    const [first, next] = html.filter((h) => h.includes("강의와 함께 풀기"));
    expect(first).toContain("<sup>이상</sup>");
    expect(first.match(/data-material="table-1"/g)).toHaveLength(1);
    expect(first.match(/data-qr-id=/g)).toHaveLength(1);
    expect(next).toContain("계속");
    expect(next).not.toContain("data-qr-id");
    expect(pageMap[0].physicalPageIndex).toBe(pageMap[1].physicalPageIndex - 1);
    expect(pageMap[1].physicalPageIndex).toBe(pageMap[2].physicalPageIndex);
    expect(pages.at(-1)?.blocks.find((b) => b.itemId)).toMatchObject({
      continuation: true,
      heightMm: 115,
    });
    expect(measurementHtml(model, resources)).toContain(
      "data-lecture-continuation",
    );
    expect(html.join("").match(/tb-lecture-work-line"/g)).toHaveLength(3);
  });
  it("학생용과 교사용에서 같은 표를 쪽마다 한 번만 싣고 «계속» 아래에 다시 놓는다", async () => {
    const exchange = await draft(frequency);
    const tables = (page: string) =>
      page.match(/<table\b[\s\S]*?<\/table>/g) ?? [];
    for (const variant of ["student", "teacher"] as const) {
      const together = render(exchange, variant).html.join("");
      const original = tables(together);
      expect(original).toHaveLength(1);
      expect(original[0]).toContain("통학 시간(분)");
      expect(original[0]).toContain("<sup>미만</sup>");
      const split = render(exchange, variant, true).html.filter((page) =>
        page.includes("강의와 함께 풀기"),
      );
      expect(split).toHaveLength(2);
      const [first, next] = split;
      expect(tables(first)).toEqual(original);
      expect(tables(next)).toEqual(original);
      expect(next.match(/data-material="table-1"/g)).toHaveLength(1);
      const continued = next.indexOf("계속");
      const table = next.indexOf(original[0]!);
      const second = next.indexOf('class="tb-lecture-number">2.');
      expect(continued).toBeGreaterThanOrEqual(0);
      expect(table).toBeGreaterThan(continued);
      expect(second).toBeGreaterThan(table);
      expect(next.indexOf('class="tb-lecture-number">3.')).toBeGreaterThan(
        second,
      );
      const text = next.replace(/<[^>]*>|\s+/g, "");
      expect(text).not.toMatch(/표를함께보세요|앞쪽의?(?:통학시간)?표/);
    }
  });
  it("빈 좌표평면 위에는 교사용 겹침층만 놓고 별책에 완성 그림만 쓴다", async () => {
    const e = await draft(coordinate);
    const check = e.snapshots[0].payload.lectureCheck!;
    const student = render(e, "student");
    const teacher = render(e, "teacher");
    expect(student.pageMap).toEqual(teacher.pageMap);
    expect(student.html.join("")).toContain("width:56mm");
    expect(student.html.join("")).not.toContain(check.teacherOverlay!.assetId);
    expect(student.html.join("")).not.toContain(check.answerFigures[0].assetId);
    expect(teacher.html.join("")).toContain(check.teacherOverlay!.assetId);
    expect(teacher.html.join("")).not.toContain(check.answerFigures[0].assetId);
    expect(teacher.html.join("")).toContain("tb-teacher-answer");
    expect(teacher.solution).toContain(check.answerFigures[0].assetId);
    expect(teacher.solution).not.toContain(check.teacherOverlay!.assetId);
  });
  it("수직선 완성 그림은 교사용 풀이 칸에만 두고 공통 지시는 한 번만 그린다", async () => {
    const e = await draft(numberLine);
    const answer = e.snapshots[0].payload.lectureCheck!.answerFigures[0];
    const student = render(e, "student").html.join("");
    expect(student).not.toContain(answer.assetId);
    expect(student.match(/다음 일차부등식을 푸시오/g)).toHaveLength(1);
    expect(render(e, "teacher").html.join("")).toContain(answer.assetId);
  });
  it("보기 6장과 발문 그림은 원천의 짝대로 보이고 번호 없는 칠판에는 번호를 만들지 않는다", async () => {
    const e = await draft(graph);
    const html = render(e, "student").html.join("");
    expect(html.match(/data-lecture-choice=/g)).toHaveLength(6);
    expect(html.match(/<legend>〈보기〉<\/legend>/g)).toHaveLength(2);
    for (const snapshot of e.snapshots.filter(
      (s) => s.payload.lectureCheck?.choicePresentation === "box",
    )) {
      const choices = snapshot.payload.lectureCheck!.choices;
      choices.forEach((choice, i) => {
        expect(html).toContain(
          `<span data-lecture-choice="${i + 1}">${choice.label} <img data-textbook-image src="/그림/${choice.figureAssetId}"`,
        );
      });
    }
    for (const { assetId } of e.assets)
      expect(html.split(assetId)).toHaveLength(2);
    const lone = await draft(single);
    const { html: one } = render(lone, "student");
    expect(one.join("")).not.toContain("tb-lecture-number");
  });
  it("번호를 붙인 보기는 교재와 별책 정답표 및 풀이에도 같은 번호를 쓴다", async () => {
    const file = sourceSchema.parse(lectureSource(prime));
    const before = projectQuestion(file, file.problems[0], true).row;
    const after = projectQuestion(file, file.problems[0]).row;
    const setStock = (row: typeof before) =>
      w.db.execute(
        "UPDATE problem SET content=$1, answer=$2, solution=$3 WHERE external_id=$4",
        [row.content, row.answer, row.solution, row.external_id],
      );
    await setStock(before);
    try {
      const e = await draft(prime);
      const { html, solution } = render(e, "teacher");
      expect(html.join("")).toContain('data-lecture-choice="6">⑥ 39');
      expect(html.join("")).toContain("③, ⑤");
      expect(solution).toContain("③, ⑤");
      expect(solution).toContain("③ 13과 ⑤ 29");
    } finally {
      await setStock(after);
    }
  });
});
