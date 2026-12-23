/**
 * 듣기평가 연습 세트 싣기의 속(D-166) — 폴더 하나(회차 · 판)를 읽어 계획을 세우고(`planPracticeSetFolder`),
 * 쓰라고 하면(`applyPracticeImportPlan`) 음원 → 기존 듣기 음원 자산 · 그림 → 비공개 그림 표 · 세트 → 판 표에 넣는다.
 * CLI 는 `scripts/listening-practice/load-practice-sets.mts`. 운영 저장소 · DB 는 주입이다(시험은 PGlite 와 가짜 저장소).
 *
 * 폴더
 *  - 원본: `listening-original-sets/{학년}/{해-회}/{set.json, review.json, images/*.png}` — 음원은 원본 폴더
 *    `listening-originals/{학년}/{해-회}/audio.mp3`(또는 `--audio`).
 *  - 변형: `listening-variants/{학년}/{해-회}/{low|mid|high}/{set.json, audio.mp3, images/*.png}`.
 *  그림 파일은 열쇠의 마지막 이름으로 `images/` 에서 찾는다.
 *
 * 🔴 원본은 서버 스위치 `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 싣는다(꺼져 있으면 계획부터 «거절»).
 * 🔴 사람 확인을 마친 회차만 싣는다 — `set.json` 만 읽고, `set.pending.json` 뿐인 폴더는 «확인 대기 N건»으로 거절한다.
 *    `set.json` 인데 review.json 의 확인 목록이 남아 있어도 거절한다(넘기는 손잡이는 없다 — 원장님 위임 결정 2026-12-11).
 *    🔴 닫힌 쪽으로(검토 F2): review.json 이 **있고** 확인 목록(`review`)이 빈 배열일 때만 싣는다 — 파일이 없거나 배열이 아니면 거절.
 *    🔴 표지는 싣는 바이트 전부에 묶인다(2차 2F2): `files` = { 세트 폴더 기준 POSIX 경로 → 소문자 hex sha256 }. 싣기는 **자기가 읽는
 *    파일마다**(`set.json` · `audio.mp3` — 싣기가 읽는 음원, 원본은 폴더 밖 `listening-originals/…/audio.mp3` · set.json 이 가리키는
 *    그림 `images/{이름}`) `files[경로]` 가 있고 같아야 한다 — 없거나 다르면 «낡은 검수 표지»(`REVIEW_STALE`). `files` 의 나머지 열쇠
 *    (안 쓰는 그림 · manifest.json · 작업 파일)는 보지 않는다(통째 견주기 아님). 원본 · 변형 모두 `files` 가 있어야 한다(3차 — 원본의
 *    예외를 걷었다 · store.md §16). 옛 칸 `setSha256`(set.json 만)도 있으면 견준다.
 *    원본은 원본 다리가, 변형은 변형 도구가 «검수 끝»(정답 대조 · 구간 흠 0 · 대본 대조 · 그림 열쇠)을 같은 꼴로 쓴다.
 * 🔴 변형 음원이 **그 회차의** 원본 음원(`listening-originals/{학년}/{해-회}/audio.mp3` — 파일 sha256 또는 재생 표현 sha256)과
 *    같으면 거절한다(검토 F4 — 원본을 변형 표지로 싣지 않게). 그 회차의 원본 음원이 없으면 견줄 수 없어 거절한다(2차 2F1 — 닫힌 쪽).
 * 🔴 세트 안의 uuid(세트 · 문항 · 음원 자리표 …)는 소문자만 받는다(`ID_CASE` — 3차 3S2: 학생 요청 · DB 는 소문자 한 꼴로 견준다).
 * 🔴 싣는 세트의 그림 참조마다 그림 바이트의 `sha256` 을 채운다(3차 3F1 — 다시 판정이 같은 열쇠의 다른 그림을 가린다). set.json 이
 *    적어 온 값이 그림 바이트와 다르면 거절(`IMAGE_SHA256`).
 * 🔴 문항 id 가 다른 세트(옛 판까지)와 겹치면 거절한다(`ITEM_ID_COLLISION` — 연습 서버 6차 S22: 연습 서버는 문항 id 를 세트를 넘어
 *    열쇠로 쓴다). 폴더만 보는 계획은 DB 를 모르므로, CLI 가 계획 뒤에 DB 의 실린 판(`--against-db` · `--apply`)과 같은 실행의 앞
 *    폴더로 잰다(`checkPracticeItemIdCollisions`). 판을 넣는 거래(`putPracticeSetVersion`)도 같은 것을 409 로 막는다.
 * 🔴 가변 비트율(VBR) 음원은 거절한다(`AUDIO_VBR` — Xing · VBRI 머리 또는 소리 프레임 비트율이 둘 이상, LAME `Info` 머리 CBR 은 통과):
 *    혼자 연습은 회차 음원 안을 `currentTime` 으로 옮겨 트는데 VBR 이면 Safari 등에서 문장 경계가 어긋난다(store.md §15).
 * 🔴 같은 폴더를 두 번 돌려도 하나다 — 내용 지문이 지금 판과 같으면 아무것도 쓰지 않고, 음원 자산 ID 는 운반 세트 · 원본 음원
 *    sha256 에서 정해져(다시 올리지 않는다) 중간에 끊긴 뒤 다시 돌려도 자산이 둘이 되지 않는다.
 * 계획은 글(대본 · 발문 · 보기)을 찍지 않는다 — 번호 · 수 · 크기 · 지문만.
 */
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { practiceId } from "@/contracts/listeningPracticeHttp.contract";
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  listeningPracticeSetSchema,
  type ListeningPracticeGrade,
  type ListeningPracticeImageRef,
  type ListeningPracticeSet,
} from "@/contracts/listeningPractice.contract";
import type { SharedPracticeSet } from "@/contracts/listeningPracticeBank.contract";
import {
  decodeMp3,
  MAX_DURATION_MS,
  MAX_ORIGINAL_BYTES,
  MAX_PLAYBACK_BYTES,
} from "../media/mp3";
import { validateListeningDriveMp3 } from "../runtime/driveAssets";
import { examSteps } from "./exam";
import {
  PRACTICE_CLIP_GAP_WARN_MS,
  PRACTICE_CLIP_RULE,
  PRACTICE_IMAGE_MAX_BYTES,
  practiceClipRanges,
  practiceVariableBitrate,
  practiceImageRefs,
  pngSize,
  type PracticeSetMedia,
} from "./mediaMap";
import {
  practiceContentSha256,
  practiceStoreUuid,
  putPracticeImage,
  putPracticeSetVersion,
  readPracticeItemIdOwners,
  readPracticeSetState,
  type PracticeSetPutOutcome,
  type PracticeSetState,
} from "./setStore";
import type { PracticeDatabase, PracticeSql } from "./store";

