import "server-only";
import { createHash, randomUUID } from "node:crypto";
import {
  EXAM_NO_BRANCH_KEY,
  examBranchIdOfKey,
  examBranchKeyOf,
} from "./noBranch";

/**
 * 기출분석 시험지 원본 — 비공개 버킷 하나(리드가 만든다). 브라우저는 서명된 올리기 주소로만 넣고,
 * 읽기 · 지우기는 서버의 서비스 키로만 한다(Storage REST — 개념 백지 사진 저장소와 같은 꼴).
 *
 * 키는 mathlab 꼴 `exam-analysis/...` 그대로다 — 복사 갈래가 mathlab `uploads` 버킷의 같은 키를 이 버킷으로 옮긴다.
 * - 새로 올리는 파일: `exam-analysis/{지점 id}/{uuid}.{pdf|png|jpg|webp}` — 만들기 요청이 «자기 지점의 키»인지 본다.
 *   지점 없는 최고관리자는 `exam-analysis/none/{uuid}.{확장자}`(«지점 없음» — 원장님 2026-12-08).
 * - 옛 키(복사본): `exam-analysis/{시각}-{난수}.{확장자}` · `exam-analysis/eywa/{테넌트}/{uuid}.{확장자}` — 읽기만.
 * 🔴 섹션 PNG 의 공개 버킷 `exam-analysis-public`(키 `naver-sections/{시험지id}/{섹션}.png`)은 다른 갈래의 것이다 — 여기서 쓰지 않는다.
 */
export const EXAM_ANALYSIS_BUCKET = "exam-analysis-private";
export const EXAM_KEY_PREFIX = "exam-analysis/";
/** 한 파일 20MB · 한 시험지 23MB — Claude 요청은 base64 로 4/3 배가 되고 32MB 를 못 넘는다(23 × 4/3 ≈ 30.7MB). */
export const EXAM_FILE_MAX_BYTES = 20 * 1024 * 1024;
export const EXAM_FILES_MAX_TOTAL_BYTES = 23 * 1024 * 1024;
export const EXAM_FILES_MAX_COUNT = 10;
/**
 * 원본 읽기 주소가 사는 시간 — 화면이 받자마자 읽는다(Supabase 는 요청이 시작될 때 본다). 파일 열 개를 차례로 읽어도
 * 넉넉하고, 새더라도 오래 열려 있지 않게 몇 분으로 둔다.
 */
export const EXAM_READ_URL_SECONDS = 300;

export type ExamFileMime =
  "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
