/**
 * `/dev/listening-practice-teacher` — 듣기평가 연습 교사 화면을 서버 없이 돌린다(D-166 · Hi-fi H1 + A4 H4).
 *
 * 같은 화면(`PracticeTeacher`)을 메모리 원천(`createLocalTeacherSource` — 서버와 같은 순수 함수 · 지어낸 반 · 한 달 기록)에 붙인다.
 * 개발 서버에 `LISTENING_PRACTICE_DEV_ROOT` 가 있으면 그 폴더의 세트(음원 · 그림은 학생 시연의 `media/` 길, 세트 한 벌은
 * 옆 `set/{id}` 길), 없으면(운영 포함) 세트 저장소의 지금 판(학생 시연과 같은 원장 전용 `preview/` 길) — 2026-12-14 운영에 넣음.
 * 빈 자리는 지어낸 세트로 채운다.
 * `?scene=exam` 은 중2 과제를 «실전처럼»으로 낸 장면 · `?scene=big` 은 큰 반 장면(30명 매일 숙제 · 숙제 둘 — 인쇄 잘림 재기) · `?today=2026-12-01` 은 그날을 오늘로.
 * 🔴 운영 세트를 읽으니 최고관리자와 시연 계정(`LISTENING_DEMO_VIEWER_IDS`)만 — 학생 시연과 같은 관문.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { devPageVisible } from "@/lib/devPageAccess";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { DemoSet } from "@/components/english/listening/practice-teacher/demoData";
import { PracticeTeacherDevClient } from "./DevClient";

const demoSet = (set: ListeningPracticeSet): DemoSet => ({
  setId: set.setId,
  grade: set.grade,
  year: set.year,
  round: set.round,
  kind: set.kind,
  durationMs: set.items.reduce(
    (n, i) => n + (i.audio.endMs - i.audio.startMs),
    0,
  ),
  fabricated: false,
  items: set.items.map((i) => ({
    itemId: i.itemId,
    number: i.number,
    type: i.type,
    answer: i.answer,
    choices: i.choices.length,
    sentences: i.sentences.length,
  })),
});

export default async function PracticeTeacherDevPage({
  searchParams,
}: {
  searchParams: Promise<{ scene?: string; today?: string }>;
}) {
  await connection();
  if (!listeningPracticeEnabled() || !listeningServiceEnabled()) notFound();
  const useFolder =
    process.env.NODE_ENV !== "production" &&
    Boolean(
      process.env.LISTENING_PRACTICE_DEV_ROOT ||
      process.env.LISTENING_PRACTICE_DEV_DIR,
    );
  if (
    !(await devPageVisible(
      { directorOnly: true },
      { requireSuperAdmin: !useFolder, listeningDemo: true },
    ))
  )
    notFound();
  // `?scene=exam` — 중2 과제를 «실전처럼»으로 낸 장면 · `?scene=big` — 30명 매일 숙제 · 숙제 둘(인쇄 잘림을 재는 자리 · 검토 F3 · F4) · `?today=YYYY-MM-DD` — 달 첫날 띠 등
  const query = await searchParams;
  const scene =
    query.scene === "big" || query.scene === "exam" ? query.scene : "default";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(query.today ?? "")
    ? query.today
    : undefined;
  // 글(대본 · 발문 · 보기)은 넘기지 않는다 — 요약만. 한 벌은 그때 읽는다(개발 폴더 `set/{id}` · 운영 `preview/`).
  let real: DemoSet[];
  let originNote: string;
  if (useFolder) {
    const { practiceDevLibrary } =
      await import("@/lib/english/listening/practiceDevLibrary.server");
    const library = practiceDevLibrary();
    real = library.origin === "fake" ? [] : library.sets.map(demoSet);
    originNote =
      library.origin === "fake"
        ? "개발 자료 없음(LISTENING_PRACTICE_DEV_ROOT) — 세트는 모두 지어낸 것 · 소리는 신호음."
        : `개발 자료 — 세트 ${real.length}개` +
          (library.skipped.length
            ? ` · 건너뜀 ${library.skipped.length}`
            : "") +
          " · 빈 회차는 지어낸 세트(소리는 신호음)";
  } else {
    const { practiceCatalog } =
      await import("@/lib/english/listening/practice/runtime.server");
    real = (await practiceCatalog.list()).map(({ set }) => demoSet(set));
    originNote = `운영 자료 — 세트 ${real.length}개 · 빈 회차는 지어낸 세트(소리는 신호음)`;
  }
  return (
    <PracticeTeacherDevClient
      real={real}
      originNote={originNote}
      scene={scene}
      today={today}
      stored={!useFolder}
    />
  );
}
