/**
 * OpenAI 음성 호출 — 합성(`/v1/audio/speech`)과 전사(`/v1/audio/transcriptions`).
 * 일시 오류(네트워크 끊김 · 429 · 5xx)는 몇 번 다시 한다. 키는 인자로만 받는다(찍지 않는다).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function withRetry<T>(
  label: string,
  run: () => Promise<T>,
  tries = 5,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      return await run();
    } catch (error) {
      lastError = error;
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
 */
export function speechCacheKey(request: SpeechRequest, take = 0): string {
  const body = JSON.stringify({ ...request, response_format: "pcm" });
  return createHash("sha256")
    .update(take > 0 ? `${body}#take${take}` : body)
    .digest("hex");
}

/** 캐시에 있으면 그것, 없으면 `allowNetwork` 일 때만 사서 캐시에 둔다. 없고 못 사면 null. */
export async function speechPcm(
  request: SpeechRequest,
  cacheDir: string,
  key: string | null,
  take = 0,
): Promise<{ pcm: Buffer; cached: boolean } | null> {
  const file = path.join(cacheDir, `${speechCacheKey(request, take)}.pcm`);
  if (existsSync(file)) return { pcm: readFileSync(file), cached: true };
  if (!key) return null;
  const pcm = await withRetry(request.input.slice(0, 40), async () => {
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...request, response_format: "pcm" }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok)
      throw new Error(
        `합성 실패 ${response.status}: ${(await response.text()).slice(0, 200)}`,
      );
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 2400) throw new Error("합성 결과가 너무 짧습니다.");
    return buffer;
  });
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, pcm);
  writeFileSync(
    file.replace(/\.pcm$/, ".json"),
    JSON.stringify({ ...request, take }, null, 2),
  );
  return { pcm, cached: false };
}

export async function transcribe(
  audio: Buffer,
  filename: string,
  options: { key: string; model: string; language: string; prompt?: string },
): Promise<string> {
  return withRetry(`전사 ${filename}`, async () => {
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
    const response = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${options.key}` },
        body: form,
        signal: AbortSignal.timeout(120_000),
      },
    );
    const text = await response.text();
    if (!response.ok)
      throw new Error(`전사 실패 ${response.status}: ${text.slice(0, 200)}`);
    return (JSON.parse(text) as { text: string }).text;
  });
}

/** 동시에 `limit` 개까지 돌린다(차례는 결과 배열에서 지킨다). */
export async function mapLimit<T, R>(
  values: T[],
  limit: number,
  run: (value: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length);
  let next = 0;
  const workers = Array.from(
    { length: Math.min(limit, values.length) },
    async () => {
      while (next < values.length) {
        const index = next++;
        results[index] = await run(values[index], index);
      }
    },
  );
  await Promise.all(workers);
  return results;
}
