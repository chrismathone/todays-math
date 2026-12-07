import "server-only";

import {
  EXAM_ANALYSIS_PUBLIC_BUCKET,
  isPublicImagePaperId,
  naverSectionKey,
} from "./commentary-routes";
import { readExamStorageConfig, type ExamStorageConfig } from "./storage";

/**
 * 네이버 붙여넣기용 섹션 PNG 를 **공개 버킷** `exam-analysis-public` 에 올린다(mathlab `uploads` 버킷 자리).
 * 키는 mathlab 꼴 그대로 `naver-sections/{시험지 id}/{섹션}.png` — 버킷은 리드가 만들었다(PNG 만 · 5MiB).
 * 시험지 원본은 ea-core 의 비공개 버킷에 있고 여기서는 손대지 않는다.
 *
 * 🔴 올리기 전에 버킷이 정말 공개인지 본다 — 돌려주는 주소가 공개 주소라, 비공개 버킷이면 블로그 그림이 깨진다.
 * 오류에는 상류 본문을 싣지 않는다(키 · 원문이 섞일 수 있다).
 */
export class PublicBucketError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "PublicBucketError";
  }
}

export interface SectionImageBucket {
  upload(paperId: string, section: string, png: Uint8Array): Promise<string>;
}

function authHeaders(key: string): Record<string, string> {
  // readExamStorageConfig 가 이미 키 꼴을 확인했다(sb_secret_ · service_role JWT)
  return key.startsWith("sb_secret_")
    ? { apikey: key }
    : { apikey: key, Authorization: `Bearer ${key}` };
}

export function createSectionImageBucket(
  config: ExamStorageConfig,
  fetchImpl: typeof fetch = fetch,
): SectionImageBucket {
  const base = `${config.url}/storage/v1`;
  const auth = authHeaders(config.serviceKey);
  const bucket = EXAM_ANALYSIS_PUBLIC_BUCKET;
  const request = async (suffix: string, init: RequestInit = {}) => {
    try {
      return await fetchImpl(`${base}/${suffix}`, {
        ...init,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(30_000),
        headers: { ...Object.fromEntries(new Headers(init.headers)), ...auth },
      });
    } catch {
      throw new PublicBucketError("network");
    }
  };
  return {
    async upload(paperId, section, png) {
      if (
        !isPublicImagePaperId(paperId) ||
        !/^[a-zA-Z0-9_-]{1,40}$/.test(section)
      )
        throw new PublicBucketError("key");
      const info = await request(`bucket/${bucket}`);
      const value = info.ok
        ? ((await info.json().catch(() => null)) as {
            id?: unknown;
            public?: unknown;
          } | null)
        : (await info.body?.cancel(), null);
      if (value?.id !== bucket || value.public !== true)
        throw new PublicBucketError("bucket-not-public");
      const key = naverSectionKey(paperId, section);
      const response = await request(`object/${bucket}/${key}`, {
        method: "POST",
        headers: {
          "Content-Type": "image/png",
          "x-upsert": "true",
          "Cache-Control": "max-age=60",
        },
        body: new Blob([new Uint8Array(png)], { type: "image/png" }),
      });
      await response.body?.cancel();
      if (!response.ok) throw new PublicBucketError(`http-${response.status}`);
      // ?t= — 같은 열쇠를 덮어써도 네이버 · 브라우저가 새 그림을 받게(mathlab 그대로 크기를 붙인다)
      return `${base}/object/public/${bucket}/${key}?t=${png.byteLength}`;
    },
  };
}

/** 운영 공개 버킷 — 환경 변수가 없으면 null(라우트가 503 으로 알린다) */
export function sectionImageBucket(): SectionImageBucket | null {
  const config = readExamStorageConfig();
  return config ? createSectionImageBucket(config) : null;
}