/** 기존 듣기 음원의 원본 상한(64MB) — 32MB 를 넘으면 운영 자리가 기존 신뢰 등록 길처럼 1MB 조각으로 올린다(`setImport.server.ts`) */
export const PRACTICE_AUDIO_MAX_BYTES = MAX_ORIGINAL_BYTES;
/** 그림 한 장의 상한(2MB) — 변형본 도구도 같이 쓰도록 가벼운 `mediaMap.ts` 에 둔다(이 파일은 `server-only` 로 이어진다) */
export { PRACTICE_IMAGE_MAX_BYTES };

export interface PracticeImportRefusal {
  code: string;
  message: string;
}

export interface PracticeImportAudio {
  path: string;
  bytes: Buffer;
  placeholder: string;
  originalSha256: string;
  playbackSha256: string;
  /** 재생 표현(ID3 를 걷은 프레임 열)의 원본 안 자리 */
  start: number;
  endExclusive: number;
  durationMs: number;
}
export interface PracticeImportClip {
  itemId: string;
  number: number;
  start: number;
  endExclusive: number;
  durationMs: number;
}
type Refuse = (code: string, message: string) => unknown;

export interface PracticeImportPlan {
  folder: string;
  /** «중2/2026-2» · «중2/2026-2/low» — 폴더 이름에서 */
  label: string;
  /** 계약을 지난 세트(음원은 아직 자리표) */
  set: ListeningPracticeSet | null;
  origin: "original" | "variant" | null;
  sentences: number;
  /** review.json 의 사람 확인 남은 수(파일이 없거나 못 읽으면 null — 그때는 거절) */
  review: number | null;
  /** 같은 음원 구간을 쓰는 문항 묶음(실전 한 걸음 — 둘 이상인 것만) · 문항 번호 */
  steps: number[][];
  audio: PracticeImportAudio | null;
  clips: PracticeImportClip[];
  images: {
    key: string;
    file: string;
    bytes: Buffer;
    sha256: string;
    width: number;
    height: number;
  }[];
  contentSha256: string | null;
  refusals: PracticeImportRefusal[];
  warnings: string[];
}

const sha256 = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

/**
 * 원본 세트의 음원 자리표 — 원본 다리(listen-core `originalSet.ts` 의 `originalPracticeUuid(\`audio:${sha256}\`)`)와
 * 같은 식이다. 원본 파일의 sha256 에서 정해지므로, 세트와 다른 회차의 음원을 짝지으면 여기서 걸린다.
 */
