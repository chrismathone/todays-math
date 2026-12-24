/**
 * 지문 과제 — 푸는 도중에 나가기(원장님 2026-12-24 «나가기가 없구나» · «대신 막 끄고 나가면 안되니까» · «기록에 남길 수 있도록»).
 *
 * 나가는 것을 막지는 못한다(창은 닫으면 그만이다). 그래서 화면이 지키는 것은 셋이다: 답은 잃지 않는다 · 나가면 어떻게 되는지 먼저
 * 알린다 · 나간 것은 기록에 남는다.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReadingTaskApp } from "@/components/learn/english-reading/ReadingTaskApp";
import {
  ReadingSourceError,
  type ReadingSource,
} from "@/components/learn/english-reading/source";
import {
  ENGLISH_READING_DEFAULT_RULES,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";
import { installDialogShim } from "./EnglishStudio.harness";

const TASK = uuid(1);

function source(rules: Partial<EnglishReadingRules> = {}) {
  const frozen = freezeReadingSnapshot([readingSourceSet(1)]);
  if (!frozen.ok) throw new Error("얼리기 실패");
  const real = createLocalReadingSource({
    tasks: [
      {
        id: TASK,
        title: "개구리 과제",
        startDate: "2026-12-23",
        dueDate: "2026-12-30",
        snapshot: frozen.snapshot,
        rules: { ...ENGLISH_READING_DEFAULT_RULES, ...rules },
      },
    ],
    now: () => new Date("2026-12-23T01:00:00.000Z"),
  });
  return {
    ...real,
    save: vi.fn(real.save),
    submit: vi.fn(real.submit),
    presence: vi.fn(real.presence),
  } satisfies ReadingSource;
}
const open = (from: ReadingSource) =>
  render(<ReadingTaskApp taskId={TASK} source={from} listHref="/list" />);
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
/** 과제를 시작하고 1번에 ④ 를 고른다 */
async function begin() {
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  const first = await screen.findByRole("group", { name: /1번/ });
  fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
  return first;
}
const events = (from: ReturnType<typeof source>) =>
  from.presence.mock.calls.map(([, input]) => input.event);
