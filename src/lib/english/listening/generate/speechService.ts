/**
 * AI 듣기 — 저장된 묶음 하나의 음성을 만들어 매단다. 차례가 곧 돈을 지키는 순서다:
 *   자료 · 판 확인 → 저장할 권한 확인 → 살 글자 수 확인 → 합성 → 산 기록 → 음원 저장 → 문장 시각을 써넣은 묶음 저장.
 * 못 저장할 자료(권리 확인 전 · 남의 자료)는 사기 **전에** 돌려보낸다.
 */
import { createHash } from "node:crypto";
import type {
  ListeningSpeechPace,
  ListeningTranscriptLine,
} from "@/contracts/englishListening.contract";
import { listeningLinesTranscript } from "@/contracts/englishListening.contract";
import {
  LISTENING_SPEECH_MAX_CHARS,
  LISTENING_SPEECH_MAX_LINES,
  type ListeningSpeechRequest,
  type ListeningSpeechResponse,
} from "@/contracts/englishListeningGenerate.contract";
import type {
  ListeningDraftGroupInput,
  ListeningSetDetail,
} from "@/contracts/englishListeningHttp.contract";
import type { createListeningMediaService } from "../media/service";
import {
  ListeningRuntimeError,
  conflict,
  denied,
  invalid,
  type ListeningActor,
} from "../runtime/database";
import type { ListeningMediaActor } from "../runtime/mediaAccess";
import type { createListeningRuntime } from "../runtime/service";
import { pcmFromWav } from "./pcm";
import {
  buildListeningSpeech,
  planSpeech,
  speechPace,
  type ListeningSpeech,
  type PreviousSpeech,
} from "./speech";
import type { ListeningVoiceVendor } from "./voices/types";

const UPLOAD_CHUNK_BYTES = 1024 * 1024;
/** 합성에 쓰는 시간의 끝 — 라우트 300초에서 저장할 몫을 남긴다. */
const SPEECH_BUDGET_MS = 220_000;
const ATTACH_TRIES = 3;

export interface ListeningSpeechDependencies {
  runtime: Pick<
    ReturnType<typeof createListeningRuntime>,
    "setDetail" | "attachSpeech" | "recordSpeech"
  >;
  media: Pick<
    ReturnType<typeof createListeningMediaService<ListeningMediaActor>>,
    "beginUpload" | "appendChunk" | "completeUpload" | "serve"
  >;
  vendor: ListeningVoiceVendor;
  retryDelayMs?: number;
}

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");
const groupOf = (set: ListeningSetDetail, groupId: string) => {
  const group = set.document.groups.find(({ id }) => id === groupId);
  if (!group) throw denied();
  return group;
};
/** 읽힐 글이 같은가 — 해석이나 발문만 바뀐 것은 음성과 상관없다. */
const sameScript = (
  left: readonly ListeningTranscriptLine[] | undefined,
  right: readonly ListeningTranscriptLine[],
) =>
  left?.length === right.length &&
  left.every(
    ({ id, speaker, text }, i) =>
      id === right[i].id &&
      speaker === right[i].speaker &&
      text === right[i].text,
  );