export function originalAudioPlaceholder(audioSha256: string): string {
  const hex = createHash("sha256")
    .update(`d166-original-practice:audio:${audioSha256}`)
    .digest("hex");
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const GRADE_BY_LABEL = Object.fromEntries(
  Object.entries(LISTENING_PRACTICE_GRADE_LABELS).map(([k, v]) => [v, k]),
) as Record<string, ListeningPracticeGrade>;

/** 폴더 이름에서 읽은 학년 · 해 · 회 · 난이도(관례를 따르지 않으면 null) */
function folderIdentity(folder: string) {
  const parts = path.resolve(folder).split(path.sep);
  const last = parts.at(-1)!;
  const level = ["low", "mid", "high"].includes(last) ? last : null;
  const [gradeLabel, roundLabel] = level
    ? [parts.at(-3), parts.at(-2)]
    : [parts.at(-2), parts.at(-1)];
  const round = /^(2025|2026)-([12])$/.exec(roundLabel ?? "");
  const grade = GRADE_BY_LABEL[gradeLabel ?? ""];
  if (!round || !grade) return null;
  return {
    grade,
    year: Number(round[1]),
    round: Number(round[2]),
    kind: level ?? "original",
    label: `${gradeLabel}/${roundLabel}${level ? `/${level}` : ""}`,
  };
}

async function exists(file: string) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

/** 원본 세트 폴더 → 원본 음원 폴더(`listening-original-sets` → `listening-originals`) */
export function originalAudioPathFor(folder: string): string {
  const parts = path.resolve(folder).split(path.sep);
  const at = parts.lastIndexOf("listening-original-sets");
  if (at < 0) return path.join(folder, "audio.mp3");
  parts[at] = "listening-originals";
  return path.join(parts.join(path.sep), "audio.mp3");
}

/** 폴더 하나를 읽어 계획을 세운다 — 아무것도 쓰지 않는다 · DB 를 읽지 않는다 */
export async function planPracticeSetFolder(input: {
  folder: string;
  audioPath?: string;
  nationalImport: boolean;
  /** 원본 음원 폴더(`listening-originals`) — 변형 음원을 견준다. 없으면 변형 폴더 자리에서 정한다 */
  originalsRoot?: string;
}): Promise<PracticeImportPlan> {
  const folder = path.resolve(input.folder);
  const identity = folderIdentity(folder);
  const plan: PracticeImportPlan = {
    folder,
    label: identity?.label ?? path.basename(folder),
    set: null,
    origin: null,
    sentences: 0,
    review: null,
    steps: [],
    audio: null,
    clips: [],
    images: [],
    contentSha256: null,
    refusals: [],
    warnings: [],
  };
  const refuse = (code: string, message: string) => {
    plan.refusals.push({ code, message });
    return plan;
  };

  // ── 사람 확인 — 확인을 마친 회차만 싣는다(원장님 위임 결정 2026-12-11) ──
  // 원본 다리(listen-core)는 확인 목록이 빈 회차만 set.json 으로, 남은 회차는 set.pending.json 으로 쓴다(검토 F1).
  const reviewFile = path.join(folder, "review.json");
  const reviewFound = await exists(reviewFile);
  /** 검수 표지가 가리키는 set.json 의 sha256(옛 칸) · 싣는 파일마다의 sha256(`files` — 2차 2F2) */
  let reviewedSetSha256: unknown;
  let reviewedFiles: unknown;
  if (reviewFound) {
    try {
      const review = JSON.parse(await readFile(reviewFile, "utf8")) as {
        review?: unknown;
        setSha256?: unknown;
        files?: unknown;
      };
      reviewedSetSha256 = review.setSha256;
      reviewedFiles = review.files;
      if (Array.isArray(review.review)) plan.review = review.review.length;
      else
        refuse(
          "REVIEW_UNREADABLE",
          "review.json 의 확인 목록(review)이 배열이 아닙니다.",
        );
    } catch {
      refuse("REVIEW_UNREADABLE", "review.json 을 읽지 못했습니다.");
    }
  }

  // ── 세트 ──
  let raw: unknown;
  let setFileSha256 = "";
  /** 싣기가 읽은 파일 — 표지의 `files` 와 견준다(열쇠는 표지의 열쇠 · 값은 읽은 바이트의 sha256) */
  const reads = new Map<string, string>();
  try {
    const setFile = await readFile(path.join(folder, "set.json"));
    setFileSha256 = sha256(setFile);
    reads.set("set.json", setFileSha256);
    raw = JSON.parse(setFile.toString("utf8"));
  } catch {
    if (await exists(path.join(folder, "set.pending.json")))
      return refuse(
        "REVIEW_PENDING",
        `확인 대기 ${plan.review ?? "?"}건 — set.pending.json 은 싣지 않습니다(확인을 마치면 set.json 이 됩니다).`,
      );
    return refuse("SET_MISSING", "set.json 을 읽지 못했습니다.");
  }
  if (plan.review)
    refuse(
      "REVIEW_LEFT",
      `set.json 인데 확인 목록이 ${plan.review}건 남았습니다 — 확인을 마친 뒤에 싣습니다.`,
    );
  if (!reviewFound)
    refuse(
      "REVIEW_MISSING",
      "review.json 이 없습니다 — 확인을 마친 표지(빈 확인 목록)가 있는 회차만 싣습니다.",
    );
  const parsed = listeningPracticeSetSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return refuse(
      "CONTRACT",
      `계약을 지나지 못했습니다(${issue.path.join(".") || "세트"} — ${issue.message}).`,
    );
  }
  const set = parsed.data;
  plan.set = set;
  // uuid 는 소문자 한 꼴만(3차 3S2) — 학생 요청은 계약이 소문자로 바꾸고(2S1) 판 표 CHECK 는 소문자로 견준다
  const upper = upperCaseIds(set);
  if (upper.length)
    refuse(
      "ID_CASE",
      `세트의 uuid 는 소문자만 받습니다 — 대문자가 든 자리: ${upper.slice(0, 5).join(", ")}${upper.length > 5 ? ` 외 ${upper.length - 5}곳` : ""}.`,
    );
  plan.origin = set.kind === "original" ? "original" : "variant";
  plan.sentences = set.items.reduce((n, i) => n + i.sentences.length, 0);
  plan.steps = sharedSteps(set, plan.warnings);
  if (set.kind === "original" && !input.nationalImport)
    refuse(
      "NATIONAL_IMPORT_OFF",
      "원본(전국 영어듣기능력평가)은 서버 스위치 ENGLISH_LISTENING_NATIONAL_IMPORT=on 일 때만 싣습니다.",
    );
  if (identity) {
    if (
      identity.grade !== set.grade ||
      identity.year !== set.year ||
      identity.round !== set.round ||
      identity.kind !== set.kind
    )
      refuse(
        "FOLDER_MISMATCH",
        `폴더(${identity.label})와 세트의 학년 · 해 · 회 · 난이도가 다릅니다.`,
      );
  } else
    plan.warnings.push(
      "폴더 이름이 «{학년}/{해-회}[/{난이도}]» 꼴이 아니라 세트와 견주지 못했습니다.",
    );

  // ── 음원 ──
  const audioPath =
    input.audioPath ??
    (set.kind === "original"
      ? originalAudioPathFor(folder)
      : path.join(folder, "audio.mp3"));
  plan.audio = await readSetAudio(audioPath, set.items, refuse, (bytes) =>
    reads.set("audio.mp3", sha256(bytes)),
  );
  if (plan.audio) {
    const audio = plan.audio;
    if (
      set.kind === "original" &&
      audio.placeholder !== originalAudioPlaceholder(audio.originalSha256)
    )
      refuse(
        "PLACEHOLDER_MISMATCH",
        "원본 세트의 음원 자리표가 이 음원의 것이 아닙니다 — 다른 회차의 음원일 수 있습니다.",
      );
    if (set.kind !== "original") {
      // 그 회차의 원본 음원 하나와 견준다(2차 2F1) — 없으면 «같지 않음»이 아니라 «견주지 못함»(닫힌 쪽)
      const root = input.originalsRoot ?? originalsRootFor(folder);
      const round = identity
        ? path.join(
            LISTENING_PRACTICE_GRADE_LABELS[identity.grade],
            `${identity.year}-${identity.round}`,
            "audio.mp3",
          )
        : null;
      const same =
        root && round
          ? await sameAsOriginal(audio, path.join(root, round))
          : null;
      if (same === null)
        refuse(
          "ORIGINALS_MISSING",
          round
            ? `그 회차의 원본 음원(listening-originals/${round.split(path.sep).join("/")})을 찾지 못했습니다 — 변형 음원이 원본과 같은지 견줘야 싣습니다(--originals).`
            : "폴더 이름에서 학년 · 회차를 읽지 못해 그 회차의 원본 음원과 견주지 못했습니다.",
        );
      else if (same)
        refuse(
          "ORIGINAL_AUDIO",
          `변형 음원이 그 회차의 원본 음원과 같습니다(${round!.split(path.sep).join("/")}) — 원본을 변형으로 싣지 않습니다.`,
        );
    }
    plan.clips = await cutSetClips(audio, set.items, refuse);
  }

  // ── 그림 ──
  const byName = new Map<string, string>();
  for (const ref of practiceImageRefs(set)) {
    const name = path.posix.basename(ref.key);
    if (ref.key.startsWith("pending/")) {
      refuse(
        "IMAGE_PENDING",
        `그림 열쇠가 아직 자리표(pending/)입니다: ${ref.key}`,
      );
      continue;
    }
    if (!ref.key.endsWith(".png")) {
      refuse("IMAGE_NOT_PNG", `PNG 그림만 받습니다: ${ref.key}`);
      continue;
    }
    if (byName.has(name)) {
      refuse(
        "IMAGE_NAME_CLASH",
        `그림 열쇠 둘이 같은 파일 이름입니다: ${byName.get(name)} · ${ref.key}`,
      );
      continue;
    }
    byName.set(name, ref.key);
    const file = path.join(folder, "images", name);
    let bytes: Buffer;
    try {
      bytes = await readFile(file);
    } catch {
      refuse("IMAGE_MISSING", `그림 파일이 없습니다: images/${name}`);
      continue;
    }
    reads.set(`images/${name}`, sha256(bytes));
    if (bytes.length > PRACTICE_IMAGE_MAX_BYTES) {
      refuse("IMAGE_TOO_LARGE", `그림이 2MB 를 넘습니다: images/${name}`);
      continue;
    }
    const size = pngSize(bytes);
    if (!size) {
      refuse("IMAGE_NOT_PNG", `PNG 가 아닙니다: images/${name}`);
      continue;
    }
    if (size.width !== ref.width || size.height !== ref.height) {
      refuse(
        "IMAGE_SIZE",
        `그림 크기가 세트와 다릅니다: images/${name}(${size.width}×${size.height} · 세트 ${ref.width}×${ref.height})`,
      );
      continue;
    }
    plan.images.push({
      key: ref.key,
      file,
      bytes,
      sha256: sha256(bytes),
      ...size,
    });
  }

  // 그림 참조마다 그림 바이트의 지문(3차 3F1) — 싣는 판과 내용 지문이 이 세트를 쓴다
  const stamped = stampImageSha256(
    set,
    new Map(plan.images.map((image) => [image.key, image.sha256])),
  );
  plan.set = stamped.set;
  if (stamped.wrong.length)
    refuse(
      "IMAGE_SHA256",
      `세트가 적은 그림 지문이 그림 파일과 다릅니다: ${stamped.wrong.map((key) => `images/${path.posix.basename(key)}`).join(", ")}`,
    );

  // ── 검수 표지 — 싣는 바이트 전부(2차 2F2) ──
  if (reviewFound && plan.review === 0) {
    const files = reviewedFiles;
    const readable =
      files === undefined ||
      (typeof files === "object" &&
        files !== null &&
        !Array.isArray(files) &&
        Object.values(files).every(
          (v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v),
        ));
    if (!readable)
      refuse(
        "REVIEW_UNREADABLE",
        "review.json 의 파일 지문(files)이 «경로: 소문자 sha256» 꼴이 아닙니다.",
      );
    else if (files === undefined)
      refuse(
        "REVIEW_STALE",
        "검수 표지(review.json)에 파일 지문(files)이 없습니다 — 검수를 다시 돌리세요.",
      );
    else {
      const listed = files as Record<string, string>;
      const stale = [...reads].filter(([key, value]) => listed[key] !== value);
      const names = stale.map(([key]) => key);
      if (
        reviewedSetSha256 !== undefined &&
        reviewedSetSha256 !== setFileSha256 &&
        !names.includes("set.json")
      )
        names.unshift("set.json");
      if (names.length)
        refuse(
          "REVIEW_STALE",
          `낡은 검수 표지 — 검수한 바이트와 다르거나 표지에 없는 파일: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` 외 ${names.length - 5}개` : ""}. 검수를 다시 돌리세요.`,
        );
    }
  }

  if (plan.audio && !plan.refusals.length)
    plan.contentSha256 = practiceContentSha256({
      set: stamped.set,
      audio: [
        {
          placeholder: plan.audio.placeholder,
          playbackSha256: plan.audio.playbackSha256,
        },
      ],
      images: Object.fromEntries(plan.images.map((i) => [i.key, i.sha256])),
      clipRule: PRACTICE_CLIP_RULE,
    });
  return plan;
}