function show(state: "hidden" | "visible") {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  fireEvent(document, new Event("visibilitychange"));
}
/** 창을 닫으려 할 때 — 브라우저가 한 번 더 묻는가 */
function closing() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(installDialogShim);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("지문 과제 — 푸는 도중에 나가기", () => {
  it("«나가기»는 답을 먼저 저장하고, 어떻게 되는지 알린 뒤에 나간다", async () => {
    const from = source({ timeLimitMinutes: 10 });
    open(from);
    await begin();
    expect(from.save).not.toHaveBeenCalled();
    click("나가기");
    const dialog = screen.getByRole("dialog", { name: "과제에서 나갈까요?" });
    expect(dialog).toHaveTextContent(
      "다시 들어오면 지금 묶음부터 이어서 풉니다",
    );
    expect(dialog).toHaveTextContent(
      /제한 시간은 나가 있는 동안에도 줄어듭니다\. 남은 시간 \d+:\d\d/,
    );
    expect(dialog).toHaveTextContent("선생님 기록에 남습니다");
    // 기다리지 않고 바로 저장한다 — 저장이 끝나야 나가는 길이 열린다
    const out = await within(dialog).findByRole("link", { name: "나가기" });
    expect(out).toHaveAttribute("href", "/list");
    expect(from.save).toHaveBeenCalledTimes(1);
    expect(from.save.mock.calls[0]![1]).toMatchObject({
      answers: { s1q1: "4" },
      advance: false,
    });
    out.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(out);
    expect(events(from)).toContain("exit");
  });

  it("«계속 풀기»면 창이 닫히고 풀던 답이 그대로다 — 나간 것으로 적지 않는다", async () => {
    const from = source();
    open(from);
    const first = await begin();
    click("나가기");
    // 제한 시간이 없는 과제에는 시간 이야기를 하지 않는다
    expect(screen.getByRole("dialog")).not.toHaveTextContent("제한 시간");
    click("계속 풀기");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(within(first).getByRole("radio", { name: /④/ })).toBeChecked();
    expect(events(from)).not.toContain("exit");
    expect(events(from)).not.toContain("away");
  });

  it("저장하지 못하면 나가는 길을 열지 않고, 다시 저장하게 한다", async () => {
    const from = source();
    const real = from.save.getMockImplementation()!;
    from.save.mockRejectedValueOnce(
      new ReadingSourceError("연결이 끊겼습니다.", 0, "NETWORK"),
    );
    open(from);
    await begin();
    click("나가기");
    const dialog = screen.getByRole("dialog");
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "답을 저장하지 못했습니다",
    );
    expect(within(dialog).queryByRole("link", { name: "나가기" })).toBeNull();
    from.save.mockImplementation(real);
    fireEvent.click(within(dialog).getByRole("button", { name: "다시 저장" }));
    expect(
      await within(dialog).findByRole("link", { name: "나가기" }),
    ).toBeVisible();
    expect(within(dialog).queryByRole("alert")).toBeNull();
  });

  it("다른 탭 · 앱으로 가려지는 순간 고친 답을 저장하고, 벗어난 것과 돌아온 것을 적는다", async () => {
    const from = source();
    open(from);
    await begin();
    from.presence.mockClear();
    show("hidden");
    await waitFor(() => expect(from.save).toHaveBeenCalledTimes(1));
    expect(events(from)).toEqual(["away"]);
    show("visible");
    expect(events(from)).toEqual(["away", "back"]);
    expect(from.presence).toHaveBeenLastCalledWith(TASK, {
      attempt: 1,
      event: "back",
    });
  });

  it("창을 닫거나 새로 고치려 하면 브라우저가 한 번 더 묻는다 — 푸는 동안에만", async () => {
    const from = source({ answerOnly: true });
    open(from);
    await screen.findByRole("button", { name: "시작" });
    expect(closing()).toBe(false);
    await begin();
    expect(closing()).toBe(true);
    click("제출");
    click("그대로 제출");
    await screen.findByText(/맞은 문항/);
    expect(closing()).toBe(false);
  });

  it("뒤로 가기로 화면이 사라져도 마지막에 고친 답을 저장한다", async () => {
    const from = source();
    const view = open(from);
    await begin();
    from.presence.mockClear();
    view.unmount();
    await waitFor(() => expect(from.save).toHaveBeenCalledTimes(1));
    expect(events(from)).toEqual(["away"]);
    const now = await from.view(TASK);
    expect(now.sets[0]!.bundles[0]!.questions[0]!.answer).toBe("4");
  });

  it("종이로 푸는 과제는 벗어난 것을 적지 않는다 — 종이를 보는 동안 화면이 꺼진다", async () => {
    const from = source({ answerOnly: true });
    open(from);
    await begin();
    show("hidden");
    await waitFor(() => expect(from.save).toHaveBeenCalledTimes(1));
    show("visible");
    expect(from.presence).not.toHaveBeenCalled();
    click("나가기");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("선생님 기록");
  });

  it("제출한 뒤에는 신호를 보내지 않고 «나가기»도 없다", async () => {
    const from = source();
    const view = open(from);
    await begin();
    click("다음 묶음");
    click("넘어가기");
    await screen.findByRole("group", { name: /2번/ });
    click("제출");
    click("그대로 제출");
    await screen.findByText(/맞은 문항/);
    expect(screen.queryByRole("button", { name: "나가기" })).toBeNull();
    from.presence.mockClear();
    show("hidden");
    view.unmount();
    expect(from.presence).not.toHaveBeenCalled();
  });

  it("시작하기 전에 나가면 기록에 남는다고 알린다 — 종이로 푸는 과제는 아니다", async () => {
    const one = open(source());
    expect(
      await screen.findByText(/푸는 도중에 나가면 .*기록에 남습니다/),
    ).toBeVisible();
    one.unmount();
    open(source({ answerOnly: true }));
    await screen.findByRole("button", { name: "시작" });
    expect(screen.queryByText(/기록에 남습니다/)).toBeNull();
  });
});
