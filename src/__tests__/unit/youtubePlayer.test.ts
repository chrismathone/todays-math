import { afterEach, expect, it, vi } from "vitest";

import { createYouTubePlayer } from "@/components/learn/youtubePlayer";

afterEach(() => vi.unstubAllGlobals());

it("유튜브 조작을 막고 처음 재생부터 끝날 때까지만 영상을 표시한다", async () => {
  const states = { PLAYING: 1, PAUSED: 2, ENDED: 0, BUFFERING: 3 };
  const iframe = document.createElement("iframe");
  iframe.allow = "autoplay; encrypted-media";
  type Options = ConstructorParameters<NonNullable<Window["YT"]>["Player"]>[1];
  type YouTube = InstanceType<NonNullable<Window["YT"]>["Player"]>;
  let mock!: { options: Options; youtube: YouTube };
  const unloadModule = vi.fn();
  vi.stubGlobal("YT", {
    PlayerState: states,
    Player: class implements YouTube {
      constructor(mount: HTMLElement, input: Options) {
        mock = { options: input, youtube: this };
        mount.replaceWith(iframe);
      }

      unloadModule = unloadModule;
      playVideo = vi.fn();
      pauseVideo = vi.fn();
      seekTo = vi.fn();
      getCurrentTime = () => 0;
      getDuration = () => 0;
      setPlaybackRate = vi.fn();

      getIframe() {
        return iframe;
      }

      destroy() {
        iframe.remove();
      }
    },
  });
  const onEvent = vi.fn();
  const opening = createYouTubePlayer({
    host: document.createElement("div"),
    videoUrl: "https://www.youtube.com/watch?v=hifiLect006",
    title: "최대공약수 구하기",
    start: 0,
    onEvent,
  });
  await Promise.resolve();
  const { options, youtube } = mock;
  const events = options.events!;
  expect(iframe.style.opacity).toBe("0");
  events.onReady?.();
  const player = await opening;
  try {
    expect(options.host).toBe("https://www.youtube-nocookie.com");
    expect(options.playerVars?.cc_load_policy).toBe(0);
    expect(unloadModule.mock.calls).toEqual([["captions"], ["cc"]]);
    unloadModule.mockClear();
    events.onApiChange?.({ target: youtube });
    expect(unloadModule.mock.calls).toEqual([["captions"], ["cc"]]);
    expect(iframe).toHaveAttribute("inert");
    expect(iframe.tabIndex).toBe(-1);
    expect(iframe.style.pointerEvents).toBe("none");
    expect(iframe.allow).toBe("autoplay; encrypted-media");
    expect(iframe.style.visibility).toBe("");
    expect(iframe.style.display).toBe("");
    expect(iframe.title).toBe("«최대공약수 구하기» 영상");
    unloadModule.mockClear();
    events.onStateChange?.({ data: states.BUFFERING });
    expect(iframe.style.opacity).toBe("0");
    expect(unloadModule).not.toHaveBeenCalled();
    // 자동 자막은 준비 · API 변경 때 걷어도 재생이 시작되면 다시 켜진다(2026-12-17 헤드리스 실측) — 재생마다 걷는다
    events.onStateChange?.({ data: states.PLAYING });
    expect(iframe.style.opacity).toBe("1");
    expect(unloadModule.mock.calls).toEqual([["captions"], ["cc"]]);
    events.onStateChange?.({ data: states.PAUSED });
    expect(iframe.style.opacity).toBe("1");
    events.onStateChange?.({ data: states.ENDED });
    expect(iframe.style.opacity).toBe("0");
    events.onStateChange?.({ data: states.PLAYING });
    expect(iframe.style.opacity).toBe("1");
    expect(onEvent.mock.calls).toEqual([
      ["buffering"],
      ["playing"],
      ["paused"],
      ["ended"],
      ["playing"],
    ]);
  } finally {
    player.destroy();
  }
});