/**
 * 실전 걸음(같은 구간을 쓰는 이웃 문항 — 검토 F1 · 묶음의 정의는 실전의 `examSteps` 한 곳) 가운데 문항이 둘 이상인 것의 번호.
 * 걸음 사이의 쉼이 짧으면 `warnings` 에 적는다(검토 S1).
 */
export function sharedSteps(
  set: Pick<ListeningPracticeSet, "items">,
  warnings: string[],
): number[][] {
  const steps = examSteps(set);
  const numbers = (step: (typeof steps)[number]) =>
    step.items.map((i) => set.items[i]!.number);
  const segment = (step: (typeof steps)[number]) =>
    set.items[step.items[0]!]!.audio;
  for (let i = 1; i < steps.length; i++) {
    const gap = segment(steps[i]!).startMs - segment(steps[i - 1]!).endMs;
    if (gap < PRACTICE_CLIP_GAP_WARN_MS)
      warnings.push(
        `문항 사이 쉼이 ${gap}ms 입니다(${numbers(steps[i - 1]!).at(-1)} · ${numbers(steps[i]!)[0]}번) — 실전 구간 앞뒤 여유(약 0.1초)에 이웃 소리가 섞일 수 있습니다.`,
      );
  }
  return steps.filter((s) => s.items.length > 1).map(numbers);
}

