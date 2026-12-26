/**
 * 🔴 RED → 🟢 — 영어 «내 시험지» (D-148 · 2026-12-09 원장님 «내 시험지 화면을 수학/영어 통일»).
 *
 * 구현: src/components/english/EnglishStudio.tsx 가 수학과 같은 부품(`PrivateLibrary`)에 AI 제작 세트 줄을 넘긴다.
 * 시험 틀(`Harness`)에는 계정 저장소가 없어 세트 줄만 선다(계정 자료는 `PrivateLibrary.english.test.tsx`).
 *
 * 무엇을 잠그나
 * 1. 수학과 같은 머리 · 거르기 줄 · 표 — 학교 칩 · 시험 고르기 카드 · 따로 선 세트 목록은 없다.
 * 2. 모든 시험의 세트가 한 목록에 «AI 제작 세트»로 — 학교 · 시험 · 상태 · 문항 수.
 * 3. 학교 · 시험으로 좁히기는 거르기 줄의 «시험» 칸 · 이름 찾기 · «새로고침»(모든 시험을 다시 읽는다).
 * 4. 줄을 누르면 지금처럼 세트 편집 화면을 연다.
 * 5. [새 시험지]는 영어 «시험지 만들기»로.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ENGLISH_BANK_SHEET_PATHS } from "@/contracts/englishBankSheet.contract";
import { ENGLISH_MOCK_SETS } from "@/mocks/handlers/english";
import { server } from "@/mocks/server";

import {
  currentView,
  Harness,
  installDialogShim,
  makeLog,
} from "./EnglishStudio.harness";

beforeEach(() => {
  localStorage.clear();
  installDialogShim();
});
afterEach(() => {
  vi.restoreAllMocks();
});

function countSetReads() {
  let count = 0;
  const listener = ({ request }: { request: Request }) => {
    if (
      request.method === "GET" &&
      /\/api\/english\/exams\/[^/]+\/sets$/.test(new URL(request.url).pathname)
    )
      count += 1;
  };
  server.events.on("request:start", listener);
  return {
    value: () => count,
    off: () => server.events.removeListener("request:start", listener),
  };
}

const rowOf = (title: string) =>
  within(screen.getByRole("button", { name: `${title} 열기` }).closest("tr")!);

async function openLibrary(log = makeLog()) {
  render(<Harness log={log} initialView="english-library" />);
  await screen.findByRole("heading", { level: 1, name: "내 시험지" });
  await screen.findByRole("button", { name: "원문 복원 연습 열기" });
  return log;
}

describe("[EnglishLibrary] 내 시험지 — 수학과 같은 한 화면", () => {
  it("머리 · 거르기 줄 · 표가 수학과 같고, 옛 학교 칩 · 시험 고르기 · 세트 카드는 없다", async () => {
    await openLibrary();
    // 보조 문장은 없다(원장님 2026-12-26 «보조멘트 제거»)
    expect(
      screen.queryByText(
        "내 계정에 저장한 영어 시험지와 추출 자료를 어느 기기에서든 이어서 작업하세요.",
      ),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "새 시험지" })).toBeVisible();
    const bar = screen.getByRole("group", { name: "자료 거르기" });
    expect(
      within(bar)
        .getAllByRole("combobox")
        .map((select) => select.getAttribute("aria-label")),
    ).toEqual(["자료 종류", "시험", "태그", "보기 범위", "자료 정렬"]);
    expect(
      screen.queryByRole("region", { name: "학교와 시험 선택" }),
    ).toBeNull();
    expect(screen.queryByRole("list", { name: "문제 세트 목록" })).toBeNull();
    expect(
      screen.getByRole("table", { name: "저장한 자료 목록" }),
    ).toBeVisible();
  });

  it("모든 시험의 세트가 «AI 제작 세트» 줄로 — 학교 · 시험 · 상태 · 문항 수", async () => {
    await openLibrary();
    const first = rowOf("협력의 가치 · 외부지문 기본 훈련");
    expect(first.getByText("AI 제작 세트")).toBeVisible();
    expect(first.getByText("초안")).toBeVisible();
    expect(first.getAllByRole("cell")[3]).toHaveTextContent("3문항");
    expect(
      first.getByText(/^침산중학교 · 중3 · 2학기 중간고사 · /),
    ).toBeVisible();
    expect(rowOf("원문 복원 연습").getByText("검토 완료")).toBeVisible();
    expect(
      within(screen.getByRole("combobox", { name: "자료 종류" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toContain("AI 제작 세트 (2)");
  });

  it("«시험» 칸 · 이름 찾기로 좁힌다 — 학교로 묶인 시험을 고른다", async () => {
    await openLibrary();
    const exam = screen.getByRole("combobox", { name: "시험" });
    expect(
      within(exam)
        .getAllByRole("group")
        .map((group) => group.getAttribute("label")),
    ).toEqual(expect.arrayContaining(["침산중학교", "경명여자중학교"]));
    const other = within(exam)
      .getAllByRole("option")
      .find((option) => option.textContent?.endsWith("(0)"))!;
    fireEvent.change(exam, { target: { value: other.getAttribute("value") } });
    expect(
      await screen.findByRole("heading", {
        name: "조건에 맞는 자료가 없습니다",
      }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "검색 조건 초기화" }));
    fireEvent.change(
      screen.getByRole("searchbox", { name: "저장한 자료 검색" }),
      { target: { value: "원문" } },
    );
    expect(
      screen.getByRole("button", { name: "원문 복원 연습 열기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", {
        name: "협력의 가치 · 외부지문 기본 훈련 열기",
      }),
    ).toBeNull();
  });

  it("«새로고침»은 모든 시험의 세트를 다시 읽는다", async () => {
    const reads = countSetReads();
    await openLibrary();
    await waitFor(() => expect(reads.value()).toBeGreaterThanOrEqual(2));
    const before = reads.value();
    fireEvent.click(screen.getByRole("button", { name: "새로고침" }));
    await waitFor(() =>
      expect(reads.value()).toBeGreaterThanOrEqual(before + 2),
    );
    await screen.findByRole("button", { name: "원문 복원 연습 열기" });
    reads.off();
  });

  it("줄을 누르면 세트 편집 화면을 연다", async () => {
    await openLibrary();
    fireEvent.click(
      screen.getByRole("button", { name: "원문 복원 연습 열기" }),
    );
    expect(currentView()).toBe("english-library");
    expect(
      await screen.findByRole("textbox", { name: "세트 이름" }),
    ).toHaveValue("원문 복원 연습");
    expect(screen.getByText("1번 · 원문 복원")).toBeVisible();
  });

  it("세트 줄의 [시험지 만들기]는 그 세트를 미리 고른 «시험지 만들기»로 간다(원장님 2026-12-26)", async () => {
    server.use(
      http.get("/api/english/questions/scopes", () =>
        HttpResponse.json({
          data: {
            items: ENGLISH_MOCK_SETS.map((set) => ({
              id: set.id,
              label: set.title,
              group: "중3",
              detail: "2학기 중간고사",
              count: set.questionCount,
            })),
            total: ENGLISH_MOCK_SETS.length,
          },
        }),
      ),
      http.get(ENGLISH_BANK_SHEET_PATHS.scopes, () =>
        HttpResponse.json({ data: { items: [] } }),
      ),
    );
    await openLibrary();
    const [first, second] = ENGLISH_MOCK_SETS;
    fireEvent.click(
      screen.getByRole("button", { name: `${first!.title} 시험지 만들기` }),
    );
    expect(currentView()).toBe("english-questions");
    // 그 세트만, 세트의 문항 수만큼 골라져 있다 — 다른 세트도 더 고를 수 있다
    expect(
      await screen.findByRole("checkbox", { name: new RegExp(first!.title) }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: new RegExp(second!.title) }),
    ).not.toBeChecked();
    expect(screen.getByLabelText(`${first!.title} 구성 수`)).toHaveValue(
      first!.questionCount,
    );
  });

  it("[새 시험지]는 영어 «시험지 만들기»로 간다", async () => {
    await openLibrary();
    fireEvent.click(screen.getByRole("button", { name: "새 시험지" }));
    expect(currentView()).toBe("english-questions");
  });
});