export async function createGroupSpeech(
  { runtime, media, vendor, retryDelayMs }: ListeningSpeechDependencies,
  actor: ListeningActor,
  request: ListeningSpeechRequest,
  requestSignal: AbortSignal,
): Promise<ListeningSpeechResponse["data"]> {
  const { setId, groupId } = request;
  const context: ListeningMediaActor = { actor };
  const set = await runtime.setDetail(actor, setId);
  if (set.revision !== request.expectedRevision) throw conflict();
  const group = groupOf(set, groupId);
  const { lines } = group.transcript;
  if (!lines?.some((line) => line.speaker !== "N"))
    throw invalid("문장으로 나뉜 대본이 있는 문항만 음성을 만들 수 있습니다.");
  if (lines.length > LISTENING_SPEECH_MAX_LINES)
    throw invalid(
      `한 문항은 ${LISTENING_SPEECH_MAX_LINES}문장까지 읽힐 수 있습니다.`,
    );
  // 음원 저장소도 같은 것을 다시 본다 — 여기서는 사기 전에 막는다.
  const { rights, rightsReview } = set.document;
  if (
    rights.rightsStatus !== "approved" ||
    !rightsReview ||
    !(["store_original", "teacher_review"] as const).every((use) =>
      rights.allowedUses.includes(use),
    )
  )
    throw invalid("출처와 이용 범위를 먼저 확인해 주세요.");

  const pace = speechPace(vendor, request.grade, request.difficulty);
  const signal = AbortSignal.any([
    requestSignal,
    AbortSignal.timeout(SPEECH_BUDGET_MS),
  ]);
  const previous = await previousSpeech(
    media,
    context,
    setId,
    group,
    (kept) =>
      planSpeech(vendor, lines, pace, kept).buy.size <
      planSpeech(vendor, lines, pace, null).buy.size,
  );
  const plan = planSpeech(vendor, lines, pace, previous);
  if (plan.chars > LISTENING_SPEECH_MAX_CHARS)
    throw invalid(
      `한 번에 ${LISTENING_SPEECH_MAX_CHARS}자까지 읽힐 수 있습니다(지금 ${plan.chars}자).`,
    );

  const speech = await buildListeningSpeech({
    vendor,
    lines,
    pace,
    previous,
    signal,
    retryDelayMs,
  });
  if (speech.boughtLines)
    await runtime.recordSpeech(actor, setId, {
      groupId,
      vendor: vendor.id,
      model: vendor.model,
      lines: speech.boughtLines,
      chars: speech.boughtChars,
      estimatedUsd: Number(speech.usd.toFixed(6)),
    });
  const hash = sha256(speech.wav);
  // 고쳤다가 되돌린 대본이면 음원이 바이트까지 같다 — 또 올리지 않는다.
  const audio =
    group.audio?.sha256 === hash
      ? group.audio
      : await upload(media, context, setId, speech.wav, hash);
  const saved = await attach(
    runtime,
    actor,
    set,
    groupId,
    lines,
    speech,
    audio,
    { grade: request.grade, difficulty: request.difficulty },
  );
  return {
    setId,
    revision: saved.revision,
    group: groupOf(saved, groupId),
    boughtLines: speech.boughtLines,
    reusedLines: speech.reusedLines,
    boughtChars: speech.boughtChars,
    voice: { vendor: vendor.id, model: vendor.model },
  };
}

/** 앞 음원 — 잘라 쓸 문장이 하나라도 있을 때만 읽는다. 못 읽으면 없는 것으로 보고 새로 산다. */
async function previousSpeech(
  media: ListeningSpeechDependencies["media"],
  context: ListeningMediaActor,
  setId: string,
  group: ListeningSetDetail["document"]["groups"][number],
  worthReading: (previous: Pick<PreviousSpeech, "lines">) => boolean,
): Promise<PreviousSpeech | null> {
  const { audio, transcript } = group;
  if (!audio) return null;
  const lines = (transcript.lines ?? []).filter(
    ({ time, clipKey }) => time && clipKey && time.endMs <= audio.durationMs,
  );
  if (!worthReading({ lines })) return null;
  const response = await media.serve(context, {
    setId,
    assetId: audio.assetId,
    method: "GET",
    range: null,
  });
  if (!response.ok) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (sha256(bytes) !== audio.sha256) return null;
  try {
    return { pcm: pcmFromWav(bytes), lines };
  } catch {
    return null; // 24kHz 가 아닌 음원 — AI 가 만든 것이 아니다
  }
}

