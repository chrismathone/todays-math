/**
 * 듣기평가 연습 — 서버가 보내는 꼴(`src/lib/english/listening/practice/view.ts`)이 학생 화면이 다시 적은 꼴
 * (`src/components/learn/english-listening/practice/types.ts`)에 들어가는가. 학생 화면은 영어 울타리 안이라
 * 서버 꼴을 부를 수 없어 두 벌이다 — 어긋나면 `npm run type-check` 가 이 파일에서 운다(시험 실행은 늘 초록).
 * 서버 · 학생 화면 갈래가 합쳐질 때 한 칸이라도 이름 · 꼴이 바뀌면 여기서 먼저 잡힌다.
 */
import { describe, expect, it } from "vitest";

import type {
  PracticeExamView as ServerExam,
  PracticeRunView as ServerRun,
} from "@/lib/english/listening/practice/view";
import type { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import type {
  PracticeExamView,
  PracticeRunView,
  PracticeToday,
} from "@/components/learn/english-listening/practice/types";

type LocalSource = ReturnType<typeof createLocalPracticeSource>;

// 서버 꼴 → 화면 꼴(들어가야 한다)
const run = (view: ServerRun): PracticeRunView => view;
const exam = (view: ServerExam): PracticeExamView => view;
// 메모리 원천의 오늘 숙제 꼴도 같다
const today = async (source: LocalSource): Promise<PracticeToday> =>
  source.today();

describe("서버 꼴 ⊂ 학생 화면 꼴", () => {
  it("판 · 실전 · 오늘 숙제 — 타입 검사가 잰다", () => {
    expect([run, exam, today].every((f) => typeof f === "function")).toBe(true);
  });
});
