/**
 * `/dev/listening-practice-teacher` — 듣기평가 연습 교사 화면을 서버 없이 돌린다(D-166 · Hi-fi H1 + A4 H4).
 *
 * 같은 화면(`PracticeTeacher`)을 메모리 원천(`createLocalTeacherSource` — 서버와 같은 순수 함수 · 지어낸 반 · 한 달 기록)에 붙인다.
 * 세트는 저장소 밖 `LISTENING_PRACTICE_DEV_ROOT` 에서 읽고(학생 시연 `/dev/listening-practice` 와 같은 읽기), 빈 자리는 지어낸 세트로 채운다.
 * 음원 · 그림은 학생 시연의 `media/` 길, 세트 한 벌은 옆 `set/{id}` 길.
 * `?scene=big` 은 큰 반 장면(30명 매일 숙제 · 숙제 둘 — 인쇄 잘림 재기) · `?today=2026-12-01` 은 그날을 오늘로.
 * 🔴 개발 서버 전용 — 운영 빌드는 `page.dev.tsx` 를 모르고, 검수 빌드에서도 `devPageVisible()` 가 닫는다.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { devPageVisible } from "@/lib/devPageAccess";
import { practiceDevLibrary } from "@/lib/english/listening/practiceDevLibrary.server";
import type { DemoSet } from "@/components/english/listening/practice-teacher/demoData";
import { PracticeTeacherDevClient } from "./DevClient";

export default async function PracticeTeacherDevPage({
  searchParams,
}: {
  searchParams: Promise<{ scene?: string; today?: string }>;
}) {
  await connection();
  if (!(await devPageVisible())) notFound();
  // `?scene=big` — 30명 매일 숙제 · 숙제 둘(인쇄 잘림을 재는 자리 · 검토 F3 · F4) · `?today=YYYY-MM-DD` — 달 첫날 띠 등
  const query = await searchParams;
  const scene = query.scene === "big" ? "big" : "default";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(query.today ?? "")
    ? query.today
    : undefined;
  const library = practiceDevLibrary();
  // 글(대본 · 발문 · 보기)은 넘기지 않는다 — 요약만. 한 벌은 `set/{id}` 길로 그때 읽는다.
  const real: DemoSet[] =
    library.origin === "fake"
      ? []
      : library.sets.map((set) => ({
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
        }));
  const originNote =
    library.origin === "fake"
      ? "개발 자료 없음(LISTENING_PRACTICE_DEV_ROOT) — 세트는 모두 지어낸 것 · 음원 없음."
      : `개발 자료 — 세트 ${real.length}개` +
        (library.skipped.length ? ` · 건너뜀 ${library.skipped.length}` : "") +
        " · 빈 회차는 지어낸 세트(음원 없음)";
  return (
    <PracticeTeacherDevClient
      real={real}
      originNote={originNote}
      scene={scene}
      today={today}
    />
  );
}
