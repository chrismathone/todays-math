/**
 * OpenAI 음성 호출 — 합성(`/v1/audio/speech`)과 전사(`/v1/audio/transcriptions`).
 * 일시 오류(네트워크 끊김 · 429 · 5xx)는 몇 번 다시 한다. 키는 인자로만 받는다(찍지 않는다).
 *
 * 🔴 다시 하기가 값을 두 번 낼 수 있는 자리(검토 S4): 시간 초과(서버가 이미 만들었을 수 있다) · 받은 뒤 버린 응답
 *    («너무 짧음»). 그때마다 `_shared/retry-ledger.jsonl` 에 어림 값을 적어 예산 셈에 넣는다. 200 을 받고 본문을
 *    읽지 못한 전사는 다시 하지 않는다(값은 이미 들었다 — 장부에 적고 멈춘다).
 * 캐시 파일은 임시 이름으로 쓰고 이름을 바꾼다 — 중간에 죽어도 잘린 `.pcm` 이 «받아 둔 녹음»으로 남지 않는다(검토 S3).
 */
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { BANK_RETRY_LEDGER, RETRY_LEDGER, type RetryLedgerEntry } from "./cost";
import { OPENAI_TRANSCRIBE_USD_PER_MINUTE, estimateTtsUsd } from "./voices";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 다시 해도 소용없는 오류(요청이 틀림 · 키) 또는 다시 하면 값을 또 내는 오류. */
export class NoRetryError extends Error {}

/** 값이 들었을지 모르는 실패 — 다시 하기 전에 장부에 적을 어림 값을 싣는다. */
export class ChargedError extends Error {
  constructor(
    message: string,
    readonly usd: number,
  ) {
    super(message);
  }
}

/** 은행의 자리 — «listening-bank/{학년}/{묶음}» 또는 같이 쓰는 안내 목소리. */
const BANK_PATH = /listening-bank\/([^/]+)\/(\d{1,2}|_narrator-cache)(?:\/|$)/;
/** 다시 함 장부에 한 줄. 회차는 캐시 경로에서 읽는다(`listening-variants/{학년}/{해-회}/…` · 은행은 `listening-bank/{학년}/{묶음}/…` — 제 장부에). */
export function recordRetryCharge(
  entry: Omit<RetryLedgerEntry, "at" | "round"> & { where: string },
  file?: string,
) {
  const bank = BANK_PATH.exec(entry.where.normalize("NFC"));
  file ??= bank ? BANK_RETRY_LEDGER : RETRY_LEDGER;
  const match = /listening-variants\/([^/]+)\/(\d{4}-\d)\//.exec(
    entry.where.normalize("NFC"),
  );
  const line: RetryLedgerEntry = {
    at: new Date().toISOString(),
    round: bank
      ? `bank/${bank[1]}/${bank[2]}`
      : match
        ? `${match[1]}/${match[2]}`
        : null,
    kind: entry.kind,
    reason: entry.reason,
    usd: Number(entry.usd.toFixed(5)),
  };
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(line)}\n`);
}

export async function withRetry<T>(
  label: string,
  run: () => Promise<T>,
  tries = 5,
  onCharged?: (error: ChargedError) => void,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      return await run();
    } catch (error) {
      lastError = error;
      if (error instanceof NoRetryError) throw error;
      if (error instanceof ChargedError) onCharged?.(error);
      const message = error instanceof Error ? error.message : String(error);
      if (/\b(400|401|403|404)\b/.test(message)) throw error;
      if (attempt < tries) {
        console.warn(
          `  다시 함(${attempt}/${tries - 1}) ${label}: ${message.slice(0, 120)}`,
        );
        await sleep(1500 * attempt);
      }
    }
  }
  throw lastError;
}

export interface SpeechRequest {
  model: string;
  voice: string;
  input: string;
  instructions?: string;
  speed?: number;
}

/**
 * 캐시 열쇠. `take` 는 같은 요청을 다시 사는 «몇 번째 녹음»(0 이 처음) — 합성기가 말을 되풀이하거나
 * 덧붙인 조각을 같은 글로 다시 사려고 둔다. 요청 본문에는 들어가지 않는다.
 * 🔴 열쇠는 요청 본문 전부(모델 · 목소리 · 글 · 지시문 · 빠르기)와 take 를 다 담아야 한다 — 하나라도 빠지면
 *    다시 녹음이 같은 파일을 가리키거나, 빠르기를 바꿔도 옛 녹음을 쓴다(검토 M13 · M14 — 시험이 지킨다).
 */
export function speechCacheKey(request: SpeechRequest, take = 0): string {
  const body = JSON.stringify({ ...request, response_format: "pcm" });
  return createHash("sha256")
    .update(take > 0 ? `${body}#take${take}` : body)
    .digest("hex");
}

export const speechCachePath = (
  request: SpeechRequest,
  cacheDir: string,
  take = 0,
) => path.join(cacheDir, `${speechCacheKey(request, take)}.pcm`);

/** 사지 않고 캐시에 있는가만. */
export const hasSpeech = (request: SpeechRequest, cacheDir: string, take = 0) =>
  existsSync(speechCachePath(request, cacheDir, take));

/** 임시 이름으로 쓰고 이름을 바꾼다 — 읽는 쪽은 다 쓴 파일만 본다. */
export function writeFileAtomic(file: string, data: string | Buffer) {
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(temp, data);
  renameSync(temp, file);
}

