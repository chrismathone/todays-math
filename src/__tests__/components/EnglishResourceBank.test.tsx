import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EnglishResourceBank, {
  type EnglishResourceBankProps,
} from "@/components/english/bank/EnglishResourceBank";
import { englishListeningFixture } from "@/mocks/englishListeningFixture";
import {
  englishPassageDetailSchema,
  type EnglishBankMakerSeed,
  type EnglishPassageDetail,
} from "@/contracts/englishBank.contract";

const passageId = "a0000000-0000-4000-8000-000000000001";
const secondId = "a0000000-0000-4000-8000-000000000002";
const examId = "b0000000-0000-4000-8000-000000000001";
const setId = "c0000000-0000-4000-8000-000000000001";
const userId = "d0000000-0000-4000-8000-000000000001";
const timestamp = "2026-10-03T00:00:00.000Z";
const exactText =
  "  Small changes help a school garden grow.\nWe learn together.  ";
const hash = "a".repeat(64);
const exam = {
  id: examId,
  school: "테스트 중학교",
  grade: "중2",
  title: "2학기 중간",
  examDate: null,
  types: [],
  materialCount: 1,
  setCount: 1,
  reviewedCount: 0,
  createdAt: timestamp,
  updatedAt: timestamp,
};
function passage(
  overrides: Partial<EnglishPassageDetail> = {},
): EnglishPassageDetail {
  return englishPassageDetailSchema.parse({
    id: passageId,
    title: "학교 텃밭",
    grade: "중2",
    source: { label: "직접 작성", url: null },
    text: exactText,
    textLength: exactText.length,
    revision: 1,
    textRevision: 1,
    snapshotHash: hash,
    rights: {
      status: "unconfirmed",
      basis: "",
      allowedUses: [],
      confirmedBy: null,
      confirmedAt: null,
    },
    archivedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    importedFrom: null,
    usages: [],
    ...overrides,
  });
}
function summary(item: EnglishPassageDetail) {
  const {
    text: _text,
    importedFrom: _importedFrom,
    usages: _usages,
    ...rest
  } = item;
  void _text;
  void _importedFrom;
  void _usages;
  return rest;
}
const confirmed = {
  status: "confirmed" as const,
  basis: "교사 직접 작성",
  allowedUses: ["generation_input" as const],
  confirmedBy: userId,
  confirmedAt: timestamp,
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
const paged = (data: unknown[], nextCursor: string | null = null) =>
  json({ data, meta: { nextCursor } });
type RequestHandler = (
  url: URL,
  init: RequestInit,
) => Response | Promise<Response> | undefined;
function installFetch(handler: RequestHandler) {
  const mock = vi.fn(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = new URL(String(input), "http://localhost");
      const custom = handler(url, init);
      if (custom !== undefined) return await custom;
      if (url.pathname === "/api/english/passages") return paged([]);
      if (url.pathname === "/api/english/exams") return json({ data: [exam] });
      throw new Error(`Unexpected ${init.method ?? "GET"} ${url.pathname}`);
    },
  );
  vi.stubGlobal("fetch", mock);
  return mock;
}
function props(
  overrides: Partial<EnglishResourceBankProps> = {},
): EnglishResourceBankProps {
  return {
    allowedMenus: [
      "english-bank",
      "english-maker",
      "english-school",
      "english-library",
      "english-listening",
    ],
    onUsePassage: vi.fn(),
    onOpenListening: vi.fn(),
    onOpenSet: vi.fn(),
    ...overrides,
  };
}
async function openPassage(title = "학교 텃밭") {
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(title) }),
  );
  await screen.findByRole("heading", { name: title });
}
function change(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label, { exact: true }), {
    target: { value },
  });
}
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value() {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value() {
      this.removeAttribute("open");
    },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("English resource bank", () => {
  it("registers exact original, separately confirms rights, opens the maker without an exam and permits atomic shell handoff", async () => {
    let current: EnglishPassageDetail | null = null;
    const writes: { path: string; body: Record<string, unknown> }[] = [];
    const fetcher = installFetch((url, init) => {
      if (init.method === "POST") {
        const body = JSON.parse(String(init.body));
        writes.push({ path: url.pathname, body });
        if (url.pathname.endsWith("/rights")) {
          current = passage({
            ...current!,
            revision: 2,
            rights: {
              ...confirmed,
              basis: body.basis,
              allowedUses: body.allowedUses,
            },
          });
          return json({ data: current });
        }
        if (url.pathname.endsWith("/prepare"))
          return json({
            data: {
              requestId: secondId,
              path: body.path,
              passageRef: { passageId, textRevision: 1, snapshotHash: hash },
              title: current!.title,
              text: current!.text,
            },
          });
        current = passage({
          title: body.title,
          text: body.text,
          grade: body.grade,
          source: body.source,
          textLength: String(body.text).length,
        });
        return json(
          {
            data: current,
            meta: { replayed: false, duplicateIds: [secondId] },
          },
          201,
        );
      }
      if (url.pathname === "/api/english/passages")
        return paged(current ? [summary(current)] : []);
      if (url.pathname === `/api/english/passages/${passageId}`)
        return json({ data: current });
    });
    const onUsePassage = vi.fn((_seed: EnglishBankMakerSeed) => {
      void _seed;
      expect(
        window.dispatchEvent(
          new Event("english-bank-before-leave", { cancelable: true }),
        ),
      ).toBe(true);
    });
    render(<EnglishResourceBank {...props({ onUsePassage })} />);
    await screen.findByRole("heading", { name: "자료가 없습니다" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("이 페이지 0개");
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/exams")),
    ).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "지문 등록" }));
    change("지문 제목", "학교 텃밭");
    change("원문", exactText);
    change("출처 이름", "직접 작성");
    fireEvent.click(screen.getByRole("button", { name: "지문 저장" }));
    await screen.findByRole("heading", { name: "학교 텃밭" });
    expect(writes[0].body.text).toBe(exactText);
    expect(writes[0].body).not.toHaveProperty("examId");
    expect(writes[0].body).not.toHaveProperty("rights");
    expect(
      screen.getByRole("button", { name: "중복 후보 1 열기" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "이용 근거 확인" }));
    change("이용 근거", "교사 직접 작성");
    fireEvent.click(
      screen.getByRole("checkbox", { name: "문제 제작 입력에 사용할 수 있음" }),
    );
    expect(
      screen.getByRole("checkbox", { name: "외부 모델에 전송할 수 있음" }),
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "이용 근거 저장" }));
    await screen.findByRole("heading", { name: "학교 텃밭" });
    // 외부 모델 전송을 확인하지 않았으므로 원문 복원으로 연다 — 시험은 저장할 때 고른다.
    expect(
      screen.getByText("외부 모델 전송이 미확인이라 원문 복원으로 엽니다."),
    ).toBeVisible();
    expect(screen.queryByText(/ChatGPT/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "이 지문으로 만들기" }));
    await waitFor(() => expect(onUsePassage).toHaveBeenCalledTimes(1));
    expect(onUsePassage.mock.calls[0][0]).toMatchObject({
      path: "cloze",
      text: exactText,
    });
    expect(
      writes.find((request) => request.path.endsWith("/rights"))?.body
        .allowedUses,
    ).toEqual(["generation_input"]);
    expect(
      writes.find((request) => request.path.endsWith("/prepare"))?.body,
    ).toEqual({ path: "cloze", textRevision: 1 });
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/exams")),
    ).toBe(false);
  });

  it("does not query listening, exams or sources for bank-only access; denied bank issues no request", async () => {
    const fetcher = installFetch(() => undefined);
    const view = render(
      <EnglishResourceBank {...props({ allowedMenus: ["english-bank"] })} />,
    );
    await screen.findByRole("heading", { name: "자료가 없습니다" });
    expect(
      screen.queryByRole("button", { name: "듣기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "기존 자료 가져오기" }),
    ).not.toBeInTheDocument();
    expect(
      fetcher.mock.calls.every(([url]) =>
        String(url).startsWith("/api/english/passages"),
      ),
    ).toBe(true);
    fetcher.mockClear();
    view.rerender(
      <EnglishResourceBank
        {...props({ allowedMenus: ["english-listening"] })}
      />,
    );
    expect(screen.getByText(/자료함을 이용할 권한이 없습니다/)).toBeVisible();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects oversized text without truncation and preserves a TXT draft", async () => {
    const fetcher = installFetch(() => undefined);
    render(
      <EnglishResourceBank {...props({ allowedMenus: ["english-bank"] })} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "지문 등록" }));
    change("지문 제목", "긴 글");
    change("원문", "x".repeat(30_001));
    fireEvent.click(screen.getByRole("button", { name: "지문 저장" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("1~30,000자");
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue(
      "x".repeat(30_001),
    );
    expect(fetcher.mock.calls.some(([, init]) => init?.method === "POST")).toBe(
      false,
    );
    change("원문", "keep this draft");
    const file = new File(["too long"], "original.txt", { type: "text/plain" });
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => new TextEncoder().encode("x".repeat(30_001)).buffer,
    });
    fireEvent.change(screen.getByLabelText("TXT에서 읽기"), {
      target: { files: [file] },
    });
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "원문을 자르지 않았습니다",
      ),
    );
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue(
      "keep this draft",
    );
  });

  it.each([18_001, 24_001])(
    "enforces creation limits for %i characters",
    async (length) => {
      const item = passage({
        text: "x".repeat(length),
        textLength: length,
        rights: confirmed,
      });
      installFetch((url) =>
        url.pathname.endsWith(passageId)
          ? json({ data: item })
          : url.pathname === "/api/english/passages"
            ? paged([summary(item)])
            : undefined,
      );
      render(<EnglishResourceBank {...props()} />);
      await openPassage();
      if (length > 24_000) {
        expect(
          screen.getByText(/24,000자 초과 지문은 보관·열람 전용/),
        ).toBeVisible();
        expect(
          screen.queryByRole("button", { name: "이 지문으로 만들기" }),
        ).not.toBeInTheDocument();
      } else {
        expect(
          screen.getByText(/18,000자 초과 지문은 원문 복원으로만/),
        ).toBeVisible();
        expect(
          screen.getByRole("button", { name: "이 지문으로 만들기" }),
        ).toBeEnabled();
      }
    },
  );

  it("retains CAS-conflicted edits and confirms before explicitly reloading current revision", async () => {
    let current = passage();
    const fetcher = installFetch((url, init) => {
      if (init.method === "PATCH") {
        current = passage({ revision: 2, title: "다른 창의 변경" });
        return json(
          {
            error: {
              code: "CONFLICT",
              message: "다른 곳에서 수정한 지문입니다.",
            },
          },
          409,
        );
      }
      if (url.pathname.endsWith(passageId)) return json({ data: current });
      if (url.pathname === "/api/english/passages")
        return paged([summary(current)]);
    });
    render(<EnglishResourceBank {...props()} />);
    await openPassage();
    fireEvent.click(screen.getByRole("button", { name: "원문 편집" }));
    change("원문", "my changed text");
    fireEvent.click(screen.getByRole("button", { name: "지문 저장" }));
    await screen.findByText("다른 곳에서 수정한 지문입니다.");
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue(
      "my changed text",
    );
    const patch = fetcher.mock.calls.find(
      ([, init]) => init?.method === "PATCH",
    );
    expect(JSON.parse(String(patch?.[1]?.body)).revision).toBe(1);
    fireEvent.click(
      screen.getByRole("button", { name: "최신 원문 다시 열기" }),
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "취소" }));
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue(
      "my changed text",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "최신 원문 다시 열기" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "버리고 이동",
      }),
    );
    await screen.findByRole("heading", { name: "다른 창의 변경" });
  });

  it("keeps drafts through inactive state and search refresh, and handles in-bank discard and shell cancel", async () => {
    installFetch(() => undefined);
    const initialProps = props();
    const view = render(<EnglishResourceBank {...initialProps} />);
    fireEvent.click(screen.getByRole("button", { name: "지문 등록" }));
    change("지문 제목", "내 초안");
    change("원문", exactText);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    expect(
      window.dispatchEvent(
        new Event("english-bank-before-leave", { cancelable: true }),
      ),
    ).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    view.rerender(<EnglishResourceBank {...initialProps} active={false} />);
    view.rerender(<EnglishResourceBank {...initialProps} active />);
    change("제목·원문 검색", "garden");
    fireEvent.click(screen.getByRole("button", { name: "검색" }));
    await screen.findByText(/조건에 맞는 지문이 없습니다/);
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue(
      exactText,
    );
    fireEvent.click(screen.getByRole("button", { name: "지문 등록" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "버리고 이동",
      }),
    );
    expect(screen.getByLabelText("원문", { exact: true })).toHaveValue("");
  });

  it("aborts stale detail requests and does not show the late response for another selection", async () => {
    const first = passage();
    const second = passage({
      id: secondId,
      title: "두 번째 원문",
      text: "Second original.",
      textLength: 16,
    });
    let resolveFirst!: (value: Response) => void;
    let firstSignal: AbortSignal | null | undefined;
    installFetch((url, init) => {
      if (url.pathname === "/api/english/passages")
        return paged([summary(first), summary(second)]);
      if (url.pathname.endsWith(passageId)) {
        firstSignal = init.signal;
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      if (url.pathname.endsWith(secondId)) return json({ data: second });
    });
    render(<EnglishResourceBank {...props()} />);
    fireEvent.click(await screen.findByRole("button", { name: /학교 텃밭/ }));
    await waitFor(() => expect(firstSignal).toBeDefined());
    fireEvent.click(screen.getByRole("button", { name: /두 번째 원문/ }));
    await screen.findByRole("heading", { name: "두 번째 원문" });
    expect(firstSignal?.aborted).toBe(true);
    await act(async () => {
      resolveFirst(json({ data: first }));
    });
    expect(
      screen.queryByRole("heading", { name: "학교 텃밭" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "두 번째 원문" })).toBeVisible();
  });

  it("refreshes the saved detail and archives without losing historical usage", async () => {
    const usage = {
      setId,
      examId,
      title: "기존 세트",
      textRevision: 1,
      snapshotHash: hash,
      sourceSnapshot: { label: "과거 출처", url: null },
      textSnapshot: exactText,
      createdAt: timestamp,
    };
    let current = passage({ usages: [usage] });
    installFetch((url, init) => {
      if (init.method === "PATCH") {
        current = passage({ ...current, title: "저장한 제목", revision: 2 });
        return json({ data: current });
      }
      if (init.method === "DELETE") {
        expect(JSON.parse(String(init.body))).toEqual({ revision: 3 });
        current = passage({ ...current, archivedAt: timestamp, revision: 4 });
        return json({ data: current });
      }
      if (url.pathname.endsWith(passageId)) return json({ data: current });
      if (url.pathname === "/api/english/passages")
        return paged([summary(current)]);
    });
    const onOpenSet = vi.fn();
    render(<EnglishResourceBank {...props({ onOpenSet })} />);
    await openPassage();
    fireEvent.click(screen.getByRole("button", { name: "원문 편집" }));
    change("지문 제목", "저장한 제목");
    fireEvent.click(screen.getByRole("button", { name: "지문 저장" }));
    await screen.findByRole("heading", { name: "저장한 제목" });
    current = passage({ ...current, title: "서버 최신 제목", revision: 3 });
    // 저장 뒤 목록을 다시 읽는 동안에는 단추가 없다
    fireEvent.click(
      await screen.findByRole("button", { name: "목록 새로고침" }),
    );
    await screen.findByRole("heading", { name: "서버 최신 제목" });
    fireEvent.click(screen.getByRole("button", { name: "보관 해제" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "보관 해제",
      }),
    );
    await screen.findByText(/보관 해제한 지문입니다/);
    fireEvent.click(screen.getByRole("button", { name: "기존 세트 열기" }));
    expect(onOpenSet).toHaveBeenCalledWith(setId);
    expect(screen.getByText(/과거 출처/)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "이 지문으로 만들기" }),
    ).not.toBeInTheDocument();
  });

  it("requires explicit original-versus-produced selection when importing a set and keeps source permissions separate", async () => {
    const setSummary = {
      id: setId,
      examId,
      title: "변형 문제",
      status: "초안",
      source: "chatgpt",
      questionCount: 1,
      types: ["주제"],
      revision: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const set = {
      ...setSummary,
      passage: "Produced passage.",
      questions: [
        {
          type: "주제",
          prompt: "Choose the topic.",
          options: ["a", "b", "c", "d", "e"],
          answer: "1",
          explanation: "",
          evidence: "",
        },
      ],
      meta: { path: "chatgpt", sourcePassage: "Recorded original text." },
    };
    let current: EnglishPassageDetail | null = null;
    const fetcher = installFetch((url, init) => {
      if (url.pathname.endsWith("/import")) {
        const payload = JSON.parse(String(init.body));
        expect(payload).toMatchObject({
          kind: "set",
          id: setId,
          textKind: "sourcePassage",
        });
        expect(payload).not.toHaveProperty("text");
        current = passage({
          text: "Recorded original text.",
          textLength: 23,
          importedFrom: { kind: "set", id: setId, textKind: "sourcePassage" },
        });
        return json({
          data: current,
          meta: { replayed: false, duplicateIds: [] },
        });
      }
      if (url.pathname === `/api/english/exams/${examId}/sets`)
        return json({ data: [setSummary] });
      if (url.pathname === `/api/english/sets/${setId}`)
        return json({ data: set });
      if (url.pathname === `/api/english/passages/${passageId}`)
        return json({ data: current });
      if (url.pathname === "/api/english/passages")
        return paged(current ? [summary(current)] : []);
    });
    render(
      <EnglishResourceBank
        {...props({ allowedMenus: ["english-bank", "english-library"] })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "기존 자료 가져오기" }));
    expect(
      screen.queryByRole("option", { name: "시험 자료" }),
    ).not.toBeInTheDocument();
    await screen.findByLabelText("가져올 시험");
    change("가져올 시험", examId);
    await screen.findByRole("option", { name: "변형 문제" });
    change("가져올 항목", setId);
    await screen.findByLabelText("가져올 지문");
    expect(screen.getByLabelText("가져올 지문")).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "선택한 지문 가져오기" }),
    ).toBeDisabled();
    change("가져올 지문", "passage");
    expect(screen.getByLabelText("가져올 지문 미리보기")).toHaveTextContent(
      "Produced passage.",
    );
    change("가져올 지문", "sourcePassage");
    expect(screen.getByLabelText("가져올 지문 미리보기")).toHaveTextContent(
      "Recorded original text.",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "선택한 지문 가져오기" }),
    );
    await screen.findByRole("heading", { name: "학교 텃밭" });
    expect(
      within(screen.getByRole("region", { name: "가져온 경로" })).getByText(
        "세트에 기록된 입력 원문",
      ),
    ).toBeVisible();
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/materials")),
    ).toBe(false);
  });

  it("previews a linked cloze set's historical source from its immutable usage instead of today's passage", async () => {
    const original = "Historical original before the teacher changed it.";
    const setSummary = {
      id: setId,
      examId,
      title: "원문 복원 세트",
      status: "초안",
      source: "cloze",
      questionCount: 1,
      types: ["원문 복원"],
      revision: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const set = {
      ...setSummary,
      passage: "Produced cloze text.",
      questions: [
        {
          type: "원문 복원",
          prompt: "Restore the sentence.",
          options: [],
          answer: "text",
          explanation: "",
          evidence: "",
        },
      ],
      meta: {
        path: "cloze",
        passageRef: { passageId, textRevision: 1, snapshotHash: hash },
      },
    };
    const fetcher = installFetch((url, init) => {
      if (url.pathname === `/api/english/exams/${examId}/sets`)
        return json({ data: [setSummary] });
      if (url.pathname === `/api/english/sets/${setId}`)
        return json({ data: set });
      if (url.pathname === `/api/english/passages/${passageId}/sets`)
        return json({
          data: [
            {
              setId,
              examId,
              title: set.title,
              textRevision: 1,
              snapshotHash: hash,
              sourceSnapshot: { label: "Old source", url: null },
              textSnapshot: original,
              createdAt: timestamp,
            },
          ],
        });
      if (url.pathname.endsWith("/import")) {
        expect(JSON.parse(String(init.body))).toMatchObject({
          kind: "set",
          id: setId,
          textKind: "sourcePassage",
        });
        return json({
          data: passage({ text: original, textLength: original.length }),
          meta: { replayed: true, duplicateIds: [] },
        });
      }
      if (url.pathname === `/api/english/passages/${passageId}`)
        return json({
          data: passage({ text: original, textLength: original.length }),
        });
    });
    render(
      <EnglishResourceBank
        {...props({ allowedMenus: ["english-bank", "english-library"] })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "기존 자료 가져오기" }));
    await screen.findByLabelText("가져올 시험");
    change("가져올 시험", examId);
    await screen.findByRole("option", { name: "원문 복원 세트" });
    change("가져올 항목", setId);
    await screen.findByLabelText("가져올 지문");
    expect(
      fetcher.mock.calls.some(
        ([url]) => String(url) === `/api/english/passages/${passageId}/sets`,
      ),
    ).toBe(false);
    change("가져올 지문", "sourcePassage");
    expect(
      await screen.findByLabelText("가져올 지문 미리보기"),
    ).toHaveTextContent(original);
    fireEvent.click(
      screen.getByRole("button", { name: "선택한 지문 가져오기" }),
    );
    await screen.findByRole("heading", { name: "학교 텃밭" });
  });

  it("reports a truncated legacy TXT import, retains the selection and retries the same idempotency key", async () => {
    const bodies: Record<string, unknown>[] = [];
    installFetch((url, init) => {
      if (url.pathname === `/api/english/exams/${examId}/materials`)
        return json({
          data: [
            {
              id: secondId,
              examId,
              name: "원문.txt",
              mimeType: "text/plain",
              size: 40000,
              hasFile: true,
              content: "partial content",
              createdAt: timestamp,
            },
          ],
        });
      if (url.pathname.endsWith("/import")) {
        bodies.push(JSON.parse(String(init.body)));
        return json(
          {
            error: {
              code: "CONFLICT",
              message:
                "TXT 원본과 저장된 텍스트가 다릅니다. 잘린 자료는 가져올 수 없습니다.",
              details: { reason: "IMPORT_TEXT_TRUNCATED" },
            },
          },
          409,
        );
      }
    });
    const fetcher = vi.mocked(fetch);
    render(
      <EnglishResourceBank
        {...props({ allowedMenus: ["english-bank", "english-school"] })}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "기존 자료 가져오기" }));
    expect(
      screen.queryByRole("option", { name: "문제 세트" }),
    ).not.toBeInTheDocument();
    await screen.findByLabelText("가져올 시험");
    change("가져올 시험", examId);
    await screen.findByRole("option", { name: "원문.txt" });
    change("가져올 항목", secondId);
    fireEvent.click(
      screen.getByRole("button", { name: "선택한 지문 가져오기" }),
    );
    await screen.findByText(/TXT 원본과 저장된 텍스트가 다릅니다/);
    expect(screen.getByLabelText("가져올 항목")).toHaveValue(secondId);
    fireEvent.click(
      screen.getByRole("button", { name: "선택한 지문 가져오기" }),
    );
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[0].clientKey).toBe(bodies[1].clientKey);
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/sets")),
    ).toBe(false);
  });

  it("searches paginated passages on the server and resets the cursor on new filters", async () => {
    const fetcher = installFetch((url) => {
      if (url.pathname === "/api/english/passages")
        return paged([], url.searchParams.get("cursor") ? null : "page-two");
    });
    render(
      <EnglishResourceBank {...props({ allowedMenus: ["english-bank"] })} />,
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "다음" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await screen.findByText("2쪽");
    change("제목·원문 검색", "garden");
    change("학년", "중2");
    change("출처", "직접");
    fireEvent.click(screen.getByRole("button", { name: "검색" }));
    await screen.findByText("1쪽");
    const lastUrl = new URL(
      String(fetcher.mock.calls.at(-1)?.[0]),
      "http://localhost",
    );
    expect(lastUrl.searchParams.get("q")).toBe("garden");
    expect(lastUrl.searchParams.get("grade")).toBe("중2");
    expect(lastUrl.searchParams.get("source")).toBe("직접");
    expect(lastUrl.searchParams.has("cursor")).toBe(false);
  });

  // External (EBS) references left the listening bank on 2026-10-06 (cef148360). The ten cases that
  // checked which official page addresses may be linked went with the feature; what remains to
  // guard here is that this screen neither offers nor requests them. The own-material screen
  // itself is pinned by englishListeningBankOwnUi.test.tsx and
  // englishListeningExternalSourcePolicy.test.ts.
  it("offers no external listening source and never requests references", async () => {
    const fetcher = installFetch((url) => {
      if (url.pathname.endsWith("/listening/bank")) return paged([]);
    });
    render(<EnglishResourceBank {...props()} />);
    fireEvent.click(screen.getByRole("button", { name: "듣기" }));
    const source = screen.getByLabelText("듣기 출처", {
      exact: true,
    }) as HTMLSelectElement;
    expect(Array.from(source.options).map((option) => option.value)).toEqual([
      "own",
      "authored",
      "reconstructed",
    ]);
    await waitFor(() =>
      expect(
        fetcher.mock.calls.some(([url]) =>
          String(url).includes("/listening/bank"),
        ),
      ).toBe(true),
    );
    expect(
      fetcher.mock.calls.some(([url]) =>
        String(url).includes("/listening/references"),
      ),
    ).toBe(false);
    expect(screen.queryByRole("link", { name: /EBS/ })).not.toBeInTheDocument();
    expect(document.querySelector("audio,iframe")).toBeNull();
  });

  it("opens own listening via callback and filters own material by grade, year and round", async () => {
    const own = {
      id: secondId,
      revision: 1,
      title: "학교 대화",
      level: "중2",
      groupCount: 1,
      publicationCount: 0,
      updatedAt: timestamp,
    };
    const fetcher = installFetch((url) => {
      if (url.pathname.endsWith("/listening/bank")) return paged([own]);
      if (url.pathname.endsWith(`/sets/${secondId}/compose-source`))
        return json({
          data: {
            documentHash: hash,
            detail: {
              id: secondId,
              revision: 1,
              document: {
                ...englishListeningFixture(),
                id: secondId,
                title: own.title,
                groups: [],
              },
              publications: [],
              mediaUrlsByAssetId: {},
            },
          },
        });
    });
    const onOpenListening = vi.fn();
    const initialProps = props({ onOpenListening });
    const view = render(<EnglishResourceBank {...initialProps} />);
    await screen.findByRole("heading", { name: "자료가 없습니다" });
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/listening")),
    ).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "듣기" }));
    expect(screen.getByRole("button", { name: "듣기" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(await screen.findByRole("button", { name: /학교 대화/ }));
    fireEvent.click(await screen.findByRole("button", { name: "자료 수정" }));
    expect(onOpenListening).toHaveBeenCalledWith(secondId);
    change("듣기 학년", "중2");
    change("연도", "2026");
    change("회차", "2");
    fireEvent.click(screen.getByRole("button", { name: "검색" }));
    // The filters go to the own-material bank — the only listening source there is now.
    await waitFor(() => {
      const url = new URL(
        String(fetcher.mock.calls.at(-1)?.[0]),
        "http://localhost",
      );
      expect(url.pathname.endsWith("/listening/bank")).toBe(true);
      expect(Object.fromEntries(url.searchParams)).toMatchObject({
        level: "중2",
        year: "2026",
        round: "2",
      });
    });
    expect(
      fetcher.mock.calls.some(([url]) =>
        String(url).includes("/listening/references"),
      ),
    ).toBe(false);
    expect(document.querySelector("audio,iframe")).toBeNull();
    fetcher.mockClear();
    view.rerender(
      <EnglishResourceBank {...initialProps} allowedMenus={["english-bank"]} />,
    );
    await screen.findByRole("heading", { name: "자료가 없습니다" });
    expect(
      fetcher.mock.calls.some(([path]) => String(path).includes("/listening")),
    ).toBe(false);
  });

  it("외부 모델 전송까지 확인한 지문은 AI로 만들기로 연다 · 근거가 없으면 열지 않는다", async () => {
    let current = passage({
      rights: {
        ...confirmed,
        allowedUses: ["generation_input", "external_model"],
      },
    });
    const bodies: unknown[] = [];
    installFetch((url, init) => {
      if (url.pathname.endsWith("/prepare")) {
        bodies.push(JSON.parse(String(init.body)));
        return json({
          data: {
            requestId: secondId,
            path: "api",
            passageRef: { passageId, textRevision: 1, snapshotHash: hash },
            title: current.title,
            text: current.text,
          },
        });
      }
      if (url.pathname.endsWith(passageId)) return json({ data: current });
      if (url.pathname === "/api/english/passages")
        return paged([summary(current)]);
    });
    const onUsePassage = vi.fn();
    const view = render(<EnglishResourceBank {...props({ onUsePassage })} />);
    await openPassage();
    fireEvent.click(screen.getByRole("button", { name: "이 지문으로 만들기" }));
    await waitFor(() => expect(onUsePassage).toHaveBeenCalledTimes(1));
    expect(bodies).toEqual([{ path: "api", textRevision: 1 }]);
    view.unmount();
    current = passage();
    render(<EnglishResourceBank {...props()} />);
    await openPassage();
    expect(
      screen.getByRole("button", { name: "이 지문으로 만들기" }),
    ).toBeDisabled();
    expect(
      screen.getByText("이용 근거를 확인하면 문제를 만들 수 있습니다."),
    ).toBeVisible();
  });

  it("빈 자료함에서 지문 · 듣기 등록을 바로 연다", async () => {
    installFetch((url) =>
      url.pathname.endsWith("/listening/bank") ? paged([]) : undefined,
    );
    render(<EnglishResourceBank {...props()} />);
    await screen.findByRole("heading", { name: "자료가 없습니다" });
    fireEvent.click(screen.getByRole("button", { name: "듣기 등록" }));
    expect(
      await screen.findByRole("heading", {
        name: "직접 제작한 듣기 자료 등록",
      }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "등록 닫기" }));
    fireEvent.click(await screen.findByRole("button", { name: "지문 등록" }));
    expect(screen.getByRole("heading", { name: "새 지문 등록" })).toBeVisible();
  });

  it("탭은 만들기 권한이 같이 있을 때만 서고, 만들기를 누르면 그 화면을 연다", async () => {
    installFetch(() => undefined);
    const onOpenMaker = vi.fn();
    const view = render(<EnglishResourceBank {...props({ onOpenMaker })} />);
    const tabs = screen.getByRole("navigation", { name: "문제 제작 화면" });
    expect(
      within(tabs).getByRole("button", { name: "자료함" }),
    ).toHaveAttribute("aria-current", "page");
    fireEvent.click(within(tabs).getByRole("button", { name: "만들기" }));
    expect(onOpenMaker).toHaveBeenCalledTimes(1);
    view.rerender(
      <EnglishResourceBank {...props({ allowedMenus: ["english-bank"] })} />,
    );
    expect(
      screen.queryByRole("navigation", { name: "문제 제작 화면" }),
    ).not.toBeInTheDocument();
    await screen.findByRole("heading", { name: "자료가 없습니다" });
  });
});
