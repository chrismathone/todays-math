"use client";

/**
 * 문제 제작(지문)의 상태와 요청 — 배치는 모른다. 화면 부품은 이 훅이 주는 값과 동작만 쓴다
 * (배치 안을 바꿔도 여기는 그대로 둔다 — 2026-12-22 Hi-fi H3 구현).
 *
 * 흐름은 하나다: 원문 → 조건 → 만들기 → 결과 검토 → 시험을 골라 초안 저장. AI 와 원문 복원이 같은 길을 탄다.
 *
 * 🔴 저장을 한 번 시도한 초안은 그 시험에 묶인다(`examId`). 응답이 끊기면 서버에 들어갔는지 모르므로, 다른 시험을
 *    보는 동안은 숨기고 제 시험으로만 같은 본문 · 같은 clientKey 를 다시 보낸다(D-153 검토 #2).
 *    서버가 분명히 거절한 것(4xx)은 들어가지 않은 것이라 풀어 준다 — 다른 시험을 고르거나 고칠 수 있다.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";

import {
  ENGLISH_GENERATED_TYPES,
  ENGLISH_GENERATE_COUNT_MAX,
  ENGLISH_PASSAGE_MAX,
  englishDraftSchema,
  englishGenerateRequestSchema,
  englishGenerateResponseSchema,
  type EnglishDraft,
  type EnglishExam,
  type EnglishGenerateRequest,
  type EnglishGrade,
  type EnglishMaterial,
  type EnglishSetMeta,
} from "@/contracts/english.contract";
import {
  ENGLISH_BANK_PATH_LIMITS,
  englishPassagePrepareResponseSchema,
  type EnglishBankMakerSeed,
} from "@/contracts/englishBank.contract";
import type { EnglishMakerConditions } from "@/lib/english/chatgpt";
import { CLOZE_COUNTS, makeCloze } from "@/lib/english/cloze";
import { englishMetaFromConditions } from "@/lib/english/meta";
import {
  validateEnglishDraft,
  type EnglishDraftExpectation,
} from "@/lib/english/validate";

import {
  failureOf,
  JSON_HEADERS,
  MakerFailure,
  readJson,
  sameJson,
} from "./makerRequest";

export type MakerMethod = "api" | "cloze";
/** 원문이 오는 길 — 자료함 · 직접 넣기 · AI 가 쓰기 */
export type MakerSourceKind = "bank" | "paste" | "ai";
export type GeneratedType = EnglishGenerateRequest["types"][number];
export type ClozeCount = (typeof CLOZE_COUNTS)[number];

export const COUNT_OPTIONS = [3, 5, 6, 8] as const;
// 40 · 60 · 80 은 표지판 · 안내문 · 라벨 같은 짧은 실용문(D-158 · 계약 하한 `ENGLISH_WORDS_MIN`)
export const WORD_OPTIONS = [40, 60, 80, 100, 150, 200, 250, 300, 400] as const;
export const METHOD_LABEL: Record<MakerMethod, string> = {
  api: "AI로 만들기",
  cloze: "원문 복원",
};

export type MakerConditions = {
  topic: string;
  /** 원문을 그대로 쓸지 고쳐 쓸지 — AI 가 쓰는 원문에는 없다 */
  use: "original" | "variation";
  /** 고르지 않았으면 null — 지금 시험의 학년을 따른다 */
  grade: EnglishGrade | null;
  difficulty: EnglishGenerateRequest["difficulty"];
  count: number;
  words: number;
  types: GeneratedType[];
  clozeCount: ClozeCount;
};

/** 원문의 출처 — 글을 고치면 끊긴다(그때부터 새 사본이다) */
type SourceLink =
  | { kind: "bank"; title: string; seed: EnglishBankMakerSeed }
  | { kind: "material"; title: string };

export type MakerBundle = {
  draft: EnglishDraft;
  meta: EnglishSetMeta;
  /** 저장을 시도한 시험. 아직이면 null — 시험은 저장할 때 고른다 */
  examId: string | null;
  grade: EnglishGrade | null;
  expectation?: EnglishDraftExpectation;
};