/** 말 1초 ≈ 영어 15자 · 한국어 7자 — 값 어림에만 쓴다. */
export function estimateSpeechSeconds(request: SpeechRequest): number {
  const korean = /[가-힣]/.test(request.input);
  return request.input.length / (korean ? 7 : 15) / (request.speed ?? 1);
}

/** 캐시에 있으면 그것, 없으면 `allowNetwork` 일 때만 사서 캐시에 둔다. 없고 못 사면 null. */
export async function speechPcm(
  request: SpeechRequest,
  cacheDir: string,
  key: string | null,
  take = 0,
): Promise<{ pcm: Buffer; cached: boolean } | null> {
  const file = speechCachePath(request, cacheDir, take);
  if (existsSync(file)) return { pcm: readFileSync(file), cached: true };
  if (!key) return null;
  const inputChars = request.input.length + (request.instructions?.length ?? 0);
  const pcm = await withRetry(
    request.input.slice(0, 40),
    async () => {
      let response: Response;
      try {
        response = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...request, response_format: "pcm" }),
          signal: AbortSignal.timeout(120_000),
        });
      } catch (error) {
        // 시간 초과 — 서버가 이미 만들었을 수 있다.
        if (error instanceof Error && error.name === "TimeoutError")
          throw new ChargedError(
            "합성 시간 초과",
            estimateTtsUsd(estimateSpeechSeconds(request), inputChars),
          );
        throw error;
      }
      if (!response.ok) {
        const message = `합성 실패 ${response.status}: ${(await response.text()).slice(0, 200)}`;
        // 은행의 열쇠에는 기간 한도가 있다 — 한도에 닿으면 되풀이하지 않고 멈춘다.
        if (
          response.status === 429 &&
          BANK_PATH.test(cacheDir.normalize("NFC"))
        )
          throw new NoRetryError(message);
        throw new Error(message);
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 2400)
        throw new ChargedError(
          "합성 결과가 너무 짧습니다.",
          estimateTtsUsd(buffer.length / 2 / 24_000, inputChars),
        );
      return buffer;
    },
    5,
    (error) =>
      recordRetryCharge({
        where: cacheDir,
        kind: "speech",
        reason: error.message,
        usd: error.usd,
      }),
  );
  writeFileAtomic(
    file.replace(/\.pcm$/, ".json"),
    JSON.stringify({ ...request, take }, null, 2),
  );
  writeFileAtomic(file, pcm);
  return { pcm, cached: false };
}

export async function transcribe(
  audio: Buffer,
  filename: string,
  options: {
    key: string;
    model: string;
    language: string;
    prompt?: string;
    /** 보낸 소리의 길이(초) — 시간 초과 때 장부에 적을 어림 값. */
    seconds?: number;
    /** 장부의 회차를 정할 경로(받아 둘 폴더). */
    where?: string;
  },
): Promise<string> {
  const usd = ((options.seconds ?? 0) / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
  return withRetry(
    `전사 ${filename}`,
    async () => {
      const form = new FormData();
      form.append(
        "file",
        new Blob([new Uint8Array(audio)], { type: "audio/mpeg" }),
        filename,
      );
      form.append("model", options.model);
      form.append("language", options.language);
      form.append("response_format", "json");
      if (options.prompt) form.append("prompt", options.prompt);
      let response: Response;
      try {
        response = await fetch(
          "https://api.openai.com/v1/audio/transcriptions",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${options.key}` },
            body: form,
            signal: AbortSignal.timeout(120_000),
          },
        );
      } catch (error) {
        if (error instanceof Error && error.name === "TimeoutError")
          throw new ChargedError("전사 시간 초과", usd);
        throw error;
      }
      const text = await response.text();
      if (!response.ok)
        throw new Error(`전사 실패 ${response.status}: ${text.slice(0, 200)}`);
      try {
        return (JSON.parse(text) as { text: string }).text;
      } catch {
        // 200 을 받았다 — 값은 들었다. 다시 하면 또 낸다.
        recordRetryCharge({
          where: options.where ?? "",
          kind: "transcribe",
          reason: "전사 응답을 읽지 못함(200)",
          usd,
        });
        throw new NoRetryError(
          `전사 응답을 읽지 못했습니다(200): ${text.slice(0, 120)}`,
        );
      }
    },
    5,
    (error) =>
      recordRetryCharge({
        where: options.where ?? "",
        kind: "transcribe",
        reason: error.message,
        usd: error.usd,
      }),
  );
}

/**
 * 동시에 `limit` 개까지 돌린다(차례는 결과 배열에서 지킨다).
 * 하나가 실패하면 새 일은 더 시작하지 않고, 돌던 일이 끝나기를 기다린 뒤 첫 실패를 던진다 —
 * 돌던 호출의 산 결과(캐시에 쓰인 것)를 버리지 않는다(검토 S4).
 */
export async function mapLimit<T, R>(
  values: T[],
  limit: number,
  run: (value: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length);
  let next = 0;
  let failure: { error: unknown } | null = null;
  const workers = Array.from(
    { length: Math.min(limit, values.length) },
    async () => {
      while (!failure && next < values.length) {
        const index = next++;
        try {
          results[index] = await run(values[index], index);
        } catch (error) {
          failure ??= { error };
        }
      }
    },
  );
  await Promise.all(workers);
  if (failure) throw (failure as { error: unknown }).error;
  return results;
}