/** 세트의 음원 한 벌 — 자리표가 하나이고, 상한 안이고, 고정 비트율의 MP3 로 끝까지 풀리는가. 못 읽으면 거절을 적고 null */
export async function readSetAudio(
  file: string,
  items: ListeningPracticeSet["items"],
  refuse: Refuse,
  onRead?: (bytes: Buffer) => unknown,
): Promise<PracticeImportAudio | null> {
  const placeholders = [...new Set(items.map((i) => i.audio.assetId))];
  if (placeholders.length !== 1)
    refuse(
      "PLACEHOLDER_MULTI",
      `세트의 음원 자리표가 ${placeholders.length}개입니다 — 회차 음원 하나만 받습니다.`,
    );
  let bytes: Buffer;
  try {
    bytes = await readFile(file);
  } catch {
    refuse("AUDIO_MISSING", "음원 파일을 찾지 못했습니다.");
    return null;
  }
  onRead?.(bytes);
  if (bytes.length > PRACTICE_AUDIO_MAX_BYTES) {
    refuse(
      "AUDIO_TOO_LARGE",
      `음원이 ${PRACTICE_AUDIO_MAX_BYTES / 1024 / 1024}MB 를 넘습니다.`,
    );
    return null;
  }
  if (placeholders.length !== 1) return null;
  let audio: PracticeImportAudio;
  try {
    const validated = await validateListeningDriveMp3(bytes);
    audio = {
      path: file,
      bytes,
      placeholder: placeholders[0]!,
      originalSha256: validated.originalSha256,
      playbackSha256: validated.sha256,
      start: validated.start,
      endExclusive: validated.endExclusive,
      durationMs: validated.durationMs,
    };
  } catch {
    refuse("AUDIO_INVALID", "음원이 MP3 로 끝까지 풀리지 않습니다.");
    return null;
  }
  // 가변 비트율(VBR)은 거절 — 혼자 연습이 회차 음원 안을 시각으로 옮겨 트는데 VBR 이면 문장 경계가 어긋난다
  let vbr: string | null = null;
  try {
    vbr = practiceVariableBitrate(bytes);
  } catch {
    refuse("AUDIO_INVALID", "음원의 프레임 머리를 읽지 못했습니다.");
  }
  if (vbr)
    refuse(
      "AUDIO_VBR",
      `음원이 가변 비트율(VBR)입니다 — ${vbr}. 혼자 연습은 음원 안을 시각으로 옮겨 트는데 VBR 이면 브라우저(Safari 등)에서 문장 경계가 어긋납니다. 고정 비트율(CBR)로 다시 구운 뒤 싣습니다.`,
    );
  return audio;
}

/** 문항마다의 실전 구간 — 음원 안에 있고, 잘라 낸 조각이 저마다 끝까지 풀리는가. 아니면 거절을 적고 빈 배열 */
export async function cutSetClips(
  audio: PracticeImportAudio,
  items: ListeningPracticeSet["items"],
  refuse: Refuse,
): Promise<PracticeImportClip[]> {
  const late = items.filter((i) => i.audio.endMs > audio.durationMs);
  if (late.length) {
    refuse(
      "AUDIO_SHORT",
      `음원(${audio.durationMs}ms)보다 늦게 끝나는 문항이 있습니다: ${late.map((i) => i.number).join(", ")}번.`,
    );
    return [];
  }
  const clips: PracticeImportClip[] = [];
  try {
    const playback = audio.bytes.subarray(audio.start, audio.endExclusive);
    for (const [position, range] of practiceClipRanges(
      audio.bytes,
      items,
    ).entries()) {
      const item = items[position]!;
      const decoded = await decodeMp3(
        playback.subarray(range.start, range.endExclusive),
        {
          maxDurationMs: MAX_DURATION_MS,
          maxPlaybackBytes: MAX_PLAYBACK_BYTES,
        },
        async () => {},
      );
      if (decoded.durationMs < item.audio.endMs - item.audio.startMs)
        throw new Error("short");
      clips.push({
        itemId: item.itemId,
        number: item.number,
        start: range.start,
        endExclusive: range.endExclusive,
        durationMs: decoded.durationMs,
      });
    }
  } catch {
    refuse("CLIP", "실전 문항 구간을 MP3 프레임으로 잘라 풀지 못했습니다.");
    return [];
  }
  return clips;
}

