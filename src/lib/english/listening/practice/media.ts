/**
 * 듣기평가 연습 — 학생에게 음원 · 그림을 내 주는 길(D-166). 권한 판정과 응답의 꼴만 여기 있다 — 표 · 저장소 · 시각은 주입.
 *
 * 학생은 **자기가 볼 수 있는 세트의 것만** 받는다. 연습 세트는 서비스 전체의 것이라 «볼 수 있는 세트» = 지금 목록에 있는 세트다
 * (원본은 서버 스위치가 켜져 있을 때만 — `setStore.ts`). 숙제는 목록의 세트로만 짜이므로 숙제가 따로 여는 세트는 없다.
 *
 * 판(version): 판 · 실전은 연 때의 판 번호(`set_version`)를 적고 문항 화면 · 채점이 그 판을 읽는다(`catalog.ts` `setAtVersion`).
 * 음원 · 그림도 같다 — 실전 구간 · 실전 중 그림은 **그 실전의 판**에서, 회차 음원은 지금 판에 없으면 **이 학생이 연 판**
 * (판 · 실전에 적힌 판)에서 찾고(자산 ID 가 내용에서 나와 «같은 ID = 같은 바이트»), 그림은 **물은 판**(지금 판 · 이 학생이 연 판만)에서 낸다.
 * 남이 연 판 · 아무도 안 연 옛 판은 404. 세트가 목록에서 빠졌으면(원본 스위치) 판과 상관없이 404.
 *
 *  - 회차 음원 전체(`setAudio`): 혼자 연습 · 숙제 — 범위 요청(Range)을 받고, 문항 · 문장 구간 재생은 화면이 한다.
 *    🔴 열린 실전이 있으면 그 회차의 음원은 거절한다(`EXAM_OPEN`) — 실전 중 다른 탭에서 통째로 다시 듣지 못하게.
 *  - 실전 구간(`examAudio`): 🔴 «지금 걸음의 구간만 · 한 번». 실전은 걸음 단위다(`exam.ts` — 문항 하나, 또는 한 담화를
 *      같이 쓰는 묶음 · 고2 · 고3 19 · 20번). 주소의 번호는 실전 사건의 `index` 와 같은 **걸음 번호**다. 실전 상태와 맞대어
 *      지금 걸음일 때만(`MOVED_ON`) · 재생 사건(`played`)을 적은 뒤에만(`NOT_PLAYED`) · 음성 끝 알림 전 · 재생 + 걸음 길이 +
 *      여유 안에서만(`ALREADY_PLAYED`) 그 걸음의 바이트 구간(들일 때 프레임 경계로 재 둔 것 — `mediaMap.ts`)을 내 준다.
 *      묶음은 물음들이 한 구간을 쓰므로 구간은 하나다 — 둘째 물음으로 다시 내 주는 길이 없다(걸음의 재생 기록은 하나).
 *    회차 음원을 풀지 않는다 — 저장된 재생 표현의 바이트를 잘라 낼 뿐이다(기존 음원 길 `serve` 의 범위 읽기).
 *  - 그림(`image`): 🔴 물은 판(`?v=`)의 열쇠만 — 지금 판 · 이 학생이 연 판만(2차 2B1: 열쇠가 이름이라 같은 열쇠의 다른 그림이
 *    있다 — 옛 판으로 연 판 · 숙제는 그 판의 정답으로 채점하니 그림도 그 판). 열린 실전의 회차면 그 실전의 판 · 지금 걸음의 물음들 그림만.
 *
 * 교사 미리 듣기(`preview*` — 원장님 위임 결정 2026-12-11 · 교사 Hi-fi 최종의 «회차» 탭): 영어듣기 메뉴 교사(`teacher()` — 기존
 * 교사 듣기 판정)가 보이는 세트의 목록 · 세트(문항 · 대본 · 해석 · 정답) · 회차 음원(범위 요청) · 그림을 읽는다. 실전 제한은 없다.
 * 원본은 학생과 같이 서버 스위치 뒤에 있다(꺼져 있으면 없는 세트).
 *
 * 은행 묶음(원장님 2026-12-22): 서비스 전체의 것이지만 학생은 **자기 과제에 든 문항의 것만** 받는다(`assigned.ts`) — 음원은 그 문항이 든
 * 묶음의 것, 그림은 그 문항이 가리키는 것. 같은 그림을 다른 묶음의 문항이 같이 쓰므로 «그림이 어디에 또 쓰이나»는 묻지 않는다.
 * 그림은 WebP 이고 비공개 보관함에서 읽는다(`bankImages.ts`).
 *
 * 직접 만든 듣기(`own` · 원장님 2026-12-22): 전국 세트가 아닌 번호는 `ownSets.ts` 의 판정(그 과제를 받은 학생 · 만든 선생님과 그 지점
 * 관리자)을 지난 것만 내 준다. 학생 주소는 전국 세트와 같고, 교사 미리 듣기는 `previewOwn*` 로 따로 있다.
 *
 * 오류는 `PracticeError`(본문은 다른 연습 API 와 같은 꼴). 성공 응답은 `private, no-store`(그림은 지문 ETag 로 다시 확인).
 * 그림은 판 문서의 지문 · 매체 지도의 지문 · 바이트가 하나일 때만 낸다(4차 4S3 — `imageResponse`).
 */