export const EXAM_FILE_EXTENSIONS: Readonly<Record<ExamFileMime, string>> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export function isExamFileMime(value: unknown): value is ExamFileMime {
  return (
    typeof value === "string" && Object.hasOwn(EXAM_FILE_EXTENSIONS, value)
  );
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const NEW_KEY = new RegExp(
  `^exam-analysis/(${UUID}|${EXAM_NO_BRANCH_KEY})/${UUID}\\.(?:pdf|png|jpg|webp)$`,
);
const SEGMENT = /^(?!\.+$)[A-Za-z0-9._-]{1,120}$/;
const HOST = /^https:\/\/[a-z0-9]{20}\.supabase\.co$/;

/** 새 키 — 지점 폴더(uuid), 지점 없는 최고관리자는 `none` 폴더(원장님 2026-12-08 — 지점 id 와 겹치지 않는다) */
export function newExamUploadKey(
  branchId: string | null,
  mime: ExamFileMime,
): string {
  return `${EXAM_KEY_PREFIX}${examBranchKeyOf(branchId)}/${randomUUID()}.${EXAM_FILE_EXTENSIONS[mime]}`;
}

/** 이 버킷의 키인가 — 경로 넘기 · 빈 칸 · 공백은 아니다 */
export function isExamFileKey(key: unknown): key is string {
  if (
    typeof key !== "string" ||
    key.length > 300 ||
    !key.startsWith(EXAM_KEY_PREFIX)
  )
    return false;
  const rest = key.slice(EXAM_KEY_PREFIX.length).split("/");
  return (
    rest.length >= 1 && rest.length <= 4 && rest.every((s) => SEGMENT.test(s))
  );
}

/** 새로 올린 파일의 키면 그 지점(`none` 폴더는 `branchId: null` — «지점 없음») — 옛 키 · 다른 꼴은 null */
export function examUploadKeyOf(
  key: string,
): { branchId: string | null } | null {
  const match = NEW_KEY.exec(key);
  return match ? { branchId: examBranchIdOfKey(match[1]!) } : null;
}

/** `file_urls` 의 한 값 → 키. mathlab 공개 주소(…/object/public/uploads/exam-analysis/…)도 키만 꺼낸다(그 주소는 부르지 않는다). */
export function examFileKeyFromStored(value: string): string | null {
  const trimmed = value.trim();
  if (isExamFileKey(trimmed)) return trimmed;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (!HOST.test(url.origin)) return null;
  const match =
    /^\/storage\/v1\/object\/(?:public|authenticated|sign)\/[a-z0-9-]{3,63}\/(exam-analysis\/.+)$/.exec(
      url.pathname,
    );
  if (!match) return null;
  let key: string;
  try {
    key = decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
  return isExamFileKey(key) ? key : null;
}

/** `file_urls` 칸(쉼표로 이음) → 키 목록. 못 읽는 값이 하나라도 있으면 null — 조용히 빼면 시험지 한 장이 사라진다. */
export function parseStoredFileKeys(fileUrls: string): string[] | null {
  const parts = fileUrls
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const keys: string[] = [];
  for (const part of parts) {
    const key = examFileKeyFromStored(part);
    if (!key) return null;
    keys.push(key);
  }
  return keys;
}

/** 바이트 앞머리로 형식을 판별한다 — 신고한 Content-Type 을 믿지 않는다 */
export function sniffExamFileMime(bytes: Uint8Array): ExamFileMime | null {
  const at = (i: number, ...values: number[]) =>
    values.every((v, k) => bytes[i + k] === v);
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50))
    return "image/webp";
  return null;
}

export class ExamStorageError extends Error {
  readonly status = 503;
  constructor(readonly reason: string) {
    super("시험지 저장소를 확인하지 못했습니다. 잠시 뒤 다시 이용해 주세요.");
    this.name = "ExamStorageError";
  }
}

export type ExamStoredFile = {
  key: string;
  bytes: Uint8Array;
  mime: ExamFileMime;
  sha256: string;
};
export interface ExamFileStorage {
  readonly bucket: string;
  /** 브라우저가 PUT 할 서명 주소(한 번 쓰고 끝) */
  createUploadUrl(key: string): Promise<string>;
  /** 브라우저가 원본을 바로 읽을 서명 주소(`EXAM_READ_URL_SECONDS` 동안) — 기출분석 → 문제 추출(검토서 §6 A안) */
  createReadUrl(key: string): Promise<string>;
  read(key: string): Promise<ExamStoredFile>;
  remove(keys: readonly string[]): Promise<void>;
}
export type ExamStorageConfig = { url: string; serviceKey: string };

function credentials(key: string): Record<string, string> {
  if (!key || /[\s\x00-\x1f\x7f]/.test(key))
    throw new ExamStorageError("credentials");
  if (/^sb_secret_[A-Za-z0-9_-]+$/.test(key)) return { apikey: key };
  if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) {
    try {
      if (
        JSON.parse(Buffer.from(key.split(".")[1]!, "base64url").toString())
          .role === "service_role"
      )
        return { apikey: key, Authorization: `Bearer ${key}` };
    } catch {
      /* 아래에서 닫힌다 */
    }
  }
  throw new ExamStorageError("credentials");
}

export function readExamStorageConfig(
  env: Record<string, string | undefined> = process.env,
): ExamStorageConfig | null {
  const url = (env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL)?.replace(
    /\/$/,
    "",
  );
  const serviceKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !HOST.test(url) || !serviceKey) return null;
  credentials(serviceKey);
  return { url, serviceKey };
}

