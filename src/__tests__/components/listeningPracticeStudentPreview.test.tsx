/**
 * 교사의 «학생 화면» — 듣기평가 연습(원장님 2026-12-22). 선생님 계정 하나로 실제 세트를 학생 화면 그대로 열어 본다.
 *
 *  - 세트 · 음원 · 그림은 교사 미리 듣기(`/api/english/listening/practice/preview/**` — 읽기만)에서, 판은 메모리 원천(서버와 같은
 *    순수 함수)에 — 학생 API(`/api/english/learn/**`)는 부르지 않는다 · 학생 기록이 적히지 않는다.
 *  - 시연처럼 회차 · 실전까지 열린다(숙제만이 아니다) · 수정안 판이다.
 *  - 왼쪽 아래 «선생님 · 학생» 단추(시연과 같은 부품) — «선생님»은 영어듣기의 «듣기평가 연습» 탭으로.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/english/listening/practice/student",
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import { PracticeStudentPreview } from "@/components/english/listening/practice-teacher/PracticeStudentPreview";
import { createStudentPreviewSource } from "@/components/english/listening/practice-teacher/studentPreviewSource";
import {
  PracticeRequestError,
  type PreviewSetSummary,
  type TeacherPracticeSource,
} from "@/components/english/listening/practice-teacher/source";
import { PracticeSourceError } from "@/components/learn/english-listening/practice/source";
import {
  fakePlayer,
  practiceSet,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function teacherPreview() {
  const set = practiceSet();
  const summary: PreviewSetSummary = {
    setId: set.setId,
    grade: "middle2",
    year: set.year,
    round: set.round as 1 | 2,
    kind: "original",
    items: set.items.map((i) => ({
      itemId: i.itemId,
      number: i.number,
      type: i.type,
    })),
    version: 3,
    origin: "original",
    durationMs: 11_000,
  };
  const calls = { sets: 0, set: [] as string[] };
  const source: Pick<
    TeacherPracticeSource,
    "previewSets" | "previewSet" | "audioUrl" | "imageUrl"
  > = {
    previewSets: async () => {
      calls.sets++;
      return [summary];
    },
    previewSet: async (setId) => {
      calls.set.push(setId);
      if (setId !== set.setId)
        throw new PracticeRequestError("없음", 404, "NOT_FOUND");
      return {
        version: 3,
        origin: "original",
        audio: [],
        set: set as never,
      };
    },
    audioUrl: (setId, assetId) => `/preview/${setId}/audio/${assetId}`,
    imageUrl: (setId, key) => `/preview/${setId}/images/${key}`,
  };
  return { source, calls };
}

describe("교사의 «학생 화면» 원천", () => {
  it("세트 목록은 미리 듣기 목록 · 세트는 연 것만 한 번 읽는다 · 음원은 미리 듣기 주소", async () => {
    const { source, calls } = teacherPreview();
    const student = createStudentPreviewSource(source);
    const sets = await student.sets();
    expect(sets.map((s) => s.setId)).toEqual([SET_ID]);
    expect(calls.set).toEqual([]);
    const plan = await student.setItems(SET_ID);
    expect(plan?.items).toHaveLength(2);
    await student.setItems(SET_ID);
    expect(calls.set).toEqual([SET_ID]);
    const run = await student.startRun({
      setId: SET_ID,
      itemId: plan!.items[0]!.itemId,
      dictationForm: "basic",
      revised: true,
    });
    expect(run.revised).toBe(true);
    expect(student.setAudioUrl(SET_ID, "a-1")).toBe(
      `/preview/${SET_ID}/audio/a-1`,
    );
  });

  it("없는 세트는 학생 화면의 «찾을 수 없음»(404)", async () => {
    const { source } = teacherPreview();
    const student = createStudentPreviewSource(source);
    await expect(
      student.startRun({
        setId: "00000000-0000-4000-8000-000000000999",
        itemId: "00000000-0000-4000-8000-000000000998",
        dictationForm: "basic",
      }),
    ).rejects.toBeInstanceOf(PracticeSourceError);
  });
});

describe("교사의 «학생 화면»", () => {
  it("회차 · 실전까지 열린다 · 학생 API 는 부르지 않는다 · «선생님»은 듣기평가 연습 탭으로", async () => {
    const fetcher = vi.fn<(url: RequestInfo | URL) => Promise<Response>>(
      async () => new Response("{}"),
    );
    vi.stubGlobal("fetch", fetcher);
    const { source } = teacherPreview();
    const clock = testClock();
    render(
      <PracticeStudentPreview
        source={source}
        player={fakePlayer(clock).player}
        clock={clock.clock}
      />,
    );
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    expect(screen.getByText("실전처럼")).toBeTruthy();
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await screen.findByRole("radio", { name: /숙제하기/ });
    expect(
      fetcher.mock.calls.some(([url]) =>
        String(url).includes("/api/english/learn/"),
      ),
    ).toBe(false);
    const nav = screen.getByRole("navigation", {
      name: "교사 · 학생 화면 바꾸기",
    });
    expect(
      within(nav).getByRole("link", { name: "선생님" }).getAttribute("href"),
    ).toBe("/?listeningArea=practice#english-listening");
    expect(within(nav).getByText("학생")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
