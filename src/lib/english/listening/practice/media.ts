/**
 * 듣기평가 연습 — 학생에게 음원 · 그림을 내 주는 길(D-166). 권한 판정과 응답의 꼴만 여기 있다 — 표 · 저장소 · 시각은 주입.
 *
 * 학생은 **자기가 볼 수 있는 세트의 것만** 받는다. 연습 세트는 서비스 전체의 것이라 «볼 수 있는 세트» = 지금 목록에 있는 세트다
 * (원본은 서버 스위치가 켜져 있을 때만 — `setStore.ts`). 숙제는 목록의 세트로만 짜이므로 숙제가 따로 여는 세트는 없다.
 *
 *  - 회차 음원 전체(`setAudio`): 혼자 연습 · 숙제 — 범위 요청(Range)을 받고, 문항 · 문장 구간 재생은 화면이 한다.
 *    🔴 열린 실전이 있으면 그 회차의 음원은 거절한다(`EXAM_OPEN`) — 실전 중 다른 탭에서 통째로 다시 듣지 못하게.
 *  - 실전 문항 구간(`examAudio`): 🔴 «지금 문항 구간만 · 한 번». 실전 상태와 맞대어
 *      지금 문항일 때만(`MOVED_ON`) · 재생 사건(`played`)을 적은 뒤에만(`NOT_PLAYED`) · 음성 끝 알림 전 · 재생 + 문항 길이 +
 *      여유 안에서만(`ALREADY_PLAYED`) 그 문항의 바이트 구간(들일 때 프레임 경계로 재 둔 것 — `mediaMap.ts`)을 내 준다.
 *    회차 음원을 풀지 않는다 — 저장된 재생 표현의 바이트를 잘라 낼 뿐이다(기존 음원 길 `serve` 의 범위 읽기).
 *  - 그림(`image`): 세트가 쓰는 열쇠만. 열린 실전의 회차면 지금 문항의 그림만.
 *
 * 교사 미리 듣기(`preview*` — 원장님 위임 결정 2026-12-11 · 교사 Hi-fi 최종의 «회차» 탭): 영어듣기 메뉴 교사(`teacher()` — 기존
 * 교사 듣기 판정)가 보이는 세트의 목록 · 세트(문항 · 대본 · 해석 · 정답) · 회차 음원(범위 요청) · 그림을 읽는다. 실전 제한은 없다.
 * 원본은 학생과 같이 서버 스위치 뒤에 있다(꺼져 있으면 없는 세트).
 * 오류는 `PracticeError`(본문은 다른 연습 API 와 같은 꼴). 성공 응답은 `private, no-store`(그림은 지문 ETag 로 다시 확인).
 */
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { summarizeSet } from "./catalog";
import type { CatalogSetSummary } from "./homework";
import { decideListeningRange } from "../media/range";
import { settleExam } from "./exam";
import { practiceItemImageKeys } from "./mediaMap";
import type { StoredPracticeSet } from "./setStore";
import {
  findExam,
  openExam,
  practiceNotFound,
  PracticeError,
  type PracticeSql,
} from "./store";

/** 실전 문항 구간을 받는 창 — 재생 사건 + 문항 길이 + 이만큼(망 · 재생기 시작 지연). 그 뒤로는 같은 문항도 거절한다 */
export const EXAM_MEDIA_WINDOW_MS = 5_000;

/** 기존 음원 길에 넘기는 허락 — 운반 세트의 이 자산 하나만 */
export interface PracticeAudioGrant {
  carrierSetId: string;
  assetId: string;
}
export interface PracticeMediaRequest {
  method: "GET" | "HEAD";
  range: string | null;
  signal?: AbortSignal;
}

