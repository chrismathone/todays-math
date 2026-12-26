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
import { server } from "@/mocks/server";
import {
  ENGLISH_MOCK_EXAMS,
  ENGLISH_MOCK_SETS,
} from "@/mocks/handlers/english";
import {
  englishViewMenu,
  isEnglishPanelView,
  isEnglishView,
} from "@/components/english/views";
import { bankUiItem } from "../fixtures/englishBankUi";
import { privateServer } from "../fixtures/privateCloud";
import { Harness, installDialogShim, makeLog } from "./EnglishStudio.harness";

const set = ENGLISH_MOCK_SETS[0]!;
const exam = ENGLISH_MOCK_EXAMS.find((exam) => exam.id === set.examId)!;
const item = bankUiItem(0, {
  setId: set.id,
  examId: set.examId,
  school: exam.school,
  grade: exam.grade,
  examTitle: exam.title,
  title: set.title,
  passage: set.passage,
  question: set.questions[0]!,
  status: set.status,
});
beforeEach(() => {
  localStorage.clear();
  installDialogShim();
  Element.prototype.scrollIntoView = vi.fn();
  server.use(
    // 메뉴로 들어가면 지문 문항 은행이다(`EnglishBankExamBuilder.test.tsx` 가 본다) — 여기서는 «내 시험지»의 세트에서 시작한다
    http.get(ENGLISH_BANK_SHEET_PATHS.scopes, () =>
      HttpResponse.json({ data: { items: [] } }),
    ),
    http.get("/api/english/questions/scopes", () =>
      HttpResponse.json({
        data: {
          items: [
            {
              id: item.setId,
              label: item.title,
              group: item.grade,
              detail: item.examTitle,
              count: 1,
            },
          ],
          total: 1,
        },
      }),
    ),
    http.post("/api/english/questions/compose", () =>
      HttpResponse.json({ data: [item] }),
    ),
  );
});
// «문항 검토 →»가 출력 화면을 미리 불러온다(`EnglishExamBuilder` `loadOutput` — 기다리지 않는다). 시험이 그 불러오기보다
// 먼저 끝나면 해체된 환경에서 모듈을 읽다 «EnvironmentTeardownError» 가 난다(부하가 큰 전체 시험에서 — 2026-10-21) —
// 같은 모듈을 끝까지 기다려 시험 안에서 마친다.
afterEach(async () => {
  await import("@/components/english/EnglishExamOutput");
});
it("목록의 401을 다시 확인해도 문항 검토에 담아 둔 문항이 남는다", async () => {
  render(<Harness initialView="english-library" log={makeLog()} />);
  await compose();
  server.use(
    http.get(
      "/api/english/exams/:id/materials",
      () =>
        HttpResponse.json(
          { error: { code: "UNAUTHORIZED", message: "로그인 확인" } },
          { status: 401 },
        ),
      { once: true },
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "학교 메뉴" }));
  await screen.findByText("로그인 확인이 필요합니다.");
  expect(screen.queryByRole("button", { name: "원본 세트 열기" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  await screen.findByRole("region", { name: "대비 문제 세트" });
  fireEvent.click(screen.getByRole("button", { name: "시험지 메뉴" }));
  expect(
    await screen.findByRole("button", { name: "원본 세트 열기" }),
  ).toBeVisible();
});
async function compose() {
  // 영어 «내 시험지»의 세트 줄 [시험지 만들기] — 그 세트가 미리 골라져 있다(원장님 2026-12-26)
  fireEvent.click(
    await screen.findByRole("button", { name: `${item.title} 시험지 만들기` }),
  );
  expect(
    await screen.findByRole("checkbox", { name: new RegExp(item.title) }),
  ).toBeChecked();
  fireEvent.change(screen.getByLabelText(`${item.title} 구성 수`), {
    target: { value: "1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "문항 검토 →" }));
  await screen.findByRole("button", { name: "원본 세트 열기" });
}
describe("English bank workspace integration", () => {
  it("uses the existing library permission and persists the tray across menu switches", async () => {
    expect(isEnglishView("english-questions")).toBe(true);
    expect(englishViewMenu("english-questions")).toBe("english-library");
    // 영어 «문제 추출»은 새 메뉴 값 없이 수학 «문제 추출»(studio)을 본다 — 영어 패널이 아니라 작업실 영어판이다
    expect(isEnglishView("english-studio")).toBe(true);
    expect(englishViewMenu("english-studio")).toBe("studio");
    expect(isEnglishPanelView("english-studio")).toBe(false);
    expect(isEnglishPanelView("english-questions")).toBe(true);
    render(
      <Harness
        initialView="english-library"
        log={makeLog()}
        allowedMenus={["english-library"]}
      />,
    );
    await compose();
    expect(screen.queryByRole("button", { name: "문제 제작" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "보관함 메뉴" }));
    await screen.findByRole("heading", { name: "내 시험지" });
    fireEvent.click(screen.getByRole("button", { name: "시험지 메뉴" }));
    expect(
      within(screen.getByRole("region", { name: "문항 검토" })).getByRole(
        "button",
        { name: "원본 세트 열기" },
      ),
    ).toBeVisible();
  });
  it("opens a question from a different exam with that question's actual exam", async () => {
    localStorage.setItem(
      "today-english-exam",
      ENGLISH_MOCK_EXAMS.find((x) => x.id !== set.examId)!.id,
    );
    render(<Harness initialView="english-library" log={makeLog()} />);
    await compose();
    fireEvent.click(
      await screen.findByRole("button", { name: "원본 세트 열기" }),
    );
    expect(
      await screen.findByRole("textbox", { name: "세트 이름" }),
    ).toHaveValue(set.title);
    expect(localStorage.getItem("today-english-exam")).toBe(set.examId);
  });
  it("shows an empty bank even before the first exam is registered", async () => {
    server.use(
      http.get("/api/english/exams", () => HttpResponse.json({ data: [] })),
    );
    render(<Harness initialView="english-questions" log={makeLog()} />);
    // 1단계 화면 그대로 — 시험이 없어도 은행에서 담을 수 있다.
    expect(
      await screen.findByRole("region", { name: "범위 고르기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "첫 시험을 등록해 주세요" }),
    ).toBeNull();
  });
});

/**
 * 원장님 2026-12-09 «저장되게 만든다» — 시험지 만들기는 계정 저장소가 있으면 수학 시험지처럼 고칠 때마다 계정에 저장하고,
 * 영어 «내 시험지»의 «시험지» 줄(셸의 `openSheetRequest`)로 그 시험지를 그 단계로 다시 연다.
 */
describe("시험지 만들기 — 계정 저장", () => {
  it("내 시험지는 시험 목록이 와도 계정 목록을 다시 읽지 않고, 자료는 학교 메뉴에서 읽는다", async () => {
    const reads = vi.fn();
    server.use(
      http.get("/api/library/documents", () => {
        reads();
        return HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );
    const materials = vi.fn();
    server.use(
      http.get("/api/english/exams/:id/materials", () => {
        materials();
        return HttpResponse.json({ data: [] });
      }),
    );
    render(
      <Harness
        initialView="english-library"
        log={makeLog()}
        storageScope="owner-a"
      />,
    );
    await screen.findByRole("button", { name: `${item.title} 시험지 만들기` });
    expect(reads).toHaveBeenCalledTimes(1);
    expect(materials).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "학교 메뉴" }));
    await waitFor(() => expect(materials).toHaveBeenCalledTimes(1));
  });

  it("영어 시험지 만들기는 학교 자료와 세트를 미리 읽지 않는다", async () => {
    const hidden = vi.fn();
    server.use(
      http.get("/api/english/exams/:id/:kind", ({ params }) => {
        hidden(params.kind);
        return HttpResponse.json({ data: [] });
      }),
    );
    render(<Harness initialView="english-questions" log={makeLog()} />);
    await screen.findByRole("region", { name: "범위 고르기" });
    expect(hidden.mock.calls).toEqual([]);
  });

  function libraryRoutes() {
    const cloud = privateServer();
    server.use(
      http.all("/api/library/*", async ({ request }) => {
        const url = new URL(request.url);
        const body =
          request.method === "GET" || request.method === "HEAD"
            ? undefined
            : await request.text();
        return cloud.transport(`${url.pathname}${url.search}`, {
          method: request.method,
          headers: request.headers,
          body,
        });
      }),
    );
    return cloud;
  }
  it("담으면 잠시 뒤 영어 시험지로 저장되고, 다시 열면 그 시험지가 저장한 단계로 선다", async () => {
    const cloud = libraryRoutes();
    const view = render(
      <Harness
        initialView="english-library"
        log={makeLog()}
        allowedMenus={["english-library"]}
        storageScope="owner-a"
      />,
    );
    await compose();
    const savedSheet = () =>
      [...cloud.documents.values()].find((doc) => doc.kind === "englishDraft");
    await waitFor(
      () => {
        expect(savedSheet()?.payload).toMatchObject({
          builder: "englishExam",
          workflow: { source: "bank", step: "review" },
        });
        expect((savedSheet()!.payload.problems as unknown[]).length).toBe(1);
      },
      { timeout: 3000 },
    );
    const saved = savedSheet()!;
    expect(saved.title).toBe("영어 시험지");
    view.unmount();

    const reopened = makeLog();
    render(
      <Harness
        initialView="english-questions"
        log={reopened}
        allowedMenus={["english-library"]}
        storageScope="owner-a"
        openSheetRequest={{ id: saved.id, version: 1, step: "review" }}
      />,
    );
    expect(
      await within(
        await screen.findByRole("region", { name: "문항 검토" }),
      ).findByRole("button", { name: "원본 세트 열기" }),
    ).toBeVisible();
    await waitFor(() =>
      expect(reopened.notices).toContainEqual({
        message: "저장한 시험지를 불러왔습니다.",
        tone: "status",
      }),
    );
  });

  it("계정 저장소가 없으면 전처럼 이 화면에만 둔다 — 계정에 보내지 않는다", async () => {
    const cloud = libraryRoutes();
    render(
      <Harness
        initialView="english-library"
        log={makeLog()}
        allowedMenus={["english-library"]}
      />,
    );
    await compose();
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(cloud.transport).not.toHaveBeenCalled();
  });
});
