/**
 * 교사의 «학생 화면» 원천(원장님 2026-12-22) — 실제 세트를 학생 화면 그대로 열어 보되 학생 기록은 적지 않는다.
 *
 * 세트 목록 · 세트 · 음원 · 그림은 교사 미리 듣기(`/api/english/listening/practice/preview/**` — GET · HEAD 만 · 영어듣기 메뉴),
 * 판 · 실전은 메모리 원천(`createLocalPracticeSource` — 서버와 같은 순수 함수 · 메모리 표)이다. 학생 API(`/api/english/learn/**`)는
 * 부르지 않는다 — 시연(`/dev/listening-practice` 의 원장 preview 길)과 같은 짜임이고 주소만 교사 미리 듣기다.
 * 숙제는 없다(지어낸 숙제를 싣지 않는다) — 회차 · 실전처럼을 연다.
 */
import {
  listeningPracticeSetSchema,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import {
  PracticeSourceError,
  type PracticeSource,
} from "@/components/learn/english-listening/practice/source";
import type { PracticeCatalog } from "@/lib/english/listening/practice/catalog";
import type { CatalogSetSummary } from "@/lib/english/listening/practice/homework";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";
import { PracticeRequestError, type TeacherPracticeSource } from "./source";

/** 교사 원천의 거절을 학생 화면의 까닭으로(404 는 «찾을 수 없음» 한 줄) */
function asSourceError(error: unknown): unknown {
  if (error instanceof PracticeRequestError)
    return new PracticeSourceError(error.status, error.code, error.message);
  return error;
}

/** 교사 미리 듣기로 읽는 세트 목록 — 연 회차만 읽고 한 번 읽은 것은 쥔다(«학생 화면»과 단계 편집의 미리보기가 같이 쓴다) */
export function teacherPreviewCatalog(
  teacher: Pick<TeacherPracticeSource, "previewSets" | "previewSet">,
): PracticeCatalog {
  let summaries: Promise<CatalogSetSummary[]> | null = null;
  const opened = new Map<string, Promise<ListeningPracticeSet>>();
  const list = () =>
    (summaries ??= teacher.previewSets().then(
      (sets) =>
        sets.map((x) => ({
          setId: x.setId,
          grade: x.grade,
          year: x.year,
          round: x.round,
          kind: x.kind,
          items: x.items,
        })),
      (error: unknown) => {
        summaries = null;
        throw asSourceError(error);
      },
    ));
  return {
    summaries: list,
    // 연 회차만 읽고, 같은 화면의 연습과 실전에서는 같은 판을 쓴다
    async get(setId) {
      if (!(await list()).some((x) => x.setId === setId)) return null;
      const pending = opened.get(setId);
      if (pending) return pending;
      const load = teacher.previewSet(setId).then(
        (found) => listeningPracticeSetSchema.parse(found.set),
        (error: unknown) => {
          opened.delete(setId);
          throw asSourceError(error);
        },
      );
      opened.set(setId, load);
      return load;
    },
  };
}

export function createStudentPreviewSource(
  teacher: Pick<
    TeacherPracticeSource,
    "previewSets" | "previewSet" | "audioUrl" | "imageUrl"
  >,
): PracticeSource {
  return createLocalPracticeSource({
    catalog: teacherPreviewCatalog(teacher),
    grade: null,
    homework: null,
    setAudioUrl: (setId, assetId) => teacher.audioUrl(setId, assetId),
    imageUrl: (setId, _version, key) => teacher.imageUrl(setId, key),
  });
}
