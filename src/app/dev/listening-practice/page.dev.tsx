/**
 * `/dev/listening-practice` — 듣기평가 연습 학생 화면을 서버 없이 돌린다(D-166 · Hi-fi H1).
 *
 * 같은 화면(`ListeningPracticeApp`)을 메모리 원천(`createLocalPracticeSource` — 서버와 같은 순수 함수 · 메모리 표)에 붙인다.
 * 세트는 저장소 밖 `LISTENING_PRACTICE_DEV_ROOT` 에서 읽고, 없으면 지어낸 세트 하나. 음원 · 그림은 옆 `media/` 길.
 * 🔴 개발 서버 전용 — 운영 빌드는 `page.dev.tsx` 를 모르고, 검수 빌드에서도 `devPageVisible()` 가 닫는다.
 *
 * 주소 꼬리: `?grade=high1` — 학생의 학년(기본 중2 · 시안의 장면) · `?set={setId}&no=7` — 그 세트의 그 번호부터 바로 연다
 * (원장님이 문항을 차례 없이 보신다 — 화면 아래 «문항 바로 열기»가 이 꼬리를 짓는다) ·
 * `?stage=wrong` — 그 단계로 바로 연다(위 «단계 바로 가기» 띠 · `practiceDevStages.ts`) ·
 * `?fake=1` — 뿌리가 있어도 지어낸 세트 하나로(지어낸 글이라 화면을 찍어 보고서에 싣는다 · 소리가 짧아 실전 · 회차 끝까지 금방 간다).
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  LISTENING_PRACTICE_GRADES,
  type ListeningPracticeGrade,
} from "@/contracts/listeningPractice.contract";
import { devPageVisible } from "@/lib/devPageAccess";
import {
  fakePracticeDevLibrary,
  practiceDevLibrary,
} from "@/lib/english/listening/practiceDevLibrary.server";
import { ListeningPracticeDevClient } from "./DevClient";

export default async function ListeningPracticeDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!(await devPageVisible())) notFound();
  const params = await searchParams;
  const library =
    params.fake === "1" ? fakePracticeDevLibrary() : practiceDevLibrary();
  const grade = (LISTENING_PRACTICE_GRADES as readonly string[]).includes(
    String(params.grade),
  )
    ? (params.grade as ListeningPracticeGrade)
    : "middle2";
  const variants = library.sets.filter((s) => s.kind !== "original").length;
  const originNote =
    library.origin === "fake"
      ? "개발 자료 — 지어낸 세트 하나(LISTENING_PRACTICE_DEV_ROOT 가 없다)."
      : `개발 자료 — 세트 ${library.sets.length}개(원본 ${library.sets.length - variants} · 변형 ${variants})` +
        (library.skipped.length ? ` · 건너뜀 ${library.skipped.length}` : "");
  const jumpSet = library.sets.find((s) => s.setId === params.set);
  const jumpNo = Number(params.no);
  return (
    <ListeningPracticeDevClient
      sets={library.sets}
      labels={library.labels}
      grade={grade}
      originNote={originNote}
      skipped={library.skipped.map((s) => `${s.file} — ${s.reason}`)}
      startSetId={jumpSet?.setId ?? null}
      startNo={jumpSet?.items.some((i) => i.number === jumpNo) ? jumpNo : null}
      startStage={typeof params.stage === "string" ? params.stage : null}
      fake={params.fake === "1"}
    />
  );
}