import { createHash } from "node:crypto";
import type {
  ListeningBankSet,
  SharedPracticeSet,
} from "@/contracts/listeningPracticeBank.contract";
import { practiceId } from "@/contracts/listeningPracticeHttp.contract";
import type {
  MadeListeningSet,
  OwnListeningSet,
  OwnListeningSetSummary,
} from "@/contracts/listeningPracticeOwn.contract";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { kstDateOf } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";
import { assignedItems } from "./assigned";
import { summarizeSet } from "./catalog";
import type { CatalogSetSummary } from "./homework";
import { decideListeningRange } from "../media/range";
import { settleExam } from "./exam";
import { practiceImageSha256s, practiceItemImageKeys } from "./mediaMap";
import {
  OWN_SET_VERSION,
  type OwnPracticeSet,
  type OwnPracticeSets,
} from "./ownSets";
import {
  isStoredBank,
  type StoredPracticeSet,
  type StoredSharedSet,
} from "./setStore";
import {
  findExam,
  openExam,
  practiceNotFound,
  PracticeError,
  type PracticeSql,
} from "./store";

/** 실전 걸음 구간을 받는 창 — 재생 사건 + 걸음 길이 + 이만큼(망 · 재생기 시작 지연). 그 뒤로는 같은 걸음도 거절한다 */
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

export interface PracticeMediaDeps<Actor = string> {
  db: PracticeSql;
  /** 학생 세션 → 학생(기존 학생 듣기 판정 — 활성 · 비밀번호 바꿈 · 메뉴) */
  student(session: StudentSession): Promise<{ studentId: string }>;
  /** 미리 듣기 권한. 들일 수 없으면 `PracticeError` 를 던진다. 돌려준 사람으로 직접 만든 듣기의 소유를 판정한다(없으면 닫힘) */
  teacher(actor: Actor): Promise<{ viewer: ScopeViewer } | void>;
  /** 지금 판(원본 스위치 반영) */
  current(setId: string): Promise<StoredSharedSet | null>;
  /** 옛 판(원본 스위치 반영) — 판 · 실전이 적은 판 번호로 읽는다 */
  version(setId: string, version: number): Promise<StoredSharedSet | null>;
  /** 보이는 회차 세트 전부의 지금 판(원본 스위치 반영) — 은행 묶음은 없다 */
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
  /** 은행 그림의 바이트 — 비공개 저장소 설정이 없으면 null(503) */
  readBankImage: PracticeMediaDeps["readImage"] | null;
  /** 직접 만든 듣기의 발행본 — 판정은 그 안에 있다. 없으면(원장 시연) 전국 세트만 */
  own?: OwnPracticeSets & {
    serveAudio: NonNullable<PracticeMediaDeps["serveAudio"]>;
  };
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
  origin: "original" | "variant" | "bank";
  audio: { assetId: string; durationMs: number }[];
  set: SharedPracticeSet;
}
/** 교사 미리 듣기의 직접 만든 듣기 하나 */
export interface PracticePreviewOwnSet {
  version: number;
  audio: { assetId: string; durationMs: number }[];
  set: OwnListeningSet;
}
/** 교사 «듣기 문항»의 만든 자료 하나 — 발행 전의 초안일 수 있다 */
export interface PracticePreviewMade {
  version: number;
  audio: { assetId: string; durationMs: number }[];
  set: MadeListeningSet;
}
const previewOrigin = (stored: StoredPracticeSet) =>
  stored.set.kind === "original" ? ("original" as const) : ("variant" as const);