/**
 * 문항 id 가 다른 세트와 겹치면 계획에 거절(`ITEM_ID_COLLISION`)을 더한다(연습 서버 6차 S22). 겹침의 상대는 같은 실행에서 앞서 계획한
 * 폴더(`planned` — 문항 id → 세트 id · 이 계획의 id 를 여기에 더한다 · 거절된 폴더도 — 고쳐 실을 때 어차피 겹친다)와, `db` 가 있으면
 * DB 의 실린 판 전부(옛 판까지 — `readPracticeItemIdOwners`). 같은 세트의 id 는 겹침이 아니다. CLI 가 폴더마다 계획 뒤에 부른다.
 */
export async function checkPracticeItemIdCollisions(
  plan: {
    set: SharedPracticeSet | null;
    refusals: PracticeImportRefusal[];
  },
  context: { planned: Map<string, string>; db: PracticeSql | null },
) {
  const set = plan.set;
  if (!set) return;
  const itemIds = set.items.map((item) => item.itemId);
  const taken = new Map(context.planned);
  if (context.db)
    for (const [itemId, owner] of await readPracticeItemIdOwners(
      context.db,
      set.setId,
      itemIds,
    ))
      taken.set(itemId, owner);
  const hits = set.items.flatMap((item) => {
    const owner = taken.get(item.itemId);
    return owner !== undefined && owner !== set.setId
      ? [`${item.number}번(세트 ${owner})`]
      : [];
  });
  if (hits.length)
    plan.refusals.push({
      code: "ITEM_ID_COLLISION",
      message: `문항 id 가 다른 세트와 겹칩니다: ${hits.slice(0, 5).join(", ")}${hits.length > 5 ? ` 외 ${hits.length - 5}` : ""}`,
    });
  for (const itemId of itemIds)
    if (!context.planned.has(itemId)) context.planned.set(itemId, set.setId);
}

const UUID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 세트 안의 uuid 꼴 글자 가운데 소문자 한 꼴(`practiceId`)이 아닌 것의 자리(`items.0.itemId` 꼴) */
export function upperCaseIds(value: unknown, at: string[] = []): string[] {
  if (typeof value === "string")
    return UUID_SHAPE.test(value) && value !== practiceId(value)
      ? [at.join(".") || "세트"]
      : [];
  if (Array.isArray(value))
    return value.flatMap((v, i) => upperCaseIds(v, [...at, String(i)]));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([k, v]) =>
      upperCaseIds(v, [...at, k]),
    );
  return [];
}

/**
 * 세트의 그림 참조(발문 그림 · 그림 보기)마다 그림 바이트의 sha256 을 채운다(3차 3F1). 지문이 없는 열쇠(읽지 못한 그림 — 다른 사유로
 * 거절된다)는 그대로 둔다. set.json 이 적어 온 값이 그림 바이트와 다르면 그 열쇠를 `wrong` 에 모은다.
 */
function stampImageSha256(
  set: ListeningPracticeSet,
  shas: ReadonlyMap<string, string>,
) {
  const wrong = new Set<string>();
  const stamp = <T extends ListeningPracticeImageRef>(ref: T): T => {
    const sha = shas.get(ref.key);
    if (!sha) return ref;
    if (ref.sha256 !== undefined && ref.sha256 !== sha) wrong.add(ref.key);
    return { ...ref, sha256: sha };
  };
  return {
    set: {
      ...set,
      items: set.items.map((item) => ({
        ...item,
        ...(item.stemImage ? { stemImage: stamp(item.stemImage) } : {}),
        choices: item.choices.map((choice) =>
          choice.kind === "image"
            ? { ...choice, image: stamp(choice.image) }
            : choice,
        ),
      })),
    },
    wrong: [...wrong],
  };
}

/** 변형 폴더 → 원본 음원 폴더(`listening-variants` → 같은 자리의 `listening-originals`). 관례 밖이면 null */
export function originalsRootFor(folder: string): string | null {
  const parts = path.resolve(folder).split(path.sep);
  const at = parts.lastIndexOf("listening-variants");
  if (at < 0) return null;
  return [...parts.slice(0, at), "listening-originals"].join(path.sep);
}

/** 원본 MP3 의 ID3 같은 머리 · 꼬리로 붙을 수 있는 크기 — 재생 표현이 같은지 풀어 볼지를 이 폭으로 거른다 */
const ORIGINAL_TAG_SLACK_BYTES = 4 * 1024 * 1024;

/**
 * 변형 음원이 그 회차의 원본 음원(`file`)과 같은가(검토 F4 · 2차 2F1). 같으면 true, 다르면 false, 원본 파일이 없으면 null(견주지 못함).
 * 파일 sha256 이 같거나(그대로 복사), 재생 표현(ID3 를 걷은 프레임 열) sha256 이 같으면(꼬리표만 바꾼 복사) 같다고 본다.
 * 다시 인코딩한 복사는 못 잡는다(설계의 한계 — store.md §12 F4).
 */
