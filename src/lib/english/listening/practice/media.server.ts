/**
 * 듣기평가 연습 — 학생 음원 · 그림 길과 교사 미리 듣기의 운영 연결(D-166).
 *
 * 음원은 기존 듣기 음원 길(`createListeningMediaService` · 비공개 Storage · 범위 요청)을 그대로 쓴다. 허락(`authorize`)은
 * 연습 판정(`media.ts`)이 이 요청에 낸 «운반 세트의 이 자산 하나»뿐이고, 범위(`resolveScope`)는 숨긴 운반 세트 줄에서 읽는다.
 * 비공개 Storage 설정이 없으면 음원은 503 이다. 표(세트 · 그림 · 실전)가 없으면 503(`practiceDatabaseError`).
 */
import "server-only";
import { db } from "@/lib/db";
import { devPageVisible } from "@/lib/devPageAccess";
import { createListeningMediaService } from "../media/service";
import {
  createListeningStorageApi,
  readListeningStorageConfig,
} from "../media/storageApi";
import { PrismaStorageListeningMediaStore } from "../media/storageStore";
import {
  createPracticeMedia,
  type PracticeAudioGrant,
  type PracticeMediaDeps,
} from "./media";
import { listeningNationalImportEnabled } from "../nationalImport";
import { listeningMediaSource } from "../runtime/http";
import { createOwnPracticeSets, ownCarrierScope } from "./ownSets";
import {
  practiceCatalog,
  practiceDatabase,
  prismaPracticeAccess,
} from "./runtime.server";
import { practiceCarrierScope } from "./setImport.server";
import { readPracticeImage } from "./setStore";
import { practiceNotFound } from "./store";

/** 🔴 판정은 허락(`PracticeAudioGrant`)을 만드는 쪽(`media.ts`)이 끝냈다 — 여기서는 그 자산 하나만 연다 */
const onlyGranted = async (
  grant: PracticeAudioGrant,
  target: { action: string; setId: string; assetId?: string },
) =>
  target.action === "playback" &&
  target.setId === grant.carrierSetId &&
  target.assetId === grant.assetId;
const storageConfig = readListeningStorageConfig();
const storage = storageConfig ? createListeningStorageApi(storageConfig) : null;
const audio = storage
  ? createListeningMediaService<PracticeAudioGrant>({
      store: new PrismaStorageListeningMediaStore(db, storage),
      storage,
      mp3PlaybackEncoding: "scrubbed_mp3",
      authorize: onlyGranted,
      resolveScope: (_grant, setId) => practiceCarrierScope(db, setId),
    })
  : null;

const ownAudio = createListeningMediaService<PracticeAudioGrant>({
  ...listeningMediaSource,
  authorize: onlyGranted,
  resolveScope: (_grant, setId) => ownCarrierScope(practiceDatabase, setId),
});
const serve =
  (
    service: Pick<typeof ownAudio, "serve">,
  ): NonNullable<PracticeMediaDeps["serveAudio"]> =>
  (grant, request, signal) =>
    service.serve(
      grant,
      {
        setId: grant.carrierSetId,
        assetId: grant.assetId,
        method: request.method,
        range: request.range,
      },
      { signal },
    );

const mediaDeps = {
  db: practiceDatabase,
  student: (session) => prismaPracticeAccess.student(session),
  current: (setId) => practiceCatalog.current(setId),
  version: (setId, version) => practiceCatalog.version(setId, version),
  list: () => practiceCatalog.list(),
  serveAudio: audio ? serve(audio) : null,
  readImage: (sha256) => readPracticeImage(practiceDatabase, sha256),
} satisfies Omit<PracticeMediaDeps, "teacher">;

export const practiceMedia = createPracticeMedia({
  ...mediaDeps,
  teacher: (userId) => prismaPracticeAccess.teacher(userId),
  own: {
    ...createOwnPracticeSets(practiceDatabase, {
      nationalOpen: () => listeningNationalImportEnabled(),
    }),
    serveAudio: serve(ownAudio),
  },
});

/** 원장 시연은 같은 세트 · 매체 판정에 원장 전용 관문을 붙인다. */
export const practiceDirectorPreview = createPracticeMedia<undefined>({
  ...mediaDeps,
  async teacher() {
    if (
      !(await devPageVisible(
        { directorOnly: true },
        { requireSuperAdmin: true, listeningDemo: true },
      ))
    )
      throw practiceNotFound();
  },
});