export function createPracticeMedia<Actor = string>(
  deps: PracticeMediaDeps<Actor>,
) {
  const now = () => (deps.now ?? (() => new Date()))();
  const storageClosed = () =>
    new PracticeError(
      503,
      "UNAVAILABLE",
      "듣기 음원 저장소가 준비되지 않았습니다.",
    );
  const serveAudio = () => {
    if (!deps.serveAudio) throw storageClosed();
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

  /**
   * 판 · 실전이 적은 판. 그 판이 없으면 지금 판(서비스의 `setAtVersion` 과 같은 물러섬 — 문항 화면과 음원이 같은 판을 보게).
   * 세트가 목록에 없으면 404.
   */
  async function setAt(setId: string, version: number) {
    const current = await visibleSet(setId);
    if (current.version === version) return current;
    return (await deps.version(setId, version)) ?? current;
  }

  /** 이 학생이 이 회차에서 연 판 · 실전에 적힌 판 번호(새 판부터) */
  async function openedVersions(studentId: string, setId: string) {
    const rows = await deps.db.query<{ version: number }>(
      `SELECT DISTINCT v.version FROM (
         SELECT r.set_version AS version FROM english_listening_practice_run r
         WHERE r.student_id = $1::uuid AND r.set_id = $2::uuid
         UNION
         SELECT e.set_version AS version FROM english_listening_practice_exam e
         WHERE e.student_id = $1::uuid AND e.set_id = $2::uuid
       ) v ORDER BY v.version DESC`,
      [studentId, setId],
    );
    return rows.map((r) => Number(r.version));
  }

  /**
   * 학생이 받을 수 있는 판 가운데 `has` 를 만족하는 것 — 지금 판 먼저, 없으면 이 학생이 이 회차에서 연 판 · 실전에 적힌 판
   * (새 판부터). 어느 판에도 없으면 404. 회차 음원이 쓴다 — 자산 ID 가 내용에서 나와 «같은 ID = 같은 바이트»라 판을 묻지 않아도 된다.
   * 그림은 열쇠가 이름이라(같은 열쇠의 다른 그림) 판을 묻는다(`studentSetAt`).
   */
  async function studentSetWith(
    studentId: string,
    current: StoredSharedSet | null,
    has: (stored: StoredSharedSet) => boolean,
  ) {
    if (!current) return null;
    if (has(current)) return current;
    const { setId } = current.set;
    for (const version of await openedVersions(studentId, setId)) {
      if (version === current.version) continue;
      const stored = await deps.version(setId, version);
      if (stored && has(stored)) return stored;
    }
    throw practiceNotFound();
  }

  /**
   * 학생이 물은 판 — 지금 판이거나 이 학생이 연 판(판 · 실전에 적힌 판)일 때만(세트 저장소 2차 검토 2B1). 그 판이 저장소에 없으면
   * 지금 판(`setAt` · 서비스의 `setAtVersion` 과 같은 물러섬 — 문항 화면이 보인 판과 같게). 다른 판 · 남이 연 판은 404.
   */
  async function studentSetAt(
    studentId: string,
    current: StoredSharedSet | null,
    version: number,
  ) {
    if (!current) return null;
    if (version === current.version) return current;
    const { setId } = current.set;
    if (!(await openedVersions(studentId, setId)).includes(version))
      throw practiceNotFound();
    return (await deps.version(setId, version)) ?? current;
  }

  /**
   * 은행 묶음 — 이 학생의 과제에 든 문항이 `has` 를 만족하는 판(새 판부터). `asked` 를 주면 그 판만 본다. 없으면 404.
   */
  async function bankForStudent(
    studentId: string,
    setId: string,
    has: (stored: StoredSharedSet, items: ListeningBankSet["items"]) => boolean,
    asked?: number,
  ) {
    const mine = await assignedItems(
      deps.db,
      studentId,
      setId,
      kstDateOf(now()),
    );
    const versions = new Set(mine.flatMap(({ version }) => version ?? []));
    for (const version of [...versions].sort((a, b) => b - a)) {
      if (asked !== undefined && version !== asked) continue;
      const stored = await deps.version(setId, version);
      const items = new Set(
        mine.filter((i) => i.version === version).map((i) => i.itemId),
      );
      if (
        stored &&
        has(
          stored,
          stored.set.items.filter(({ itemId }) => items.has(itemId)),
        )
      )
        return stored;
    }
    throw practiceNotFound();
  }

  // ── 직접 만든 듣기 ──
  const ownForStudent = async (studentId: string, setId: string) =>
    (await deps.own?.forStudent(studentId, setId, kstDateOf(now()))) ?? null;
  async function ownForTeacher(actor: Actor, setId: string) {
    const me = await deps.teacher(actor);
    const found =
      me && deps.own ? await deps.own.forTeacher(me.viewer, setId) : null;
    if (!found) throw practiceNotFound();
    return found;
  }
  async function madeForTeacher(actor: Actor, setId: string) {
    const me = await deps.teacher(actor);
    const found = me && deps.own ? await deps.own.made(me.viewer, setId) : null;
    if (!found) throw practiceNotFound();
    return found;
  }
  function ownAudioResponse(
    found: Pick<OwnPracticeSet, "media"> | null,
    assetId: string,
    request: PracticeMediaRequest,
  ) {
    if (!deps.own || !found?.media.audio.some((a) => a.assetId === assetId))
      throw practiceNotFound();
    return deps.own.serveAudio(
      { carrierSetId: found.media.carrierSetId, assetId },
      { method: request.method, range: request.range },
      request.signal,
    );
  }
  const ownImageOf = async (found: OwnPracticeSet | null, key: string) =>
    (found && (await deps.own?.image(found, key))) ?? null;
  function pngResponse(bytes: Buffer | null, request: PracticeMediaRequest) {
    if (!bytes) throw practiceNotFound();
    return new Response(
      request.method === "HEAD" ? null : new Uint8Array(bytes),
      {
        headers: {
          ...HEADERS,
          "Content-Type": "image/png",
          "Content-Length": String(bytes.byteLength),
        },
      },
    );
  }

  /** 세트의 회차 음원 전체 — 자산이 그 판의 것일 때만, 범위 요청은 기존 음원 길이 그대로 */
  function setAudioResponse(
    stored: StoredSharedSet,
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

  /**
   * 세트의 그림 한 장 — 지문 ETag · `private, no-cache`.
   * 🔴 판 문서의 지문(다시 판정이 믿는 그림)과 다르면 내주지 않는다(세트 저장소 4차 4S3): 판 문서 ↔ 매체 지도는 304 전에(글자 견주기),
   * 바이트 ↔ 지문은 읽은 뒤에 sha256 을 잰다(중앙값 16KB 그림에 약 8µs · 가장 큰 377KB 에 약 0.15ms — `store.md` §17).
   * 어긋나면 404 와 서버 기록 한 줄.
   */
  async function imageResponse(
    stored: StoredSharedSet,
    key: string,
    request: PracticeMediaRequest & { ifNoneMatch?: string | null },
  ) {
    const image = stored.media.images[key];
    if (!image) throw practiceNotFound();
    const withheld = (why: string) => {
      console.error(
        `[listening-practice] 그림을 내주지 않습니다(${why}) — 세트 ${stored.set.setId} 판 ${stored.version} 열쇠 ${key}`,
      );
      return practiceNotFound();
    };
    if (
      practiceImageSha256s(stored.set, key).some((sha) => sha !== image.sha256)
    )
      throw withheld("판 문서의 지문이 매체 지도와 다름");
    const etag = `"${image.sha256}"`;
    const headers = {
      "Cache-Control": "private, no-cache",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": image.mimeType,
      ETag: etag,
    };
    if (request.ifNoneMatch === etag)
      return new Response(null, { status: 304, headers });
    const read = isStoredBank(stored) ? deps.readBankImage : deps.readImage;
    if (!read) throw storageClosed();
    const found = await read(image.sha256);
    if (!found) throw withheld("그림 바이트 없음");
    if (
      found.bytes.byteLength !== image.bytes ||
      createHash("sha256").update(found.bytes).digest("hex") !== image.sha256
    )
      throw withheld("바이트가 지문과 다름");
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
      setId = practiceId(setId);
      assetId = practiceId(assetId);
      const me = await deps.student(session);
      const hasAsset = (s: StoredSharedSet) =>
        s.media.audio.some((a) => a.assetId === assetId);
      const current = await deps.current(setId);
      if (current && isStoredBank(current))
        return setAudioResponse(
          await bankForStudent(
            me.studentId,
            setId,
            // 판은 과제에 든 문항에서만 나온다 — 그 판의 음원이면 된다
            hasAsset,
          ),
          assetId,
          request,
        );
      const stored = await studentSetWith(me.studentId, current, hasAsset);
      if (!stored)
        return ownAudioResponse(
          await ownForStudent(me.studentId, setId),
          assetId,
          request,
        );
      const exam = await liveExam(me.studentId);
      if (exam) {
        const examSet = await deps
          .version(exam.row.set_id, exam.row.set_version)
          .then((found) => found ?? deps.current(exam.row.set_id));
        // 같은 회차(DB 의 setId 로 견준다) · 또는 다른 세트라도 실전 판의 자산이면(같은 음원을 쓰는 세트)
        if (
          exam.row.set_id === stored.set.setId ||
          (examSet && hasAsset(examSet))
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
      examId = practiceId(examId);
      const me = await deps.student(session);
      const row = await findExam(deps.db, examId);
      if (!row || row.student_id !== me.studentId) throw practiceNotFound();
      const at = now();
      const state = settleExam(row.state, at.toISOString());
      if (state.finishedAt)
        throw examClosed("FINISHED", "이미 끝난 시험입니다.");
      // 번호는 걸음 번호 — 묶음의 둘째 물음 자리(옛 문항 번호)로 물어도 지금 걸음이 아니면 거절
      const step = state.steps[index];
      if (index !== state.current || !step)
        throw examClosed("MOVED_ON", "지금 문제의 음원만 들을 수 있습니다.");
      if (!step.playedAt)
        throw examClosed("NOT_PLAYED", "음성을 먼저 재생해 주세요.");
      if (
        step.audioEndedAt ||
        at.getTime() >
          Date.parse(step.playedAt) + step.durationMs + EXAM_MEDIA_WINDOW_MS
      )
        throw examClosed(
          "ALREADY_PLAYED",
          "실전에서는 한 번만 들을 수 있습니다.",
        );
      // 실전이 시작한 판의 구간 — 판이 오른 뒤에도 실전 화면(그 판의 문항)과 같은 소리.
      // 걸음의 구간 하나 = 첫 물음의 구간(묶음의 물음들은 같은 음원 구간이라 같은 바이트 구간이다 — `examSteps`)
      const stored = await setAt(row.set_id, row.set_version);
      const clip = stored.media.clips[state.items[step.items[0]!]!.itemId];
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

    /**
     * 그림 — 물은 판(`version` — 판 · 실전 응답의 `setVersion`)의 열쇠만. 판은 지금 판이거나 이 학생이 연 판만(2차 2B1 — 옛 판으로
     * 연 판 · 숙제는 그 판의 정답으로 채점하니 그림도 그 판). 열린 실전의 회차면 그 실전의 판 · 지금 걸음의 물음들 그림만.
     */
    async image(
      session: StudentSession,
      setId: string,
      version: number,
      key: string,
      request: PracticeMediaRequest & { ifNoneMatch?: string | null },
    ): Promise<Response> {
      setId = practiceId(setId);
      const me = await deps.student(session);
      const exam = await liveExam(me.studentId);
      if (exam && exam.row.set_id === setId) {
        // 실전 중인 회차 — 그 실전의 판에서, 지금 걸음의 물음들(묶음은 둘) 그림만
        if (version !== exam.row.set_version)
          throw examClosed(
            "EXAM_OPEN",
            "실전 중인 회차의 그림은 지금 문제의 것만 볼 수 있습니다.",
          );
        const stored = await setAt(setId, exam.row.set_version);
        const itemIds = new Set(
          (exam.state.steps[exam.state.current]?.items ?? []).map(
            (i) => exam.state.items[i]!.itemId,
          ),
        );
        if (!stored.media.images[key]) throw practiceNotFound();
        if (
          !stored.set.items.some(
            (item) =>
              itemIds.has(item.itemId) &&
              practiceItemImageKeys(item).includes(key),
          )
        )
          throw examClosed(
            "EXAM_OPEN",
            "실전 중인 회차의 그림은 지금 문제의 것만 볼 수 있습니다.",
          );
        return imageResponse(stored, key, request);
      }
      const current = await deps.current(setId);
      if (current && isStoredBank(current))
        return imageResponse(
          await bankForStudent(
            me.studentId,
            setId,
            (_, items) =>
              items.some((item) => practiceItemImageKeys(item).includes(key)),
            version,
          ),
          key,
          request,
        );
      const stored = await studentSetAt(me.studentId, current, version);
      if (!stored) {
        if (version !== OWN_SET_VERSION) throw practiceNotFound();
        return pngResponse(
          await ownImageOf(await ownForStudent(me.studentId, setId), key),
          request,
        );
      }
      if (!stored.media.images[key]) throw practiceNotFound();
      return imageResponse(stored, key, request);
    },

    // ── 교사 미리 듣기 ──

    /** 교사 «회차» 탭 — 보이는 세트의 요약(학년 · 해 · 회 · 난이도 차례) */
    async previewSets(
      actor: Actor,
    ): Promise<{ sets: PracticePreviewSetSummary[] }> {
      await deps.teacher(actor);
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
    async previewSet(actor: Actor, setId: string): Promise<PracticePreviewSet> {
      await deps.teacher(actor);
      const stored = await visibleSet(practiceId(setId));
      return {
        version: stored.version,
        origin: isStoredBank(stored) ? "bank" : previewOrigin(stored),
        audio: stored.media.audio.map((a) => ({
          assetId: a.assetId,
          durationMs: a.durationMs,
        })),
        set: stored.set,
      };
    },

    /** 교사 — 회차 음원 전체(범위 요청). 실전 제한 없음 */
    async previewAudio(
      actor: Actor,
      setId: string,
      assetId: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      await deps.teacher(actor);
      return setAudioResponse(
        await visibleSet(practiceId(setId)),
        practiceId(assetId),
        request,
      );
    },

    /** 교사 — 세트의 그림 */
    async previewImage(
      actor: Actor,
      setId: string,
      key: string,
      request: PracticeMediaRequest & { ifNoneMatch?: string | null },
    ): Promise<Response> {
      await deps.teacher(actor);
      return imageResponse(await visibleSet(practiceId(setId)), key, request);
    },

    /** 교사 — 과제로 고를 직접 만든 듣기(이 사람이 볼 수 있는 자료의 가장 새 발행본) */
    async previewOwnSets(
      actor: Actor,
    ): Promise<{ sets: OwnListeningSetSummary[] }> {
      const me = await deps.teacher(actor);
      return { sets: me && deps.own ? await deps.own.list(me.viewer) : [] };
    },

    /** 교사 — 직접 만든 듣기 하나(대본 · 해석 · 정답 포함) */
    async previewOwnSet(
      actor: Actor,
      setId: string,
    ): Promise<PracticePreviewOwnSet> {
      const { set, version, media } = await ownForTeacher(
        actor,
        practiceId(setId),
      );
      return { version, audio: media.audio, set };
    },

    async previewOwnAudio(
      actor: Actor,
      setId: string,
      assetId: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      return ownAudioResponse(
        await ownForTeacher(actor, practiceId(setId)),
        practiceId(assetId),
        request,
      );
    },

    async previewOwnImage(
      actor: Actor,
      setId: string,
      key: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      return pngResponse(
        await ownImageOf(await ownForTeacher(actor, practiceId(setId)), key),
        request,
      );
    },

    /** 교사 — 만든 자료의 지금 모습(발행 전이어도). 문항 번호는 `english_item` 의 것과 같다 */
    async previewMade(
      actor: Actor,
      setId: string,
    ): Promise<PracticePreviewMade> {
      const { set, version, media } = await madeForTeacher(
        actor,
        practiceId(setId),
      );
      return { version, audio: media.audio, set };
    },

    async previewMadeAudio(
      actor: Actor,
      setId: string,
      assetId: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      return ownAudioResponse(
        await madeForTeacher(actor, practiceId(setId)),
        practiceId(assetId),
        request,
      );
    },

    async previewMadeImage(
      actor: Actor,
      setId: string,
      key: string,
      request: PracticeMediaRequest,
    ): Promise<Response> {
      const me = await deps.teacher(actor);
      const bytes = me
        ? await deps.own?.madeImage(me.viewer, practiceId(setId), key)
        : null;
      return pngResponse(bytes ?? null, request);
    },
  };
}
export type PracticeMedia<Actor = string> = ReturnType<
  typeof createPracticeMedia<Actor>
>;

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
