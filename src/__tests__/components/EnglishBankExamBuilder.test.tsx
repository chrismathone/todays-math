/**
 * 오늘 영어 «시험지 만들기» — 지문 문항 은행에서 담는 길(2026-12-26 원장님 «수학처럼»). 공용 화면과 지면 부품은 실제 그대로이고
 * 은행 API 만 메모리판이다(`bankSheetApi.ts`).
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

import { createBankSheetDevApi } from "@/app/dev/english-reading/bankSheetApi";
import {
  pickDevUnit,
  READING_DEV_UNITS,
} from "@/app/dev/english-reading/bankUnits";
import { ENGLISH_BANK_SHEET_PATHS } from "@/contracts/englishBankSheet.contract";
import { server } from "@/mocks/server";
import { privateServer } from "../fixtures/privateCloud";
import { Harness, installDialogShim, makeLog } from "./EnglishStudio.harness";

let api: ReturnType<typeof createBankSheetDevApi>;
let asked: { path: string; body: unknown }[];
beforeEach(() => {
  localStorage.clear();
  installDialogShim();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  api = createBankSheetDevApi();
  asked = [];
  server.use(
    http.get(ENGLISH_BANK_SHEET_PATHS.scopes, ({ request }) => {
      const url = new URL(request.url);
      asked.push({ path: `${url.pathname}${url.search}`, body: null });
      return HttpResponse.json(api.handle(url.pathname) as object);
    }),
    ...[
      ENGLISH_BANK_SHEET_PATHS.candidates,
      ENGLISH_BANK_SHEET_PATHS.compose,
      ENGLISH_BANK_SHEET_PATHS.resolve,
    ].map((path) =>
      http.post(path, async ({ request }) => {
        const body = await request.json();
        asked.push({ path, body });
        return HttpResponse.json(api.handle(path, body) as object);
      }),
    ),
  );
});
// 출력 화면은 미리 불러온다 — 같은 모듈을 끝까지 기다려 시험 안에서 마친다(`EnglishStudio.questions.test.tsx` 와 같다)
afterEach(async () => {
  await import("@/components/english/EnglishBankExamOutput");
});

const open = (props: Partial<Parameters<typeof Harness>[0]> = {}) =>
  render(
    <Harness
      initialView="english-questions"
      log={makeLog()}
      allowedMenus={["english-library"]}
      {...props}
    />,
  );
/** 학년 → 갈래 → 유형을 고르고 문항 수를 정해 구성한다 */
async function compose(picks: [group: string, detail: string, type: string][]) {
  await screen.findByRole("region", { name: "범위 고르기" });
  for (const [group, detail, type] of picks) {
    const change = screen.queryByRole("button", { name: "학년 변경" });
    if (change) fireEvent.click(change);
    fireEvent.click(
      await screen.findByRole("button", { name: new RegExp(`^${group}`) }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: new RegExp(`^${detail}`) }),
    );
    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: new RegExp(`^${group} ${type}`),
      }),
    );
  }
  fireEvent.click(screen.getByRole("button", { name: /^문항 검토로/ }));
  return within(await screen.findByRole("region", { name: "문항 검토" }));
}
const cards = () =>
  [...document.querySelectorAll<HTMLElement>("[data-exam-question]")].map(
    (card) => card,
  );

