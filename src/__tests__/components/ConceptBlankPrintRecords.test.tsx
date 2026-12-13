import { it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import PrintRecordsApp from "@/components/concept-blank/records/PrintRecordsApp";
import type { PrintRecords } from "@/contracts/conceptBlankPrint.contract";
import { printSource } from "@/components/concept-blank/print/printSource";
const date = "2026-12-14T00:00:00.000Z",
  id = crypto.randomUUID();
const details: PrintRecords = {
  id,
  title: "합동과 대칭",
  teacher: "한여울",
  className: "솔빛반",
  createdAt: date,
  studentCount: 4,
  spareCount: 1,
  variants: false,
  rows: ["강하린", "나도윤", "박소율", "이가온", "최우주"].map((name, i) => ({
    name,
    ordinal: i === 4 ? null : i + 1,
    copy: i + 1,
    spare: i === 4,
    version: 1,
    record:
      i === 3
        ? null
        : {
            submissionId: crypto.randomUUID(),
            access: i === 1 ? "summary" : "full",
            printedSheetId: crypto.randomUUID(),
            sheetTitle: "합동과 대칭",
            ...(i === 4 ? {} : { studentLinkMethod: "assigned-qr" as const }),
            student: { name, id: crypto.randomUUID(), className: "솔빛반" },
            submittedAt: date,
            gradedAt: i === 2 ? null : date,
            state: i === 2 ? "capturing" : "graded",
            published: i !== 2,
            pages: {
              total: 2,
              saved: i === 2 ? 1 : 2,
              viewable: i === 1 ? 0 : 2,
            },
            verdicts: {
              correct: 8,
              partial: 1,
              incorrect: 0,
              review: i === 1 ? 1 : 0,
              ungraded: 0,
            },
          },
  })),
};
afterEach(() => vi.restoreAllMocks());
it("학생 순서·연결 방식과 미제출을 함께 표시하고 요약·지면·재인쇄 권한을 나눈다", async () => {
  vi.spyOn(printSource, "records").mockResolvedValue(details);
  render(<PrintRecordsApp batch={id} />);
  await screen.findByText("강하린");
  expect(screen.getAllByText("배정 QR")).toHaveLength(4);
  const row = (name: string) => within(screen.getByText(name).closest("tr")!);
  expect(row("최우주").getByText("여분")).toBeInTheDocument();
  expect(
    row("나도윤").getByRole("link", { name: /판정 보기/ }),
  ).toHaveAttribute("href", expect.stringContaining("summary="));
  expect(
    row("이가온").getByRole("link", { name: /지면 보기/ }),
  ).toHaveAttribute("href", expect.stringContaining("copy=4"));
  fireEvent.click(screen.getByRole("button", { name: "미제출" }));
  expect(screen.getByText("이가온")).toBeInTheDocument();
  expect(screen.queryByText("강하린")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "확인 필요" }));
  expect(screen.getByText("나도윤")).toBeInTheDocument();
});
it("최근 인쇄가 없으면 출제와 기존 제출 기록으로 연결한다", async () => {
  vi.spyOn(printSource, "history").mockResolvedValue({
    items: [],
    hasMore: false,
  });
  render(<PrintRecordsApp batch="recent" />);
  expect(
    await screen.findByText(/인쇄한 학생별 지면이 없습니다/),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "전체 제출 기록" })).toHaveAttribute(
    "href",
    "/concept-blank/records",
  );
});
