/**
 * 오늘 영어 «문제 추출» ③ 문항 검토의 읽기(2026-12-08 · 원장님 «수학하고 같은 디자인하면되잖아») — 순수 함수와 읽기 요청.
 *
 *  ⑴ 읽기 묶음 — 같이 쓰는 머리는 머리 열쇠마다 한 번(그 머리 조각만 이어 붙여 `kind: "group"`), 문항은 본문 조각만 이어
 *     붙여 `kind: "question"`. ② 의 미리보기 그림(머리 + 본문 한 장)과 다르다 — 이어 붙이는 함수(`studioEnglishStitch`)는 같고
 *     조각만 다르다. 머리를 문항마다 다시 읽지 않는다(시험대 `read.mts` 와 같다).
 *  ⑵ 읽은 지문 — 칸과 같이 «어떤 조각 묶음을 읽었나»(`studioEnglishPartsSignature`)를 둔다. ② 에서 조각을 고치면 지문이
 *     달라져 «다시 읽기 필요»가 된다. 칸은 지우지 않는다(다시 읽기 전까지 옛 칸이 보인다).
 *  ⑶ 보관 — 문항 칸은 크롭의 `english.read`, 머리 칸은 영어 작업의 `heads`(머리 열쇠마다). 둘 다 세션(IndexedDB)에 그대로 남는다.
 *  ⑷ 요청 — 수학 크롭 그림과 같은 예산(`AI_IMAGE_BUDGET` — 본문 상한 `STUDIO_AI_PLATFORM_BODY_LIMIT` 보다 1.5MB 낮다)에
 *     맞춰 보내고, 그래도 413 이면 절반 예산으로 한 번 더(쪽 인식 · 수학 `useDevAi` 와 같다). 실패 문구는 서버가 준 그대로.
 * 수학 쪽 뿌리는 이 파일을 부르지 않는다(영어 울타리).
 */
import {
  englishExtractReadRequestSchema,
  englishExtractReadResponseSchema,
  type EnglishExtractGroupFields,
  type EnglishExtractQuestionFields,
  type EnglishExtractReadRequest,
  type EnglishExtractReadResponse,
} from "@/contracts/englishExtract.contract";
import { AI_IMAGE_BUDGET, fitAiImageDataUrl } from "./aiImageBudget";
import { readAiJson } from "./aiResponse";
import {
  studioEnglishPartsSignature,
  studioEnglishRegionAt,
  studioEnglishStitch,
  type StudioEnglishHeadRead,
  type StudioEnglishRegion,
  type StudioEnglishWork,
} from "./studioEnglishExtract";
import type {
  StudioCrop,
  StudioEnglishCrop,
  StudioEnglishPart,
  StudioEnglishRead,
} from "./studioHelpers";
import { studioPageKey } from "./studioPageOrder";

export const ENGLISH_EXTRACT_READ_ENDPOINT = "/api/english/extract/read";

type Heads = Readonly<Record<string, StudioEnglishHeadRead>> | undefined;
type Pages = Readonly<Record<string, readonly StudioEnglishRegion[]>>;

export interface StudioEnglishReadBundle {
  /** 이 문항에 붙은 머리마다 그 머리 조각(차례대로) */
  heads: { key: string; parts: StudioEnglishPart[] }[];
  /** 본문 조각(차례대로) — 문항 읽기는 이것만 이어 붙인다 */
  own: StudioEnglishPart[];
}

/** 문항 하나가 읽는 것 — 머리마다 그 머리 조각, 그리고 본문 조각. */
export function studioEnglishReadBundle(
  english: StudioEnglishCrop,
): StudioEnglishReadBundle {
  return {
    heads: english.groupKeys
      .map((key) => ({
        key,
        parts: english.parts.filter(
          (part) => part.role === "group" && part.group === key,
        ),
      }))
      .filter((head) => head.parts.length > 0),
    own: english.parts.filter((part) => part.role === "own"),
  };
}