export interface PracticeMediaDeps {
  db: PracticeSql;
  /** 학생 세션 → 학생(기존 학생 듣기 판정 — 활성 · 비밀번호 바꿈 · 메뉴) */
  student(session: StudentSession): Promise<{ studentId: string }>;
  /** 교사(기존 교사 듣기 판정 — 영어듣기 메뉴). 들일 수 없으면 `PracticeError` 를 던진다 */
  teacher(userId: string): Promise<unknown>;
  /** 지금 판(원본 스위치 반영) */
  current(setId: string): Promise<StoredPracticeSet | null>;
  /** 보이는 세트 전부의 지금 판(원본 스위치 반영) */
  list(): Promise<StoredPracticeSet[]>;
  /**
   * 기존 듣기 음원 길(`createListeningMediaService().serve`) — 허락한 자산의 재생 표현을 범위 요청 그대로 내 준다.
   * 없으면(비공개 저장소 설정 없음) 503.
   */
  serveAudio:
    | ((
        grant: PracticeAudioGrant,
        request: { method: "GET" | "HEAD"; range: string | null },
        signal?: AbortSignal,
      ) => Promise<Response>)
    | null;
  readImage(
    sha256: string,
  ): Promise<{ mimeType: string; bytes: Buffer } | null>;
  now?: () => Date;
}

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const examClosed = (code: string, message: string) =>
  new PracticeError(409, code, message);

/** 교사 «회차» 탭의 한 칸 — 세트 요약 + 판 · 원본/변형 · 회차 음원 길이 */
export interface PracticePreviewSetSummary extends CatalogSetSummary {
  version: number;
  origin: "original" | "variant";
  durationMs: number;
}
/** 교사 미리 듣기의 세트 — 계약 세트 그대로(문항 · 보기 · 정답 · 문장 · 해석 · 구간) + 판 · 회차 음원 */
export interface PracticePreviewSet {
  version: number;
  origin: "original" | "variant";
  audio: { assetId: string; durationMs: number }[];
  set: ListeningPracticeSet;
}
const previewOrigin = (stored: StoredPracticeSet) =>
  stored.set.kind === "original" ? ("original" as const) : ("variant" as const);

