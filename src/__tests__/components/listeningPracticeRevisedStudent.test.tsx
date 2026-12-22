/**
 * 듣기평가 연습 — 실제 학생 화면은 수정안이다(원장님 2026-12-22 «수정안으로 바꾸기»).
 *
 *  - 운영 원천(`createHttpPracticeSource`)은 «수정안» 칸을 서버에 보내지 않는다 — 학생 판의 흐름은 서버가 정한다(요청 계약에
 *    칸이 없다 · `listeningPracticeStudentRevised.test.ts`).
 *  - 학생 화면(`revised` · `homeworkOnly`)의 숙제 판은 서버가 준 수정안 판을 그대로 그린다(듣는 동안 문제 · 기본형).
 *  - 머리의 «수정안» 표는 시연(`revisedLabel`)에만 — 학생에게는 «숙제» · «틀린 문항» 같은 제 표만.
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import { createHttpPracticeSource } from "@/components/learn/english-listening/practice/httpPracticeSource";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import { practiceRunStartSchema } from "@/contracts/listeningPracticeHttp.contract";
import {
  fakePlayer,
  HOMEWORK_ID,
  ITEM,
  practiceHomework,
  practiceSet,
  practiceSource,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const BASE = "/api/english/learn/listening/practice";

/**
 * 학생 API 대역 — 메모리 원천(서버와 같은 순수 함수)에 잇되, 판은 서버처럼 늘 수정안으로 연다. 받은 요청의 몸을 모은다.
 */
function studentApi(local: PracticeSource) {
  const posted: { path: string; body: Record<string, unknown> }[] = [];
  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
    const url = new URL(input, "http://localhost");
    const path = url.pathname.slice(BASE.length + 1);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    if (body) posted.push({ path, body });
    if (path === "sets")
      return json(
        (await local.sets()).map((set) => ({ ...set, progress: undefined })),
      );
    if (path === "records") return json({ rounds: [] });
    if (path === "me") return json({ grade: "middle2" });
    if (path === "today") return json(await local.today());
    const set = path.match(/^sets\/([^/]+)$/);
    if (set) {
      const plan = await local.setItems(set[1]!);
      return json({ setId: set[1], steps: [], ...plan });
    }
    if (path === "runs" && init?.method === "POST")
      return json(await local.startRun({ ...body, revised: true }));
    const event = path.match(/^runs\/([^/]+)\/events$/);
    if (event)
      return json(await local.runEvent(event[1]!, body.revision, body.event));
    const run = path.match(/^runs\/([^/]+)$/);
    if (run) return json(await local.getRun(run[1]!));
    return json({ error: { code: "NOT_FOUND", message: "없음" } }, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return { posted };
}

async function openRound() {
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  return screen.findByRole("dialog");
}

describe("운영 원천 — 학생 판의 흐름은 서버가 정한다", () => {
  it("수정안 칸을 서버에 보내지 않는다 · 요청 계약은 그 칸을 받지 않는다", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response("{}", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetcher);
    await createHttpPracticeSource().startRun({
      setId: SET_ID,
      itemId: ITEM(1),
      dictationForm: "basic",
      revised: true,
    });
    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${BASE}/runs`);
    expect(JSON.parse(String(init.body))).toEqual({
      setId: SET_ID,
      itemId: ITEM(1),
      dictationForm: "basic",
    });
    expect(
      practiceRunStartSchema.safeParse({
        setId: SET_ID,
        itemId: ITEM(1),
        dictationForm: "basic",
        revised: true,
      }).success,
    ).toBe(false);
  });
});

describe("학생 화면 — 수정안", () => {
  it("숙제를 시작하면 수정안 판 — 듣는 동안 문제와 보기 · 틀리면 곧장 기본형 받아쓰기 · 머리에 «수정안» 표가 없다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const { posted } = studentApi(
      practiceSource(clock, [practiceSet()], practiceHomework()),
    );
    render(
      <ListeningPracticeApp
        source={createHttpPracticeSource()}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    const card = await screen.findByRole("group", { name: "과제" });
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    // 듣는 동안 문제와 보기(서버가 준 수정안 판)
    expect(await screen.findByRole("radio", { name: /과제하기/ })).toBeTruthy();
    await waitFor(() =>
      expect(posted.find((p) => p.path === "runs")?.body).toMatchObject({
        setId: SET_ID,
        itemId: ITEM(1),
        homeworkId: HOMEWORK_ID,
      }),
    );
    expect(posted.find((p) => p.path === "runs")?.body).not.toHaveProperty(
      "revised",
    );
    expect(screen.queryByText("수정안")).toBeNull();
    // 틀리면 곧장 받아쓰기 — 다시 듣기 없이 · 숙제의 심화형도 기본형으로
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    });
    expect(await screen.findByText("받아쓰기 · 기본형")).toBeTruthy();
    expect(screen.queryByText("수정안")).toBeNull();
  });

  it("시연(revisedLabel)만 머리에 «수정안» 표를 단다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock)}
        player={audio.player}
        clock={clock.clock}
        revised
        revisedLabel
      />,
    );
    const dialog = await openRound();
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await screen.findByRole("radio", { name: /과제하기/ });
    expect(screen.getByText("수정안")).toBeTruthy();
  });
});
