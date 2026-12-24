/**
 * 수학 학습실 과제의 날짜 셈 — 순수 함수(서버 · 교사 미리보기 · 시험이 같이 쓴다).
 *
 * - 과제 날: 기간(`startDate` ~ `endDate`, 둘 다 포함) 안에서 요일(`weekdays`, ISO 1 = 월)이 맞는 날.
 * - 그날의 단원: 과제 날을 1일차부터 세어 `chapterKeys[(n - 1) % 길이]` — 단원을 차례로 돈다.
 * - 그날 몫이 끝났나: 게임마다 남긴 판 수가 `roundsPerGame` 이상.
 * 날짜는 전부 `YYYY-MM-DD`(학원 시간 KST 의 달력 날)다 — 시각을 섞지 않는다.
 */
import type {
  MathStudyHomeworkSettings,
} from "@/contracts/mathStudyHomework.contract";
import type { ArcadeGameId } from "@/lib/math-arcade/types";

const DAY_MS = 86_400_000;

const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** ISO 요일(1 = 월 … 7 = 일). */
export function isoWeekday(date: string): number {
  const day = new Date(toUtc(date)).getUTCDay();
  return day === 0 ? 7 : day;
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY_MS);
}

/** 기간 안의 과제 날 — 차례대로. */
export function homeworkDates(input: {
  startDate: string;
  endDate: string;
  weekdays: readonly number[];
}): string[] {
  const days = new Set(input.weekdays);
  const out: string[] = [];
  for (
    let at = toUtc(input.startDate);
    at <= toUtc(input.endDate);
    at += DAY_MS
  ) {
    const date = fromUtc(at);
    if (days.has(isoWeekday(date))) out.push(date);
  }
  return out;
}

/** 그 날이 과제 날이면 몇 번째(1부터)인가 · 전체 몇 날인가. 과제 날이 아니면 null. */
export function homeworkDayOf(
  input: {
    startDate: string;
    endDate: string;
    settings: Pick<MathStudyHomeworkSettings, "weekdays">;
  },
  date: string,
): { day: number; days: number } | null {
  const dates = homeworkDates({ ...input, weekdays: input.settings.weekdays });
  const index = dates.indexOf(date);
  return index < 0 ? null : { day: index + 1, days: dates.length };
}

/** n 번째(1부터) 과제 날의 단원. */
export function chapterOfDay(
  settings: Pick<MathStudyHomeworkSettings, "chapterKeys">,
  day: number,
): string {
  const keys = settings.chapterKeys;
  return keys[(day - 1) % keys.length]!;
}

/** 게임마다의 진행 — 과제의 게임 차례대로. `played` 는 그날 · 그 과제로 남긴 판의 게임들. */
export function dayProgress(
  settings: Pick<MathStudyHomeworkSettings, "games" | "roundsPerGame">,
  played: readonly string[],
): { games: { game: ArcadeGameId; done: number; need: number }[]; complete: boolean } {
  const counts = new Map<string, number>();
  for (const game of played) counts.set(game, (counts.get(game) ?? 0) + 1);
  const games = settings.games.map((game) => ({
    game,
    done: Math.min(counts.get(game) ?? 0, settings.roundsPerGame),
    need: settings.roundsPerGame,
  }));
  return { games, complete: games.every((each) => each.done >= each.need) };
}