describe("지문 문항 은행에서 담는 시험지", () => {
  it("범위는 학년 → 갈래 → 유형이고, 말은 영어의 것이다", async () => {
    open();
    await screen.findByRole("region", { name: "범위 고르기" });
    // 출처를 고르는 탭이 없다 — 수학과 같은 짜임(원장님 2026-12-26)
    expect(screen.queryByRole("group", { name: "문항 출처" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /저장된 문제 세트/ }),
    ).toBeNull();
    // 최근 낸 지문은 처음부터 뺀다 — 지금 시험지의 번호를 같이 보낸다
    await waitFor(() =>
      expect(asked.some(({ path }) => /recent=1&sheetId=./.test(path))).toBe(
        true,
      ),
    );
    // 하중상에는 수학의 여섯 단계가 없다
    expect(screen.queryByText(/^\d단계$/)).toBeNull();
    const review = await compose([["고1", "어법 · 어휘", "어법"]]);
    expect(review.getAllByText(/고1 어법/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/차시|단원|문항류/);
    expect(asked.at(-1)).toMatchObject({
      path: ENGLISH_BANK_SHEET_PATHS.compose,
      body: { allocations: [{ scopeId: "고1:어법" }], recent: true },
    });
  });

  it("홈에서 학년을 골라 오면 그 학년의 갈래부터 보인다", async () => {
    open({ newSheetRequest: { grade: "고1", version: 1 } });
    // 학년은 이미 골라져 있다 — 다시 고르지 않고 갈래를 누른다
    await screen.findByRole("button", { name: /^어법 · 어휘/ });
    expect(screen.getByRole("button", { name: "학년 변경" })).toBeVisible();
  });

  it("검토 카드는 지면 그대로 — 지문 · 보기 옆에 정답과 해설", async () => {
    open();
    await compose([["고1", "중심 내용", "요지"]]);
    const [card] = cards();
    // 답은 처음에 접혀 있다 — 수학 검토 화면과 같다
    expect(screen.queryByText("[해석]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "정답·해설 보기" }));
    expect(card!.textContent).toContain("다음 글의 요지로 가장 적절한 것은?");
    expect(
      card!.querySelector("[data-english-extract-passage]"),
    ).not.toBeNull();
    const answer = within(card!).getByRole("complementary", {
      name: "정답과 해설",
    });
    expect(answer.textContent).toMatch(/정답[①②③④⑤]해설/);
    expect(answer.textContent).toContain("[해석]");
  });

  it("골라 담는 지문은 다른 문항을 더 담을 수 있고, 지문은 한 번만 선다", async () => {
    open();
    await compose([["고1", "어법 · 어휘", "어휘"]]);
    const pool = cards().find((card) =>
      card.textContent!.includes("이 지문의 다른 문항"),
    )!;
    expect(pool).toBeDefined();
    const before = cards().length;
    const more = within(pool).getAllByRole("button", { name: /^\+ / });
    fireEvent.click(more[0]!);
    await waitFor(() => expect(cards()).toHaveLength(before + 1));
    const heads = document.querySelectorAll(
      "[data-exam-question] [data-english-extract-head]",
    );
    // 머리는 첫 문항 앞에 한 번, 다음 문항에서는 접어 둔다
    expect(heads[0]!.textContent).toMatch(
      /^\[\d~\d\] 다음 글을 읽고, 물음에 답하시오\./,
    );
    expect(screen.getAllByText("앞 문항과 같은 지문 보기")).toHaveLength(1);
  });

  it("늘 같이 내는 지문은 하나를 지우면 전부 빠진다", async () => {
    open();
    await compose([["고1", "한 지문 여러 문항", "장문"]]);
    const count = cards().length;
    expect(count).toBeGreaterThan(2);
    fireEvent.click(within(cards()[0]!).getByRole("button", { name: "삭제" }));
    await waitFor(() => expect(cards().length).toBeLessThan(count - 1));
  });

  it("교체 창은 같은 지문의 다른 문항부터 보인다", async () => {
    open();
    await compose([["고1", "어법 · 어휘", "어휘"]]);
    const pool = cards().find((card) =>
      card.textContent!.includes("이 지문의 다른 문항"),
    )!;
    fireEvent.click(within(pool).getByRole("button", { name: "교체" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(
      (await dialog.findAllByText(/같은 지문 2\/\d/)).length,
    ).toBeGreaterThan(0);
    fireEvent.click(
      await dialog.findByRole("button", { name: "이 문항으로 교체" }),
    );
    expect(
      await screen.findByText(/번을 바꿨습니다 — 자리와 순서는 그대로입니다/),
    ).toBeVisible();
  });

  it("출력은 «문제 추출» ④ 의 지면 — 단계 띠는 시험지 만들기의 셋", async () => {
    open();
    await compose([["고1", "중심 내용", "요지"]]);
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    await waitFor(() =>
      expect(
        document.querySelector("[data-exam-builder-output]"),
      ).not.toBeNull(),
    );
    const output = document.querySelector<HTMLElement>(
      "[data-exam-builder-output]",
    )!;
    await waitFor(() =>
      expect(output.textContent).toContain(
        "다음 글의 요지로 가장 적절한 것은?",
      ),
    );
    expect(output.textContent).toContain("정답");
    // 문항 머리에는 유형만 — 지문의 한국어 제목은 답을 알려 준다
    expect(output.textContent).toContain("요지");
    for (const { unit } of READING_DEV_UNITS)
      expect(output.textContent).not.toContain(unit.title);
    expect(asked.at(-1)!.path).toBe(ENGLISH_BANK_SHEET_PATHS.resolve);
  });
});

describe("은행 시험지의 저장", () => {
  function library() {
    const cloud = privateServer();
    server.use(
      http.all("/api/library/*", async ({ request }) => {
        const url = new URL(request.url);
        return cloud.transport(`${url.pathname}${url.search}`, {
          method: request.method,
          headers: request.headers,
          body: ["GET", "HEAD"].includes(request.method)
            ? undefined
            : await request.text(),
        });
      }),
    );
    const sheets = () =>
      [...cloud.documents.values()].filter(
        ({ kind }) => kind === "englishDraft",
      );
    return { cloud, sheets };
  }

  it("문항의 이름만 저장하고, 다시 열면 고른 때의 글로 선다", async () => {
    const { sheets } = library();
    const view = open({ storageScope: "owner-a" });
    await compose([["고1", "세부 내용", "도표"]]);
    await waitFor(() => expect(sheets()).toHaveLength(1), { timeout: 3000 });
    const [saved] = sheets();
    expect(saved!.payload).toMatchObject({
      builder: "englishBankExam",
      workflow: { source: "bank", step: "review" },
      problems: [
        {
          unitId: pickDevUnit("고1-5-15").id,
          version: 1,
          q: 1,
          scopeId: "고1:도표",
        },
      ],
    });
    view.unmount();
    const log = makeLog();
    api.update(pickDevUnit("고1-5-15").id);
    open({
      storageScope: "owner-a",
      log,
      openSheetRequest: { id: saved!.id, version: 1, step: "review" },
    });
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(log.notices).toContainEqual({
      message: "저장한 시험지를 불러왔습니다.",
      tone: "status",
    });
    // 그 사이 고친 판이 나왔다 — 담은 글은 두고 알린다. 바꾸면 지금 판이 저장된다
    fireEvent.click(
      within(cards()[0]!).getByRole("button", { name: "고친 판으로 바꾸기" }),
    );
    await waitFor(
      () =>
        expect(sheets()[0]!.payload).toMatchObject({
          problems: [{ version: 2, scopeId: "고1:도표" }],
        }),
      { timeout: 3000 },
    );
    expect(screen.queryByText(/고친 판이 있습니다/)).toBeNull();
  });

  it("고른 «시험 종류»가 지면 머리에 찍히고 저장본에 남는다 — 다시 열어도 그대로다", async () => {
    const { sheets } = library();
    const view = open({ storageScope: "owner-a" });
    await compose([["고1", "중심 내용", "요지"]]);
    fireEvent.click(screen.getByRole("button", { name: "3 양식 구성·출력" }));
    const pick = async () =>
      within(await screen.findByRole("group", { name: "시험 종류" }));
    const none = (await pick()).getByRole("button", { name: "없음" });
    expect(none).toHaveAttribute("aria-pressed", "true");
    fireEvent.click((await pick()).getByRole("button", { name: "단원TEST" }));
    await waitFor(() =>
      expect(document.querySelector("[data-exam-type]")).toHaveTextContent(
        "단원TEST",
      ),
    );
    await waitFor(
      () => expect(sheets()[0]?.payload).toMatchObject({ tag: "단원TEST" }),
      { timeout: 3000 },
    );
    const id = sheets()[0]!.id;
    view.unmount();
    open({
      storageScope: "owner-a",
      openSheetRequest: { id, version: 1, step: "output" },
    });
    await waitFor(async () =>
      expect(
        (await pick()).getByRole("button", { name: "단원TEST" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("세트로 새 시험지를 시작하면 담던 시험지는 저장해 둔다 — 은행으로도 돌아온다", async () => {
    const { sheets } = library();
    server.use(
      http.get("/api/english/questions/scopes", () =>
        HttpResponse.json({ data: { items: [], total: 0 } }),
      ),
    );
    const log = makeLog();
    open({ storageScope: "owner-a", log });
    await compose([["고1", "세부 내용", "도표"]]);
    fireEvent.click(screen.getByRole("button", { name: "보관함 메뉴" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "원문 복원 연습 시험지 만들기",
      }),
    );
    await waitFor(() =>
      expect(log.notices).toContainEqual({
        message:
          "담던 시험지는 내 시험지에 저장했습니다. 새 시험지를 시작합니다.",
        tone: "status",
      }),
    );
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0]!.payload).toMatchObject({ builder: "englishBankExam" });
    fireEvent.click(
      await screen.findByRole("button", {
        name: "지문 문항 은행으로 새 시험지",
      }),
    );
    // 은행의 범위(학년 → 갈래 → 유형)로 돌아왔다
    expect(
      await screen.findByRole("button", { name: "학년 변경" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "지문 문항 은행으로 새 시험지" }),
    ).toBeNull();
    expect(sheets()).toHaveLength(1);
  });
});
