/**
 * `/dev/listening-practice` — 원장용 듣기평가 연습 학생 화면(D-166).
 *
 * 같은 화면(`ListeningPracticeApp`)을 메모리 원천(`createLocalPracticeSource` — 서버와 같은 순수 함수 · 메모리 표)에 붙인다.
 * 개발 폴더가 있으면 폴더와 `media/`, 운영 자료는 세트 저장소의 지금 판과 원장 전용 `preview/`를 읽는다.
 *
 * 주소 꼬리: `?grade=high1` — 학생의 학년(기본 중2 · 시안의 장면) · `?set={setId}&no=7` — 그 세트의 그 번호부터 바로 연다
 * (원장님이 문항을 차례 없이 보신다 — 화면 아래 «문항 바로 열기»가 이 꼬리를 짓는다) ·
 * `?stage=wrong` — 그 단계로 바로 연다(위 «단계 바로 가기» 띠 · `practiceDevStages.ts`) ·
 * 개발 서버의 `?fake=1` — 뿌리가 있어도 지어낸 세트 하나로 연다.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { listeningPracticeGradeSchema } from "@/contracts/listeningPractice.contract";
import {
  gradeLabel,
  KIND_LONG,
  roundTitle,
} from "@/components/learn/english-listening/practice/labels";
import { auth } from "@/lib/auth";
import { canUseDevLauncher } from "@/lib/devLauncher/access";
import { devPageVisible } from "@/lib/devPageAccess";
import { summarizeDevSet } from "@/lib/english/listening/practiceDevStages";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";
import { ListeningPracticeDevClient } from "./DevClient";

export default async function ListeningPracticeDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!listeningPracticeEnabled() || !listeningServiceEnabled()) notFound();
  const params = await searchParams;
  const development = process.env.NODE_ENV !== "production";
  const fake = development && params.fake === "1";
  const useFolder =
    development &&
    Boolean(
      fake ||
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

  const grade =
    listeningPracticeGradeSchema.safeParse(params.grade).data ?? "middle2";
  const library = useFolder
    ? await import("@/lib/english/listening/practiceDevLibrary.server").then(
        ({ fakePracticeDevLibrary, practiceDevLibrary }) =>
          fake ? fakePracticeDevLibrary() : practiceDevLibrary(),
      )
    : null;
  const sets = library
    ? library.sets.map(summarizeDevSet)
    : await import("@/lib/english/listening/practice/runtime.server").then(
        async ({ practiceCatalog }) =>
          (await practiceCatalog.list()).map(({ set }) => summarizeDevSet(set)),
      );
  const labels =
    library?.labels ??
    Object.fromEntries(
      sets.map((set) => [
        set.setId,
        `${gradeLabel(set.grade)} ${roundTitle(set.year, set.round)} · ${KIND_LONG[set.kind]}`,
      ]),
    );
  const skipped = library?.skipped.map((s) => `${s.file} — ${s.reason}`) ?? [];
  const originals = sets.filter((s) => s.kind === "original").length;
  const originNote =
    library?.origin === "fake"
      ? "개발 자료 — 지어낸 세트 하나."
      : `${library ? "개발 자료" : "운영 자료"} — 세트 ${sets.length}개(원본 ${originals} · 변형 ${sets.length - originals})` +
        (skipped.length ? ` · 건너뜀 ${skipped.length}` : "");
  const jumpSet = sets.find((s) => s.setId === params.set);
  const jumpNo = Number(params.no);
  return (
    <ListeningPracticeDevClient
      {...(library ? { sets: library.sets } : { storedSets: sets })}
      labels={labels}
      grade={grade}
      originNote={originNote}
      skipped={skipped}
      startSetId={jumpSet?.setId ?? null}
      startNo={jumpSet?.items.some((i) => i.number === jumpNo) ? jumpNo : null}
      startStage={typeof params.stage === "string" ? params.stage : null}
      fake={fake}
      demoViewer={!useFolder && !canUseDevLauncher((await auth())?.user)}
    />
  );
}
