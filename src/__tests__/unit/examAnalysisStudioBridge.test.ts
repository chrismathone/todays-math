import { describe, expect, it } from "vitest";
import {
  examAnalysisStudioBridgeOpen,
  examPaperExtractionId,
  examPaperIdOfExtraction,
  examPaperStudioFiles,
} from "@/lib/exam-analysis/studioBridge";
import { documentIdSchema } from "@/contracts/privateWorkspace.contract";
import {
  EXAM_ANALYSIS_OPEN,
  type AccountAccess,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";

/**
 * 기출분석 ↔ 문제 추출 양방향(검토서 §6 A안 · 원장님 2026-12-07).
 * 화면 없이 정할 수 있는 규칙 — 두 메뉴가 다 켜졌나 · 시험지와 «추출한 자료»의 짝.
 */
describe("두 길이 서는 조건 — 계정의 실제 메뉴에 둘 다", () => {
  const account = (
    menus: WorkspaceMenu[],
    over: Partial<Pick<AccountAccess, "approvalStatus" | "isSuperAdmin">> = {},
  ) => ({
    approvalStatus: "approved" as AccountAccess["approvalStatus"],
    isSuperAdmin: false,
    menus,
    ...over,
  });

  it("연 뒤: 문제 추출과 기출분석이 둘 다 켜졌을 때만 열린다", () => {
    const open = true;
    expect(
      examAnalysisStudioBridgeOpen(account(["studio", "examAnalysis"]), open),
    ).toBe(true);
    expect(examAnalysisStudioBridgeOpen(account(["studio"]), open)).toBe(false);
    expect(examAnalysisStudioBridgeOpen(account(["examAnalysis"]), open)).toBe(
      false,
    );
    expect(examAnalysisStudioBridgeOpen(account([]), open)).toBe(false);
    expect(
      examAnalysisStudioBridgeOpen(
        account(["studio", "examAnalysis"], { approvalStatus: "pending" }),
        open,
      ),
    ).toBe(false);
  });

  it("🔴 연 뒤(EXAM_ANALYSIS_OPEN = true · 2026-12-13): 두 메뉴가 켜진 원장 · 강사도 열린다", () => {
    expect(EXAM_ANALYSIS_OPEN).toBe(true);
    expect(
      examAnalysisStudioBridgeOpen(account(["studio", "examAnalysis"])),
    ).toBe(true);
    expect(
      examAnalysisStudioBridgeOpen(
        account(["studio", "examAnalysis"], { isSuperAdmin: true }),
      ),
    ).toBe(true);
    // 최고관리자라도 «문제 추출»을 꺼 두었으면 닫힌다
    expect(
      examAnalysisStudioBridgeOpen(
        account(["examAnalysis"], { isSuperAdmin: true }),
      ),
    ).toBe(false);
  });
});

describe("시험지 ↔ 추출한 자료의 짝 — 마이그레이션 없이 자료 id 로", () => {
  const paperId = "cmb1x2y3z0000abcd1234efgh";

  it("시험지 id 하나에 자료 id 하나 — 같은 시험지를 다시 누르면 같은 자료다", () => {
    const id = examPaperExtractionId(paperId);
    expect(id).toBe(`exam-${paperId}`);
    expect(examPaperExtractionId(paperId)).toBe(id);
    expect(examPaperIdOfExtraction(id!)).toBe(paperId);
  });

  it("자료 id 는 내 시험지 자료 이름 규칙을 지난다(주소 `?extraction=` 도 같은 규칙)", () => {
    const id = examPaperExtractionId(paperId)!;
    expect(documentIdSchema.safeParse(id).success).toBe(true);
    expect(/^[A-Za-z0-9_-]{1,100}$/.test(id)).toBe(true);
  });

  it("새 자료의 무작위 id(UUID)와 겹칠 수 없다 — UUID 에는 `exam-` 머리가 없다", () => {
    expect(examPaperIdOfExtraction(crypto.randomUUID())).toBeNull();
    expect(examPaperIdOfExtraction("exam-")).toBeNull();
  });

  it("시험지 id 꼴이 아니면 짝을 짓지 않는다 — 주소 · 경로로 새는 글자를 막는다", () => {
    for (const bad of [
      "",
      "a/b",
      "../x",
      "x".repeat(100),
      "has space",
      "한글",
      "a-b",
    ])
      expect(examPaperExtractionId(bad)).toBeNull();
  });
});

describe("기출분석 → 문제 추출: 시험지 원본을 파일로", () => {
  it("파일 하나면 시험지 제목 그대로 · 여럿이면 (1)(2) — 확장자는 형식에서", async () => {
    const [pdf] = examPaperStudioFiles("가람중 2학년 2025 1학기 중간", [
      {
        blob: new Blob(["%PDF"], { type: "application/pdf" }),
        key: "exam-analysis/1-a.pdf",
      },
    ]);
    expect(pdf.name).toBe("가람중 2학년 2025 1학기 중간.pdf");
    expect(pdf.type).toBe("application/pdf");
    expect(await pdf.text()).toBe("%PDF");

    const photos = examPaperStudioFiles("가람중 중간", [
      {
        blob: new Blob(["1"], { type: "image/jpeg" }),
        key: "exam-analysis/1.jpg",
      },
      {
        blob: new Blob(["2"], { type: "image/png" }),
        key: "exam-analysis/2.png",
      },
      {
        blob: new Blob(["3"], { type: "image/webp" }),
        key: "exam-analysis/3.webp",
      },
    ]);
    expect(photos.map((f) => f.name)).toEqual([
      "가람중 중간 (1).jpg",
      "가람중 중간 (2).png",
      "가람중 중간 (3).webp",
    ]);
  });

  it("저장소가 형식을 안 알려 주면 키의 확장자로 정한다 — 문제 추출이 PDF 를 그림으로 열지 않게", () => {
    const [file] = examPaperStudioFiles("시험지", [
      { blob: new Blob(["%PDF"]), key: "exam-analysis/1712-abc.PDF" },
    ]);
    expect(file.name).toBe("시험지.pdf");
    expect(file.type).toBe("application/pdf");
  });

  it("파일 이름에 못 쓰는 글자와 빈 제목을 다룬다", () => {
    const [a] = examPaperStudioFiles('2025/1 "중간"  ', [
      { blob: new Blob(["x"], { type: "image/png" }), key: "k.png" },
    ]);
    expect(a.name).toBe("2025 1 중간.png");
    const [b] = examPaperStudioFiles("   ", [
      { blob: new Blob(["x"], { type: "image/png" }), key: "k.png" },
    ]);
    expect(b.name).toBe("기출 시험지.png");
    const [c] = examPaperStudioFiles("가".repeat(300), [
      { blob: new Blob(["x"], { type: "image/png" }), key: "k.png" },
    ]);
    expect(c.name.length).toBeLessThanOrEqual(124);
  });
});
