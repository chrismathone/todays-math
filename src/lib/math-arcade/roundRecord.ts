import {
  ARCADE_ROUND_ITEMS_MAX,
  ARCADE_ROUND_LABEL_MAX,
  type ArcadeRoundInput,
} from "@/contracts/mathArcade.contract";
import type { ArcadeRoundHomework } from "@/contracts/mathStudyHomework.contract";
import { kstDateOf } from "@/lib/kstDate";
import type { CrushSummary } from "./crush";
import type { ArcadeSummary } from "./types";
import { updateWeakKinds, weakKindList, type WeakKinds } from "./weak";

/** 한 판 끝 → 학생 계정에 남길 한 줄. 순수 함수다 — 보내는 일은 `sendArcadeRound`. */
type Level = ArcadeRoundInput["level"];
type Item = ArcadeRoundInput["items"][number];

/** 틀린 것이 «어느 개념 · 유형»인지 말해 주는 게임. 연산 산성비의 식 하나하나는 남기지 않는다. */
const NAMED = new Set<ArcadeSummary["game"]>([
  "truth",
  "chosung",
  "board",
  "example",
  "drill",
  "nextLine",
]);

const itemOf = (kind: string, label: string, right: boolean): Item => ({
  kind: kind.slice(0, 120),
  label: label.trim().slice(0, ARCADE_ROUND_LABEL_MAX) || kind.slice(0, 120),
  right,
});

/** 틀린 것만 다시 한 판은 남기지 않는다(null) — 브라우저의 «내 기록»과 같은 규칙. */
export function arcadeRoundRecord(
  roundId: string,
  scope: string,
  level: Level,
  summary: ArcadeSummary,
): ArcadeRoundInput | null {
  if (summary.retryOnly) return null;
  const items = summary.results
    ? summary.results.map((r) => itemOf(r.kind, r.label, r.right))
    : NAMED.has(summary.game)
      ? summary.wrong.map((w) => itemOf(w.id, w.label ?? w.prompt, false))
      : [];
  return {
    roundId,
    game: summary.game,
    scope,
    level,
    score: summary.score,
    total: summary.total,
    elapsedMs: Math.round(summary.elapsedMs),
    items: items.slice(0, ARCADE_ROUND_ITEMS_MAX),
  };
}

export function crushRoundRecord(
  roundId: string,
  scope: string,
  level: Level,
  summary: CrushSummary,
): ArcadeRoundInput {
  return {
    roundId,
    game: "crush",
    scope,
    level,
    score: summary.score,
    total: null,
    elapsedMs: null,
    items: [],
  };
}

/** 유형마다 첫 답을 전부 적는 게임 — 틀린 것만 적는 게임으로는 «이제 맞힌다»를 셀 수 없다. */
const COUNTED = new Set(["drill", "example"]);

/** 저장된 판들(옛것부터)에서 «다시 볼 유형»을 센다 — 셈은 `weak.ts` 하나다. */
export function arcadeWeakOf(
  rounds: readonly { game: string; scope: string; items: readonly Item[] }[],
) {
  const byScope = new Map<string, WeakKinds>();
  const labels = new Map<string, string>();
  for (const { game, scope, items } of rounds) {
    if (!COUNTED.has(game)) continue;
    byScope.set(scope, updateWeakKinds(byScope.get(scope) ?? {}, items));
    for (const { kind, label } of items) labels.set(kind, label);
  }
  return [...byScope]
    .flatMap(([scope, weak]) =>
      weakKindList(weak).map((kind) => ({
        scope,
        kind,
        label: labels.get(kind)!,
        level: weak[kind]!,
      })),
    )
    .sort((a, b) => b.level - a.level);
}

/** 판들(옛것부터) → 학원 날짜마다 한 줄. 점수제 게임은 판 수에만 든다. */
export function arcadeDaysOf(
  rows: readonly { playedAt: Date; score: number; total: number | null }[],
) {
  const days = new Map<
    string,
    { date: string; rounds: number; right: number; asked: number }
  >();
  for (const { playedAt, score, total } of rows) {
    const date = kstDateOf(playedAt);
    const day = days.get(date) ?? { date, rounds: 0, right: 0, asked: 0 };
    day.rounds++;
    if (total !== null) {
      day.right += score;
      day.asked += total;
    }
    days.set(date, day);
  }
  return [...days.values()];
}

/**
 * 학생 계정에 보낸다. 같은 판은 번호가 같아 다시 보내도 한 줄이다 — 끊기거나 서버가 잠깐 못 받으면 두 번 더 보낸다.
 * 놀이를 막지 않는다: 끝내 못 보내도 판은 끝난다.
 * `homework` 를 주면 수학 학습실 과제의 몫으로 보낸다 — 서버가 그 과제 날이 아니라고 하면(422) 다시 보내지 않고 false.
 */
export async function sendArcadeRound(
  studentId: string,
  round: ArcadeRoundInput,
  wait: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms)),
  homework?: ArcadeRoundHomework | null,
): Promise<boolean> {
  const body = JSON.stringify(homework ? { ...round, homework } : round);
  for (const delay of [0, 2_000, 10_000]) {
    if (delay) await wait(delay);
    try {
      const response = await fetch("/api/learn/math-arcade/rounds", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-student-id": studentId,
        },
        body,
        keepalive: true,
      });
      if (response.ok) return true;
      if (response.status < 500) return false;
    } catch {
      // 연결이 끊겼다 — 조금 뒤 다시 보낸다
    }
  }
  return false;
}