/** 어법과 어휘가 한 배열에 있으면 생성 목록에서 앞선 쪽만 남긴다. */
function exclusiveUnderline(types: readonly GeneratedType[]): GeneratedType[] {
  if (!types.includes("어법") || !types.includes("어휘")) return [...types];
  const drop =
    ENGLISH_GENERATED_TYPES.indexOf("어법") <
    ENGLISH_GENERATED_TYPES.indexOf("어휘")
      ? "어휘"
      : "어법";
  return types.filter((type) => type !== drop);
}

/** 유형마다 한 문항 이상이라, 고를 수 있는 유형은 한 번에 만드는 문항 수까지다(D-158 검토 #4). */
const TYPE_LIMIT_NOTICE = `유형은 한 세트에 ${ENGLISH_GENERATE_COUNT_MAX}개까지 고를 수 있습니다`;
const capTypes = (types: readonly GeneratedType[]) =>
  types.slice(0, ENGLISH_GENERATE_COUNT_MAX);

/** 유형 수가 문항 수보다 크면, 그 수를 담는 가장 작은 선택으로 올린다. 줄이지는 않는다. */
function fitCount(count: number, typeCount: number): number {
  if (
    typeCount <= count &&
    (COUNT_OPTIONS as readonly number[]).includes(count)
  )
    return count;
  return (
    COUNT_OPTIONS.find((option) => option >= Math.max(count, typeCount)) ??
    COUNT_OPTIONS[COUNT_OPTIONS.length - 1]!
  );
}

/** 시험의 출제 설정에서 처음 조건 — 시험이 없으면 «주제» 하나 */
function examConditions(exam: EnglishExam | null) {
  const types = capTypes(
    exclusiveUnderline(exam?.types.length ? [...exam.types] : ["주제"]),
  );
  return { types, count: fitCount(5, types.length) };
}

const describeConditionIssue = (issue: {
  path: PropertyKey[];
  code: string;
  message: string;
}) =>
  issue.path[0] === "types" && issue.code === "too_small"
    ? "문항 유형을 하나 이상 고르세요."
    : issue.message;

function metaWithoutKey(meta: EnglishSetMeta) {
  const rest = { ...meta };
  delete rest.clientKey;
  return rest;
}

/** 서버가 분명히 거절했다 — 저장되지 않았다. 408(시간 초과)은 모른다. */
const surelyNotSaved = (failure: MakerFailure) =>
  failure.status >= 400 && failure.status < 500 && failure.status !== 408;

export interface EnglishMakerOptions {
  exam: EnglishExam | null;
  onSaved: (setId: string) => void;
  onNotice: (message: string, tone: "status" | "alert") => void;
  bankSeed?: EnglishBankMakerSeed;
  onBankSeedAccepted?: (examId?: string) => void;
  onBankSeedHandled?: (requestId: string) => void;
}