async function sameAsOriginal(
  audio: NonNullable<PracticeImportPlan["audio"]>,
  file: string,
): Promise<boolean | null> {
  let bytes: Buffer;
  try {
    if (!(await stat(file)).isFile()) return null;
    bytes = await readFile(file);
  } catch {
    return null;
  }
  if (sha256(bytes) === audio.originalSha256) return true;
  const playbackBytes = audio.endExclusive - audio.start;
  if (
    bytes.length < playbackBytes ||
    bytes.length - playbackBytes > ORIGINAL_TAG_SLACK_BYTES ||
    bytes.length > PRACTICE_AUDIO_MAX_BYTES
  )
    return false;
  try {
    return (
      (await validateListeningDriveMp3(bytes)).sha256 === audio.playbackSha256
    );
  } catch {
    // 풀리지 않는 원본 파일은 견줄 것이 없다
    return false;
  }
}

/** 계획을 사람이 읽을 줄로 — 글(대본 · 발문 · 보기)은 찍지 않는다 */
export function describePracticeImportPlan(
  plan: PracticeImportPlan,
  state?: PracticeSetState | null,
): string[] {
  const mb = (n: number) => `${(n / 1024 / 1024).toFixed(2)}MB`;
  const lines = [`■ ${plan.label}`];
  if (plan.set)
    lines.push(
      `  세트 ${plan.set.setId} · ${plan.set.grade} ${plan.set.year}-${plan.set.round} · ${plan.set.kind}(${plan.origin === "original" ? "원본" : "변형"}) · 문항 ${plan.set.items.length} · 문장 ${plan.sentences}`,
    );
  if (plan.review !== null)
    lines.push(
      plan.review
        ? `  확인 대기 ${plan.review}건 — 확인을 마친 뒤에 싣는다`
        : "  사람 확인: 끝(0건)",
    );
  if (plan.steps.length)
    lines.push(
      `  같은 구간 묶음(실전 한 걸음): ${plan.steps.map((s) => s.join(" · ") + "번").join(", ")}`,
    );
  if (plan.audio)
    lines.push(
      `  음원 ${mb(plan.audio.bytes.length)}(재생 ${mb(plan.audio.endExclusive - plan.audio.start)}) · ${(plan.audio.durationMs / 1000).toFixed(1)}초 · sha256 ${plan.audio.originalSha256.slice(0, 12)}… · 자리표 ${plan.audio.placeholder} → 자산 1개`,
    );
  if (plan.clips.length) {
    const sizes = plan.clips.map((c) => c.endExclusive - c.start);
    lines.push(
      `  실전 구간 ${plan.clips.length}개 · ${mb(Math.min(...sizes))} ~ ${mb(Math.max(...sizes))}`,
    );
  }
  lines.push(
    `  그림 ${plan.images.length}장 · ${mb(plan.images.reduce((n, i) => n + i.bytes.length, 0))}`,
  );
  if (plan.contentSha256)
    lines.push(`  내용 지문 ${plan.contentSha256.slice(0, 16)}…`);
  if (state === undefined) lines.push("  판: DB 를 읽지 않았다(--against-db)");
  else if (state === null) lines.push("  판: 새 세트 → 판 1");
  else if (state.contentSha256 === plan.contentSha256)
    lines.push(`  판: 그대로(판 ${state.currentVersion}) — 쓸 것이 없다`);
  else
    lines.push(
      `  판: 바뀜 → 판 ${state.currentVersion} 에서 판 ${state.currentVersion + 1}(옛 판은 남는다)`,
    );
  for (const w of plan.warnings) lines.push(`  ⚠ ${w}`);
  for (const r of plan.refusals) lines.push(`  ✗ ${r.code} — ${r.message}`);
  return lines;
}

/** 기존 듣기 음원 자산에 쓰는 자리 — 운영은 비공개 Storage + `english_listening_media_asset`(`setImport.server.ts`) */
export interface PracticeAudioStore {
  /** 들인 사람의 숨긴 운반 세트(english_listening_set) — 없으면 만든다. 운반 세트 ID 를 돌려준다 */
  ensureCarrier(ownerId: string, now: Date): Promise<string>;
  findAsset(assetId: string): Promise<null | {
    setId: string;
    ownerId: string;
    state: string;
    playbackSha256: string | null;
    playbackBytes: number | null;
  }>;
  /** 있던 자산을 다시 쓸 때 — 비공개 저장소의 객체(통째 또는 조각)가 그대로 있는지 본다. 없으면 던진다(검토 S2) */
  checkAsset(assetId: string): Promise<void>;
  putAsset(input: {
    assetId: string;
    carrierSetId: string;
    ownerId: string;
    bytes: Buffer;
    playback: {
      start: number;
      endExclusive: number;
      sha256: string;
      durationMs: number;
    };
    now: Date;
  }): Promise<void>;
}

export interface PracticeImportResult {
  outcome: PracticeSetPutOutcome;
  version: number;
  audio: "uploaded" | "reused" | "skipped";
  assetId: string | null;
  images: { inserted: number; existing: number };
}

/** 운반 세트 · 원본 음원 sha256 에서 정해지는 자산 ID — 다시 돌려도 같은 자산 */
export const practiceAudioAssetId = (
  carrierSetId: string,
  originalSha256: string,
) => practiceStoreUuid(`audio:${carrierSetId}:${originalSha256}`);

/**
 * 음원을 운반 세트의 자산으로 올리고(있으면 다시 씀), 세트의 음원 자리표를 그 자산으로 바꾼다. 매체 지도의 음원 쪽도 같이 낸다.
 */