async function upload(
  media: ListeningSpeechDependencies["media"],
  context: ListeningMediaActor,
  setId: string,
  wav: Buffer,
  hash: string,
) {
  const started = await media.beginUpload(context, {
    setId,
    totalBytes: wav.length,
    mimeType: "audio/wav",
    expectedSha256: hash,
  });
  const { assetId } = started;
  let { revision } = started;
  for (let offset = 0; offset < wav.length; offset += UPLOAD_CHUNK_BYTES) {
    const chunk = wav.subarray(offset, offset + UPLOAD_CHUNK_BYTES);
    ({ revision } = await media.appendChunk(
      context,
      {
        setId,
        assetId,
        expectedRevision: revision,
        offset,
        byteLength: chunk.length,
        sha256: sha256(chunk),
      },
      (async function* () {
        yield chunk;
      })(),
    ));
  }
  const completion = await media.completeUpload(context, {
    setId,
    assetId,
    expectedRevision: revision,
  });
  if (completion.state !== "ready")
    throw new Error("만든 음원을 저장소가 받아들이지 않았습니다.");
  return {
    assetId,
    sha256: completion.sha256,
    durationMs: completion.durationMs,
  };
}

/** 합성하는 사이 다른 칸이 저장됐으면 새 판에 얹는다. 읽힌 글이 바뀌었으면 얹지 않는다. */
async function attach(
  runtime: ListeningSpeechDependencies["runtime"],
  actor: ListeningActor,
  first: ListeningSetDetail,
  groupId: string,
  lines: readonly ListeningTranscriptLine[],
  speech: ListeningSpeech,
  audio: NonNullable<ListeningDraftGroupInput["audio"]>,
  speechPace: ListeningSpeechPace,
): Promise<ListeningSetDetail> {
  let set = first;
  for (let attempt = 1; ; attempt++) {
    const { document } = set;
    if (!sameScript(groupOf(set, groupId).transcript.lines, lines))
      throw conflict();
    try {
      return await runtime.attachSpeech(
        actor,
        set.id,
        {
          expectedRevision: set.revision,
          title: document.title,
          level: document.level,
          examId: document.examId,
          rights: document.rights,
          basis: document.provenance.basis,
          groups: document.groups.map(({ reviews: _reviews, ...group }) =>
            group.id === groupId
              ? spokenGroup(group, speech, audio, speechPace)
              : group,
          ),
        },
        groupId,
      );
    } catch (cause) {
      if (
        attempt >= ATTACH_TRIES ||
        !(cause instanceof ListeningRuntimeError) ||
        cause.status !== 409
      )
        throw cause;
      set = await runtime.setDetail(actor, set.id);
    }
  }
}

/** 문장 시각 · 조각 지문 · 근거 시각을 써넣은 묶음. */
export function spokenGroup(
  group: ListeningDraftGroupInput,
  speech: Pick<ListeningSpeech, "spans">,
  audio: NonNullable<ListeningDraftGroupInput["audio"]>,
  speechPace: ListeningSpeechPace,
): ListeningDraftGroupInput {
  const lines = group.transcript.lines!.map((line, i) => {
    const { startMs, endMs, clipKey } = speech.spans[i];
    return { ...line, time: { startMs, endMs }, clipKey };
  });
  const { linesStale: _stale, ...transcript } = group.transcript;
  return {
    ...group,
    audio,
    transcript: {
      ...transcript,
      ...listeningLinesTranscript(lines),
      lines,
      speechPace,
    },
    questions: group.questions.map((question) => {
      if (!question.evidenceLineIds) return question;
      const evidenceLineIds = question.evidenceLineIds.filter((id) =>
        lines.some((line) => line.id === id),
      );
      // 이어진 근거 문장은 한 구간으로 잇는다.
      const evidence: { startMs: number; endMs: number }[] = [];
      let last = -2;
      lines.forEach(({ id, time }, i) => {
        if (!evidenceLineIds.includes(id)) return;
        if (last === i - 1) evidence[evidence.length - 1].endMs = time.endMs;
        else evidence.push({ ...time });
        last = i;
      });
      return { ...question, evidence, evidenceLineIds };
    }),
  };
}