export function createPracticeMedia(deps: PracticeMediaDeps) {
  const now = () => (deps.now ?? (() => new Date()))();
  const serveAudio = () => {
    if (!deps.serveAudio)
      throw new PracticeError(
        503,
        "UNAVAILABLE",
        "듣기 음원 저장소가 준비되지 않았습니다.",
      );
    return deps.serveAudio;
  };

  /** 열린(시각으로도 아직 안 끝난) 실전 — 없으면 null */
  async function liveExam(studentId: string) {
    const row = await openExam(deps.db, studentId);
    if (!row) return null;
    const state = settleExam(row.state, now().toISOString());
    return state.finishedAt ? null : { row, state };
  }

  async function visibleSet(setId: string) {
    const stored = await deps.current(setId);
    if (!stored) throw practiceNotFound();
    return stored;
  }

  /** 세트의 회차 음원 전체 — 자산이 그 판의 것일 때만, 범위 요청은 기존 음원 길이 그대로 */
  function setAudioResponse(
    stored: StoredPracticeSet,
    assetId: string,
    request: PracticeMediaRequest,
  ) {
    if (!stored.media.audio.some((a) => a.assetId === assetId))
      throw practiceNotFound();
    return serveAudio()(
      { carrierSetId: stored.media.carrierSetId, assetId },
      { method: request.method, range: request.range },
      request.signal,
    );
  }

  /** 세트의 그림 한 장 — 지문 ETag · `private, no-cache` */
  async function imageResponse(
    stored: StoredPracticeSet,
    key: string,
    request: PracticeMediaRequest & { ifNoneMatch?: string | null },
  ) {
    const image = stored.media.images[key];
    if (!image) throw practiceNotFound();
    const etag = `"${image.sha256}"`;
    const headers = {
      "Cache-Control": "private, no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": image.mimeType,
      ETag: etag,
    };
    if (request.ifNoneMatch === etag)
      return new Response(null, { status: 304, headers });
    const found = await deps.readImage(image.sha256);
    if (!found || found.bytes.byteLength !== image.bytes)
      throw practiceNotFound();
    return new Response(
      request.method === "HEAD" ? null : new Uint8Array(found.bytes),
      {
        status: 200,
        headers: { ...headers, "Content-Length": String(image.bytes) },
      },
    );
  }

  return {
    /** 회차 음원 전체 — 혼자 연습 · 숙제. 범위 요청은 기존 음원 길이 그대로 처리한다 */
    async setAudio(
      session: StudentSession,
      setId: string,
      assetId: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      const me = await deps.student(session);
      const stored = await visibleSet(setId);
      if (!stored.media.audio.some((a) => a.assetId === assetId))
        throw practiceNotFound();
      const exam = await liveExam(me.studentId);
      if (exam) {
        const examSet =
          exam.row.set_id === setId
            ? stored
            : await deps.current(exam.row.set_id);
        if (
          exam.row.set_id === setId ||
          examSet?.media.audio.some((a) => a.assetId === assetId)
        )
          throw examClosed(
            "EXAM_OPEN",
            "실전 중인 회차의 음원은 실전이 끝난 뒤에 들을 수 있습니다.",
          );
      }
      return setAudioResponse(stored, assetId, request);
    },

    /** 실전 — 지금 문항 구간만 · 재생 사건 뒤 한 번의 창 안에서만 */
    async examAudio(
      session: StudentSession,
      examId: string,
      index: number,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      const me = await deps.student(session);
      const row = await findExam(deps.db, examId);
      if (!row || row.student_id !== me.studentId) throw practiceNotFound();
      const at = now();
      const state = settleExam(row.state, at.toISOString());
      if (state.finishedAt)
        throw examClosed("FINISHED", "이미 끝난 시험입니다.");
      if (index !== state.current)
        throw examClosed("MOVED_ON", "지금 문항의 음원만 들을 수 있습니다.");
      const entry = state.entries[index]!;
      const item = state.items[index]!;
      if (!entry.playedAt)
        throw examClosed("NOT_PLAYED", "음성을 먼저 재생해 주세요.");
      if (
        entry.audioEndedAt ||
        at.getTime() >
          Date.parse(entry.playedAt) + item.durationMs + EXAM_MEDIA_WINDOW_MS
      )
        throw examClosed(
          "ALREADY_PLAYED",
          "실전에서는 문항마다 한 번만 들을 수 있습니다.",
        );
      const stored = await visibleSet(row.set_id);
      const clip = stored.media.clips[item.itemId];
      const audio = stored.media.audio.find((a) => a.assetId === clip?.assetId);
      if (!clip || !audio) throw practiceNotFound();
      return clipResponse(
        (range) =>
          serveAudio()(
            { carrierSetId: stored.media.carrierSetId, assetId: audio.assetId },
            { method: "GET", range },
            request.signal,
          ),
        {
          start: clip.start,
          endExclusive: clip.endExclusive,
          totalBytes: audio.playbackBytes,
          etag: `"${audio.playbackSha256}:${clip.start}-${clip.endExclusive}"`,
        },
        request,
      );
    },

    /** 그림 — 세트가 쓰는 열쇠만. 열린 실전의 회차면 지금 문항의 그림만 */
    async image(
      session: StudentSession,
      setId: string,
      key: string,
      request: PracticeMediaRequest & { ifNoneMatch?: string | null },
    ): Promise<Response> {
      const me = await deps.student(session);
      const stored = await visibleSet(setId);
      if (!stored.media.images[key]) throw practiceNotFound();
      const exam = await liveExam(me.studentId);
      if (exam && exam.row.set_id === setId) {
        const itemId = exam.state.items[exam.state.current]?.itemId;
        const item = stored.set.items.find((i) => i.itemId === itemId);
        if (!item || !practiceItemImageKeys(item).includes(key))
          throw examClosed(
            "EXAM_OPEN",
            "실전 중인 회차의 그림은 지금 문항의 것만 볼 수 있습니다.",
          );
      }
      return imageResponse(stored, key, request);
    },

    // ── 교사 미리 듣기 ──

    /** 교사 «회차» 탭 — 보이는 세트의 요약(학년 · 해 · 회 · 난이도 차례) */
    async previewSets(
      userId: string,
    ): Promise<{ sets: PracticePreviewSetSummary[] }> {
      await deps.teacher(userId);
      return {
        sets: (await deps.list()).map((stored) => ({
          ...summarizeSet(stored.set),
          version: stored.version,
          origin: previewOrigin(stored),
          durationMs: stored.media.audio[0]!.durationMs,
        })),
      };
    },

    /** 교사 — 세트 하나(대본 · 해석 · 정답 포함). «대본 보기»와 재생 줄의 문항 구간이 여기서 나온다 */
    async previewSet(
      userId: string,
      setId: string,
    ): Promise<PracticePreviewSet> {
      await deps.teacher(userId);
      const stored = await visibleSet(setId);
      return {
        version: stored.version,
        origin: previewOrigin(stored),
        audio: stored.media.audio.map((a) => ({
          assetId: a.assetId,
          durationMs: a.durationMs,
        })),
        set: stored.set,
      };
    },

    /** 교사 — 회차 음원 전체(범위 요청). 실전 제한 없음 */
    async previewAudio(
      userId: string,
      setId: string,
      assetId: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      await deps.teacher(userId);
      return setAudioResponse(await visibleSet(setId), assetId, request);
    },

    /** 교사 — 세트의 그림 */
    async previewImage(
      userId: string,
      setId: string,
      key: string,
      request: PracticeMediaRequest & { ifNoneMatch?: string | null },
    ): Promise<Response> {
      await deps.teacher(userId);
      return imageResponse(await visibleSet(setId), key, request);
    },
  };
}
export type PracticeMedia = ReturnType<typeof createPracticeMedia>;