export async function storeSetAudio<Set extends SharedPracticeSet>(
  plan: { set: Set; audio: PracticeImportAudio; clips: PracticeImportClip[] },
  ownerId: string,
  store: PracticeAudioStore,
  now: Date,
): Promise<{
  uploaded: "uploaded" | "reused";
  assetId: string;
  set: Set;
  media: Omit<PracticeSetMedia, "images">;
}> {
  const { audio } = plan;
  const carrierSetId = await store.ensureCarrier(ownerId, now);
  const assetId = practiceAudioAssetId(carrierSetId, audio.originalSha256);
  const playbackBytes = audio.endExclusive - audio.start;
  const found = await store.findAsset(assetId);
  if (found) {
    if (
      found.setId !== carrierSetId ||
      found.ownerId !== ownerId ||
      found.state !== "ready" ||
      found.playbackSha256 !== audio.playbackSha256 ||
      found.playbackBytes !== playbackBytes
    )
      throw new Error("같은 ID 의 음원 자산이 이 음원과 다릅니다.");
    try {
      await store.checkAsset(assetId);
    } catch {
      throw new Error(
        "같은 ID 의 음원 자산이 있지만 저장소의 객체가 없습니다 — 자산을 정리한 뒤 다시 싣습니다.",
      );
    }
  } else
    await store.putAsset({
      assetId,
      carrierSetId,
      ownerId,
      bytes: audio.bytes,
      playback: {
        start: audio.start,
        endExclusive: audio.endExclusive,
        sha256: audio.playbackSha256,
        durationMs: audio.durationMs,
      },
      now,
    });
  return {
    uploaded: found ? "reused" : "uploaded",
    assetId,
    set: {
      ...plan.set,
      items: plan.set.items.map((item) => ({
        ...item,
        audio: { ...item.audio, assetId },
      })),
    },
    media: {
      v: 1,
      carrierSetId,
      ownerId,
      audio: [
        {
          placeholder: audio.placeholder,
          assetId,
          mimeType: "audio/mpeg",
          originalSha256: audio.originalSha256,
          playbackSha256: audio.playbackSha256,
          playbackBytes,
          durationMs: audio.durationMs,
        },
      ],
      clips: Object.fromEntries(
        plan.clips.map(({ itemId, start, endExclusive, durationMs }) => [
          itemId,
          { assetId, start, endExclusive, durationMs },
        ]),
      ),
    },
  };
}

/**
 * 계획대로 쓴다. 거절이 하나라도 있으면 아무것도 쓰지 않고 던진다.
 * 차례: 지금 판과 지문이 같으면 끝(쓰지 않음) → 운반 세트 → 음원 자산(있으면 다시 씀) → [그림 · 판] 한 거래.
 */
export async function applyPracticeImportPlan(
  plan: PracticeImportPlan,
  options: { ownerId: string },
  deps: { db: PracticeDatabase; audio: PracticeAudioStore; now?: () => Date },
): Promise<PracticeImportResult> {
  if (plan.refusals.length || !plan.set || !plan.audio || !plan.contentSha256)
    throw new Error(
      `거절된 계획은 싣지 않습니다: ${plan.refusals.map((r) => r.code).join(", ") || "계획 불완전"}`,
    );
  // 계획이 거르지만 한 번 더 — 확인을 마친 회차만(넘기는 손잡이는 두지 않는다 · 표지가 없어도 싣지 않는다)
  if (plan.review !== 0)
    throw new Error(
      plan.review === null
        ? "확인을 마친 표지(review.json)가 없습니다 — 싣지 않습니다."
        : `확인 대기 ${plan.review}건 — 확인을 마친 뒤에 싣습니다.`,
    );
  // 사용자 id 는 한 꼴(소문자)로 — 운반 세트 ID 가 이 글자에서 정해진다(2차 2S2: 대문자면 다른 운반 세트를 지어 멈췄다)
  const ownerId = practiceId(options.ownerId);
  const now = (deps.now ?? (() => new Date()))();
  const set = plan.set;
  const audio = plan.audio;
  const state = await readPracticeSetState(deps.db, set.setId);
  if (state && state.contentSha256 === plan.contentSha256)
    return {
      outcome: "unchanged",
      version: state.currentVersion,
      audio: "skipped",
      assetId: null,
      images: { inserted: 0, existing: 0 },
    };

  const { uploaded, assetId, ...stored } = await storeSetAudio(
    { set, audio, clips: plan.clips },
    ownerId,
    deps.audio,
    now,
  );
  const media: PracticeSetMedia = {
    ...stored.media,
    images: Object.fromEntries(
      plan.images.map((i) => [
        i.key,
        {
          sha256: i.sha256,
          mimeType: "image/png" as const,
          width: i.width,
          height: i.height,
          bytes: i.bytes.length,
        },
      ]),
    ),
  };
  const at = now.toISOString();
  return deps.db.transaction(async (tx) => {
    const images = { inserted: 0, existing: 0 };
    for (const image of plan.images)
      images[
        await putPracticeImage(tx, {
          sha256: image.sha256,
          mimeType: "image/png",
          width: image.width,
          height: image.height,
          bytes: image.bytes,
          now: at,
        })
      ]++;
    const put = await putPracticeSetVersion(tx, {
      set: stored.set,
      media,
      contentSha256: plan.contentSha256!,
      source: {
        folder: plan.label,
        origin: plan.origin,
        audioSha256: audio.originalSha256,
        review: plan.review,
        clipRule: PRACTICE_CLIP_RULE,
      },
      importedAt: at,
      importedBy: ownerId,
    });
    return {
      ...put,
      audio: uploaded,
      assetId,
      images,
    };
  });
}