/** 조각들의 잘라 둔 그림 — 쪽 영역의 그림. 손으로 그린 문항(영역이 없다)은 크롭 그림(`fallback`). */
export function studioEnglishPartImages(
  parts: readonly StudioEnglishPart[],
  pages: Pages,
  fallback: string,
): string[] {
  return parts.map(
    (part) => studioEnglishRegionAt(pages, part.key)?.image ?? fallback,
  );
}

/** 조각들을 이어 붙인 읽기 그림 — 하나면 그대로, 여럿이면 흰 띠 24px 를 끼워 한 장으로(② 와 같은 함수). */
export async function studioEnglishReadImage(
  parts: readonly StudioEnglishPart[],
  pages: Pages,
  fallback: string,
  signal?: AbortSignal,
): Promise<string> {
  const images = studioEnglishPartImages(parts, pages, fallback);
  if (!images.length || images.some((image) => !image))
    throw new Error("문제 이미지를 만들 수 없습니다.");
  return images.length === 1 ? images[0] : studioEnglishStitch(images, signal);
}

/**
 * 문항의 조각이 다 섰나 — 자동 읽기가 이 문항을 지금 읽어도 되나. 수학처럼 쪽 인식이 끝난 쪽의 문항부터 바로 읽는다
 * (원장님 2026-12-08 «진행 막대 포함 모든 과정을 … 일치하게» — 전에는 모든 쪽 인식이 끝나고 ③ 에 들어서야 읽었다).
 *  - 조각(머리 · 본문)이 있는 쪽이 아직 인식 중(`busy` — 대기 · 그리는 중 · 인식 중)이면 아니다.
 *  - 마지막 본문 조각이 이어지는데(`continues`) 그다음 쪽이 아직 인식 중이면 아니다 — 그 쪽이 끝나야 이어지는 조각이 선다.
 *    다음 쪽이 인식 중이 아니면(끝났거나 · 돌리지 않았다) 더 올 조각이 없다.
 */
export function studioEnglishPartsSettled(
  english: StudioEnglishCrop,
  pages: Pages,
  busy: ReadonlySet<string>,
  nextPage: (pageKey: string) => string | undefined,
): boolean {
  if (english.parts.some((part) => busy.has(studioPageKey(part)))) return false;
  const last = english.parts.filter((part) => part.role === "own").at(-1);
  if (!last || !studioEnglishRegionAt(pages, last.key)?.continues) return true;
  const next = nextPage(studioPageKey(last));
  return !next || !busy.has(next);
}

export type StudioEnglishReadState = "unread" | "stale" | "read";

/**
 * 읽기의 뜻(리드 검토 2026-12-08) — 한 작업에만 붙는다(`useStudioAi` 의 작업 항목). 끝나면(성공 · 실패 · 취소 · 버림) 같이 사라진다.
 *  - auto: ③ 에 들어설 때 · 조각이 바뀔 때 · «전체 문자 인식». 안 읽었거나 조각이 바뀐 칸만, 손으로 고친 칸은 두고.
 *  - explicit: 카드의 «문자 인식» · «다시 인식»(안 읽은 칸이 남은 문항). 조각이 바뀐 칸은 손으로 고친 것도 읽는다.
 *  - force: 카드의 «다시 인식»(다 읽은 문항). 머리까지 처음부터.
 */
export type StudioEnglishReadMode = "auto" | "explicit" | "force";

/** 읽은 칸이 지금 조각을 읽은 것인가 — 없으면 unread, 지문이 다르면 stale. */
export const studioEnglishReadState = (
  read: { parts: string } | undefined,
  parts: readonly StudioEnglishPart[],
): StudioEnglishReadState =>
  !read
    ? "unread"
    : read.parts === studioEnglishPartsSignature(parts)
      ? "read"
      : "stale";

/** 이 칸을 이 뜻의 읽기가 읽어야 하나 */
export function studioEnglishNeedsRead(
  read: { parts: string; edited?: true } | undefined,
  parts: readonly StudioEnglishPart[],
  mode: StudioEnglishReadMode,
): boolean {
  const state = studioEnglishReadState(read, parts);
  return (
    mode === "force" ||
    state === "unread" ||
    (state === "stale" && (mode === "explicit" || !read?.edited))
  );
}

