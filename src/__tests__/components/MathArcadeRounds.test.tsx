import { StrictMode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArcadeApp } from "@/components/math-arcade/ArcadeApp";
import { LearningSoundsProvider } from "@/components/math-srs/LearningSounds";
import { LEARNING_MOTION_KEY } from "@/components/math-srs/LearningMotion";
import { LEARNING_SOUND_KEY } from "@/lib/math-srs/learningSoundEngine";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";
import { RAIN_END_LINE_PCT } from "@/lib/math-arcade/rain";
import type { ArcadeGameId, ArcadePool } from "@/lib/math-arcade/types";
import {
  installSoundWorld,
  soundWorld,
  SOUND_URLS,
} from "../helpers/learningSoundWorld";

const pool: ArcadePool = {
  grade: "초5",
  chapterKey: "초5::약수",
  chapterTitle: "약수",
  truth: Array.from({ length: 4 }, (_, index) => ({
    id: String(index),
    label: "약수",
    statement: `참인 문장 ${index + 1}`,
    answer: true,
    why: "두 수를 나눠 보아요.",
  })),
  cloze: [],
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const key = (value: string) => fireEvent.keyDown(document, { key: value });
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const sample = (name: string) => `/audio/math-learning/arcade-${name}.wav`;
const ready = () => button("건너뛰기");
const mount = (
  start: ArcadeGameId | "lobby" = "lobby",
  startRainMode: "choice" | "input" = "choice",
  seed = 20261211,
  studentId?: string,
) =>
  render(
    <StrictMode>
      <LearningSoundsProvider arcade>
        <ArcadeApp
          pool={pool}
          boardCards={[]}
          theme={JOURNEY_THEMES.classic}
          guide={null}
          today="done"
          seed={seed}
          start={start}
          startRainMode={startRainMode}
          studentId={studentId}
        />
      </LearningSoundsProvider>
    </StrictMode>,
  );

let world: ReturnType<typeof soundWorld>;
let browser: ReturnType<typeof installSoundWorld>;
async function loadSounds() {
  await act(async () => {
    for (const request of world.requests.splice(0)) request.reply();
  });
}
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
    ],
  });
  world = soundWorld({ active: true });
  browser = installSoundWorld(world);
});
afterEach(() => {
  cleanup();
  browser.restore();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("학습실의 준비, 확정 전이와 이 기기의 효과음", () => {
  it("덮개에서 답 키를 무시하고 첫 문제의 포커스와 연속 판정을 시작 순간에 맞춘다", () => {
    mount();
    fireEvent.click(button("참·거짓 가리기 시작"));
    expect(ready()).toHaveTextContent("준비");
    expect(ready()).toHaveFocus();
    key("1");
    expect(screen.queryByText("정답", { exact: true })).toBeNull();
    tick(700);
    expect(ready()).toHaveTextContent("시작");
    key("2");
    tick(500);
    expect(screen.queryByRole("button", { name: "건너뛰기" })).toBeNull();
    const firstQuestion = screen
      .getByRole("region", { name: "참·거짓 가리기" })
      .querySelector("[tabindex='-1']");
    expect(firstQuestion).toHaveFocus();
    expect(screen.queryByText("내 답", { exact: true })).toBeNull();
    key("1");
    expect(screen.getByText("정답", { exact: true })).toBeInTheDocument();
    expect(world.contexts).toHaveLength(0);
    expect(world.played).toEqual([]);
  });

  it("산성비 설정은 숫자 키로 시작하지 않고 Enter로 고른 모드·난이도를 저장한다", () => {
    const mounted = mount();
    fireEvent.click(button("연산 산성비 시작"));
    const inputMode = screen.getByRole("radio", { name: "직접 입력" });
    const hard = screen.getByRole("radio", { name: "어려움" });
    expect(screen.getByRole("radio", { name: "보통" })).toBeChecked();
    fireEvent.click(inputMode);
    fireEvent.click(hard);
    fireEvent.keyDown(hard, { key: "1" });
    expect(screen.queryByRole("button", { name: "건너뛰기" })).toBeNull();
    fireEvent.keyDown(hard, { key: "Enter" });
    expect(ready()).toBeVisible();
    fireEvent.click(ready());
    expect(screen.getByRole("textbox", { name: "방울의 답" })).toBeVisible();
    expect(screen.getByText("어려움")).toBeVisible();
    expect(localStorage.getItem("math-arcade:rain-setup:v1")).toBe(
      '{"mode":"input","difficulty":"hard"}',
    );
    mounted.unmount();
    mount();
    fireEvent.click(button("연산 산성비 시작"));
    expect(screen.getByRole("radio", { name: "직접 입력" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "어려움" })).toBeChecked();
  });

  it("건너뛰면 바로 시작하고 옛 준비 타이머가 다음 판에 남지 않는다", () => {
    mount("truth");
    fireEvent.click(ready());
    tick(1300);
    expect(screen.queryByRole("button", { name: "건너뛰기" })).toBeNull();
    key("2");
    expect(screen.getByText("내 답", { exact: true })).toBeInTheDocument();
    for (let index = 0; index < 4; index++) {
      fireEvent.click(button(/다음 문장|결과 보기/));
      if (index < 3) fireEvent.click(button("아직 모르겠어요"));
    }
    fireEvent.click(button("틀린 것만 다시"));
    expect(ready()).toHaveTextContent("준비");
  });

  it.each([
    ["로그인한 학생이면 한 판을 한 번만 계정에 보낸다", "학생-1", 1],
    ["학생이 없는 시연 화면은 보내지 않는다", undefined, 0],
  ])("%s", (_, studentId, times) => {
    const saves: { body: Record<string, unknown> }[] = [];
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      if (String(url).endsWith("/math-arcade/rounds"))
        saves.push({ body: JSON.parse(String(init!.body)) });
      return Promise.resolve(new Response(null, { status: 200 }));
    });
    mount("truth", "choice", 20261211, studentId);
    fireEvent.click(ready());
    for (let index = 0; index < 4; index++) {
      fireEvent.click(button("아직 모르겠어요"));
      fireEvent.click(button(/다음 문장|결과 보기/));
    }
    expect(screen.getByRole("heading", { name: "한 판 끝" })).toBeVisible();
    expect(saves).toHaveLength(times);
    if (times)
      expect(saves[0]!.body).toMatchObject({
        game: "truth",
        scope: pool.chapterKey,
        level: null,
        score: 0,
        total: 4,
      });
  });

  it("60초와 첫 방울은 준비가 끝나거나 건너뛴 뒤부터 센다", () => {
    mount("rain");
    tick(1000);
    expect(ready()).toHaveTextContent("시작");
    key("4");
    expect(screen.queryByText("남은 시간")).toBeNull();
    fireEvent.click(ready());
    expect(screen.getByText("1:00")).toBeInTheDocument();
    expect(screen.getByText("과녁이 아직 없어요")).toBeInTheDocument();
    tick(650);
    expect(screen.getByText(/^과녁 /)).toBeInTheDocument();
  });

  it.each(["choice", "input"] as const)(
    "산성비 %s 모드의 들판 끝 선은 규칙 높이에 있고 물이 네 칸일 때 강조된다",
    (mode) => {
      const { container } = mount("rain", mode);
      fireEvent.click(ready());
      const field = container.querySelector('[data-arcade-rect="problem"]');
      const endLine = screen.getByText("여기까지 차면 끝나요").parentElement;
      expect(field).toContainElement(endLine);
      expect(endLine).toHaveStyle({ bottom: `${RAIN_END_LINE_PCT}%` });
      expect(endLine).toHaveAttribute("aria-hidden", "true");
      expect(endLine).not.toHaveAttribute("data-water-last");

      for (
        let step = 0;
        step < 160 && !screen.queryByText("5칸 중 4칸");
        step++
      ) {
        tick(250);
      }

      expect(screen.getByText("5칸 중 4칸")).toBeInTheDocument();
      expect(endLine).toHaveAttribute("data-water-last", "true");
      expect(endLine).toHaveStyle({ bottom: `${RAIN_END_LINE_PCT}%` });
    },
  );

  it("켜고 난 뒤에만 준비·시작·답·완료를 내고, 한 답의 두 번 누름을 거른다", async () => {
    mount();
    expect(button("효과음")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button("효과음"));
    expect(localStorage.getItem(LEARNING_SOUND_KEY)).toBe("on");
    await loadSounds();
    expect(world.played).toEqual([]);
    fireEvent.click(button("참·거짓 가리기 시작"));
    tick(700);
    fireEvent.click(ready());
    act(() => {
      key("1");
      key("1");
    });
    expect(world.played).toEqual([
      sample("ready"),
      sample("start"),
      SOUND_URLS.correct,
    ]);
    tick(900);
    key("2");
    expect(world.played.at(-1)).toBe(SOUND_URLS.soft);
    fireEvent.click(button("다음 문장"));
    fireEvent.click(button("아직 모르겠어요"));
    fireEvent.click(button("다음 문장"));
    fireEvent.click(button("아직 모르겠어요"));
    fireEvent.click(button("결과 보기"));
    expect(world.played.slice(-3)).toEqual([
      SOUND_URLS.soft,
      SOUND_URLS.soft,
      SOUND_URLS.complete,
    ]);
    fireEvent.click(button("한 판 더"));
    expect(ready()).toHaveTextContent("준비");
  });

  it("기기에서 켜 둔 효과음과 움직임 줄이기를 독립적으로 읽는다", async () => {
    localStorage.setItem(LEARNING_SOUND_KEY, "on");
    localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    mount();
    expect(button("효과음")).toHaveAttribute("aria-pressed", "true");
    expect(world.contexts).toHaveLength(0);
    fireEvent.click(button("참·거짓 가리기 시작"));
    await loadSounds();
    fireEvent.click(ready());
    expect(world.played).toEqual([sample("start")]);
    fireEvent.click(button("효과음"));
    key("2");
    expect(world.played).toEqual([sample("start")]);
  });

  it("세 번째 연속에만 정답 뒤 밝은 소리를 한 번 더 낸다", async () => {
    mount();
    fireEvent.click(button("효과음"));
    await loadSounds();
    fireEvent.click(button("참·거짓 가리기 시작"));
    fireEvent.click(ready());
    for (let index = 0; index < 3; index++) {
      key("1");
      tick(900);
    }
    expect(world.played.slice(2)).toEqual([
      SOUND_URLS.correct,
      SOUND_URLS.correct,
      SOUND_URLS.correct,
      sample("streak"),
    ]);
  });

  it("산성비 물이 다 차면 들판 꼭대기까지 차오르는 동안(1.3초) 판을 붙들고 입력을 잠근다", async () => {
    // 원장님 12-11 «물이 다 차면 게임오버» → 네 칸째에는 물 높이 칸이 경고색, 다섯째에 들판을 다 채우며 끝난다.
    localStorage.setItem(LEARNING_SOUND_KEY, "on");
    mount("rain");
    fireEvent.click(ready());
    await loadSounds();
    let warned = false;
    for (
      let step = 0;
      step < 160 && !document.querySelector("[data-rain-ending='true']");
      step++
    ) {
      tick(250);
      if (
        !document.querySelector("[data-rain-ending='true']") &&
        document.querySelector("[data-water-last='true']")
      )
        warned = true;
    }
    expect(warned).toBe(true);
    const ending = document.querySelector("[data-rain-ending='true']");
    expect(ending).toBeInTheDocument();
    expect(ending!.querySelector("[data-flood='true']")).toHaveStyle({
      height: "100%",
    });
    expect(screen.getByText(/물에 잠겼어요/)).toBeInTheDocument();
    expect(button("그만하기")).toBeDisabled();
    expect([...ending!.querySelectorAll("[data-answer-control]")]).toHaveLength(
      4,
    );
    expect(
      [...ending!.querySelectorAll("[data-answer-control]")].every(
        (node) => (node as HTMLButtonElement).disabled,
      ),
    ).toBe(true);
    expect(world.played.at(-1)).toBe(sample("splash"));
    key("1");
    tick(1000);
    expect(ending).toBeInTheDocument();
    tick(310);
    expect(
      screen.getByRole("heading", { name: "한 판 끝" }),
    ).toBeInTheDocument();
    expect(world.played.at(-1)).toBe(SOUND_URLS.complete);
  });

  it("직접 입력은 방울 맞힘과 헛입력 뒤에도 초점을 유지한다", async () => {
    localStorage.setItem(LEARNING_SOUND_KEY, "on");
    mount("rain", "input");
    expect(screen.queryByRole("textbox", { name: "방울의 답" })).toBeNull();
    fireEvent.click(ready());
    await loadSounds();
    const input = screen.getByRole("textbox", { name: "방울의 답" });
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("inputmode", "numeric");
    tick(4500);
    expect(document.querySelector("[data-target='true']")).toBeNull();
    fireEvent.change(input, { target: { value: "６９" } });
    fireEvent.submit(input.closest("form")!);
    expect(screen.getByRole("status")).toHaveTextContent("맞았어요");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(world.played.at(-1)).toBe(SOUND_URLS.correct);
    fireEvent.change(input, { target: { value: "987" } });
    fireEvent.click(button("입력"));
    expect(screen.getByRole("status")).toHaveTextContent("맞는 방울이 없어요");
    expect(screen.getByText("5칸 중 0칸")).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(world.played.at(-1)).toBe(SOUND_URLS.soft);
  });

  it("블록 켜짐과 연쇄 단계마다 소리를 한 번씩 내고 처음 논 판의 최고 점수를 숨긴다", async () => {
    localStorage.setItem(LEARNING_SOUND_KEY, "on");
    mount("crush", "choice", 1);
    expect(screen.queryByRole("timer")).toBeNull();
    fireEvent.click(ready());
    await loadSounds();
    expect(screen.getByRole("timer")).toHaveTextContent("3:00");
    const field = screen.getByRole("textbox", { name: "계산 답" });
    function answer(value: string) {
      fireEvent.change(field, { target: { value } });
      fireEvent.submit(field.closest("form")!);
    }
    // 판에는 같은 답이 둘 없다. 보통 판은 2026-12-14 부터 섞인 블록이 나와 판이 바뀌었다 —
    // 이 일곱을 켜 두면 «6»이 빨강 묶음을 터뜨리고, 그 자리로 내려온 켜진 블록이 둘째 단계를 잇는다
    // (씨앗 1 · 초5 · 보통 판에서 엔진으로 찾은 차례).
    for (const value of ["4", "38", "5", "15", "9", "16", "25"]) answer(value);
    expect(world.played).toEqual(Array(7).fill(SOUND_URLS.correct));
    answer("6");
    const streaks = () =>
      world.played.filter((cue) => cue === sample("streak"));
    expect(streaks()).toHaveLength(1);
    tick(420);
    expect(screen.getByText("연쇄 2")).toBeVisible();
    expect(streaks()).toHaveLength(2);
    expect(
      world.contexts[0]!.sources.at(-1)!.playbackRate.value,
    ).toBeGreaterThan(1);
    tick(420);
    answer("9999999");
    expect(world.played.at(-1)).toBe(SOUND_URLS.soft);
    // 켜진 블록이 10초 뒤 사라지며 저절로 터질 수 있고, 헛입력의 블록 때문에 넘쳐 일찍 끝날 수도 있다 —
    // 브라우저처럼 잘게 흘려(터짐 연출이 끝나게) 판이 끝나는 순간에 멈춘다.
    for (
      let left = 176_000 - 840;
      left > 0 && !(field as HTMLInputElement).disabled;
      left -= 100
    )
      tick(Math.min(100, left));
    expect(field).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      /시간이 다 됐어요|블록이 위까지 찼어요/,
    );
    expect(world.played.at(-1)).toBe(SOUND_URLS.complete);
    tick(650);
    expect(
      screen.getByRole("heading", { name: "한 판 끝" }),
    ).toBeInTheDocument();
    // 처음 논 판 — «내 최고»는 앞선 기록이 있을 때만(다섯 게임과 같은 규칙)
    expect(screen.queryByText(/^내 최고/)).toBeNull();
    expect(
      world.played.filter((cue) => cue === SOUND_URLS.complete),
    ).toHaveLength(1);
    fireEvent.click(button("설정 바꾸기"));
    expect(screen.getByRole("radio", { name: "보통" })).toBeChecked();
    expect(screen.getByText(/같은 색 켜진 블록이 3개 이상/)).toBeVisible();
  });
});