export function createExamFileStorage(
  config: ExamStorageConfig,
  fetchImpl: typeof fetch = fetch,
): ExamFileStorage {
  if (!HOST.test(config.url)) throw new ExamStorageError("host");
  const auth = credentials(config.serviceKey);
  const base = `${config.url}/storage/v1`;
  const bucket = EXAM_ANALYSIS_BUCKET;
  const objectPath = (key: string) => {
    if (!isExamFileKey(key)) throw new ExamStorageError("key");
    return `${bucket}/${key}`;
  };
  const request = async (suffix: string, init: RequestInit = {}) => {
    try {
      return await fetchImpl(`${base}/${suffix}`, {
        ...init,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(60_000),
        headers: { ...Object.fromEntries(new Headers(init.headers)), ...auth },
      });
    } catch {
      throw new ExamStorageError("network");
    }
  };
  const json = async (response: Response): Promise<unknown> => {
    if (!response.ok) {
      await response.body?.cancel();
      throw new ExamStorageError(`http-${response.status}`);
    }
    try {
      return await response.json();
    } catch {
      throw new ExamStorageError("json");
    }
  };
  /** 🔴 버킷이 비공개가 아니면 아무것도 하지 않는다 — 시험지 원본이 공개 주소로 나간다 */
  const privateBucket = async () => {
    const value = (await json(await request(`bucket/${bucket}`))) as {
      id?: unknown;
      public?: unknown;
    } | null;
    if (value?.id !== bucket || value.public !== false)
      throw new ExamStorageError("bucket-not-private");
  };

  return {
    bucket,
    async createUploadUrl(key) {
      const path = objectPath(key);
      await privateBucket();
      const value = (await json(
        await request(`object/upload/sign/${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        }),
      )) as { url?: unknown } | null;
      if (typeof value?.url !== "string") throw new ExamStorageError("sign");
      let signed: URL;
      try {
        signed = new URL(
          value.url.startsWith("/object/") ? `${base}${value.url}` : value.url,
        );
      } catch {
        throw new ExamStorageError("sign");
      }
      if (
        signed.origin !== config.url ||
        signed.username ||
        signed.password ||
        signed.pathname !== `/storage/v1/object/upload/sign/${path}` ||
        !signed.searchParams.get("token")
      )
        throw new ExamStorageError("sign");
      return signed.toString();
    },
    async createReadUrl(key) {
      const path = objectPath(key);
      await privateBucket();
      const value = (await json(
        await request(`object/sign/${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: EXAM_READ_URL_SECONDS }),
        }),
      )) as { signedURL?: unknown } | null;
      if (typeof value?.signedURL !== "string")
        throw new ExamStorageError("sign");
      let signed: URL;
      try {
        signed = new URL(
          value.signedURL.startsWith("/object/")
            ? `${base}${value.signedURL}`
            : value.signedURL,
        );
      } catch {
        throw new ExamStorageError("sign");
      }
      if (
        signed.origin !== config.url ||
        signed.username ||
        signed.password ||
        signed.pathname !== `/storage/v1/object/sign/${path}` ||
        !signed.searchParams.get("token")
      )
        throw new ExamStorageError("sign");
      return signed.toString();
    },
    async read(key) {
      const path = objectPath(key);
      await privateBucket();
      const response = await request(`object/authenticated/${path}`);
      if (
        !response.ok ||
        !response.body ||
        Number(response.headers.get("content-length")) > EXAM_FILE_MAX_BYTES
      ) {
        await response.body?.cancel();
        throw new ExamStorageError(
          response.ok ? "too-large" : `http-${response.status}`,
        );
      }
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let count = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          count += chunk.value.byteLength;
          if (count > EXAM_FILE_MAX_BYTES)
            throw new ExamStorageError("too-large");
          chunks.push(chunk.value);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      const bytes = new Uint8Array(Buffer.concat(chunks));
      const mime = sniffExamFileMime(bytes);
      if (!bytes.byteLength || !mime) throw new ExamStorageError("format");
      return {
        key,
        bytes,
        mime,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    },
    async remove(keys) {
      if (!keys.length) return;
      if (!keys.every(isExamFileKey)) throw new ExamStorageError("key");
      const response = await request(`object/${bucket}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: keys }),
      });
      await response.body?.cancel();
      if (!response.ok) throw new ExamStorageError(`http-${response.status}`);
    },
  };
}

/** 운영 저장소 — 환경 변수가 없으면 null(라우트가 503 으로 알린다) */
export function examFileStorage(): ExamFileStorage | null {
  const config = readExamStorageConfig();
  return config ? createExamFileStorage(config) : null;
}