/**
 * 문항 카드의 읽기 상태 — 본문을 아직 안 읽었으면 unread. 본문 · 붙은 머리 가운데 하나라도 안 읽었거나 조각이 바뀌었으면
 * stale(«다시 읽기 필요»). 다 지금 조각을 읽었으면 read.
 */
export function studioEnglishCropReadState(
  english: StudioEnglishCrop,
  heads: Heads,
): StudioEnglishReadState {
  const bundle = studioEnglishReadBundle(english);
  const own = studioEnglishReadState(english.read, bundle.own);
  if (own === "unread") return "unread";
  return own === "stale" ||
    bundle.heads.some(
      (head) =>
        studioEnglishReadState(heads?.[head.key], head.parts) !== "read",
    )
    ? "stale"
    : "read";
}

/**
 * 자동 읽기 · «전체 문자 인식»이 읽을 문항(목록 차례) — 본문이나 붙은 머리를 안 읽었거나 조각이 바뀐 문항.
 * 손으로 고친 칸만 바뀐 문항과 검수 완료 문항은 뺀다(카드의 «다시 인식»으로 읽는다).
 */
export function studioEnglishReadTargets(
  crops: readonly StudioCrop[],
  heads: Heads,
): StudioCrop[] {
  return crops.filter((crop) => {
    // 검수 완료 문항은 읽지 않는다(수학 검수 완료 잠금 · «전체 해설 생성»과 같다)
    if (!crop.english || crop.reviewed) return false;
    const bundle = studioEnglishReadBundle(crop.english);
    return (
      studioEnglishNeedsRead(crop.english.read, bundle.own, "auto") ||
      bundle.heads.some((head) =>
        studioEnglishNeedsRead(heads?.[head.key], head.parts, "auto"),
      )
    );
  });
}

/** 이 문항의 읽기가 읽는 조각 묶음 전부(본문 + 머리)의 지문 — 자동 읽기가 같은 묶음을 두 번 시도하지 않게 적어 두는 열쇠. */
export function studioEnglishReadKey(english: StudioEnglishCrop): string {
  const bundle = studioEnglishReadBundle(english);
  return JSON.stringify([
    studioEnglishPartsSignature(bundle.own),
    ...bundle.heads.map((head) => [
      head.key,
      studioEnglishPartsSignature(head.parts),
    ]),
  ]);
}

/** 문항에 붙은 머리와 그 읽은 칸(차례대로) — 카드가 문항 칸 위에 한 번씩 보인다. */
export function studioEnglishCropHeads(
  english: StudioEnglishCrop,
  heads: Heads,
): {
  key: string;
  parts: StudioEnglishPart[];
  read?: StudioEnglishHeadRead;
  state: StudioEnglishReadState;
}[] {
  return studioEnglishReadBundle(english).heads.map((head) => ({
    ...head,
    ...(heads?.[head.key] ? { read: heads[head.key] } : {}),
    state: studioEnglishReadState(heads?.[head.key], head.parts),
  }));
}

/** 머리 칸을 넣는다(읽었거나 고쳤다) — 지금 머리 조각의 지문을 같이 적는다. */
export function studioEnglishSaveHead(
  work: StudioEnglishWork,
  key: string,
  fields: EnglishExtractGroupFields,
  parts: readonly StudioEnglishPart[],
  edited = false,
): StudioEnglishWork {
  return {
    ...work,
    heads: {
      ...work.heads,
      [key]: {
        fields,
        parts: studioEnglishPartsSignature(parts),
        ...(edited ? { edited: true as const } : {}),
      },
    },
  };
}