export function useEnglishMaker({
  exam,
  onSaved,
  onNotice,
  bankSeed,
  onBankSeedAccepted,
  onBankSeedHandled,
}: EnglishMakerOptions) {
  const [method, setMethodState] = useState<MakerMethod>("api");
  const [source, setSourceState] = useState<MakerSourceKind>("paste");
  const [text, setTextState] = useState("");
  const [link, setLink] = useState<SourceLink | null>(null);
  const [linkMessage, setLinkMessage] = useState("");
  const [conditions, setConditions] = useState<MakerConditions>(() => ({
    topic: "",
    use: "original",
    grade: null,
    difficulty: "표준",
    words: 200,
    clozeCount: 5,
    ...examConditions(exam),
  }));
  const [touched, setTouched] = useState(false);
  // 시험 없이 연 화면에 첫 시험이 들어오면 그 출제 설정을 한 번 채운다 — 이미 고른 조건은 덮지 않는다.
  const [examSeeded, setExamSeeded] = useState(Boolean(exam));
  if (exam && !examSeeded) {
    setExamSeeded(true);
    if (!touched)
      setConditions((previous) => ({ ...previous, ...examConditions(exam) }));
  }
  /** 만들기 전에 화면이 막은 까닭 */
  const [issues, setIssues] = useState<string[]>([]);
  /** 만들기 요청이 실패한 까닭 */
  const [makeFailure, setMakeFailure] = useState<MakerFailure | null>(null);
  const [busy, setBusy] = useState<null | "make" | "save">(null);
  const [startedAt, setStartedAt] = useState<number>();
  /** 검증 대상 초안 · 그때의 meta(clientKey 포함). «다시 저장»은 이 묶음만 보낸다. */
  const [bundle, setBundle] = useState<MakerBundle | null>(null);
  const [saveFailure, setSaveFailure] = useState<MakerFailure | null>(null);
  /** 결과가 있어도 조건을 펴 둔다 */
  const [composing, setComposing] = useState(false);

  const scope = useRef(0);
  const generation = useRef<AbortController | null>(null);
  const examId = exam?.id ?? null;
  // 시험을 바꾸거나 화면을 떠나면 늦게 온 응답을 버린다 — 갔다가 돌아와도 옛 응답은 무효다.
  useEffect(
    () => () => {
      scope.current += 1;
      generation.current?.abort();
    },
    [examId],
  );

  const grade = conditions.grade ?? exam?.grade ?? "중3";
  /** «자료함»인데 고른 자료가 없으면 원문이 없는 것이다 */
  const passage = source === "bank" && !link ? "" : text;
  const bank = source !== "ai" && link?.kind === "bank" ? link.seed : null;
  const mode: EnglishGenerateRequest["mode"] =
    source === "ai" ? "new" : conditions.use;
  const hasInput = Boolean(
    source === "ai" ? conditions.topic.trim() : passage.trim(),
  );
  const visibleBundle =
    bundle && (bundle.examId === null || bundle.examId === examId)
      ? bundle
      : null;
  const verdict = visibleBundle
    ? validateEnglishDraft(visibleBundle.draft, visibleBundle.expectation)
    : null;

  const dirty = Boolean(touched || conditions.topic || text || bundle);
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  // ── 원문 ──────────────────────────────────────

  function setText(value: string) {
    if (value === text) return;
    setTextState(value);
    if (!link) return;
    if (link.kind === "bank")
      setLinkMessage(
        "글을 고쳐 자료함 연결을 해제했습니다. 새 사본으로 저장됩니다.",
      );
    setLink(null);
    setSourceState("paste");
  }

  function setSource(next: MakerSourceKind) {
    setSourceState(next);
    setIssues([]);
  }

  function setMethod(next: MakerMethod) {
    setTouched(true);
    setMethodState(next);
    setIssues([]);
    // 원문 복원은 있는 글의 단어를 비우는 일이라 «AI로 쓰기»가 없다
    if (next === "cloze" && source === "ai") setSourceState("paste");
  }

  function linkBank(seed: EnglishBankMakerSeed) {
    setTextState(seed.text);
    setLink({ kind: "bank", title: seed.title, seed });
    setSourceState("bank");
    setLinkMessage("");
    setIssues([]);
    setMakeFailure(null);
  }

  function pickMaterial(material: Pick<EnglishMaterial, "name" | "content">) {
    setTextState(material.content ?? "");
    setLink({ kind: "material", title: material.name });
    setSourceState("bank");
    setLinkMessage("");
    setIssues([]);
  }

  // 자료함 씨앗은 한 번만 처리하는 명령이다. 처리하는 그때의 초안을 보고 묻는다.
  const handledSeeds = useRef(new Set<string>());
  const acceptBankSeed = useEffectEvent((seed: EnglishBankMakerSeed) => {
    if (handledSeeds.current.has(seed.requestId)) return;
    // 시험까지 정해 온 씨앗은 셸이 그 시험으로 바꿔 줄 수 있을 때만 받는다.
    if (seed.examId && seed.examId !== examId && !onBankSeedAccepted) return;
    handledSeeds.current.add(seed.requestId);
    if (
      dirty &&
      !window.confirm(
        "작성 중인 입력·결과와 저장 대기 초안을 바꾸고 은행 원문을 불러오시겠습니까?",
      )
    ) {
      onBankSeedHandled?.(seed.requestId);
      return;
    }
    setMethodState(seed.path === "cloze" ? "cloze" : "api");
    setConditions((previous) => ({ ...previous, topic: "", use: "original" }));
    setBundle(null);
    setSaveFailure(null);
    linkBank(seed);
    onBankSeedAccepted?.(seed.examId);
    onBankSeedHandled?.(seed.requestId);
  });
  useEffect(() => {
    if (!bankSeed || busy) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) acceptBankSeed(bankSeed);
    });
    return () => {
      cancelled = true;
    };
  }, [bankSeed, busy, examId, onBankSeedAccepted]);

  // ── 조건 ──────────────────────────────────────

  function update(patch: Partial<MakerConditions>) {
    setTouched(true);
    setConditions((previous) => ({ ...previous, ...patch }));
  }

  function toggleType(type: GeneratedType) {
    setTouched(true);
    const current = conditions.types;
    const adding = !current.includes(type);
    if (
      adding &&
      ((type === "어법" && current.includes("어휘")) ||
        (type === "어휘" && current.includes("어법")))
    )
      return onNotice("어법과 어휘는 한 세트에 넣지 않습니다", "alert");
    if (adding && current.length >= ENGLISH_GENERATE_COUNT_MAX)
      return onNotice(TYPE_LIMIT_NOTICE, "alert");
    const types = adding
      ? ENGLISH_GENERATED_TYPES.filter(
          (item) => item === type || current.includes(item),
        )
      : current.filter((item) => item !== type);
    update({ types, count: fitCount(conditions.count, types.length) });
  }

  function loadExamTypes() {
    if (!exam?.types.length) return;
    const wanted = exclusiveUnderline([...exam.types]);
    const types = capTypes(wanted);
    if (types.length < wanted.length) onNotice(TYPE_LIMIT_NOTICE, "alert");
    update({ types, count: fitCount(conditions.count, types.length) });
  }

  // ── 만들기 ────────────────────────────────────

  /** 자료함 원문을 쓸 수 있는지 다시 묻는다 — 고른 뒤 이용 근거나 글이 바뀌었을 수 있다. */
  async function checkBank(signal: AbortSignal) {
    if (!bank) return;
    const { passageId, textRevision } = bank.passageRef;
    const parsed = englishPassagePrepareResponseSchema.safeParse(
      await readJson(
        await fetch(`/api/english/passages/${passageId}/prepare`, {
          method: "POST",
          headers: JSON_HEADERS,
          signal,
          body: JSON.stringify({ path: method, textRevision }),
        }),
      ),
    );
    if (!parsed.success)
      throw new MakerFailure(
        0,
        "은행 원문 준비 결과를 읽지 못했습니다. 다시 시도해 주세요.",
      );
    const fresh = parsed.data.data;
    if (
      fresh.path !== method ||
      fresh.text !== bank.text ||
      !sameJson(fresh.passageRef, bank.passageRef)
    )
      throw new MakerFailure(
        409,
        "은행 원문이 변경되었습니다. 자료함에서 원문을 확인하고 다시 불러와 주세요.",
        [],
        "PASSAGE_TEXT_MISMATCH",
      );
  }

  const linkMeta = (): Pick<EnglishSetMeta, "passageRef" | "materialName"> =>
    source !== "ai" && link
      ? {
          materialName: link.title,
          ...(bank ? { passageRef: { ...bank.passageRef } } : {}),
        }
      : {};

  /** 조건을 계약으로 잠근다 — 어긋나면 사유를 보이고 null. */
  function validatedRequest(): EnglishMakerConditions | null {
    if (mode !== "new" && passage.length > ENGLISH_BANK_PATH_LIMITS.api) {
      setIssues([
        "AI 제작은 원문 18,000자까지 가능합니다. 글을 자르지 않았습니다. 원문 복원은 24,000자까지 됩니다.",
      ]);
      return null;
    }
    const parsed = englishGenerateRequestSchema.safeParse({
      grade,
      mode,
      topic: mode === "new" ? conditions.topic : "",
      passage: mode === "new" ? "" : passage,
      difficulty: conditions.difficulty,
      count: conditions.count,
      words: conditions.words,
      types: conditions.types,
    });
    if (!parsed.success) {
      setIssues(parsed.error.issues.map(describeConditionIssue));
      return null;
    }
    const { grade: _grade, examId: _examId, ...request } = parsed.data;
    void _grade;
    void _examId;
    // 자료함 원문은 글자 그대로 보낸다 — 서버가 개정본과 견준다
    return bank ? { ...request, passage } : request;
  }

  function clozeDraft(): EnglishDraft | null {
    const original = bank ? passage : passage.trim();
    if (original.length > ENGLISH_PASSAGE_MAX) {
      setIssues([
        `원문은 ${ENGLISH_PASSAGE_MAX.toLocaleString("ko-KR")}자까지 넣을 수 있습니다.`,
      ]);
      return null;
    }
    const title = link
      ? `${link.title.slice(0, 120)} · 원문 복원 연습`
      : "원문 복원 연습";
    const result = makeCloze(original, conditions.clozeCount, title);
    if (result.ok) return result.draft;
    setIssues([result.message]);
    return null;
  }

  /** 같은 초안을 다시 만들면 전 묶음(같은 clientKey)을 쓴다. */
  function accept(next: MakerBundle) {
    const same =
      visibleBundle &&
      sameJson(visibleBundle.draft, next.draft) &&
      sameJson(metaWithoutKey(visibleBundle.meta), metaWithoutKey(next.meta));
    if (!same) {
      setBundle({
        ...next,
        meta: { ...next.meta, clientKey: crypto.randomUUID() },
      });
      setSaveFailure(null);
    }
    setComposing(false);
  }

  async function make() {
    if (busy) return;
    setIssues([]);
    setMakeFailure(null);
    const request = method === "api" ? validatedRequest() : null;
    const cloze = method === "cloze" ? clozeDraft() : null;
    if (!request && !cloze) return;
    if (
      bundle &&
      !window.confirm(
        "아직 저장하지 않은 결과를 새로 만든 결과로 바꾸시겠습니까?",
      )
    )
      return;
    const startedScope = scope.current;
    const controller = new AbortController();
    generation.current = controller;
    const active = () =>
      startedScope === scope.current && !controller.signal.aborted;
    setBusy("make");
    setStartedAt(Date.now());
    try {
      await checkBank(controller.signal);
      if (!active()) return;
      if (cloze) {
        accept({
          draft: cloze,
          meta: { path: "cloze", count: conditions.clozeCount, ...linkMeta() },
          examId: null,
          grade: null,
        });
        return;
      }
      if (!request) return;
      const body = await readJson(
        await fetch("/api/english/generate", {
          method: "POST",
          headers: JSON_HEADERS,
          signal: controller.signal,
          body: JSON.stringify({
            grade,
            ...request,
            ...(bank ? { passageRef: bank.passageRef } : {}),
          }),
        }),
      );
      if (!active()) return;
      const full = englishGenerateResponseSchema.safeParse(body);
      const draft = full.success
        ? full
        : englishDraftSchema.safeParse(
            (body as { data?: unknown } | null)?.data,
          );
      if (!draft.success)
        throw new MakerFailure(
          0,
          "생성 결과를 읽지 못했습니다. 다시 시도해 주세요.",
        );
      // 부른 모델 · 프롬프트 판은 서버가 알려 준다(못 읽으면 빼고 저장한다 — 초안은 잃지 않는다)
      const model = full.success ? full.data.model : undefined;
      accept({
        draft: full.success ? full.data.data : (draft.data as EnglishDraft),
        meta: englishMetaFromConditions("api", request, {
          ...linkMeta(),
          model: model?.name,
          promptVersion: model?.promptVersion,
        }),
        examId: null,
        grade,
        expectation: request,
      });
    } catch (error) {
      if (active()) setMakeFailure(failureOf(error));
    } finally {
      if (generation.current === controller) generation.current = null;
      setBusy(null);
    }
  }

  function cancelMake() {
    generation.current?.abort();
    onNotice(
      "만들기를 취소했습니다. 기존 입력과 결과는 남아 있습니다.",
      "status",
    );
  }

  // ── 결과 · 저장 ───────────────────────────────

  /** 저장을 시도한(들어갔는지 모르는) 초안은 고치지 않는다 — 같은 본문으로만 다시 보낸다. */
  const locked = busy !== null || Boolean(visibleBundle?.examId);

  function editDraft(draft: EnglishDraft) {
    if (!visibleBundle || locked) return;
    setBundle({
      ...visibleBundle,
      draft,
      meta: { ...visibleBundle.meta, clientKey: crypto.randomUUID() },
    });
    setSaveFailure(null);
  }

  async function send(target: MakerBundle, done: string) {
    const startedScope = scope.current;
    setBundle(target);
    setSaveFailure(null);
    setBusy("save");
    try {
      const { draft, meta } = target;
      const body = await readJson(
        // 묶인 시험으로만 보낸다 — 응답을 기다리는 동안 화면의 시험이 바뀌어도 그대로다
        await fetch(`/api/english/exams/${target.examId}/sets`, {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({
            title: draft.title,
            source: draft.source,
            passage: draft.passage,
            questions: draft.questions,
            meta,
          }),
        }),
      );
      const id = (body as { data?: { id?: unknown } } | null)?.data?.id;
      if (typeof id !== "string" || !id)
        throw new MakerFailure(0, "저장 결과를 읽지 못했습니다.");
      if (startedScope !== scope.current) return;
      setBundle(null);
      setComposing(false);
      onNotice(done, "status");
      onSaved(id);
    } catch (error) {
      const failure = failureOf(error);
      if (surelyNotSaved(failure))
        setBundle((current) =>
          current && current.meta.clientKey === target.meta.clientKey
            ? { ...current, examId: null }
            : current,
        );
      if (startedScope !== scope.current) return;
      setSaveFailure(failure);
      onNotice(failure.message, "alert");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!visibleBundle || busy || !verdict?.ok) return;
    const target = visibleBundle.examId ?? examId;
    if (!target) return onNotice("저장할 시험을 골라 주세요.", "alert");
    await send(
      { ...visibleBundle, examId: target },
      "초안으로 저장했습니다. 검토 화면에서 확인해 주세요.",
    );
  }

  /** 은행 관계와 저장 키를 새로 쓰는 유일한 길 — 사람이 눌렀을 때만 */
  async function unlinkAndSave() {
    const target = visibleBundle?.examId ?? examId;
    if (!visibleBundle?.meta.passageRef || busy || !target) return;
    const meta = { ...visibleBundle.meta, clientKey: crypto.randomUUID() };
    delete meta.passageRef;
    if (bank && sameJson(bank.passageRef, visibleBundle.meta.passageRef)) {
      setLink(null);
      setSourceState("paste");
    }
    await send(
      { ...visibleBundle, meta, examId: target },
      "은행 연결을 해제한 새 사본을 초안으로 저장했습니다.",
    );
  }

  function discard() {
    if (busy || !window.confirm("저장하지 않은 제작 결과를 버리시겠습니까?"))
      return;
    setBundle(null);
    setSaveFailure(null);
    setComposing(false);
    onNotice(
      "제작 결과를 버렸습니다. 제작 조건은 그대로 남아 있습니다.",
      "status",
    );
  }

  return {
    exam,
    method,
    setMethod,
    source,
    setSource,
    text,
    passage,
    setText,
    link,
    linkMessage,
    linkBank,
    pickMaterial,
    conditions,
    grade,
    update,
    toggleType,
    loadExamTypes,
    mode,
    hasInput,
    issues,
    makeFailure,
    busy,
    startedAt,
    make,
    cancelMake,
    bundle: visibleBundle,
    /** 다른 시험에 저장하다 멈춘 초안 — 그 시험으로 돌아가야 다시 보인다 */
    strandedExamId: bundle && !visibleBundle ? bundle.examId : null,
    verdict,
    locked,
    editDraft,
    saveFailure,
    save,
    unlinkAndSave,
    discard,
    showResult: Boolean(visibleBundle) && !composing,
    setComposing,
  };
}

export type EnglishMakerState = ReturnType<typeof useEnglishMaker>;
