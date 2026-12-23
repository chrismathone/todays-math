/**
 * 듣기평가 연습 — 음원 · 그림 경로 나누기(D-166). 판정은 `media.ts`, 운영 연결은 `media.server.ts` — 여기는 주소만.
 *
 * 학생 `/api/english/learn/listening/practice/media/…` (GET · HEAD 만)
 *   sets/{setId}/audio/{assetId}          회차 음원 전체 — 범위 요청(Range)
 *   exams/{examId}/items/{걸음}/audio     실전 지금 걸음 구간 — 재생 사건 뒤 한 번의 창 안에서만(번호는 사건의 `index` 와 같은 걸음 번호)
 *   sets/{setId}/images/{열쇠…}?v={판}     그림(열쇠는 `/` 가 든 그대로) — 판은 판 · 실전 응답의 `setVersion`(2차 2B1 · 없으면 404)
 *
 * 교사 미리 듣기 `/api/english/listening/practice/preview/…` (GET · HEAD 만 — 영어듣기 메뉴)
 *   sets                                  보이는 세트 요약(«회차» 탭)
 *   sets/{setId}                          세트 하나(대본 · 해석 · 정답 · 문항 구간)
 *   sets/{setId}/audio/{assetId}          회차 음원 전체 — 범위 요청
 *   sets/{setId}/images/{열쇠…}            그림
 *   own · own/{setId}[/audio/… · /images/…]  직접 만든 듣기의 발행본 — 만든 선생님과 그 지점 관리자에게만(아니면 404)
 *   made/{자료}[/audio/… · /images/…]          만든 자료의 지금 모습(발행 전이어도) — 같은 판정 · 목록은 없다
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 404.
 */
import { z } from "zod";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { practiceId } from "@/contracts/listeningPracticeHttp.contract";
import { type PracticeMedia, type PracticeMediaRequest } from "./media";
import { PracticeError } from "./store";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const fail = (
  status: number,
  code: string,
  message: string,
  extra?: Record<string, string>,
) =>
  Response.json(
    { error: { code, message } },
    { status, headers: { ...HEADERS, ...extra } },
  );
const notFound = () =>
  fail(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");
const uuid = (value: string | undefined) => z.uuid().safeParse(value).success;
/** 경로의 uuid 는 한 꼴(소문자)로 넘긴다 — 계약의 `practiceId` 한 곳(2차 2S1). 판정 쪽(`media.ts`)도 같은 함수를 거친다 */
const id = (value: string | undefined) => practiceId(value!);
const IMAGE_KEY = /^[A-Za-z0-9][A-Za-z0-9/_.-]*\.(?:png|webp)$/;

/** 그림 열쇠 — `/` 가 든 그대로 이어 붙이고, 계약의 꼴이 아니거나 `..` 가 있으면 null */
function imageKey(parts: readonly (string | undefined)[]): string | null {
  const key = parts.filter((p) => p !== undefined).join("/");
  return IMAGE_KEY.test(key) && !key.split("/").includes("..") ? key : null;
}

/** 공통 — 스위치 · 읽기만 · 오류 꼴 */
async function readOnly(
  request: Request,
  enabled: () => boolean,
  run: (media: PracticeMediaRequest) => Promise<Response>,
): Promise<Response> {
  if (!enabled()) return notFound();
  const method = request.method;
  if (method !== "GET" && method !== "HEAD")
    return fail(405, "METHOD_NOT_ALLOWED", "읽기만 할 수 있습니다.", {
      Allow: "GET, HEAD",
    });
  try {
    return await run({
      method,
      range: request.headers.get("range"),
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof PracticeError)
      return fail(error.status, error.code, error.message);
    throw error;
  }
}

export async function handlePracticeMediaHttp(
  request: Request,
  path: readonly string[],
  session: StudentSession,
  deps: { media: PracticeMedia; enabled: () => boolean },
): Promise<Response> {
  const [a, b, c, d, e, ...rest] = path;
  return readOnly(request, deps.enabled, async (media) => {
    if (a === "sets" && uuid(b) && c === "audio" && uuid(d) && e === undefined)
      return deps.media.setAudio(session, id(b), id(d), media);
    if (
      a === "exams" &&
      uuid(b) &&
      c === "items" &&
      /^(0|[1-9]\d?)$/.test(d ?? "") &&
      e === "audio" &&
      !rest.length
    )
      return deps.media.examAudio(session, id(b), Number(d), media);
    if (a === "sets" && uuid(b) && c === "images" && d !== undefined) {
      const key = imageKey([d, e, ...rest]);
      const version = new URL(request.url).searchParams.get("v");
      if (!key || !/^[1-9]\d{0,5}$/.test(version ?? "")) return notFound();
      return deps.media.image(session, id(b), Number(version), key, {
        ...media,
        ifNoneMatch: request.headers.get("if-none-match"),
      });
    }
    return notFound();
  });
}

export async function handlePracticePreviewHttp<Actor = string>(
  request: Request,
  path: readonly string[],
  actor: Actor,
  deps: { media: PracticeMedia<Actor>; enabled: () => boolean },
): Promise<Response> {
  const [a, b, c, d, e, ...rest] = path;
  return readOnly(request, deps.enabled, async (media) => {
    const json = (data: unknown) => Response.json(data, { headers: HEADERS });
    const answer = async (data: Promise<unknown>) => {
      const body = await data;
      return media.method === "HEAD"
        ? new Response(null, { headers: HEADERS })
        : json(body);
    };
    const { media: read } = deps;
    const whole = b === undefined;
    if (whole && a === "sets") return answer(read.previewSets(actor));
    if (whole && a === "own") return answer(read.previewOwnSets(actor));
    if (whole || !uuid(b)) return notFound();
    const routes = {
      sets: {
        body: () => read.previewSet(actor, id(b)),
        audio: (asset: string) => read.previewAudio(actor, id(b), asset, media),
        image: (key: string) =>
          read.previewImage(actor, id(b), key, {
            ...media,
            ifNoneMatch: request.headers.get("if-none-match"),
          }),
      },
      own: {
        body: () => read.previewOwnSet(actor, id(b)),
        audio: (asset: string) =>
          read.previewOwnAudio(actor, id(b), asset, media),
        image: (key: string) => read.previewOwnImage(actor, id(b), key, media),
      },
      made: {
        body: () => read.previewMade(actor, id(b)),
        audio: (asset: string) =>
          read.previewMadeAudio(actor, id(b), asset, media),
        image: (key: string) => read.previewMadeImage(actor, id(b), key, media),
      },
    };
    if (a !== "sets" && a !== "own" && a !== "made") return notFound();
    const route = routes[a];
    if (c === undefined) return answer(route.body());
    if (c === "audio" && uuid(d) && e === undefined) return route.audio(id(d));
    if (c === "images" && d !== undefined) {
      const key = imageKey([d, e, ...rest]);
      return key ? route.image(key) : notFound();
    }
    return notFound();
  });
}