/** 지금 크롭들에서 그 머리의 조각 지문 — 머리를 쓰는 문항이 없으면 undefined. */
export function studioEnglishHeadSignature(
  crops: readonly StudioCrop[],
  key: string,
): string | undefined {
  for (const crop of crops) {
    if (!crop.english?.groupKeys.includes(key)) continue;
    const head = studioEnglishReadBundle(crop.english).heads.find(
      (item) => item.key === key,
    );
    if (head) return studioEnglishPartsSignature(head.parts);
  }
  return undefined;
}

/** 머리 글이 바뀌었나 — 보이는 글(발문 줄 · 공통 지문 · 각주)만 본다. 모델 경고만 바뀐 것은 같은 글이다. */
export const studioEnglishHeadTextChanged = (
  before: EnglishExtractGroupFields | undefined,
  after: EnglishExtractGroupFields,
): boolean =>
  JSON.stringify(studioEnglishHeadDraft(before)) !==
  JSON.stringify(studioEnglishHeadDraft(after));

/**
 * 읽은 문항 칸을 넣는 고침 — 넣을 때의 문항(`current`)에 `read` 만 갈아 끼운다(읽는 사이 바뀐 이름 · 머리 열쇠를 되돌리지
 * 않는다). 맞는지는 판이 아니라 «읽은 조각 지문»으로 가린다(리드 검토 ③ · 2026-12-08) — 출력 방식 · 이름 · 검수 표시처럼
 * 판만 올린 고침으로는 버리지 않는다. 버리는(null) 것은 둘: 본문 조각이 바뀌었다(«다시 읽기 필요»로 남아 자동 읽기가 새
 * 조각을 읽는다) · 읽는 사이 칸이 바뀌었다(손으로 고쳤다 — 덮지 않는다).
 */
export const studioEnglishReadPatch =
  (
    target: StudioEnglishCrop,
    read: StudioEnglishRead<EnglishExtractQuestionFields>,
  ) =>
  (current: StudioCrop): Partial<StudioCrop> | null =>
    current.english &&
    studioEnglishPartsSignature(
      studioEnglishReadBundle(current.english).own,
    ) === read.parts &&
    current.english.read === target.read
      ? { english: { ...current.english, read } }
      : null;

/**
 * 머리를 고쳤다 — 그 머리를 쓰는 문항 가운데 검수 완료였던 것은 검수를 푼다(보이는 글이 바뀌었다).
 * 검수 전 문항은 그대로 둔다(같은 객체) — 판을 올리면 읽고 있는 문항의 결과가 «고친 문항»으로 버려진다.
 */
export function studioEnglishHeadEdited(
  crops: readonly StudioCrop[],
  key: string,
): StudioCrop[] {
  return crops.map((crop) =>
    crop.english?.groupKeys.includes(key) && crop.reviewed
      ? { ...crop, reviewed: false }
      : crop,
  );
}

