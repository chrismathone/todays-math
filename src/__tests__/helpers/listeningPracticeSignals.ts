/**
 * 듣기평가 연습 신호 시험의 바탕 — 손으로 짓는 꾸러미. 사건의 `t` 는 화면을 연 때부터의 ms(시험이 정한다).
 * 학생 이름 · 글은 지어낸 것이다.
 */
import type {
  PracticeSignalEventInput,
  PracticeSignalStep,
} from "@/contracts/listeningPracticeSignals.contract";
import { practiceSignalPacketSchema } from "@/contracts/listeningPracticeSignals.contract";
import type { SignalPacketRow } from "@/lib/english/listening/practice/signals/timeline";
import type { SignalItemContext } from "@/lib/english/listening/practice/signals/runSignals";
import { practiceItem, uuid } from "./listeningPracticeFixture";

let counter = 0;
export const nextUuid = () => uuid(700_000 + ++counter);

/** 화면 하나 — 꾸러미를 차례로 짓는다 */
export function screen(
  session = nextUuid(),
  receivedAt = Date.UTC(2026, 11, 11, 1),
) {
  let seq = 0;
  let received = receivedAt;
  return {
    session,
    packet(
      step: PracticeSignalStep,
      round: number,
      events: PracticeSignalEventInput[],
    ): SignalPacketRow {
      const lastT = events.reduce((m, e) => Math.max(m, e.t), 0);
      const packet = practiceSignalPacketSchema.parse({
        v: 1,
        packetId: nextUuid(),
        session,
        seq: seq++,
        step,
        round,
        sentT: lastT,
        sentAt: received,
        events,
      });
      received += 1_000;
      return { packet, receivedAt: new Date(received).toISOString() };
    },
  };
}

/** 합성 문항(정답 2 · 문장 셋 — «Do you like apples?» · «I bought a new backpack yesterday.» · «Yes, it is.») */
export function itemContext(
  n = 1,
  type = "reply",
  answer = 2,
): SignalItemContext {
  const item = practiceItem(n, type, answer);
  return {
    itemId: item.itemId,
    number: item.number,
    type: item.type,
    answer: item.answer,
    sentences: item.sentences.map((s) => ({
      index: s.index,
      speaker: s.speaker,
      en: s.en,
    })),
  };
}

/** 받아쓰기 글자 키를 차례로 — [t, ch, ok?, want?] */
export function keys(
  s: number,
  slot: number,
  list: [number, string, boolean?, string?][],
  startPos = 0,
): PracticeSignalEventInput[] {
  let pos = startPos;
  return list.map(([t, ch, ok = true, want]) => {
    const event: PracticeSignalEventInput = {
      type: "key",
      t,
      s,
      slot,
      pos,
      ch,
      ok,
      ...(want ? { want } : {}),
    };
    if (ok) pos++;
    return event;
  });
}
