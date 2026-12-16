import { describe, it, vi, expect } from "vitest";
import { loadLectureLinks } from "@/lib/concept/lectureLinks";
import { readableEditionSql } from "@/lib/textbook/access";
import type { TextbookSql } from "@/lib/textbook/server/sql";
import { fakeUnit } from "../helpers/conceptProduction";
import graphSource from "../../../scripts/lecture-pilot/checks/m1-4-3-graph.json";
import {
  projectQuestion,
  sourceSchema,
} from "../../../scripts/import/lectureChecks/projection";

const lecture = {
  id: "10000000-0000-4000-8000-000000000001",
  unitId: fakeUnit.id,
  sourceJobId: "lecture-pilot:m2-7-2",
};
const actor = {
  id: "30000000-0000-4000-8000-000000000001",
  name: "정하늬",
  branchId: null,
};
const q = (n: number, hash = "a".repeat(24)) => ({
  id: `40000000-0000-4000-8000-00000000000${n}`,
  unitId: lecture.unitId,
  externalId: `lecture:m2-7-2:${n}:${hash}`,
  questionNumber: n,
  content: `예시 발문 ${n}`,
  answer: "풀이와 정답은 보내지 않는다.",
});
const book = (n: number, number: number, page: string | null) => ({
  problemId: q(number).id,
  editionId: `50000000-0000-4000-8000-00000000000${n}`,
  bookId: `60000000-0000-4000-8000-00000000000${n === 1 ? 1 : 2}`,
  title: n === 1 ? "겨울 학기" : "삼각형 연습",
  label: `${n}판`,
  publishedAt: `2026-12-0${n}T01:00:00.000Z`,
  page,
});
function sqlRows(checks: unknown[], books: unknown[] = []) {
  const query = vi
    .fn()
    .mockResolvedValueOnce(checks)
    .mockResolvedValueOnce(books);
  return { query, sql: { query } as Pick<TextbookSql, "query"> };
}

describe("차시 판의 강의와 함께 풀기 · 실린 교재", () => {
  it("제작 작업이 없거나 승인된 연결이 없으면 교재와 권한을 조회하지 않는다", async () => {
    const getActor = vi.fn(),
      { sql, query } = sqlRows([]);
    expect(
      (
        await loadLectureLinks(
          [
            { ...lecture, sourceJobId: "옛 방식" },
            { ...lecture, sourceJobId: "lecture-pilot:../" },
          ],
          getActor,
          sql,
        )
      ).size,
    ).toBe(0);
    expect(query).not.toHaveBeenCalled();
    expect((await loadLectureLinks([lecture], getActor, sql)).size).toBe(0);
    expect(getActor).not.toHaveBeenCalled();
    expect(query).toHaveBeenCalledTimes(1);
  });
  it("같은 차시·강의의 승인된 발문만 번호 순으로 보내고 교재 메뉴가 없으면 책을 읽지 않는다", async () => {
    const { sql, query } = sqlRows([
      q(2),
      { ...q(3), externalId: "lecture:m2-7-21:3" },
      { ...q(4), unitId: lecture.id },
      q(1),
    ]);
    const links = await loadLectureLinks([lecture], async () => null, sql);
    expect(links.get(lecture.id)).toEqual({
      checks: [
        { number: 1, content: "예시 발문 1" },
        { number: 2, content: "예시 발문 2" },
      ],
    });
    expect(query).toHaveBeenCalledTimes(1);
    const [text, params] = query.mock.calls[0]!;
    expect(text).toContain("review_status");
    expect(text).toContain("'approved'");
    expect(text).toContain("direct_use_allowed");
    expect(text).not.toContain("m2-7-2");
    expect(JSON.parse(params[0])).toEqual([
      { unitId: lecture.unitId, lectureId: "m2-7-2" },
    ]);
  });
  it("교재의 안전 검사를 통과한 발문 그림만 반환하고 잘못된 그림도 발문은 보존한다", async () => {
    const figureSvg =
      '<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L10 10" /></svg>';
    const { sql, query } = sqlRows([
      { ...q(1), figureSvg },
      { ...q(2), figureSvg: "<svg><script>invalid</script></svg>" },
    ]);
    const links = await loadLectureLinks([lecture], undefined, sql);
    expect(links.get(lecture.id)?.checks).toEqual([
      { number: 1, content: "예시 발문 1", figureSvg },
      { number: 2, content: "예시 발문 2" },
    ]);
    expect(query.mock.calls[0]?.[0]).toContain('p."figure_svg"');
  });
  it("같은 판의 은행 갱신 전후에 그래프와 보기의 짝을 똑같이 보낸다", async () => {
    const source = sourceSchema.parse(graphSource);
    const target = { ...lecture, sourceJobId: source.video.registrationJobId };
    const question = source.problems[1];
    const before = projectQuestion(source, question, true).row;
    const after = projectQuestion(source, question).row;
    for (const row of [before, after]) {
      const { sql } = sqlRows([
        { ...q(2), externalId: row.external_id, content: row.content },
      ]);
      const links = await loadLectureLinks([target], undefined, sql);
      expect(links.get(target.id)?.checks).toEqual([
        {
          number: 2,
          content: after.content,
          figureUrls: after.figure_urls,
          figureSourceMm: after.figure_source_mm,
        },
      ]);
    }
  });
  it("발행본을 최신순으로 묶고 한 권의 여러 판·여러 쪽을 보존한다", async () => {
    const { sql, query } = sqlRows(
      [q(2), q(1)],
      [
        book(1, 1, null),
        book(2, 1, "14"),
        book(3, 2, "065"),
        book(3, 1, "064"),
        book(3, 2, "065"),
      ],
    );
    const links = await loadLectureLinks([lecture], async () => actor, sql);
    const books = links.get(lecture.id)?.books;
    expect(books?.map((b) => [b.label, b.pages])).toEqual([
      ["3판", ["064", "065"]],
      ["2판", ["14"]],
      ["1판", []],
    ]);
    expect(books?.[0]?.placements).toEqual([
      { page: "064", numbers: [1] },
      { page: "065", numbers: [2] },
    ]);
    expect(new Set(books?.map((b) => b.bookId)).size).toBe(2);
    expect(books?.[0]).not.toHaveProperty("problemId");
    const [text, params] = query.mock.calls[1]!;
    expect(text).toContain(readableEditionSql("$1", "$2"));
    expect(text).toContain("textbook_item");
    expect(text).toContain("textbook_problem_snapshot");
    expect(text).toContain("e.\"status\" = 'published'");
    expect(text).toContain("archived_at");
    expect(params.slice(0, 2)).toEqual([actor.id, null]);
    expect(JSON.parse(params[2]).sort()).toEqual([q(1).id, q(2).id]);
  });
  it("같은 강의의 서로 다른 수록 판·중복 번호를 임의로 섞지 않는다", async () => {
    for (const checks of [
      [q(1), q(2, "b".repeat(24))],
      [q(1), q(1)],
      [{ ...q(1), questionNumber: 2 }],
    ]) {
      const { sql, query } = sqlRows(checks);
      expect(
        (await loadLectureLinks([lecture], async () => actor, sql)).size,
      ).toBe(0);
      expect(query).toHaveBeenCalledTimes(1);
    }
  });
});