// ─── 고치기 칸 ────────────────────────────────────────────────────────────────
export interface StudioEnglishHeadDraft {
  instruction: string;
  passage: string;
  /** 줄마다 각주 하나 */
  notes: string;
}
export interface StudioEnglishQuestionDraft {
  prompt: string;
  /** 숫자 칸의 글자 — 비면 배점 없음 */
  points: string;
  given: string;
  passage: string;
  notes: string;
  /** 〈보기〉·〈조건〉 상자 — 상자마다 «<보기>» 머리 줄 + 항목 줄(`studioEnglishBoxesText`) */
  boxes: string;
  /** 보기 ①~⑤ — 늘 다섯 칸(읽은 보기가 더 많으면 그만큼) */
  options: string[];
  /** 답 줄 — 줄마다 하나 */
  answerLines: string;
  figure: string;
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** 상자 머리 줄 «<보기>» · «〈조건〉» · «[조건]» — 이름만 */
const BOX_HEAD = /^[<〈＜[]\s*([^<>〈〉＜＞[\]]{1,20}?)\s*[>〉＞\]]$/;

/**
 * 〈보기〉·〈조건〉 상자 ↔ 고치기 칸의 글 — 수학 원문의 상자 머리(`<보기>`)와 같은 표기다. 상자마다 머리 줄 «<보기>» 아래
 * 항목을 줄마다 쓰고, 상자 사이는 빈 줄. 머리 줄 없이 쓴 첫 글은 이름 없는 상자다.
 */
export const studioEnglishBoxesText = (
  boxes: EnglishExtractQuestionFields["boxes"],
): string =>
  (boxes ?? [])
    .map((box) =>
      [box.label.trim() ? `<${box.label.trim()}>` : "", box.text.trim()]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

export function studioEnglishBoxesFromText(
  text: string,
): NonNullable<EnglishExtractQuestionFields["boxes"]> {
  const boxes: { label: string; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const head = BOX_HEAD.exec(line);
    if (head) boxes.push({ label: head[1]!.trim(), lines: [] });
    else if (line) {
      if (!boxes.length) boxes.push({ label: "", lines: [] });
      boxes.at(-1)!.lines.push(line);
    }
  }
  return boxes
    .filter((box) => box.lines.length)
    .map((box) => ({ label: box.label, text: box.lines.join("\n") }));
}

export const studioEnglishHeadDraft = (
  fields: EnglishExtractGroupFields | undefined,
): StudioEnglishHeadDraft => ({
  instruction: fields?.instruction ?? "",
  passage: fields?.passage ?? "",
  notes: (fields?.notes ?? []).join("\n"),
});

export const studioEnglishHeadFromDraft = (
  draft: StudioEnglishHeadDraft,
  previous: EnglishExtractGroupFields | undefined,
): EnglishExtractGroupFields => ({
  instruction: draft.instruction,
  passage: draft.passage,
  notes: linesOf(draft.notes),
  warnings: previous?.warnings ?? [],
});

export const STUDIO_ENGLISH_OPTION_SLOTS = 5;

export function studioEnglishQuestionDraft(
  fields: EnglishExtractQuestionFields | undefined,
): StudioEnglishQuestionDraft {
  const options = [...(fields?.options ?? [])];
  while (options.length < STUDIO_ENGLISH_OPTION_SLOTS) options.push("");
  return {
    prompt: fields?.prompt ?? "",
    points:
      fields?.points === null || fields?.points === undefined
        ? ""
        : String(fields.points),
    given: fields?.given ?? "",
    passage: fields?.passage ?? "",
    notes: (fields?.notes ?? []).join("\n"),
    boxes: studioEnglishBoxesText(fields?.boxes),
    options,
    answerLines: (fields?.answerLines ?? []).join("\n"),
    figure: fields?.figure ?? "",
  };
}

/** 배점 칸 — 비면 null, 0~100 의 수면 그 수, 아니면 undefined(저장하지 않는다). */
export function studioEnglishPointsValue(
  text: string,
): number | null | undefined {
  if (!text.trim()) return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 && value <= 100
    ? value
    : undefined;
}

/** 고친 칸 → 문항 칸. 배점이 숫자가 아니면 null(저장 단추가 잠긴다). 표 머리 · 경고는 읽은 그대로 둔다. */
export function studioEnglishQuestionFromDraft(
  draft: StudioEnglishQuestionDraft,
  previous: EnglishExtractQuestionFields | undefined,
): EnglishExtractQuestionFields | null {
  const points = studioEnglishPointsValue(draft.points);
  if (points === undefined) return null;
  const options = [...draft.options];
  while (options.length && !options.at(-1)!.trim()) options.pop();
  return {
    prompt: draft.prompt,
    points,
    given: draft.given,
    passage: draft.passage,
    notes: linesOf(draft.notes),
    boxes: studioEnglishBoxesFromText(draft.boxes),
    options,
    optionHeader: previous?.optionHeader ?? null,
    answerLines: linesOf(draft.answerLines),
    figure: draft.figure.trim() ? draft.figure : null,
    warnings: previous?.warnings ?? [],
  };
}

/** 표 보기 한 줄을 머리줄 칸으로 — 계약은 칸을 « … » 로 잇는다. 칸 수가 머리줄과 다르면 null(글 그대로 보인다). */
export function studioEnglishOptionCells(
  option: string,
  header: readonly string[] | null,
): string[] | null {
  if (!header?.length) return null;
  const cells = option.split(/\s*…\s*/).map((cell) => cell.trim());
  return cells.length === header.length ? cells : null;
}

// ─── 같이 쓰는 머리 읽기 — 한 번만 ─────────────────────────────────────────────
interface SharedEntry {
  controller: AbortController;
  waiters: number;
  promise: Promise<unknown>;
}

/**
 * 같은 머리를 두 문항이 같이 기다리면 요청은 하나다 — 3 · 4번이 대기열의 두 자리에서 동시에 돌아도 머리는 한 번 읽는다.
 * 기다리던 문항이 취소하면 그 문항만 빠지고, 모두 빠지면 요청을 끊는다. 끝나면(성공 · 실패) 잊는다 — 다시 부르면 새로 읽는다.
 */
export class StudioEnglishSharedReads {
  private readonly inflight = new Map<string, SharedEntry>();

  read<T>(
    id: string,
    run: (signal: AbortSignal) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T> {
    if (signal.aborted)
      return Promise.reject(
        new DOMException("요청을 취소했습니다.", "AbortError"),
      );
    let entry = this.inflight.get(id);
    if (!entry) {
      const controller = new AbortController();
      const created: SharedEntry = {
        controller,
        waiters: 0,
        promise: Promise.resolve(),
      };
      created.promise = (async () => run(controller.signal))().finally(() => {
        if (this.inflight.get(id) === created) this.inflight.delete(id);
      });
      this.inflight.set(id, created);
      entry = created;
    }
    const current = entry;
    current.waiters++;
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const leave = () => {
        if (settled) return false;
        settled = true;
        signal.removeEventListener("abort", onAbort);
        current.waiters--;
        return true;
      };
      const onAbort = () => {
        if (!leave()) return;
        if (current.waiters === 0) {
          if (this.inflight.get(id) === current) this.inflight.delete(id);
          current.controller.abort();
        }
        reject(new DOMException("요청을 취소했습니다.", "AbortError"));
      };
      signal.addEventListener("abort", onAbort, { once: true });
      current.promise.then(
        (value) => {
          if (leave()) resolve(value as T);
        },
        (error: unknown) => {
          if (leave()) reject(error);
        },
      );
    });
  }
}

// ─── 읽기 요청 ────────────────────────────────────────────────────────────────
/**
 * 머리 또는 문항 본문 하나를 읽는다 — 계약 꼴로 보내고 계약대로 읽는다. 그림은 수학 크롭 그림과 같은 예산에 맞춘다
 * (예산 안이면 손대지 않는다). 예산 안인데도 413 이면 실제 천장이 더 낮다 — 절반 예산으로 한 번만 더 보낸다.
 * 실패는 서버 문구 그대로(`readAiJson`), 계약과 다른 답 · 다른 kind 는 읽기 실패.
 */
export async function requestStudioEnglishRead(
  request: EnglishExtractReadRequest,
  signal: AbortSignal,
): Promise<EnglishExtractReadResponse> {
  let image = await fitAiImageDataUrl(
    request.imageDataUrl,
    AI_IMAGE_BUDGET,
    signal,
  );
  const send = () =>
    fetch(ENGLISH_EXTRACT_READ_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        englishExtractReadRequestSchema.parse({
          ...request,
          imageDataUrl: image.dataUrl,
        }),
      ),
      signal,
    });
  let response = await send();
  if (response.status === 413) {
    image = await fitAiImageDataUrl(
      request.imageDataUrl,
      Math.floor(image.dataUrl.length / 2),
      signal,
    );
    response = await send();
  }
  const body = englishExtractReadResponseSchema.safeParse(
    await readAiJson(response),
  );
  if (!body.success || body.data.kind !== request.kind)
    throw new Error("읽은 결과를 확인하지 못했습니다. 다시 시도해 주세요.");
  return body.data;
}