/**
 * 재생 표현의 바이트 구간 하나를 «그것만 있는 MP3»로 내 준다. 학생의 범위 요청은 구간 안의 자리로 읽는다.
 * 위쪽(기존 음원 길)에는 늘 절대 바이트 범위로 묻고, 돌아온 `Content-Range` 의 전체 크기가 판에 적힌 재생 크기와 다르면
 * (자산이 바뀌었다) 404 로 닫는다. HEAD 도 권한 확인을 위해 위쪽에 1바이트를 물어본다.
 */
export async function clipResponse(
  fetchRange: (range: string) => Promise<Response>,
  clip: {
    start: number;
    endExclusive: number;
    totalBytes: number;
    etag: string;
  },
  request: Pick<PracticeMediaRequest, "method" | "range">,
): Promise<Response> {
  const length = clip.endExclusive - clip.start;
  const decision =
    request.method === "GET" && request.range != null
      ? decideListeningRange(request.range, length)
      : null;
  if (decision?.kind === "reject")
    return new Response(null, {
      status: 416,
      headers: { ...HEADERS, "Content-Range": `bytes */${length}` },
    });
  const partial = decision?.kind === "single" ? decision.range : null;
  const relative = partial ?? {
    start: 0,
    endExclusive: request.method === "HEAD" ? 1 : length,
  };
  const absolute = {
    start: clip.start + relative.start,
    endExclusive: clip.start + relative.endExclusive,
  };
  const upstream = await fetchRange(
    `bytes=${absolute.start}-${absolute.endExclusive - 1}`,
  );
  const expected = `bytes ${absolute.start}-${absolute.endExclusive - 1}/${clip.totalBytes}`;
  if (
    upstream.status !== 206 ||
    upstream.headers.get("Content-Range") !== expected
  ) {
    await upstream.body?.cancel();
    return new Response(null, { status: 404, headers: HEADERS });
  }
  const headers = new Headers({
    ...HEADERS,
    "Accept-Ranges": "bytes",
    "Content-Type": upstream.headers.get("Content-Type") ?? "audio/mpeg",
    "Content-Disposition": 'inline; filename="practice-item.mp3"',
    ETag: clip.etag,
  });
  if (request.method === "HEAD") {
    await upstream.body?.cancel();
    headers.set("Content-Length", String(length));
    return new Response(null, { status: 200, headers });
  }
  headers.set("Content-Length", String(relative.endExclusive - relative.start));
  if (partial)
    headers.set(
      "Content-Range",
      `bytes ${partial.start}-${partial.endExclusive - 1}/${length}`,
    );
  return new Response(upstream.body, {
    status: partial ? 206 : 200,
    headers,
  });
}
