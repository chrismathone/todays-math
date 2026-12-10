/**
 * 판 전체(화면)의 신호 — 시작 · 끝 · 떠남(중단 자리) · 이탈 · 창 초점 · 기기 · 다시 열기 · 요청 실패 · 실제 들은 시간 ·
 * 소리(재생 · 멈춤 · 끊음 · 실패 · 버퍼링 · 늦게 시작). 문항 판과 실전이 같이 쓴다. 순수 함수.
 */
import type { PracticeSignalStep } from "@/contracts/listeningPracticeSignals.contract";
import {
  medianOf,
  ofType,
  type MedianOf,
  type SignalSession,
} from "./timeline";

export interface AudioSignals {
  plays: number;
  ends: number;
  pauses: number;
  resumes: number;
  /** 재생 중에 넘김 · 다른 구간 */
  cuts: number;
  fails: number;
  stalls: number;
  stallMs: number;
  /** 누름 → 소리 난 때(늦게 시작) — 중앙값과 재생마다의 값(기간 지표가 다시 모은다) */
  startDelay: MedianOf;
  startDelays: number[];
  /** 소리가 실제로 난 시간의 합 — 재생 구간(재생 · 이어 듣기 → 끝 · 멈춤 · 끊음 · 실패)에서 그 안의 버퍼링을 뺐다(검토 S1) */
  heardMs: number;
}

export interface PageSignals {
  packets: number;
  /** 판 화면을 연 수 — 1 보다 크면 다시 열었다(새로 고침 · 이어 하기) */
  sessions: number;
  reloads: number;
  resumes: number;
  /** 본 기기(차례대로 · 겹침 없이) · 마지막 화면 크기 */
  devices: ("phone" | "tablet" | "pc")[];
  screen: { w: number; h: number; touch: boolean } | null;
  inputs: ("touch" | "mouse" | "pen" | "keyboard" | "softkeyboard")[];
  hidden: { count: number; ms: number };
  blur: { count: number; ms: number };
  /** 마지막 떠남 — 안 끝난 판이면 중단 자리 */
  leave: {
    via: "exit" | "pagehide";
    step: PracticeSignalStep;
    round: number;
  } | null;
  netFails: { event: number; signal: number; media: number };
  /** 화면을 열어 둔 시간의 합(화면마다 첫 사건 → 마지막) · 그 가운데 이탈 */
  openMs: number;
  awayMs: number;
  audio: AudioSignals;
}

export function audioSignals(
  sessions: readonly SignalSession[],
  pick: (x: SignalSession["events"][number]) => boolean = () => true,
): AudioSignals {
  let heardMs = 0;
  const out: Omit<AudioSignals, "startDelay" | "startDelays" | "heardMs"> = {
    plays: 0,
    ends: 0,
    pauses: 0,
    resumes: 0,
    cuts: 0,
    fails: 0,
    stalls: 0,
    stallMs: 0,
  };
  const delays: number[] = [];
  for (const session of sessions) {
    let playing: number | null = null;
    /** 지금 재생 구간 안에서 버퍼링으로 멈춘 ms — 구간을 닫을 때 뺀다(소리가 안 난 시간) */
    let stalled = 0;
    const close = (t: number) => {
      if (playing !== null) heardMs += Math.max(0, t - playing - stalled);
      playing = null;
      stalled = 0;
    };
    for (const x of session.events) {
      if (!pick(x)) continue;
      const e = x.e;
      switch (e.type) {
        case "play":
          out.plays++;
          if (e.delay !== undefined) delays.push(e.delay);
          // 앞 구간이 끝 사건 없이 새 구간으로 넘어갔다(재생기가 앞을 멈췄다)
          close(x.t);
          playing = x.t;
          break;
        case "resume":
          out.resumes++;
          if (playing === null) playing = x.t;
          break;
        case "pause":
        case "stop":
        case "end":
        case "audioFail":
          if (e.type === "pause") out.pauses++;
          if (e.type === "stop") out.cuts++;
          if (e.type === "end") out.ends++;
          if (e.type === "audioFail") out.fails++;
          close(x.t);
          break;
        case "stall":
          out.stalls++;
          out.stallMs += e.ms;
          if (playing !== null) stalled += e.ms;
          break;
        default:
      }
    }
  }
  return {
    ...out,
    startDelay: medianOf(delays),
    startDelays: delays,
    heardMs,
  };
}

export function pageSignals(
  sessions: readonly SignalSession[],
  packets: number,
): PageSignals {
  const devices: PageSignals["devices"] = [];
  const inputs: PageSignals["inputs"] = [];
  let screen: PageSignals["screen"] = null;
  let reloads = 0;
  let resumes = 0;
  let leave: PageSignals["leave"] = null;
  const netFails = { event: 0, signal: 0, media: 0 };
  let openMs = 0;
  let awayMs = 0;
  for (const session of sessions) {
    for (const x of ofType(session.events, "open")) {
      if (x.e.nav === "reload") reloads++;
      if (x.e.resume) resumes++;
    }
    for (const x of ofType(session.events, "device")) {
      if (devices.at(-1) !== x.e.kind) devices.push(x.e.kind);
      screen = { w: x.e.w, h: x.e.h, touch: x.e.touch };
    }
    for (const x of ofType(session.events, "input"))
      if (!inputs.includes(x.e.via)) inputs.push(x.e.via);
    for (const x of ofType(session.events, "leave"))
      leave = { via: x.e.via, step: x.step, round: x.round };
    for (const x of ofType(session.events, "netFail")) netFails[x.e.what]++;
    const first = session.events[0]?.t ?? 0;
    openMs += Math.max(0, session.lastT - first);
    awayMs += session.away.reduce((sum, [a, b]) => sum + (b - a), 0);
  }
  return {
    packets,
    sessions: sessions.length,
    reloads,
    resumes,
    devices,
    screen,
    inputs,
    hidden: sum(sessions.map((s) => s.hidden)),
    blur: sum(sessions.map((s) => s.blur)),
    leave,
    netFails,
    openMs,
    awayMs,
    audio: audioSignals(sessions),
  };
}

const sum = (list: readonly { count: number; ms: number }[]) =>
  list.reduce((a, b) => ({ count: a.count + b.count, ms: a.ms + b.ms }), {
    count: 0,
    ms: 0,
  });
